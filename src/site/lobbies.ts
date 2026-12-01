/*
 * « Lobbies au Parlement fédéral » (PRD-0001 US-33; spec: issue #81): turns the view model of lobbies-model.ts into
 * HTML, as on the owner-approved mockup docs/product-specs/mockups/lobbies-page-v2.html. The figures and dates come
 * from the data through the model; this module only places them. Federal only: no territory to choose (app.ts).
 */
import { $, escapeHtml as esc } from "./dom.ts";
import { lobbiesView, type LobbiesView } from "./lobbies-model.ts";
import { lobbywatch, parliament } from "./referential.ts";

/** One count of the top row: the figure, what it counts, and its own source line. */
function count(c: { figure: string; label: string; source: string }): string {
  return (
    '<div class="lobby-count"><span class="lobby-count__figure">' + esc(c.figure) + '</span><span class="lobby-count__label">' + esc(c.label) +
    '</span><span class="lobby-count__source">' + esc(c.source) + "</span></div>"
  );
}

function pageHtml(v: LobbiesView): string {
  return (
    '<p class="kicker">Transparence › Lobbies</p><h1 id="t-lobbies" class="h-page">Lobbies au Parlement fédéral</h1>' +
    '<p class="lede">' + esc(v.intro) + "</p>" +
    '<div class="lobby-counts">' + count(v.declared) + count(v.recorded) + "</div>" +
    '<a class="fact-sheet__link lobby-members" href="#institutions"><span>Les liens de chaque élu<small>Qui gouverne et qui siège : touchez un parti, puis un nom</small></span>' +
    '<span aria-hidden="true">→</span></a>'
  );
}

export function start(): void {
  $("lobbies").innerHTML = pageHtml(lobbiesView({ parliament, lobbywatch }));
}
