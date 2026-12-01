/*
 * Tests of src/site/ballot-model.ts (Plan-0001-ballot-transition increment 05): what the ballot page derives from
 * data/ballot.json for a ballot just announced, against artboard A1 of the owner-approved transition mockup.
 * Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ballotStatus, dayLabel } from "../src/site/ballot-model.ts";
import type { Ballot, BallotFile, CampaignFinancing, CampaignFinancingFile } from "../src/types.ts";
import { ballot, financingFile, item } from "./test-ballots.ts";

/** The ballot of 28.02.2027 as the communiqué announces it: titles and kinds, nothing else yet. */
function announced(): Ballot {
  const titleOnly = (id: string) => ({ ...item(id, null), question: null, yes: null, no: null });
  return { ...ballot(titleOnly("foie-gras"), titleOnly("democratie")), brochure: null, voting_material: null };
}
function noFinancing(): CampaignFinancing {
  return { ...financingFile().campaign_financing, items: [] };
}

test("dayLabel names the ballot's day in French, from its date", () => {
  assert.equal(dayLabel("2027-02-28"), "Dimanche 28 février 2027");
});

test("dayLabel writes the first of the month « 1er », as French does", () => {
  assert.equal(dayLabel("2026-03-01"), "Dimanche 1er mars 2026");
});

test("ballotStatus gives A1's four lines for a ballot announced with its titles only", () => {
  assert.deepEqual(ballotStatus(announced(), noFinancing()), [
    { label: "Les objets et leurs titres officiels", status: "oui" },
    { label: "Les explications du Conseil fédéral", status: "pas encore relevé" },
    { label: "Les mots d'ordre des partis", status: "pas encore relevé" },
    { label: "Les budgets de campagne (CDF)", status: "pas encore relevé" },
  ]);
});

test("ballotStatus says « oui » on every line for the kept ballot of 29.11.2026, fully recorded", () => {
  const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  const kept = read<BallotFile>("../data/ballots/2026-11-29/ballot.json").ballot;
  const financing = read<CampaignFinancingFile>("../data/ballots/2026-11-29/campaign-financing.json").campaign_financing;
  assert.deepEqual(ballotStatus(kept, financing).map((l) => l.status), ["oui", "oui", "oui", "oui"]);
});

test("ballotStatus keeps a line « pas encore relevé » until every item has it, the budgets excepted", () => {
  const recorded = (id: string) => ({ ...item(id, null), question: "?", yes: "Oui.", no: "Non.", parties: { PS: "yes" as const } });
  const partial: Ballot = { ...ballot(recorded("foie-gras"), { ...recorded("democratie"), no: null, parties: {} }), brochure: "https://www.admin.ch/" };
  const oneItemFinanced = financingFile().campaign_financing;
  assert.deepEqual(ballotStatus(partial, oneItemFinanced).map((l) => l.status), ["oui", "pas encore relevé", "pas encore relevé", "oui"]);
});

test("ballotStatus keeps the explanations « pas encore relevé » while the brochure is not recorded, every item explained", () => {
  const explained = { ...item("foie-gras", null), question: "?", yes: "Oui.", no: "Non." };
  assert.equal(ballotStatus({ ...ballot(explained), brochure: null }, noFinancing())[1].status, "pas encore relevé");
});
