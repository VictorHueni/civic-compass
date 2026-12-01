/*
 * Ballot page: list of the items, then one page per item with four steps
 * (Comprendre, Comparer, Suivre l'argent, Décider). « Suivre l'argent » is written by financing.ts.
 * The steps « Comprendre » and « Comparer » take the ballot and the item as arguments: the « Votations passées »
 * page (past-ballots.ts) shows them for a kept ballot.
 */
import { $, escapeHtml as esc, host } from "./dom.ts";
import { cantonName, onRender, scope } from "./app.ts";
import { STATE_SITE_IDS, TOOL_IDS } from "./links.ts";
import { ballot, campaignFinancing, federal, pastBallots, stateSiteUrl, toolUrl } from "./referential.ts";
import { financingHtml } from "./financing.ts";
import { ballotStatus, dayLabel, KIND_LABEL, NOT_YET_RECORDED } from "./ballot-model.ts";
import type { Ballot, BallotItem, CantonBallot, PartyRecommendation, Source } from "../types.ts";

let item = -1; // -1: the list of items
let step = 0;
let partyIndex = -1;
const STEPS = ["Comprendre", "Comparer", "Suivre l'argent", "Décider"];
const LABEL: Record<PartyRecommendation, string> = { yes: "Oui", no: "Non", free: "Liberté de vote" };

function days(): number {
  const d = new Date(ballot.date + "T00:00:00");
  let n = new Date();
  n = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((d.getTime() - n.getTime()) / 86400000);
}
function cantonBallot(): CantonBallot {
  return ballot.cantons[scope().canton] || { items: [], url: stateSiteUrl(STATE_SITE_IDS.portal) };
}
/** « dimanche 28 février 2027 », for the middle of a sentence. */
function voteDay(): string {
  const d = dayLabel(ballot.date);
  return d.charAt(0).toLowerCase() + d.slice(1);
}
export function link(url: string, title: string, note?: string): string {
  return '<a class="fact-sheet__link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer"><span>' + esc(title) + "<small>" + esc(note || host(url)) + '</small></span><span aria-hidden="true">↗</span></a>';
}

/* ---------- 1. Next ballot + 2. item page + 3. steps ---------- */
function cantonalHtml(): string {
  const cant = cantonBallot();
  const sc = scope();
  if (sc.level !== "canton") return "";
  return '<p class="cantonal-note">' + (cant.items === null
    ? "<b>" + esc(cantonName(sc.canton)) + ' :</b> objets cantonaux pas encore relevés. <a href="' + esc(cant.url) + '" target="_blank" rel="noopener noreferrer">Votations du canton</a>'
    : cant.items.length
    ? "<b>" + esc(cantonName(sc.canton)) + " vote aussi sur :</b> " + cant.items.map(esc).join(" ; ") + ' <a href="' + esc(cant.url) + '" target="_blank" rel="noopener noreferrer">Détails</a>'
    : "<b>" + esc(cantonName(sc.canton)) + ' :</b> aucun objet cantonal retrouvé. <a href="' + esc(cant.url) + '" target="_blank" rel="noopener noreferrer">Vérifier sur le site du canton</a>') + "</p>";
}
/** A1's box, shown while the site has not recorded every step of every item. */
function statusHtml(): string {
  const lines = ballotStatus(ballot, campaignFinancing);
  if (lines.every((l) => l.status === "oui")) return "";
  return '<section class="ballot-status" aria-labelledby="t-status"><h2 id="t-status" class="ballot-status__title">Ce que le site affiche aujourd\'hui</h2><ul class="ballot-status__lines">' +
    lines.map((l) => "<li><span>" + l.label + "</span>" + (l.status === "oui" ? "<b>oui</b>" : '<span class="ballot-status__pending">' + l.status + "</span>") + "</li>").join("") +
    '</ul><p class="ballot-status__note">Le site complète chaque objet dès que la source publie.</p></section>';
}
/** The latest kept ballot's official page (decision 8, owner ruling of 2026-12-01: « page officielle », not « résultats », while it shows none). */
function lastBallotHtml(): string {
  const last = pastBallots[0];
  if (!last) return "";
  const day = dayLabel(last.ballot.date).replace(/^\S+ /, "");
  return '<div class="last-ballot">' + link(last.ballot.page, "Le scrutin du " + day, "Page officielle, " + host(last.ballot.page)) +
    '<p class="mini"><a href="#past-ballots">Revoir les votations passées</a> : mots d\'ordre et financement, tels que le site les affichait.</p></div>';
}
function renderBallot(): void {
  if (item < 0) return renderList();
  const o = ballot.items[item];
  if (!o) return;
  const n = ballot.items.length;
  const tabs = STEPS.map((e, i) => '<button type="button" role="tab" class="step' + (i === step ? " is-on" : "") + '" data-step="' + i + '" aria-selected="' + (i === step) + '">' + e + "</button>").join("");
  const previous = ballot.items[item - 1];
  const next = ballot.items[item + 1];
  $("ballot").innerHTML =
    '<button type="button" class="back-link" data-item="-1">← Les ' + n + " objets</button>" +
    '<p class="kicker">Objet ' + (item + 1) + " sur " + n + " · " + KIND_LABEL[o.kind] + "</p>" +
    '<h1 id="t-ballot" class="h-page">' + esc(o.title) + '</h1><p class="lede">' + esc(o.question ?? "La question posée et les arguments paraissent avec les explications du Conseil fédéral.") + "</p>" +
    '<div role="tablist" class="steps" aria-label="Étapes">' + tabs + '</div><div class="step__body" id="step-body"></div>' +
    '<nav class="item-nav" aria-label="Autres objets">' +
    (previous ? '<button type="button" data-item="' + (item - 1) + '">← ' + esc(previous.short) + "</button>" : "<span></span>") +
    (next ? '<button type="button" data-item="' + (item + 1) + '">' + esc(next.short) + " →</button>" : "<span></span>") + "</nav>";
  renderStep();
}
function renderList(): void {
  const j = days();
  const n = ballot.items.length;
  const countdown = j > 1 ? "dans " + j + " jours" : j === 1 ? "demain" : j === 0 ? "aujourd'hui" : "scrutin passé";
  const lis = ballot.items
    .map((x, i) => '<li><button type="button" class="ballot-item" data-item="' + i + '"><span class="ballot-item__number" aria-hidden="true">' + (i + 1) + '</span><span class="ballot-item__text"><small class="ballot-item__kind">' + KIND_LABEL[x.kind] + "</small><b>" + esc(x.short) + "</b><span>" + esc(x.question ?? x.title) + '</span></span><span class="ballot-item__arrow" aria-hidden="true">→</span></button></li>')
    .join("");
  $("ballot").innerHTML =
    '<p class="kicker">' + dayLabel(ballot.date) + " · " + countdown + "</p>" +
    '<h1 id="t-ballot" class="h-page">' + esc(ballot.label) + "</h1>" +
    '<p class="lede">' + n + " objets à trancher. Touchez un objet pour comprendre l'enjeu, comparer les positions et décider." + (ballot.voting_material ? " " + esc(ballot.voting_material) : "") + "</p>" + cantonalHtml() + statusHtml() +
    '<ol class="ballot-list">' + lis + "</ol>" + lastBallotHtml();
}
function renderStep(): void {
  const o = ballot.items[item];
  if (!o) return;
  const sc = scope();
  const cant = cantonBallot();
  let h: string;
  if (step === 0) {
    h = understandHtml(ballot, o);
  } else if (step === 1) {
    h = compareHtml(o, null);
  } else if (step === 2) {
    h = financingHtml(campaignFinancing, o.id, o.short);
  } else {
    h = '<ol class="decide-steps">' + (ballot.voting_material ? "<li>Vérifiez que vous avez reçu le matériel de vote (" + esc(ballot.voting_material.replace("Le matériel de vote est reçu", "reçu")) + ").</li>" : "") +
      "<li>Votez par correspondance, ou dans votre commune le " + voteDay() + ".</li><li>En cas de doute, contactez la chancellerie de votre commune ou de votre canton.</li></ol>" +
      link(cant.url, sc.level === "canton" ? "Votations du canton " + cantonName(sc.canton) : "Votations de votre canton", host(cant.url)) + link(stateSiteUrl(STATE_SITE_IDS.portal), "ch.ch", "Comment voter, droits politiques");
  }
  $("step-body").innerHTML = h;
  if (step === 1) drawMiniHemicycle($("step-body"), o, partyIndex, (i) => (partyIndex = i));
}

/** « Comprendre »: what a yes and a no change, the Federal Council's recommendation and the official sources. */
export function understandHtml(b: Ballot, o: BallotItem): string {
  const explained = o.yes !== null && o.no !== null;
  return (explained
    ? '<div class="outcomes"><div class="outcome outcome--yes"><h4>Si vous votez OUI</h4><p>' + esc(o.yes) + '</p></div><div class="outcome outcome--no"><h4>Si vous votez NON</h4><p>' + esc(o.no) + "</p></div></div>"
    : '<p class="mini">Le site affiche le titre officiel et le lien vers la source du Conseil fédéral ; la question et les arguments suivent avec ses explications.</p>') +
    (o.federal_council ? '<p class="recommendation">Conseil fédéral et Parlement : <b>' + (o.federal_council === "yes" ? "OUI" : "NON") + "</b></p>"
      : b.brochure ? '<p class="recommendation">Recommandation du Conseil fédéral : voir la brochure officielle.</p>'
      : '<p class="recommendation">Recommandation du Conseil fédéral : pas encore relevée.</p>') +
    (explained ? '<p class="mini">Résumé indicatif. La brochure officielle fait foi.</p>' : "") +
    link(o.url, "Page officielle de l'objet", "admin.ch") + (b.brochure ? link(b.brochure, "Brochure officielle (PDF)", "Explications du Conseil fédéral") : "") +
    link(toolUrl(TOOL_IDS.easyvote), "easyvote", "Expliqué simplement");
}

/** « Comparer »: the national parties' recommendations; `sources`, for a kept ballot, lists where they were read. */
export function compareHtml(o: BallotItem, sources: Source[] | null): string {
  return (Object.keys(o.parties).length
    ? '<p class="mini">Mots d\'ordre des partis nationaux. Seuls ceux retrouvés dans une source sont indiqués, les autres sont à confirmer sur le site du parti.</p>' +
      '<div class="hemicycle hemicycle--mini" data-mini-hemi></div><div class="mini-detail" data-mini-detail aria-live="polite"></div>'
    : '<p class="mini">Le site n\'a encore relevé aucun mot d\'ordre. Les partis le décident en général en assemblée des délégués, dans les semaines avant le vote.</p>' +
      '<ul class="ballot-status__lines party-pending">' + federal.parties.map((p) => "<li><span>" + esc(p.abbr) + '</span><span class="ballot-status__pending">' + NOT_YET_RECORDED + "</span></li>").join("") + "</ul>" +
      '<p class="mini">Un mot d\'ordre apparaît ici dès qu\'il est relevé, avec le lien vers la page du parti qui le publie.</p>') +
    (sources && sources.length
      ? '<details class="sources"><summary>Sources de ce scrutin (' + sources.length + ")</summary><ul>" +
        sources.map((x) => '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title) + "</a></li>").join("") + "</ul></details>"
      : "") +
    link(toolUrl(TOOL_IDS.smartvote), "smartvote", "Comparer avec vos propres opinions") + link(toolUrl(TOOL_IDS.smartmonitor), "smartmonitor", "Comment les élus ont réellement voté") + link(toolUrl(TOOL_IDS.swissvotes), "Swissvotes", "Mots d'ordre et historique des votations");
}
/** The half-circle of « Comparer », drawn in `root` once compareHtml is on the page; `selected` is the party shown. */
export function drawMiniHemicycle(root: ParentNode, o: BallotItem, selected: number, onSelect: (i: number) => void): void {
  const hemi = root.querySelector<HTMLElement>("[data-mini-hemi]");
  const d = root.querySelector<HTMLElement>("[data-mini-detail]");
  if (!hemi || !d) return;
  const list = federal.parties;
  const n = list.length;
  const w = 180 / n;
  const CX = 180, CY = 178, R = 172, r = 100;
  function point(rr: number, d: number): [number, number] {
    const a = (d * Math.PI) / 180;
    return [CX + rr * Math.cos(a), CY - rr * Math.sin(a)];
  }
  let s = '<svg viewBox="0 0 360 195" role="group" aria-label="Positions des partis sur cet objet">';
  list.forEach((p, i) => {
    const a0 = 180 - i * w - 1, a1 = 180 - (i + 1) * w + 1;
    const o0 = point(R, a0), o1 = point(R, a1), i1 = point(r, a1), i0 = point(r, a0);
    const pos = o.parties[p.abbr] || o.parties[p.short];
    const mid = 180 - (i + 0.5) * w, tp = point((R + r) / 2, mid), rot = mid > 90 ? 180 - mid : -mid;
    s += '<g class="mini-sector mini-sector--' + (pos || "unknown") + (i === selected ? " is-on" : "") + '" data-i="' + i + '" role="button" tabindex="0" aria-label="' + esc(p.name) + " : " + (pos ? LABEL[pos] : "à confirmer") + '">' +
      '<path d="M' + String(o0) + " A" + R + " " + R + " 0 0 1 " + String(o1) + " L" + String(i1) + " A" + r + " " + r + " 0 0 0 " + String(i0) + ' Z"/>' +
      '<text transform="translate(' + tp[0].toFixed(1) + " " + tp[1].toFixed(1) + ") rotate(" + rot.toFixed(1) + ')" text-anchor="middle" dominant-baseline="central">' + esc(p.short) + "</text></g>";
  });
  s += '</svg><ul class="legend-list"><li><i class="legend-key legend-key--yes"></i>Oui</li><li><i class="legend-key legend-key--no"></i>Non</li><li><i class="legend-key legend-key--free"></i>Liberté de vote</li><li><i class="legend-key legend-key--unknown"></i>À confirmer</li></ul>';
  hemi.innerHTML = s;
  hemi.querySelectorAll(".mini-sector").forEach((g) => {
    const f = () => {
      const i = +(g.getAttribute("data-i") as string);
      onSelect(i);
      drawMiniHemicycle(root, o, i, onSelect);
    };
    g.addEventListener("click", f);
    g.addEventListener("keydown", (e) => {
      const key = (e as KeyboardEvent).key;
      if (key === "Enter" || key === " ") {
        e.preventDefault();
        f();
      }
    });
  });
  const p = list[selected];
  if (!p) {
    d.innerHTML = "Touchez un parti pour voir sa position.";
  } else {
    const pos = o.parties[p.abbr];
    d.innerHTML = "<b>" + esc(p.name) + "</b> : " + (pos ? '<span class="stance stance--' + pos + '">' + LABEL[pos] + "</span>" : "à confirmer") +
      (p.url ? ' · <a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">site du parti ↗</a>' : "");
  }
}

/** Wires the item and step buttons, follows the territory changes and renders. */
export function start(): void {
  document.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    const t = target && target.closest ? target.closest("[data-item],[data-step]") : null;
    if (!t) return;
    if (t.hasAttribute("data-item")) {
      item = +(t.getAttribute("data-item") as string);
      partyIndex = -1;
      step = 0;
      renderBallot();
      if (item >= 0) window.scrollTo(0, 0);
    } else if (t.hasAttribute("data-step")) {
      step = +(t.getAttribute("data-step") as string);
      renderBallot();
    }
  });
  onRender(renderBallot);
  renderBallot();
}
