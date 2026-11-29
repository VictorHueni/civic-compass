/*
 * What the panel « Liens d'intérêts déclarés » shows under a federal member (PRD-0001 US-29), from the member's
 * `activeInterests` in data/parliament-current.json and Lobbywatch's count in data/lobbywatch.json: a count line,
 * one line per tie sorted by organisation, then Lobbywatch's id and count for « Aller plus loin ».
 * Mockup: artboard 2 of the owner-approved canvas (Plan-0001-interests).
 *
 * The labels stay as the API gives them (« Président/e »), as its terms require; « Aucune indication » is the
 * API's way of naming no body, so it is left out of the role (decision 3). A seat held for an authority says so
 * (decision 2). The Parliament gives no register date: the panel shows the retrieval date only (decision 1).
 *
 * Pure functions, without DOM or data import, shared by the site and the tests.
 */
import type { Interest, Lobbywatch, ParliamentPerson } from "../types.ts";

/** The API's body name when the member did not say which body the function is held in. */
const NO_BODY = "Aucune indication";

export interface InterestLine {
  /** The organisation, as declared (« Fical SA »). */
  organisation: string;
  /** Function, then body when given: « Membre · Conseil d'administration », « Directeur/trice général/e ». */
  role: string;
  legalForm: string;
  badge: "rémunéré" | "bénévole";
  /** « au titre d'une autorité » for a seat held on behalf of a canton or a commune; null otherwise. */
  authority: string | null;
}

/** Lobbywatch's id (the last part of its member page) and its own count of the member's ties. */
export interface LobbywatchPart {
  id: number;
  ties: number;
}

export type InterestsView =
  | { state: "declared"; summary: string; count: number; paid: number; lines: InterestLine[]; lobbywatch: LobbywatchPart | null }
  | { state: "none"; summary: string; lobbywatch: LobbywatchPart | null };

/** French agreement: 0 and 1 take the singular. */
const plural = (n: number, one: string, many: string) => (n >= 2 ? many : one);

function line(i: Interest): InterestLine {
  return {
    organisation: i.designation,
    role: i.body.name === NO_BODY ? i.function.name : i.function.name + " · " + i.body.name,
    legalForm: i.legalForm.name,
    badge: i.isPaid ? "rémunéré" : "bénévole",
    authority: i.isAuthorityRepresentation ? "au titre d'une autorité" : null,
  };
}

/** The panel's content for one member; `lobbywatch` is the generated file's content. */
export function interestsView(person: ParliamentPerson, lobbywatch: Lobbywatch): InterestsView {
  const match = lobbywatch.members.find((m) => m.parliament_id === person.id);
  const lw = match === undefined ? null : { id: match.lobbywatch_id, ties: match.ties };
  const ties = person.activeInterests ?? [];
  if (ties.length === 0) return { state: "none", summary: "Aucun lien déclaré au Parlement", lobbywatch: lw };
  const count = ties.length;
  const paid = ties.filter((i) => i.isPaid).length;
  const summary =
    count + " " + plural(count, "lien déclaré", "liens déclarés") + " au Parlement, dont " + paid + " " + plural(paid, "rémunéré", "rémunérés");
  const lines = ties.map(line).sort((a, b) => a.organisation.localeCompare(b.organisation, "fr"));
  return { state: "declared", summary, count, paid, lines, lobbywatch: lw };
}
