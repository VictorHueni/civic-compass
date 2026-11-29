/*
 * The panel « Liens d'intérêts déclarés » under a federal member of the US-19 list (PRD-0001 US-29): the ties the
 * member declared to the Parliament, with the Parliament's attribution and retrieval date on the same panel, then
 * « Aller plus loin » with Lobbywatch's own count and a link to the member's page there, credited.
 * What the panel says comes from interests-model.ts; this module only writes it.
 */
import { escapeHtml as esc, swissDate } from "./dom.ts";
import { interestsView, type InterestLine, type LobbywatchPart } from "./interests-model.ts";
import { STATE_SITE_IDS, TOOL_IDS } from "./links.ts";
import { lobbywatch, parliament, stateSiteUrl, toolUrl } from "./referential.ts";
import type { ParliamentPerson } from "../types.ts";

function tieLine(l: InterestLine): string {
  const authority = l.authority === null ? "" : " · " + esc(l.authority);
  return (
    '<li class="tie"><span class="tie__org">' + esc(l.organisation) + "</span>" +
    '<span class="tie__meta"><span>' + esc(l.role) + " · " + esc(l.legalForm) + authority + "</span>" +
    '<span class="tie__badge tie__badge--' + (l.badge === "rémunéré" ? "paid" : "unpaid") + '">' + l.badge + "</span></span></li>"
  );
}

function source(): string {
  return (
    '<p class="ties__note">Source : <a href="' + esc(stateSiteUrl(STATE_SITE_IDS.parliament)) + '" target="_blank" rel="noopener noreferrer">' +
    esc(parliament.attribution.replace(/^Source : /, "")) + "</a>, registre des intérêts, consulté le " + swissDate(parliament.retrieved_on) + ".</p>"
  );
}

function further(lw: LobbywatchPart | null): string {
  if (lw === null) return "";
  return (
    '<div class="ties__further"><h5>Aller plus loin</h5>' +
    "<p>Lobbywatch recense aussi les liens non déclarés et les associations : " + lw.ties + " " + (lw.ties >= 2 ? "liens" : "lien") + " pour ce membre.</p>" +
    '<a class="ties__btn" href="' + esc(toolUrl(TOOL_IDS.lobbywatch) + "/" + lw.id) + '" target="_blank" rel="noopener noreferrer">Voir sa page sur Lobbywatch</a>' +
    '<p class="ties__note">' + esc(lobbywatch.attribution) + ", association indépendante, données du " + swissDate(lobbywatch.retrieved_on) +
    ' sous licence <a href="' + esc(lobbywatch.license_url) + '" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</p></div>'
  );
}

/** The panel's HTML for one member; its heading is level 5, under the group's level 4. */
export function interestsPanel(person: ParliamentPerson): string {
  const v = interestsView(person, lobbywatch);
  const body =
    v.state === "declared"
      ? "<p>" + esc(v.summary) + '.</p><ul class="ties">' + v.lines.map(tieLine).join("") + "</ul>" +
        '<p class="ties__note">La loi oblige à dire si un mandat est rémunéré ou bénévole, pas à en donner le montant (LParl art. 11).</p>'
      : "<p>" + esc(v.summary) + ".</p>";
  return '<h5>Liens d\'intérêts déclarés</h5>' + body + source() + further(v.lobbywatch);
}
