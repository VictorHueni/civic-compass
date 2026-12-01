/*
 * What the ballot page derives from data/ballot.json, so that nothing on it is typed for one ballot
 * (Plan-0001-ballot-transition increment 05, artboard A1 of the owner-approved transition mockup).
 *
 * Pure functions, without DOM or data import, shared by the site and the tests.
 */
import type { Ballot, BallotItemKind, CampaignFinancing } from "../types.ts";

/** How the Federal Council's communiqué names an item's kind (decision 5). */
export const KIND_LABEL: Record<BallotItemKind, string> = { popular_initiative: "Initiative populaire", federal_decree: "Arrêté fédéral", law_amendment: "Modification de loi" };

const WEEKDAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « Dimanche 28 février 2027 » from "2027-02-28", the same in every time zone. */
export function dayLabel(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  const day = d.getUTCDate();
  return WEEKDAYS[d.getUTCDay()] + " " + (day === 1 ? "1er" : String(day)) + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}

export const NOT_YET_RECORDED = "pas encore relevé";

export interface StatusLine {
  label: string;
  status: "oui" | typeof NOT_YET_RECORDED;
}

/**
 * A1's box « Ce que le site affiche aujourd'hui »: « oui » only for what the site has recorded for every item
 * (principle 5, never claim what was not checked), except the CDF budgets, « oui » as soon as one item has
 * them, since the CDF may publish none for an item (decision 5).
 */
export function ballotStatus(ballot: Ballot, financing: CampaignFinancing): StatusLine[] {
  const line = (label: string, recorded: boolean): StatusLine => ({ label, status: recorded ? "oui" : NOT_YET_RECORDED });
  const items = ballot.items;
  return [
    line("Les objets et leurs titres officiels", items.length > 0),
    line("Les explications du Conseil fédéral", ballot.brochure !== null && items.every((i) => i.question !== null && i.yes !== null && i.no !== null)),
    line("Les mots d'ordre des partis", items.length > 0 && items.every((i) => Object.keys(i.parties).length > 0)),
    line("Les budgets de campagne (CDF)", financing.items.length > 0),
  ];
}
