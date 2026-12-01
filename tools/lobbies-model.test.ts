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
