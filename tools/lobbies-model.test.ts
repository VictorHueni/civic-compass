/*
 * Tests of src/site/lobbies-model.ts (PRD-0001 US-33, US-34): what the page « Lobbies au Parlement fédéral » shows,
 * against the owner-approved mockup docs/product-specs/mockups/lobbies-page-v2.html and the spec (issue #81).
 * The data are built here: the counts of the committed files change every week, and no real person is named.
 * Run: npm test.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { lobbiesView } from "../src/site/lobbies-model.ts";
import type { Interest, Lobbywatch, Parliament, ParliamentPerson } from "../src/types.ts";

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
  const v = lobbiesView({
    parliament: parliament([person(1, "CN", ties(2, 1)), person(2, "CE", ties(1, 2))]),
    lobbywatch: NO_LOBBYWATCH,
  });
  assert.deepEqual([v.declared.count, v.declared.paid], [6, 3]);
  assert.equal(v.declared.figure, "6");
  assert.equal(v.declared.label, "liens déclarés au Parlement, dont 3 rémunérés");
  assert.equal(v.declared.source, "Services du Parlement de l'Assemblée fédérale, Berne, consulté le 29.11.2026");
});

test("the Lobbywatch count: the sum of the members' counts, declared or not, with Lobbywatch and its export date", () => {
  const v = lobbiesView({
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
    const v = lobbiesView({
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
  const v = lobbiesView({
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
  const v = lobbiesView({
    parliament: parliament([person(1, "CN", ties(1, 1)), person(2, null, ties(3, 0)), person(3, "CE", null), person(4, null, null)]),
    lobbywatch: NO_LOBBYWATCH,
  });
  assert.deepEqual([v.declared.count, v.declared.paid], [2, 1]);
});

test("the introduction counts the members of the two councils", () => {
  const v = lobbiesView({
    parliament: parliament([person(1, "CN", ties(1, 0)), person(2, "CE", []), person(3, "CN", null), person(4, null, ties(1, 0))]),
    lobbywatch: NO_LOBBYWATCH,
  });
  assert.equal(
    v.intro,
    "Les 3 membres du Parlement ont des mandats dans des entreprises, des associations et des fondations. Deux sources les comptent, chacune à sa façon.",
  );
});
