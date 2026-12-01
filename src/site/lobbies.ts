/*
 * « Lobbies au Parlement fédéral » (PRD-0001 US-33; spec: issue #81): turns the view model of lobbies-model.ts into
 * HTML, as on the owner-approved mockup docs/product-specs/mockups/lobbies-page-v2.html. The figures and dates come
 * from the data through the model; this module only places them. Federal only: no territory to choose (app.ts).
 */
import { federalHref } from "./app.ts";
import { $, escapeHtml as esc } from "./dom.ts";
import { lobbiesView, type BadgesView, type LobbiesView, type SectorsView } from "./lobbies-model.ts";
import { TOOL_IDS } from "./links.ts";
import { accessBadges, lobbywatch, parliament, stateSiteUrl, toolUrl } from "./referential.ts";

/** One count of the top row: the figure, what it counts, and its own source line. */
function countHtml(c: { figure: string; label: string; source: string }): string {
  return (
    '<div class="lobby-count"><span class="lobby-count__figure">' + esc(c.figure) + '</span><span class="lobby-count__label">' + esc(c.label) +
    '</span><span class="lobby-count__source">' + esc(c.source) + "</span></div>"
  );
}

const external = (href: string, text: string) => '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + "</a>";

/** « Les liens par secteur, selon Lobbywatch »: one link per sector to its page on Lobbywatch, then the notes and the credit. */
function sectorsHtml(s: SectorsView): string {
  const base = toolUrl(TOOL_IDS.lobbywatchSectors);
  const rows = s.rows
    .map(
      (r) =>
        '<li><a class="lobby-sector" href="' + esc(base + "/" + r.id) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="lobby-sector__line"><span>' + esc(r.name) + "</span><b>" + esc(r.figures) + "</b></span>" +
        '<span class="lobby-sector__track" aria-hidden="true"><span class="lobby-sector__bar" style="width:' + r.bar + '%"></span></span></a></li>',
    )
    .join("");
  const c = s.credit;
  return (
    '<section class="lobby-sectors" aria-labelledby="t-lobby-sectors"><h2 id="t-lobby-sectors" class="lobby-sectors__title">Les liens par secteur, selon Lobbywatch</h2>' +
    '<p class="lobby-sectors__lede">Touchez un secteur pour voir ses organisations sur Lobbywatch.</p>' +
    '<p class="lobby-sectors__head"><span>Secteur</span><span>liens · dont rémunérés¹</span></p>' +
    '<ul class="lobby-sectors__list">' + rows + "</ul>" +
    '<p class="lobby-sectors__note">' + esc(s.counting) + " ¹ " + esc(s.payNote) + "</p>" +
    '<p class="lobby-sectors__note">Source : ' + external(c.url, c.name) + ", association indépendante, export du " + esc(c.date) +
    ", sous licence " + external(c.licenseUrl, c.license) + ". Les secteurs et les chiffres de cette section sont ceux de Lobbywatch, sous la même licence.</p>" +
    "</section>"
  );
}

/** « Qui entre au Palais fédéral ? »: the badge rule, then the counts per council (never a name), each register linked by its id. */
function badgesHtml(b: BadgesView): string {
  const counts = b.counts
    .map((c) => '<div class="lobby-badge"><span class="lobby-badge__figure">' + esc(c.figure) + '</span><span class="lobby-badge__label">' + esc(c.label) + "</span></div>")
    .join("");
  const links = b.source.links.map((l) => external(stateSiteUrl(l.register), l.text)).join(", ");
  return (
    '<section class="lobby-badges" aria-labelledby="t-lobby-badges"><h2 id="t-lobby-badges" class="lobby-badges__title">Qui entre au Palais fédéral ?</h2>' +
    "<p>Chaque parlementaire peut donner un badge d'accès permanent à deux personnes. Il n'existe pas de registre des lobbyistes en Suisse.</p>" +
    '<div class="lobby-badges__counts">' + counts + "</div>" +
    '<p class="lobby-badges__note">Les autres badges vont aux collaborateurs personnels et aux invités. ' + esc(b.source.lead) + " (" + links + ").</p>" +
    "</section>"
  );
}

function pageHtml(v: LobbiesView): string {
  return (
    '<p class="kicker">Transparence › Lobbies</p><h1 id="t-lobbies" class="h-page">Lobbies au Parlement fédéral</h1>' +
    '<p class="lede">' + esc(v.intro) + "</p>" +
    '<div class="lobby-counts">' + countHtml(v.declared) + countHtml(v.recorded) + "</div>" +
    sectorsHtml(v.sectors) +
    '<a class="fact-sheet__link lobby-members" href="' + federalHref("institutions") + '"><span>Les liens de chaque élu<small>Qui gouverne et qui siège : touchez un parti, puis un nom</small></span>' +
    '<span aria-hidden="true">→</span></a>' +
    badgesHtml(v.badges)
  );
}

export function start(): void {
  $("lobbies").innerHTML = pageHtml(lobbiesView({ parliament, lobbywatch, badges: accessBadges }));
}
