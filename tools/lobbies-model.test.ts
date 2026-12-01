/*
 * Tests of src/site/lobbies-model.ts (PRD-0001 US-33, US-34): what the page « Lobbies au Parlement fédéral » shows,
 * against the owner-approved mockup docs/product-specs/mockups/lobbies-page-v2.html and the spec (issue #81).
 * The data are built here: the counts of the committed files change every week, and no real person is named.
 * Run: npm test.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { lobbiesView } from "../src/site/lobbies-model.ts";
import type { AccessBadgeCount, Interest, Lobbywatch, LobbywatchSector, LobbywatchSummary, Parliament, ParliamentPerson } from "../src/types.ts";

const badge = (council: AccessBadgeCount["council"], count: number, register_on = "2026-11-02"): AccessBadgeCount => ({
  council,
  count,
  register_on,
  evidence: "Compté dans un registre fictif",
  register: "register-" + council.toLowerCase(),
});
/** The badge data of the sections that do not test them. */
const BADGES = [badge("CN", 10), badge("CE", 5)];

const tie = (isPaid: boolean): Interest => ({
  designation: "Organisation fictive",
  legalForm: { name: "Association" },
  function: { name: "Membre" },
  body: { name: "Comité" },
  isPaid,
  isAuthorityRepresentation: false,
});
/** `paid` paid ties then `unpaid` unpaid ones. */
const ties = (paid: number, unpaid: number): Interest[] => [...Array.from({ length: paid }, () => tie(true)), ...Array.from({ length: unpaid }, () => tie(false))];
const person = (id: number, council: string | null, activeInterests: Interest[] | null): ParliamentPerson => ({
  id,
  firstName: "Prénom",
  lastName: "Nom" + id,
  council: council === null ? null : { abbreviation: council },
  party: null,
  canton: null,
  activeFederalCouncilMandates: [],
  activeInterests,
});
const parliament = (persons: ParliamentPerson[]): Parliament => ({
  request: "https://ws.parlament.ch/odata.svc",
  api_docs: "https://ws.parlament.ch",
  terms_page: "https://www.parlament.ch",
  attribution: "Source : Services du Parlement de l'Assemblée fédérale, Berne",
  license: "conditions d'utilisation",
  retrieved_on: "2026-11-29",
  persons,
  party_mapping: {},
});
const lobbywatch = (members: Lobbywatch["members"], retrieved_on = "2026-11-28"): Lobbywatch => ({
  source_page: "https://lobbywatch.ch/fr/daten",
  request: "https://cms.lobbywatch.ch/export.zip",
  attribution: "Lobbywatch.ch",
  license: "CC BY-SA 4.0",
  license_url: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  retrieved_on,
  members,
  sectors: [],
  summary: { current_ties: 0, without_sector: 0, pay_known: 0 },
});
const NO_LOBBYWATCH = lobbywatch([]);

test("the declared count: the members' ties and how many are paid, with the Parliament and its retrieval date", () => {
  const v = lobbiesView({ badges: BADGES,
    parliament: parliament([person(1, "CN", ties(2, 1)), person(2, "CE", ties(1, 2))]),
    lobbywatch: NO_LOBBYWATCH,
  });
  assert.deepEqual([v.declared.count, v.declared.paid], [6, 3]);
  assert.equal(v.declared.figure, "6");
  assert.equal(v.declared.label, "liens déclarés au Parlement, dont 3 rémunérés");
  assert.equal(v.declared.source, "Services du Parlement de l'Assemblée fédérale, Berne, consulté le 29.11.2026");
});

test("the Lobbywatch count: the sum of the members' counts, declared or not, with Lobbywatch and its export date", () => {
  const v = lobbiesView({ badges: BADGES,
    parliament: parliament([person(1, "CN", ties(1, 0))]),
    lobbywatch: lobbywatch([
      { parliament_id: 1, lobbywatch_id: 10, ties: 7 },
      { parliament_id: 2, lobbywatch_id: 11, ties: 5 },
    ]),
  });
  assert.equal(v.recorded.count, 12);
  assert.equal(v.recorded.figure, "12");
  assert.equal(v.recorded.label, "liens recensés par Lobbywatch, déclarés ou non");
  assert.equal(v.recorded.source, "Lobbywatch.ch, export du 28.11.2026");
});

test("0 and 1 take the singular, 2 the plural, for the ties and for the paid ones", () => {
  const labels = (paid: number, unpaid: number, recorded: number) => {
    const v = lobbiesView({ badges: BADGES,
      parliament: parliament([person(1, "CN", ties(paid, unpaid))]),
      lobbywatch: lobbywatch([{ parliament_id: 1, lobbywatch_id: 10, ties: recorded }]),
    });
    return [v.declared.figure, v.declared.label, v.recorded.figure, v.recorded.label];
  };
  assert.deepEqual(labels(0, 0, 0), ["0", "lien déclaré au Parlement, dont 0 rémunéré", "0", "lien recensé par Lobbywatch, déclaré ou non"]);
  assert.deepEqual(labels(1, 0, 1), ["1", "lien déclaré au Parlement, dont 1 rémunéré", "1", "lien recensé par Lobbywatch, déclaré ou non"]);
  assert.deepEqual(labels(0, 1, 1), ["1", "lien déclaré au Parlement, dont 0 rémunéré", "1", "lien recensé par Lobbywatch, déclaré ou non"]);
  assert.deepEqual(labels(1, 1, 2), ["2", "liens déclarés au Parlement, dont 1 rémunéré", "2", "liens recensés par Lobbywatch, déclarés ou non"]);
  assert.deepEqual(labels(2, 0, 2), ["2", "liens déclarés au Parlement, dont 2 rémunérés", "2", "liens recensés par Lobbywatch, déclarés ou non"]);
});

test("the figures group their thousands with a no-break space, as the site's other figures", () => {
  const v = lobbiesView({ badges: BADGES,
    parliament: parliament([person(1, "CN", ties(1200, 879))]),
    lobbywatch: lobbywatch([
      { parliament_id: 1, lobbywatch_id: 10, ties: 7000 },
      { parliament_id: 2, lobbywatch_id: 11, ties: 797 },
    ]),
  });
  assert.equal(v.declared.figure, "2 079");
  assert.equal(v.declared.label, "liens déclarés au Parlement, dont 1 200 rémunérés");
  assert.equal(v.recorded.figure, "7 797");
});

test("only the members of the two councils are counted, not the Federal Council or the Chancellery", () => {
  const v = lobbiesView({ badges: BADGES,
    parliament: parliament([person(1, "CN", ties(1, 1)), person(2, null, ties(3, 0)), person(3, "CE", null), person(4, null, null)]),
    lobbywatch: NO_LOBBYWATCH,
  });
  assert.deepEqual([v.declared.count, v.declared.paid], [2, 1]);
});

test("the introduction counts the members of the two councils", () => {
  const v = lobbiesView({ badges: BADGES,
    parliament: parliament([person(1, "CN", ties(1, 0)), person(2, "CE", []), person(3, "CN", null), person(4, null, ties(1, 0))]),
    lobbywatch: NO_LOBBYWATCH,
  });
  assert.equal(
    v.intro,
    "Les 3 membres du Parlement ont des mandats dans des entreprises, des associations et des fondations. Deux sources les comptent, chacune à sa façon.",
  );
});

/* ---------- « Les liens par secteur, selon Lobbywatch » (#83) ---------- */

const sector = (id: number, name: string, ties: number, paid: number): LobbywatchSector => ({ id, name, ties, paid });
/** The sectors section of a page whose Lobbywatch data hold these sectors and this summary. */
const sectorsView = (sectors: LobbywatchSector[], summary: Partial<LobbywatchSummary> = {}) =>
  lobbiesView({ badges: BADGES,
    parliament: parliament([]),
    lobbywatch: { ...NO_LOBBYWATCH, sectors, summary: { current_ties: 0, without_sector: 0, pay_known: 0, ...summary } },
  }).sectors;

test("the sectors from most ties to fewest, then by name, each with its ties, paid ties and bar against the largest", () => {
  const v = sectorsView([sector(1, "Santé", 496, 89), sector(9, "Économie", 1844, 461), sector(17, "Sport", 0, 0), sector(4, "Environnement", 496, 20)]);
  assert.deepEqual(
    v.rows.map((r) => [r.id, r.name, r.figures, r.bar]),
    [
      [9, "Économie", "1 844 · 461", 100],
      [4, "Environnement", "496 · 20", 27],
      [1, "Santé", "496 · 89", 27],
      [17, "Sport", "0 · 0", 0],
    ],
  );
});

test("how ties are counted and how many have no sector, singular at 0 and 1", () => {
  const counting = (without_sector: number) => sectorsView([sector(9, "Économie", 10, 1)], { without_sector }).counting;
  const start = "Chaque lien est compté une fois, dans le secteur que Lobbywatch donne à l'organisation ; ";
  assert.equal(counting(15), start + "15 liens n'ont pas de secteur.");
  assert.equal(counting(1), start + "1 lien n'a pas de secteur.");
  assert.equal(counting(0), start + "tous les liens ont un secteur.");
  assert.equal(counting(1200), start + "1 200 liens n'ont pas de secteur.");
});

test("the « n sur m » note says the paid figure is a minimum, unless every pay is known", () => {
  const note = (pay_known: number, current_ties: number) => sectorsView([sector(9, "Économie", current_ties, 0)], { pay_known, current_ties }).payNote;
  assert.equal(note(3582, 7798), "Rémunérés selon Lobbywatch : la rémunération n'est connue que pour 3 582 liens sur 7 798, le nombre réel est donc plus élevé.");
  assert.equal(note(1, 2), "Rémunérés selon Lobbywatch : la rémunération n'est connue que pour 1 lien sur 2, le nombre réel est donc plus élevé.");
  assert.equal(note(0, 2), "Rémunérés selon Lobbywatch : la rémunération n'est connue que pour 0 lien sur 2, le nombre réel est donc plus élevé.");
  assert.equal(note(5, 5), "Rémunérés selon Lobbywatch : la rémunération est connue pour tous les liens.");
});

test("the credit: Lobbywatch and its data page, the export date, the licence and its address", () => {
  const v = lobbiesView({ badges: BADGES, parliament: parliament([]), lobbywatch: lobbywatch([], "2026-12-01") });
  assert.deepEqual(v.sectors.credit, {
    name: "Lobbywatch.ch",
    url: "https://lobbywatch.ch/fr/daten",
    date: "01.12.2026",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  });
});

/* ---------- « Qui entre au Palais fédéral ? » (#84) ---------- */

/** The badges section of a page whose badge data are these. */
const badgesView = (badges: AccessBadgeCount[]) => lobbiesView({ badges, parliament: parliament([]), lobbywatch: NO_LOBBYWATCH }).badges;

test("the badge counts: the Conseil national, then the Conseil des États, each with its figure, its register's date and its register", () => {
  const v = badgesView([badge("CE", 43), badge("CN", 195)]);
  assert.deepEqual(
    v.counts.map((c) => [c.council, c.count, c.figure, c.label, c.date, c.register]),
    [
      ["CN", 195, "195", "représentants de milieux intéressés, Conseil national", "02.11.2026", "register-cn"],
      ["CE", 43, "43", "représentants de milieux intéressés, Conseil des États", "02.11.2026", "register-ce"],
    ],
  );
});

test("a badge count of 0 or 1 takes the singular, 2 the plural, and thousands are grouped", () => {
  const first = (count: number) => {
    const c = badgesView([badge("CN", count), badge("CE", 2)]).counts[0];
    return [c.figure, c.label];
  };
  assert.deepEqual(first(0), ["0", "représentant de milieux intéressés, Conseil national"]);
  assert.deepEqual(first(1), ["1", "représentant de milieux intéressés, Conseil national"]);
  assert.deepEqual(first(2), ["2", "représentants de milieux intéressés, Conseil national"]);
  assert.deepEqual(first(1200), ["1 200", "représentants de milieux intéressés, Conseil national"]);
});

test("the source line names the registers' date once when they share it, else each register's own date", () => {
  assert.deepEqual(badgesView([badge("CN", 195), badge("CE", 43)]).source, {
    lead: "Comptés par nous dans le registre des accrédités du 02.11.2026",
    links: [
      { text: "Conseil national", register: "register-cn" },
      { text: "Conseil des États", register: "register-ce" },
    ],
  });
  assert.deepEqual(badgesView([badge("CN", 195, "2026-12-07"), badge("CE", 43)]).source, {
    lead: "Comptés par nous dans le registre des accrédités de chaque conseil",
    links: [
      { text: "Conseil national, état au 07.12.2026", register: "register-cn" },
      { text: "Conseil des États, état au 02.11.2026", register: "register-ce" },
    ],
  });
});
