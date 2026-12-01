/*
 * What the page « Lobbies au Parlement fédéral » shows (PRD-0001 US-33, US-34; spec: issue #81), from
 * data/parliament-current.json and data/lobbywatch.json. Mockup: docs/product-specs/mockups/lobbies-page-v2.html
 * (owner-approved 29.11.2026).
 *
 * The page is a list of sections, each a field of LobbiesView: the introduction and the two top counts, each with its
 * own source line (the Parliament's declared ties, Lobbywatch's recorded ties, never mixed). A later section (the
 * sectors, the access badges) adds its field here, and its data to LobbiesData.
 *
 * Pure functions, without DOM or data import, shared by the site and the tests.
 */
import type { Lobbywatch, Parliament } from "../types.ts";
import { amount } from "./financing-model.ts";
import { membersOf } from "./parliament.ts";
import { swissDate } from "./text.ts";

/** The data the page is drawn from. */
export interface LobbiesData {
  parliament: Parliament;
  lobbywatch: Lobbywatch;
}

/** The ties the members declared to the Parliament (the register shown per member by US-29), all members together. */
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

/** The ties Lobbywatch records for the members, declared to the Parliament or not. */
export interface RecordedCount {
  count: number;
  figure: string;
  label: string;
  /** The source and its export date. */
  source: string;
}

export interface LobbiesView {
  /** The line under the title, with the number of members. */
  intro: string;
  declared: DeclaredCount;
  recorded: RecordedCount;
}

/** French agreement: 0 and 1 take the singular. */
const plural = (n: number, one: string, many: string) => (n >= 2 ? many : one);

export function lobbiesView(data: LobbiesData): LobbiesView {
  // The persons file also holds the Federal Council and the Chancellery: only the councils' members count.
  const members = [...membersOf(data.parliament, "CN"), ...membersOf(data.parliament, "CE")];
  const ties = members.flatMap((p) => p.activeInterests ?? []);
  const count = ties.length;
  const paid = ties.filter((i) => i.isPaid).length;
  const recorded = data.lobbywatch.members.reduce((sum, m) => sum + m.ties, 0);
  return {
    intro:
      "Les " + amount(members.length) + " membres du Parlement ont des mandats dans des entreprises, des associations et des fondations. " +
      "Deux sources les comptent, chacune à sa façon.",
    declared: {
      count,
      paid,
      figure: amount(count),
      label: plural(count, "lien déclaré", "liens déclarés") + " au Parlement, dont " + amount(paid) + " " + plural(paid, "rémunéré", "rémunérés"),
      source: data.parliament.attribution.replace(/^Source : /, "") + ", consulté le " + swissDate(data.parliament.retrieved_on),
    },
    recorded: {
      count: recorded,
      figure: amount(recorded),
      label: plural(recorded, "lien recensé", "liens recensés") + " par Lobbywatch, " + plural(recorded, "déclaré", "déclarés") + " ou non",
      source: data.lobbywatch.attribution + ", export du " + swissDate(data.lobbywatch.retrieved_on),
    },
  };
}
