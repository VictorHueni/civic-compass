/*
 * Tests of `npm run lobbywatch` (tools/lobbywatch.ts, PRD-0001 US-30). The export is a zip built here with invented
 * members, so the tests hold no real name and need no network; the disk is replaced. Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DATA_FILES, type Lobbywatch, type LobbywatchFile, type LobbywatchMember, type LobbywatchSector, type LobbywatchSummary, type Parliament, type ParliamentFile, type ParliamentPerson } from "../src/types.ts";
import { checkLobbywatch, EXPORT_URL, runLobbywatch } from "./lobbywatch.ts";
import { checkFile, Report } from "./schema.ts";
import { zip, type Entry } from "./test-zip.ts";

const TODAY = "2026-11-29";

const person = (id: number, firstName: string, lastName: string, council: string | null = "CN"): ParliamentPerson => ({
  id,
  firstName,
  lastName,
  council: council === null ? null : { abbreviation: council },
  party: null,
  canton: null,
  activeFederalCouncilMandates: [],
  activeInterests: council === null ? null : [],
});
/** Three members of the councils and one Federal Councillor, who is not matched. */
const PARLIAMENT = {
  persons: [person(4001, "Anna", "Muster"), person(4002, "Luca", "Beispiel", "CE"), person(4003, "Léa", "Exemple"), person(5000, "Paul", "Conseil", null)],
} as unknown as Parliament;

/** Lobbywatch's rows for the first two members and for a former member (9999); the third member is not in the export. */
const MPS = [
  { id: 11, parlament_biografie_id: 4001, nachname: "Muster" },
  { id: 12, parlament_biografie_id: 4002, nachname: "Beispiel" },
  { id: 13, parlament_biografie_id: 9999, nachname: "Ancien" },
];
/** Three sectors, one without any tie; the organisation names are never kept. */
const SECTORS = [
  { id: 1, name_fr: "Santé", name_de: "Gesundheit" },
  { id: 9, name_fr: "Économie", name_de: "Wirtschaft" },
  { id: 4, name_fr: "Environnement", name_de: "Umwelt" },
];
const GROUPS = [
  { id: 100, branche_id: 9, name_fr: "Banques fictives" },
  { id: 101, branche_id: 1, name_fr: "Hôpitaux fictifs" },
  { id: 102, branche_id: null, name_fr: "Groupe sans secteur" },
];
/** Organisation 504 is missing from the table, as when Lobbywatch gives an organisation no interest group. */
const ORGANISATIONS = [
  { id: 500, interessengruppe_id: 100, name_de: "Fiktiv Bank AG" },
  { id: 501, interessengruppe_id: 101, name_de: "Fiktiv Spital" },
  { id: 502, interessengruppe_id: 102, name_de: "Fiktiv Verein" },
];
const TIES = [
  { id: 1, parlamentarier_id: 11, organisation_id: 500, bis: null },
  { id: 2, parlamentarier_id: 11, organisation_id: 500, bis: null },
  { id: 3, parlamentarier_id: 11, organisation_id: 501, bis: "2026-01-31" }, // ended: not counted
  { id: 4, parlamentarier_id: 11, organisation_id: 501, bis: "2027-06-30" }, // ends later: counted
  { id: 5, parlamentarier_id: 12, organisation_id: 504, bis: null }, // organisation not in the table: no sector
  { id: 6, parlamentarier_id: 13, organisation_id: 500, bis: null }, // former member: not counted
  { id: 7, parlamentarier_id: 12, organisation_id: 502, bis: null }, // group without sector
];
/** Pay per tie and year, in no particular order; tie 4 has no year. */
const YEARS = [
  { interessenbindung_id: 1, jahr: 2025, verguetung: 0 }, // paid in 2024, not in its latest year: unpaid
  { interessenbindung_id: 1, jahr: 2024, verguetung: 1000 },
  { interessenbindung_id: 2, jahr: 2025, verguetung: 500 },
  { interessenbindung_id: 3, jahr: 2025, verguetung: 900 }, // ended tie: not counted
  { interessenbindung_id: 5, jahr: 2025, verguetung: 200 },
  { interessenbindung_id: 6, jahr: 2025, verguetung: 100 }, // former member: not counted
  { interessenbindung_id: 7, jahr: 2024, verguetung: 0 },
];
const TABLES: Entry[] = [
  { name: "flat_interessenbindung_jahr.json", text: JSON.stringify(YEARS) },
  { name: "flat_parlamentarier.json", text: JSON.stringify(MPS) },
  { name: "flat_interessenbindung.json", text: JSON.stringify(TIES) },
  { name: "flat_branche.json", text: JSON.stringify(SECTORS) },
  { name: "flat_interessengruppe.json", text: JSON.stringify(GROUPS) },
  { name: "flat_organisation.json", text: JSON.stringify(ORGANISATIONS) },
];
const exportZip = (entries: Entry[] = [...TABLES, { name: "lobbywatch_daten_merkblatt.pdf", text: "%PDF", method: 0 }]) => zip(entries);

type Answer = { status: number; body: Buffer | string } | Error;

async function run(answer: Answer = { status: 200, body: exportZip() }) {
  const writes: { path: string; content: string }[] = [];
  const lines: string[] = [];
  const asked: string[] = [];
  const f = async (input: string | URL | Request) => {
    asked.push(String(input));
    if (answer instanceof Error) throw answer;
    return new Response(answer.body, { status: answer.status });
  };
  const code = await runLobbywatch(PARLIAMENT, "/data", {
    fetch: f as typeof fetch,
    today: TODAY,
    write: (path, content) => writes.push({ path, content }),
    log: (line) => lines.push(line),
  });
  return { code, writes, lines, asked };
}

test("a run writes only data/lobbywatch.json, valid, one row per matched member with its current ties", async () => {
  const { code, writes, asked } = await run();
  assert.equal(code, 0);
  assert.deepEqual(asked, [EXPORT_URL]);
  assert.deepEqual(writes.map((w) => w.path), ["/data/" + DATA_FILES.lobbywatch.file]);
  const file = JSON.parse(writes[0]?.content ?? "{}") as LobbywatchFile;
  const report = new Report();
  checkFile(file, DATA_FILES.lobbywatch.schema, "data/lobbywatch.json", report);
  assert.deepEqual(report.errors, []);
  assert.equal(file.lobbywatch.retrieved_on, TODAY);
  assert.equal(file.lobbywatch.request, EXPORT_URL);
  assert.deepEqual(file.lobbywatch.members, [
    { parliament_id: 4001, lobbywatch_id: 11, ties: 3 },
    { parliament_id: 4002, lobbywatch_id: 12, ties: 2 },
  ]);
});

test("each sector counts the current ties of the members, through the organisation's interest group; no name is kept", async () => {
  const { writes } = await run();
  const content = writes[0]?.content ?? "{}";
  const file = JSON.parse(content) as LobbywatchFile;
  assert.deepEqual(
    file.lobbywatch.sectors.map((s) => [s.id, s.name, s.ties]),
    [
      [1, "Santé", 1],
      [4, "Environnement", 0],
      [9, "Économie", 2],
    ],
  );
  for (const name of ["Gesundheit", "Fiktiv", "fictiv", "Muster"]) assert.ok(!content.includes(name), name);
});

test("a tie whose organisation has no interest group, or whose group has no sector, counts without a sector, and all current ties are counted", async () => {
  const { writes } = await run();
  const file = JSON.parse(writes[0]?.content ?? "{}") as LobbywatchFile;
  assert.equal(file.lobbywatch.summary.without_sector, 2);
  assert.equal(file.lobbywatch.summary.current_ties, 5);
});

test("a tie with no organisation counts without a sector, in the current ties and in its member's count", async () => {
  const ties = [...TIES, { id: 8, parlamentarier_id: 11, organisation_id: null, bis: null }];
  const entries = [...TABLES.filter((t) => t.name !== "flat_interessenbindung.json"), { name: "flat_interessenbindung.json", text: JSON.stringify(ties) }];
  const { code, writes, lines } = await run({ status: 200, body: exportZip(entries) });
  assert.equal(code, 0, lines.join("\n"));
  const file = JSON.parse(writes[0]?.content ?? "{}") as LobbywatchFile;
  assert.equal(file.lobbywatch.summary.without_sector, 3);
  assert.equal(file.lobbywatch.summary.current_ties, 6);
  assert.deepEqual(file.lobbywatch.members.find((m) => m.lobbywatch_id === 11), { parliament_id: 4001, lobbywatch_id: 11, ties: 4 });
});

test("a sector's paid ties are those paid in their latest year: a tie paid earlier but not in its latest year is unpaid", async () => {
  const { writes } = await run();
  const file = JSON.parse(writes[0]?.content ?? "{}") as LobbywatchFile;
  assert.deepEqual(
    file.lobbywatch.sectors.map((s) => [s.name, s.ties, s.paid]),
    [
      ["Santé", 1, 0],
      ["Environnement", 0, 0],
      ["Économie", 2, 1],
    ],
  );
});

test("a current tie with no year of pay has an unknown pay; any year, even at zero, makes it known", async () => {
  const { writes } = await run();
  const file = JSON.parse(writes[0]?.content ?? "{}") as LobbywatchFile;
  assert.equal(file.lobbywatch.summary.pay_known, 4);
});

test("a member absent from the export is reported by name and the file is still written", async () => {
  const { code, writes, lines } = await run();
  assert.equal(code, 0);
  assert.equal(writes.length, 1);
  assert.ok(lines.some((l) => l.includes("Léa Exemple") && l.includes("4003")), lines.join("\n"));
});

test("a Lobbywatch row that is not a current member is left out and counted", async () => {
  const { lines } = await run();
  assert.ok(lines.some((l) => l.includes("1 ligne(s) de Lobbywatch sans membre actuel")), lines.join("\n"));
});

test("a network error or an HTTP error writes nothing and exits 2", async () => {
  for (const answer of [new Error("ECONNRESET"), { status: 503, body: "indisponible" }]) {
    const { code, writes, lines } = await run(answer);
    assert.equal(code, 2);
    assert.deepEqual(writes, []);
    assert.ok(lines.some((l) => l.includes("Rien écrit")), lines.join("\n"));
  }
});

test("an export without the members' file, or a member without parlament_biografie_id, writes nothing and exits 1", async () => {
  const noMembers = exportZip([{ name: "flat_interessenbindung.json", text: JSON.stringify(TIES) }]);
  const noKey = exportZip([
    { name: "flat_parlamentarier.json", text: JSON.stringify([{ id: 11, nachname: "Muster" }]) },
    { name: "flat_interessenbindung.json", text: JSON.stringify(TIES) },
  ]);
  for (const body of [noMembers, noKey, Buffer.from("pas une archive")]) {
    const { code, writes, lines } = await run({ status: 200, body });
    assert.equal(code, 1);
    assert.deepEqual(writes, []);
    assert.ok(lines.some((l) => l.includes("réponse inattendue de Lobbywatch")), lines.join("\n"));
  }
});

test("an export without a table the sectors need, or with a row missing a field they need, writes nothing and exits 1", async () => {
  const without = (name: string) => TABLES.filter((t) => t.name !== name);
  const replaced = (name: string, list: unknown[]) => [...without(name), { name, text: JSON.stringify(list) }];
  const cases: [Entry[], string][] = [
    [without("flat_branche.json"), "flat_branche.json absent"],
    [without("flat_interessengruppe.json"), "flat_interessengruppe.json absent"],
    [without("flat_organisation.json"), "flat_organisation.json absent"],
    [without("flat_interessenbindung_jahr.json"), "flat_interessenbindung_jahr.json absent"],
    [replaced("flat_branche.json", [{ id: 1, name_de: "Gesundheit" }]), "« name_fr »"],
    [replaced("flat_interessengruppe.json", [{ id: 100 }]), "« branche_id »"],
    [replaced("flat_organisation.json", [{ id: 500, interessengruppe_id: "100" }]), "« interessengruppe_id »"],
    [replaced("flat_interessenbindung.json", [{ id: 1, parlamentarier_id: 11, bis: null }]), "« organisation_id »"],
    [replaced("flat_interessenbindung_jahr.json", [{ interessenbindung_id: 1, jahr: 2025 }]), "« verguetung »"],
  ];
  for (const [entries, reason] of cases) {
    const { code, writes, lines } = await run({ status: 200, body: exportZip(entries) });
    assert.equal(code, 1, reason);
    assert.deepEqual(writes, [], reason);
    assert.ok(lines.some((l) => l.includes("réponse inattendue de Lobbywatch") && l.includes(reason)), reason + "\n" + lines.join("\n"));
  }
});

/* ---------- Rules of `npm run check` (increment 04) ---------- */

const lobbywatch = (
  members: LobbywatchMember[],
  sectors: LobbywatchSector[] = [],
  summary: LobbywatchSummary = { current_ties: 0, without_sector: 0, pay_known: 0 },
): Lobbywatch => ({
  source_page: "https://lobbywatch.ch/datenexport/",
  request: EXPORT_URL,
  attribution: "Lobbywatch.ch",
  license: "CC BY-SA 4.0",
  license_url: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  retrieved_on: TODAY,
  members,
  sectors,
  summary,
});
/** Two members' ties: 3 + 2 = 5 current ties, 4 in two sectors and 1 without, pay known for 4. */
const MEMBERS: LobbywatchMember[] = [
  { parliament_id: 4001, lobbywatch_id: 11, ties: 3 },
  { parliament_id: 4002, lobbywatch_id: 12, ties: 2 },
];
const CONSISTENT_SECTORS: LobbywatchSector[] = [
  { id: 1, name: "Santé", ties: 1, paid: 0 },
  { id: 9, name: "Économie", ties: 3, paid: 1 },
];
const CONSISTENT_SUMMARY: LobbywatchSummary = { current_ties: 5, without_sector: 1, pay_known: 4 };

test("consistent sectors and summary pass", () => {
  assert.deepEqual(checkLobbywatch(lobbywatch(MEMBERS, CONSISTENT_SECTORS, CONSISTENT_SUMMARY), PARLIAMENT).errors, []);
});

test("a sector twice fails", () => {
  const sectors = [...CONSISTENT_SECTORS, { id: 9, name: "Économie", ties: 0, paid: 0 }];
  assert.deepEqual(checkLobbywatch(lobbywatch(MEMBERS, sectors, CONSISTENT_SUMMARY), PARLIAMENT).errors, ["secteur 9 en double"]);
});

test("sectors plus ties without a sector not equal to the current ties fails", () => {
  const summary = { ...CONSISTENT_SUMMARY, without_sector: 2 };
  assert.deepEqual(checkLobbywatch(lobbywatch(MEMBERS, CONSISTENT_SECTORS, summary), PARLIAMENT).errors, [
    "liens des secteurs (4) plus liens sans secteur (2) : 6, différent des 5 liens actuels",
  ]);
});

test("a sector with more paid ties than ties fails", () => {
  const sectors = [{ id: 1, name: "Santé", ties: 1, paid: 2 }, CONSISTENT_SECTORS[1]!];
  assert.deepEqual(checkLobbywatch(lobbywatch(MEMBERS, sectors, CONSISTENT_SUMMARY), PARLIAMENT).errors, [
    "secteur 1 (Santé) : 2 liens rémunérés pour 1 lien(s)",
  ]);
});

test("more ties with a known pay than current ties fails", () => {
  const summary = { ...CONSISTENT_SUMMARY, pay_known: 6 };
  assert.deepEqual(checkLobbywatch(lobbywatch(MEMBERS, CONSISTENT_SECTORS, summary), PARLIAMENT).errors, [
    "rémunération connue pour 6 liens, plus que les 5 liens actuels",
  ]);
});

test("current ties not equal to the sum of the members' counts fails and names npm run lobbywatch", () => {
  const members = [MEMBERS[0]!, { ...MEMBERS[1]!, ties: 1 }];
  assert.deepEqual(checkLobbywatch(lobbywatch(members, CONSISTENT_SECTORS, CONSISTENT_SUMMARY), PARLIAMENT).errors, [
    "liens actuels (5) différents de la somme des liens des membres (4) : relancer npm run lobbywatch",
  ]);
});

test("checkLobbywatch passes on the committed files", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL("../data/" + f, import.meta.url), "utf8"));
  const result = checkLobbywatch((read(DATA_FILES.lobbywatch.file) as LobbywatchFile).lobbywatch, (read(DATA_FILES.parliament.file) as ParliamentFile).parliament);
  assert.deepEqual(result.errors, []);
});

test("a duplicated id or a negative count fails", () => {
  const { errors } = checkLobbywatch(
    lobbywatch([
      { parliament_id: 4001, lobbywatch_id: 11, ties: 3 },
      { parliament_id: 4001, lobbywatch_id: 12, ties: 1 },
      { parliament_id: 4002, lobbywatch_id: 12, ties: -1 },
    ], [], { current_ties: 3, without_sector: 3, pay_known: 0 }),
    PARLIAMENT,
  );
  assert.deepEqual(errors, [
    "membre 4001 du Parlement en double",
    "id Lobbywatch 12 en double",
    "membre 4002 : nombre de liens négatif (-1)",
  ]);
});

test("a member without a row, or a row without a current member, is a notice and never an error", () => {
  const result = checkLobbywatch(lobbywatch([{ parliament_id: 4001, lobbywatch_id: 11, ties: 3 }, { parliament_id: 9999, lobbywatch_id: 13, ties: 1 }], [], { current_ties: 4, without_sector: 4, pay_known: 0 }), PARLIAMENT);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.notices, [
    "Luca Beispiel (4002) : pas de ligne dans data/lobbywatch.json",
    "Léa Exemple (4003) : pas de ligne dans data/lobbywatch.json",
    "ligne 9999 de data/lobbywatch.json : pas un membre actuel des conseils",
  ]);
});
