/*
 * Tests of src/site/past-ballots-model.ts (PRD-0001 US-32, Plan-0001-ballot-transition increment 10): what the
 * « Votations passées » page shows for a kept ballot, against artboard C of the owner-approved transition mockup
 * and the kept files of 29.11.2026. Recommendations and budgets never change in a kept ballot, so they are the
 * artboard's; the donations leave on a date (decision 3), so their figures are read from the kept file.
 * Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { pastBallotView } from "../src/site/past-ballots-model.ts";
import type { BallotFile, CampaignFinancingFile, PastBallot } from "../src/types.ts";

function kept(): PastBallot {
  const read = <T>(file: string): T => JSON.parse(readFileSync(new URL(`../data/ballots/2026-11-29/${file}`, import.meta.url), "utf8"));
  return { ballot: read<BallotFile>("ballot.json").ballot, financing: read<CampaignFinancingFile>("campaign-financing.json").campaign_financing };
}

test("pastBallotView counts each item's party recommendations and gives the Federal Council's, as artboard C", () => {
  const v = pastBallotView(kept());
  assert.deepEqual(
    v.items.map((i) => [i.short, i.recommendations, i.federal_council]),
    [
      ["AVS et TVA", { yes: 5, no: 4, free: 0 }, "yes"],
      ["Feux d'artifice", { yes: 4, no: 3, free: 1 }, "no"],
      ["Couples mariés", { yes: 3, no: 5, free: 0 }, "no"],
      ["Matériel de guerre", { yes: 4, no: 5, free: 0 }, "yes"],
    ],
  );
});

test("pastBallotView gives each item's budgets per side, as artboard C, and its donations, as the kept file holds them", () => {
  const k = kept();
  const v = pastBallotView(k);
  assert.deepEqual(
    v.items.map((i) => [Math.round(i.budgets?.yes ?? NaN), Math.round(i.budgets?.no ?? NaN)]),
    [[581000, 1128811], [875000, 100000], [150000, 301000], [3052500, 580000]],
  );
  for (const i of v.items) {
    const gifts = k.financing.items.find((f) => f.ballot_item === i.id)?.donations ?? [];
    assert.deepEqual(i.donations, { count: gifts.length, total: gifts.reduce((n, d) => n + d.value, 0) }, i.short);
  }
});

test("pastBallotView gives the ballot's line: items, donations, the CDF's dates and the day its donations leave (decision 3)", () => {
  const k = kept();
  const v = pastBallotView(k);
  const gifts = k.financing.items.flatMap((i) => i.donations);
  assert.equal(v.date, "2026-11-29");
  assert.equal(v.item_count, 4);
  assert.equal(v.donation_count, gifts.length);
  assert.deepEqual([v.declared_from, v.declared_to, v.retrieved_on], ["2026-10-16", "2026-11-18", "2026-11-18"]);
  // Until npm run past-ballots empties them, the donations leave five years after the earliest gift (11.05.2031).
  if (k.financing.donations_left_on) assert.deepEqual([v.donations_leave_on, v.donations_left_on], [null, k.financing.donations_left_on]);
  else assert.deepEqual([v.donations_leave_on, v.donations_left_on], ["2031-05-11", null]);
});

test("pastBallotView of a ballot whose donations left gives the day they left, no donation, and the budgets kept", () => {
  const k = kept();
  const left: PastBallot = {
    ...k,
    financing: { ...k.financing, donations_left_on: "2031-05-11", items: k.financing.items.map((i) => ({ ...i, donations: [] })) },
  };
  const v = pastBallotView(left);
  assert.deepEqual([v.donations_leave_on, v.donations_left_on, v.donation_count], [null, "2031-05-11", 0]);
  assert.equal(Math.round(v.items[0].budgets?.no ?? NaN), 1128811);
});

test("pastBallotView gives no budgets (null) and no donation for an item the CDF published nothing for", () => {
  const k = kept();
  const v = pastBallotView({ ...k, financing: { ...k.financing, items: k.financing.items.filter((i) => i.ballot_item !== "feux") } });
  const feux = v.items.find((i) => i.id === "feux");
  assert.deepEqual([feux?.budgets, feux?.donations], [null, { count: 0, total: 0 }]);
});
