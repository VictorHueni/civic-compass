/*
 * What the « Votations passées » page shows for a kept ballot (PRD-0001 US-32), from its kept ballot and financing:
 * per item the party recommendations counted, the Federal Council's, the budgets per side and the donations; per
 * ballot the CDF's declaration and retrieval dates and the day its donations leave the site (decision 3).
 * Artboard C of the owner-approved transition mockup (Plan-0001-ballot-transition).
 *
 * Pure functions, without DOM or data import, shared by the site and the tests.
 */
import { donationsLeaveOn, financingView } from "./financing-model.ts";
import type { PartyRecommendation, PastBallot, Recommendation } from "../types.ts";

export interface PastItemView {
  id: string;
  short: string;
  recommendations: Record<PartyRecommendation, number>;
  federal_council: Recommendation | null;
  /** Each side's declared budgets, as « Suivre l'argent » showed them; null when the CDF published none for the item. */
  budgets: Record<Recommendation, number> | null;
  donations: { count: number; total: number };
}

export interface PastBallotView {
  date: string;
  item_count: number;
  donation_count: number;
  /** The earliest and latest CDF declaration dates of the ballot's items, null without any. */
  declared_from: string | null;
  declared_to: string | null;
  retrieved_on: string;
  /** The day the donations will leave the site (decision 3), null once they left or without any. */
  donations_leave_on: string | null;
  /** The day npm run past-ballots removed them, null while they stay. */
  donations_left_on: string | null;
  items: PastItemView[];
}

export function pastBallotView(kept: PastBallot): PastBallotView {
  const f = kept.financing;
  const declared = f.items.map((i) => i.declared_on).sort();
  const left = f.donations_left_on ?? null;
  return {
    date: kept.ballot.date,
    item_count: kept.ballot.items.length,
    donation_count: f.items.reduce((n, i) => n + i.donations.length, 0),
    declared_from: declared[0] ?? null,
    declared_to: declared[declared.length - 1] ?? null,
    retrieved_on: f.retrieved_on,
    donations_leave_on: donationsLeaveOn(f), // null once npm run past-ballots emptied them
    donations_left_on: left,
    items: kept.ballot.items.map((i) => {
      const recommendations: Record<PartyRecommendation, number> = { yes: 0, no: 0, free: 0 };
      for (const r of Object.values(i.parties)) recommendations[r] += 1;
      const money = financingView(kept.financing, i.id);
      return {
        id: i.id,
        short: i.short,
        recommendations,
        federal_council: i.federal_council,
        budgets: money.state === "declared" ? { yes: money.sides[0].total, no: money.sides[1].total } : null,
        donations: money.state === "declared" ? { count: money.donations.count, total: money.donations.total } : { count: 0, total: 0 },
      };
    }),
  };
}
