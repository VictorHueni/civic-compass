/*
 * Tests of the campaign financing data (PRD-0001 US-26 to US-28, Plan-0001-financing). Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DATA_FILES, PAST_BALLOTS_DIR, type AnySchema, type Ballot, type BallotFile, type BallotItem, type CampaignFinancingFile, type DonorRemovalsFile } from "../src/types.ts";
import { checkFinancing, excelDate, financingSummary, readFinancing } from "./financing.ts";
import { fingerprint } from "./media.ts";
import { checkFile, Report } from "./schema.ts";
import { ballot, financingFile, item } from "./test-ballots.ts";
import { readWorkbook, type Sheet } from "./xlsx.ts";

function errorsOf(content: unknown, schema: AnySchema = DATA_FILES.campaign_financing.schema, file = "data/campaign-financing.json"): string[] {
  const report = new Report();
  checkFile(content, schema, file, report);
  return report.errors;
}

test("a valid campaign financing file passes its schema", () => {
  assert.deepEqual(errorsOf(financingFile()), []);
});

test("the campaign financing schema rejects a wrong side, an amount as text, a mixed or located donor and a false date, naming the field", () => {
  const cases: [string, (f: CampaignFinancingFile) => void, RegExp][] = [
    ["side", (f) => ((f.campaign_financing.items[0].campaigns[0] as { side: string }).side = "pour"), /« side » vaut pour/],
    ["amount", (f) => ((f.campaign_financing.items[0].campaigns[0] as unknown as { total: string }).total = "225000"), /« total » doit être un nombre/],
    [
      "company and person",
      (f) => ((f.campaign_financing.items[0].donations[0] as unknown as { donor: object }).donor = { type: "company", name: "X", first_name: "Y" }),
      /champ « first_name » inconnu/,
    ],
    [
      "commune",
      (f) => ((f.campaign_financing.items[0].donations[1] as unknown as { donor: object }).donor = { type: "person", first_name: "Anne", name: "Exemple", commune: "Genève" }),
      /champ « commune » inconnu/,
    ],
    ["removed keeps a name", (f) => ((f.campaign_financing.items[0].donations[2] as unknown as { donor: object }).donor = { type: "removed", name: "Exemple" }), /champ « name » inconnu/],
    ["donor type", (f) => ((f.campaign_financing.items[0].donations[0] as unknown as { donor: object }).donor = { type: "commune", name: "X" }), /« donor\.type » vaut commune/],
    ["date", (f) => (f.campaign_financing.items[0].declared_on = "2026-02-30"), /« declared_on » doit être une date/],
  ];
  for (const [label, change, expected] of cases) {
    const f = financingFile();
    change(f);
    const errors = errorsOf(f);
    assert.ok(errors.some((e) => expected.test(e)), `${label} : ${JSON.stringify(errors)}`);
  }
});

test("the donor removals file holds fingerprints only", () => {
  const ok = { _readme: "À la main.", donor_removals: [{ fingerprint: "a".repeat(64), date: "2026-11-19", reason: "person_request" }] };
  const report = new Report();
  checkFile(ok, DATA_FILES.donor_removals.schema, "data/donor-removals.json", report);
  assert.deepEqual(report.errors, []);
  const named = { ...ok, donor_removals: [{ ...ok.donor_removals[0], name: "Anne Exemple" }] };
  const bad = new Report();
  checkFile(named, DATA_FILES.donor_removals.schema, "data/donor-removals.json", bad);
  assert.ok(bad.errors.some((e) => /champ « name » inconnu/.test(e)), JSON.stringify(bad.errors));
});

test("a ballot item names its CDF id as an integer or null", () => {
  const ballot = JSON.parse(readFileSync(new URL("../data/ballot.json", import.meta.url), "utf8"));
  const errors = (content: unknown) => {
    const report = new Report();
    checkFile(content, DATA_FILES.ballot.schema, "data/ballot.json", report);
    return report.errors;
  };
  assert.deepEqual(errors(ballot), []);
  ballot.ballot.items[0].financing_id = null;
  assert.deepEqual(errors(ballot), []);
  ballot.ballot.items[0].financing_id = "33";
  assert.ok(errors(ballot).some((e) => /« financing_id » doit être un nombre entier/.test(e)));
  delete ballot.ballot.items[0].financing_id;
  assert.ok(errors(ballot).some((e) => /champ « financing_id » manquant/.test(e)));
});

/* ---------- A ballot not yet documented (Plan-0001-ballot-transition increment 05) ---------- */

const ballotErrors = (b: Ballot) => errorsOf({ _readme: "", ballot: b } satisfies BallotFile, DATA_FILES.ballot.schema, "data/ballot.json");

test("a ballot item announced with its title only, without question, yes or no, passes the ballot schema", () => {
  const announced = { ...item("foie-gras", null), question: null, yes: null, no: null };
  assert.deepEqual(ballotErrors(ballot(announced)), []);
});

test("a ballot announced before its brochure and voting material passes the ballot schema", () => {
  const announced: Ballot = { ...ballot(item("foie-gras", null)), brochure: null, voting_material: null };
  assert.deepEqual(ballotErrors(announced), []);
});

test("a ballot item names its kind, one of the three the Federal Council's communiqués use", () => {
  assert.deepEqual(ballotErrors(ballot(item("foie-gras", null))), []);
  const { kind: _, ...withoutKind } = item("foie-gras", null);
  assert.ok(ballotErrors(ballot(withoutKind as BallotItem)).some((e) => /champ « kind » manquant/.test(e)));
  const unknown = { ...item("foie-gras", null), kind: "initiative" } as unknown as BallotItem;
  assert.ok(ballotErrors(ballot(unknown)).some((e) => /« kind » vaut initiative \(attendu : popular_initiative, federal_decree, law_amendment\)/.test(e)));
});

test("a canton whose items are not yet recorded (null) passes the ballot schema, as one without any (empty list)", () => {
  const b: Ballot = { ...ballot(item("foie-gras", null)), cantons: { VS: { items: null, url: "https://www.vs.ch/web/votel" }, FR: { items: [], url: "https://www.fr.ch/" } } };
  assert.deepEqual(ballotErrors(b), []);
});

/* ---------- Reading one CDF export (increment 03) ---------- */

/** The exports of items 33 (AVS / TVA) and 35 (couples), recorded on 2026-11-19 (same sheets as on 2026-11-18). */
function fixture(id: 33 | 35): Sheet[] {
  return readWorkbook(readFileSync(new URL(`./fixtures/cdf-financing-${id}.xlsx`, import.meta.url)));
}
const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;

test("excelDate turns an Excel serial into a calendar date", () => {
  assert.equal(excelDate("46336.561932766956"), "2026-11-10");
  assert.equal(excelDate("46355.0"), "2026-11-29");
  assert.throws(() => excelDate("10.11.2026"), /réponse inattendue du CDF/);
});

test("readFinancing reads the budgets and donations of item 33", () => {
  const item = readFinancing(fixture(33));
  assert.ok(item);
  assert.equal(item.declared_on, "2026-11-10");
  assert.equal(item.left_out, 0);
  const sides = Object.fromEntries(item.campaigns.map((c) => [c.actor, c.side]));
  assert.deepEqual(sides, {
    "Union Démocratique du Centre (UDC)": "no",
    "Union syndicale suisse (USS)": "yes",
    "PLR.Les Libéraux-Radicaux": "no",
    "Sozialdemokratische Partei der Schweiz": "yes",
    "Centre Patronal": "no",
    "Syndicat suisse des services publics (SSP)": "no",
  });
  const plr = item.campaigns.find((c) => c.actor === "PLR.Les Libéraux-Radicaux");
  assert.deepEqual(plr, {
    actor_id: 43,
    actor: "PLR.Les Libéraux-Radicaux",
    actor_type: "Personne morale ou société de personnes",
    side: "no",
    total: 889590,
    money_donations: 549590,
    in_kind_donations: 40000,
    events: 0,
    sales: 0,
    own_funds: 300000,
  });
  // The mockup's sums: 581 000 for, 1 128 811.27 against, 735 000 in 13 donations.
  assert.equal(sum(item.campaigns.filter((c) => c.side === "yes").map((c) => c.total)), 581000);
  assert.equal(sum(item.campaigns.filter((c) => c.side === "no").map((c) => c.total)), 1128811.27);
  assert.equal(item.donations.length, 13);
  assert.equal(sum(item.donations.map((d) => d.value)), 735000);
  const largest = item.donations.reduce((a, b) => (b.value > a.value ? b : a));
  assert.deepEqual(largest, {
    id: 4669,
    actor_id: 43,
    donor: { type: "company", name: "Aktionskomitee für Freiheit und Verantwortung" },
    value: 250000,
    kind: "money",
    given_on: "2026-10-12",
  });
  assert.equal(item.donations.filter((d) => d.kind === "in_kind").length, 2);
});

test("readFinancing keeps a person's first name and name, nothing else", () => {
  for (const id of [33, 35] as const) {
    const persons = (readFinancing(fixture(id))?.donations ?? []).filter((d) => d.donor.type === "person");
    assert.equal(persons.length, 1, `objet ${id}`);
    const donor = persons[0].donor as Record<string, unknown>;
    assert.deepEqual(Object.keys(donor).sort(), ["first_name", "name", "type"]);
    assert.ok(typeof donor.first_name === "string" && donor.first_name !== "" && typeof donor.name === "string" && donor.name !== "");
  }
  // Nothing of the person's row beyond the two names reaches the result: not the commune, not « Suisse de l'étranger ».
  const sheets = fixture(35);
  const row = [...sheets[1].rows.values()].find((r) => r.get("L"));
  const kept = JSON.stringify(readFinancing(sheets));
  for (const column of ["N", "O"]) assert.ok(!kept.includes(`"${row?.get(column)}"`), `colonne ${column}`);
});

test("readFinancing refuses a changed export, naming what changed", () => {
  const renamed = fixture(33);
  renamed[1].rows.get(1)?.set("U", "Montant");
  assert.throws(() => readFinancing(renamed), /réponse inattendue du CDF.*Libéralités.*U.*Montant/);
  const oneSheet = fixture(33).slice(0, 1);
  assert.throws(() => readFinancing(oneSheet), /réponse inattendue du CDF.*Libéralités/);
  const oddCampaign = fixture(33);
  oddCampaign[0].rows.get(2)?.set("H", "Campagne de soutien");
  assert.throws(() => readFinancing(oddCampaign), /réponse inattendue du CDF.*Campagne de soutien/);
  const mixed = fixture(33);
  mixed[1].rows.get(2)?.set("L", "Nom");
  assert.throws(() => readFinancing(mixed), /réponse inattendue du CDF.*libéralité 4651/);
});

test("readFinancing counts and leaves out a declaration other than the budget", () => {
  const sheets = fixture(33);
  const budget = sheets[0].rows.get(2) ?? new Map();
  sheets[0].rows.set(8, new Map([...budget, ["I", "9999"], ["J", "Déclaration des recettes définitives"], ["K", "1.0"]]));
  const item = readFinancing(sheets);
  assert.equal(item?.campaigns.length, 6);
  assert.equal(item?.left_out, 1);
});

test("readFinancing gives null when the export holds no budget declaration", () => {
  const sheets = fixture(35);
  for (const s of sheets) for (const r of [...s.rows.keys()]) if (r > 1) s.rows.delete(r);
  assert.equal(readFinancing(sheets), null);
});

/* ---------- The rules of npm run check (increment 05) ---------- */

/** The kept ballot of 29.11.2026, frozen since the switch to the next ballot, with today's removals. */
function real() {
  const read = <T>(file: string) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8")) as T;
  const kept = `${PAST_BALLOTS_DIR}/2026-11-29/`;
  return {
    financing: read<CampaignFinancingFile>(kept + DATA_FILES.campaign_financing.file).campaign_financing,
    ballot: read<BallotFile>(kept + DATA_FILES.ballot.file).ballot,
    removals: read<DonorRemovalsFile>(DATA_FILES.donor_removals.file).donor_removals,
  };
}

test("checkFinancing passes on the kept files of 29.11.2026, and the summary counts items, committees and donations", () => {
  const { financing, ballot, removals } = real();
  assert.deepEqual(checkFinancing(financing, ballot, removals), []);
  assert.match(financingSummary(financing), /^au \d{4}-\d{2}-\d{2} : 4 objets, 17 comités, 29 dons$/);
});

test("checkFinancing fails when the generated items are not exactly the ballot's items with a CDF id", () => {
  const { financing, ballot, removals } = real();
  // Another vote in data/ballot.json, the command not rerun: the old donors must not stay on the site.
  const next = { ...ballot, items: ballot.items.map((i) => ({ ...i, id: `${i.id}_2027`, financing_id: (i.financing_id ?? 0) + 10 })) };
  const stale = checkFinancing(financing, next, removals);
  assert.ok(stale.some((e) => /avs/.test(e) && /npm run campaign-financing/.test(e)), JSON.stringify(stale));
  assert.ok(stale.some((e) => /avs_2027/.test(e)), JSON.stringify(stale));
  const fewer = { ...financing, items: financing.items.slice(1) };
  assert.ok(checkFinancing(fewer, ballot, removals).some((e) => /avs/.test(e)));
});

test("checkFinancing fails on a named donor whose name was removed, without printing the name", () => {
  const { financing, ballot } = real();
  const person = financing.items.flatMap((i) => i.donations).find((d) => d.donor.type === "person")?.donor;
  assert.ok(person && person.type === "person");
  const print = fingerprint(`${person.first_name} ${person.name}`);
  const errors = checkFinancing(financing, ballot, [{ fingerprint: print, date: "2026-11-19", reason: "person_request" }]);
  assert.equal(errors.length, 1, JSON.stringify(errors));
  assert.ok(errors[0].includes(print.slice(0, 12)));
  assert.ok(!errors[0].includes(person.name) && !errors[0].includes(person.first_name));
});

test("checkFinancing fails on a donation whose receiver has no campaign in its item", () => {
  const { financing, ballot, removals } = real();
  const item = financing.items[0];
  const odd = { ...financing, items: [{ ...item, donations: [{ ...item.donations[0], actor_id: 999999 }, ...item.donations.slice(1)] }, ...financing.items.slice(1)] };
  const errors = checkFinancing(odd, ballot, removals);
  assert.ok(errors.some((e) => /999999/.test(e) && new RegExp(String(item.donations[0].id)).test(e)), JSON.stringify(errors));
});
