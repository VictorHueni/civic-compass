/*
 * What the page « Lobbies au Parlement fédéral » shows (PRD-0001 US-33, US-34; spec: issue #81), from
 * data/parliament-current.json and data/lobbywatch.json. Mockup: docs/product-specs/mockups/lobbies-page-v2.html
 * (owner-approved 29.11.2026).
 *
 * Pure functions, without DOM or data import, shared by the site and the tests.
 */
import type { Lobbywatch, Parliament } from "../types.ts";
import { swissDate } from "./text.ts";

/** The data the page is drawn from. */
export interface LobbiesData {
  parliament: Parliament;
  lobbywatch: Lobbywatch;
}

/** The ties the members declared to the Parliament (US-29's register), counted over every member. */
export interface DeclaredCount {
  count: number;
  paid: number;
  /** The count, as shown in large. */
  figure: string;
  /** What the figure counts, with the paid count. */
  label: string;
  /** The source and its retrieval date. */
  source: string;
}

export interface LobbiesView {
  declared: DeclaredCount;
}

export function lobbiesView(data: LobbiesData): LobbiesView {
  const ties = data.parliament.persons.flatMap((p) => p.activeInterests ?? []);
  const count = ties.length;
  const paid = ties.filter((i) => i.isPaid).length;
  return {
    declared: {
      count,
      paid,
      figure: String(count),
      label: "liens déclarés au Parlement, dont " + paid + " rémunérés",
      source: data.parliament.attribution.replace(/^Source : /, "") + ", consulté le " + swissDate(data.parliament.retrieved_on),
    },
  };
}
