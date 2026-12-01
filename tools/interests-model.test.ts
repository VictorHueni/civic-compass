/*
 * Tests of src/site/interests-model.ts (PRD-0001 US-29): what the panel « Liens d'intérêts déclarés » shows under a
 * member, against the owner-approved mockup (artboard 2, Céline Amaudruz) and the plan's decisions 2 and 3
 * (Plan-0001-interests). The persons are built here: the counts of the committed files change every week.
 * Run: npm test.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { interestsView } from "../src/site/interests-model.ts";
import type { Interest, Lobbywatch, ParliamentPerson } from "../src/types.ts";

const tie = (designation: string, fn: string, body: string, legalForm: string, isPaid = true, isAuthorityRepresentation = false): Interest => ({
  designation,
  legalForm: { name: legalForm },
  function: { name: fn },
  body: { name: body },
  isPaid,
  isAuthorityRepresentation,
});
const person = (id: number, activeInterests: Interest[] | null): ParliamentPerson => ({
  id,
  firstName: "Céline",
  lastName: "Amaudruz",
  council: { abbreviation: "CN" },
  party: { shortName: "UDC" },
  canton: { abbreviation: "GE" },
  activeFederalCouncilMandates: [],
  activeInterests,
});
const lobbywatch = (members: Lobbywatch["members"]): Lobbywatch => ({
  source_page: "https://lobbywatch.ch/fr/daten",
  request: "https://cms.lobbywatch.ch/export.zip",
  attribution: "Lobbywatch.ch, données sous licence CC BY-SA 4.0",
  license: "CC BY-SA 4.0",
  license_url: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  retrieved_on: "2026-11-29",
  members,
  sectors: [],
  summary: { current_ties: 0, without_sector: 0, pay_known: 0 },
});
/** The four ties of the mockup's member, as the API returned them on 2026-11-29, in the API's order. */
const AMAUDRUZ = person(4090, [
  tie("Groupe Minoteries SA", "Membre", "Conseil d'administration", "Société anonyme"),
  tie("Fical SA", "Directeur/trice général/e", "Aucune indication", "Société anonyme"),
  tie("Aéroport international de Genève", "Directeur/trice général/e", "Aucune indication", "Établissement de droit public"),
  tie("Infracore SA", "Membre", "Conseil d'administration", "Société anonyme"),
]);
const LOBBYWATCH = lobbywatch([
  { parliament_id: 17, lobbywatch_id: 3, ties: 7 },
  { parliament_id: 4090, lobbywatch_id: 44, ties: 20 },
]);

test("the mockup's member: the count line, then one line per tie sorted by organisation", () => {
  const v = interestsView(AMAUDRUZ, LOBBYWATCH);
  assert.equal(v.state, "declared");
  if (v.state !== "declared") return;
  assert.equal(v.summary, "4 liens déclarés au Parlement, dont 4 rémunérés");
  assert.deepEqual([v.count, v.paid], [4, 4]);
  assert.deepEqual(
    v.lines.map((l) => [l.organisation, l.role, l.legalForm, l.badge, l.authority]),
    [
      ["Aéroport international de Genève", "Directeur/trice général/e", "Établissement de droit public", "rémunéré", null],
      ["Fical SA", "Directeur/trice général/e", "Société anonyme", "rémunéré", null],
      ["Groupe Minoteries SA", "Membre · Conseil d'administration", "Société anonyme", "rémunéré", null],
      ["Infracore SA", "Membre · Conseil d'administration", "Société anonyme", "rémunéré", null],
    ],
  );
});

test("the organisations sort in French: case and accents do not put a name after Z", () => {
  const v = interestsView(
    person(1, [
      tie("Fondation Rive", "Membre", "Conseil de fondation", "Fondation"),
      tie("Économiesuisse", "Membre", "Comité directeur", "Association"),
      tie("association des communes", "Président/e", "Comité", "Association"),
      tie("Banque cantonale", "Membre", "Conseil d'administration", "Établissement de droit public"),
    ]),
    LOBBYWATCH,
  );
  if (v.state !== "declared") return assert.fail(v.state);
  assert.deepEqual(
    v.lines.map((l) => l.organisation),
    ["association des communes", "Banque cantonale", "Économiesuisse", "Fondation Rive"],
  );
});

test("an unpaid tie reads « bénévole », a seat held for an authority says so, one tie reads in the singular", () => {
  const v = interestsView(person(1, [tie("Parking AG, Solothurn", "Président/e", "Conseil d'administration", "Société anonyme", false, true)]), LOBBYWATCH);
  if (v.state !== "declared") return assert.fail(v.state);
  assert.equal(v.summary, "1 lien déclaré au Parlement, dont 0 rémunéré");
  assert.deepEqual([v.count, v.paid], [1, 0]);
  assert.deepEqual(v.lines.map((l) => [l.role, l.badge, l.authority]), [["Président/e · Conseil d'administration", "bénévole", "au titre d'une autorité"]]);
});

test("the paid count reads in the plural from two, apart from the total", () => {
  const v = interestsView(
    person(1, [tie("A SA", "Membre", "Aucune indication", "Société anonyme", true), tie("B SA", "Membre", "Aucune indication", "Société anonyme", true), tie("C", "Membre", "Comité", "Association", false)]),
    LOBBYWATCH,
  );
  if (v.state !== "declared") return assert.fail(v.state);
  assert.equal(v.summary, "3 liens déclarés au Parlement, dont 2 rémunérés");
});

test("a member with no tie, or a person the API gives none for, has the « aucun lien » state", () => {
  for (const ties of [[], null]) {
    const v = interestsView(person(4090, ties), LOBBYWATCH);
    assert.equal(v.state, "none", JSON.stringify(ties));
    assert.equal(v.summary, "Aucun lien déclaré au Parlement");
    assert.deepEqual(v.lobbywatch, { id: 44, ties: 20 });
  }
});

test("Lobbywatch's part is its id and count for a matched member, null otherwise", () => {
  assert.deepEqual(interestsView(AMAUDRUZ, LOBBYWATCH).lobbywatch, { id: 44, ties: 20 });
  assert.equal(interestsView(person(9999, AMAUDRUZ.activeInterests), LOBBYWATCH).lobbywatch, null);
  assert.equal(interestsView(AMAUDRUZ, lobbywatch([])).lobbywatch, null);
});

test("the view does not reorder the person's own list", () => {
  const before = AMAUDRUZ.activeInterests?.map((i) => i.designation);
  interestsView(AMAUDRUZ, LOBBYWATCH);
  assert.deepEqual(AMAUDRUZ.activeInterests?.map((i) => i.designation), before);
});
