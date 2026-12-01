/*
 * « Votations passées » (PRD-0001 US-32, Plan-0001-ballot-transition increment 11, artboard C): the kept ballots,
 * latest first, each item with its recommendations, budgets and donations as the site showed them before the vote;
 * a kept item opens « Comprendre », « Comparer » and « Suivre l'argent » as they stood, without « Décider ».
 * What the list says comes from past-ballots-model.ts; the steps are the ballot page's (ballot.ts, financing.ts).
 * The kept ballot and item are page state, never in the address (decision 7).
 */
import { $, escapeHtml as esc, host, swissDate } from "./dom.ts";
import { onRender } from "./app.ts";
import { compareHtml, drawMiniHemicycle, link, understandHtml } from "./ballot.ts";
import { dayLabel, KIND_LABEL } from "./ballot-model.ts";
import { financingHtml } from "./financing.ts";
import { amount, chf } from "./financing-model.ts";
import { pastBallotView, type PastBallotView, type PastItemView } from "./past-ballots-model.ts";
import { TOOL_IDS } from "./links.ts";
import { pastBallots, toolUrl } from "./referential.ts";
import { reportHtml } from "./report.ts";
import type { PastBallot } from "../types.ts";

const STEPS = ["Comprendre", "Comparer", "Suivre l'argent"];
let open = -1; // index of the kept ballot whose item is open, -1: the list
let item = 0;
let step = 0;
let partyIndex = -1;

/** « 29 novembre 2026 » */
function dateLabel(date: string): string {
  return dayLabel(date).replace(/^\S+ /, "");
}
/** « du 16.10 au 18.11.2026 », « du 18.11.2026 » */
function declaredRange(v: PastBallotView): string {
  if (!v.declared_from || !v.declared_to) return "";
  if (v.declared_from === v.declared_to) return "du " + swissDate(v.declared_to);
  const from = swissDate(v.declared_from);
  return "du " + (v.declared_from.slice(0, 4) === v.declared_to.slice(0, 4) ? from.slice(0, 5) : from) + " au " + swissDate(v.declared_to);
}
const plural = (n: number, one: string, many: string) => n + " " + (n > 1 ? many : one);

function recommendationsLine(i: PastItemView): string {
  const r = i.recommendations;
  const parts = [r.yes ? r.yes + " oui" : "", r.no ? r.no + " non" : "", r.free ? r.free + " liberté de vote" : ""].filter(Boolean);
  return "Mots d'ordre : " + (parts.length ? parts.join(", ") : "aucun relevé") + (i.federal_council ? " · Conseil fédéral : " + (i.federal_council === "yes" ? "oui" : "non") : "");
}
function moneyLines(i: PastItemView, v: PastBallotView): string {
  const budgets = i.budgets
    ? "Budgets : oui " + amount(i.budgets.yes) + " · non " + amount(i.budgets.no) + " CHF"
    : "Budgets : aucune déclaration du CDF relevée";
  const gifts = v.donations_left_on ? "" : i.donations.count ? plural(i.donations.count, "don", "dons") + ", " + chf(i.donations.total) : "aucun don de plus de 15 000 CHF";
  return '<span class="past-item__line">' + budgets + "</span>" + (gifts ? '<span class="past-item__line">' + gifts + "</span>" : "");
}

function ballotHtml(kept: PastBallot, index: number): string {
  const v = pastBallotView(kept);
  const gifts = v.donations_left_on
    ? "dons retirés le " + swissDate(v.donations_left_on)
    : plural(v.donation_count, "don", "dons") + " de plus de 15 000 CHF déclarés au CDF";
  const items = v.items
    .map((i, k) =>
      '<li><button type="button" class="past-item" data-past-ballot="' + index + '" data-past-item="' + k + '"><b>' + esc(i.short) + "</b>" +
      '<span class="past-item__line">' + recommendationsLine(i) + "</span>" + moneyLines(i, v) + '</button></li>')
    .join("");
  const stay = v.donations_left_on
    ? "Les dons ont quitté le site le " + swissDate(v.donations_left_on) + ", cinq ans après le premier don déclaré ; les budgets restent."
    : v.donations_leave_on
      ? "Les dons restent sur le site jusqu'au " + swissDate(v.donations_leave_on) + ", cinq ans après le premier don déclaré : le CDF les publie pendant cinq ans après les avoir reçus (OFipo art. 17)."
      : "";
  return (
    '<section class="past-ballot" aria-labelledby="t-past-' + v.date + '"><h2 id="t-past-' + v.date + '" class="past-ballot__title">' + dateLabel(v.date) + "</h2>" +
    '<p class="past-ballot__sub">' + plural(v.item_count, "objet fédéral", "objets fédéraux") + " · " + gifts + "</p>" +
    '<ul class="past-items">' + items + "</ul>" +
    '<p class="mini">Budgets et dons : Contrôle fédéral des finances, déclarations ' + declaredRange(v) + ", consultées le " + swissDate(v.retrieved_on) + ". " + stay + "</p>" +
    link(kept.ballot.page, "Page officielle du scrutin", host(kept.ballot.page)) + link(toolUrl(TOOL_IDS.swissvotes), "Swissvotes", "Résultats et historique des votations") +
    "</section>"
  );
}

function renderList(): void {
  const oldest = pastBallots[pastBallots.length - 1];
  $("past-ballots").innerHTML =
    '<h1 id="t-past" class="h-page">Votations passées</h1>' +
    "<p class=\"lede\">Ce que les partis recommandaient et qui finançait chaque camp, tel que le site l'affichait avant le vote.</p>" +
    (pastBallots.length ? pastBallots.map(ballotHtml).join("") : '<p class="mini">Aucune votation passée gardée pour l\'instant.</p>') +
    '<div class="past-removal"><h2 class="past-removal__title">Une personne nommée comme donatrice ?</h2><p>Un retrait s\'applique à toutes les votations du site, passées et à venir.</p>' +
    reportHtml("Financement : votations passées", "la votation, l'objet, le comité ou le donateur") + "</div>" +
    (oldest ? '<p class="mini">Le site couvre les votations fédérales depuis le ' + dateLabel(oldest.ballot.date) + ". Les plus anciennes sont sur Swissvotes.</p>" : "");
}

function renderItem(): void {
  const kept = pastBallots[open];
  const o = kept?.ballot.items[item];
  if (!kept || !o) return renderList();
  const n = kept.ballot.items.length;
  const tabs = STEPS.map((e, i) => '<button type="button" role="tab" class="step' + (i === step ? " is-on" : "") + '" data-past-step="' + i + '" aria-selected="' + (i === step) + '">' + e + "</button>").join("");
  const previous = kept.ballot.items[item - 1];
  const next = kept.ballot.items[item + 1];
  const body =
    step === 0 ? understandHtml(kept.ballot, o)
    : step === 1 ? compareHtml(o, kept.ballot.sources)
    : financingHtml(kept.financing, o.id, o.short + " (" + dateLabel(kept.ballot.date) + ")");
  $("past-ballots").innerHTML =
    '<button type="button" class="back-link" data-past-ballot="-1">← Votations passées</button>' +
    '<p class="kicker">' + dateLabel(kept.ballot.date) + " · Objet " + (item + 1) + " sur " + n + " · " + KIND_LABEL[o.kind] + "</p>" +
    '<h1 id="t-past" class="h-page">' + esc(o.title) + "</h1>" + (o.question ? '<p class="lede">' + esc(o.question) + "</p>" : "") +
    '<div role="tablist" class="steps" aria-label="Étapes">' + tabs + '</div><div class="step__body" data-past-body>' + body + "</div>" +
    '<nav class="item-nav" aria-label="Autres objets">' +
    (previous ? '<button type="button" data-past-ballot="' + open + '" data-past-item="' + (item - 1) + '">← ' + esc(previous.short) + "</button>" : "<span></span>") +
    (next ? '<button type="button" data-past-ballot="' + open + '" data-past-item="' + (item + 1) + '">' + esc(next.short) + " →</button>" : "<span></span>") + "</nav>";
  if (step === 1) drawMiniHemicycle($("past-ballots"), o, partyIndex, (i) => (partyIndex = i));
}

function render(): void {
  if (open < 0) renderList();
  else renderItem();
}

/** Wires the kept ballots' buttons and renders. */
export function start(): void {
  document.addEventListener("click", (e) => {
    const target = e.target as Element | null;
    const t = target && target.closest ? target.closest("[data-past-ballot],[data-past-step]") : null;
    if (!t) return;
    if (t.hasAttribute("data-past-ballot")) {
      open = +(t.getAttribute("data-past-ballot") as string);
      item = +(t.getAttribute("data-past-item") ?? "0");
      step = 0;
      partyIndex = -1;
      render();
      window.scrollTo(0, 0);
    } else {
      step = +(t.getAttribute("data-past-step") as string);
      render();
    }
  });
  onRender(render);
  render();
}
