/*
 * What the page « Lobbies au Parlement fédéral » shows (PRD-0001 US-33, US-34; spec: issue #81), from
 * data/parliament-current.json and data/lobbywatch.json. Mockup: docs/product-specs/mockups/lobbies-page-v2.html
 * (owner-approved 29.11.2026).
 *
 * The page is a list of sections, each a field of LobbiesView: the introduction and the two top counts, each with its
 * own source line (the Parliament's declared ties, Lobbywatch's recorded ties, never mixed), then Lobbywatch's sectors
 * with their lines and credit, then the access badges counted by hand in each council's register (data/access-badges.json):
 * counts only, never a holder's name.
 *
 * Pure functions, without DOM or data import, shared by the site and the tests.
 */
import { COUNCILS, type AccessBadgeCount, type Council, type Lobbywatch, type Parliament } from "../types.ts";
import { amount } from "./financing-model.ts";
import { membersOf } from "./parliament.ts";
import { swissDate } from "./text.ts";

/** The data the page is drawn from. */
export interface LobbiesData {
  parliament: Parliament;
  lobbywatch: Lobbywatch;
  /** data/access-badges.json, kept by hand. */
  badges: AccessBadgeCount[];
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

/** One of Lobbywatch's sectors: a link to its page on Lobbywatch (the referential's entry plus `id`). */
export interface SectorRow {
  /** Lobbywatch's id of the sector. */
  id: number;
  name: string;
  /** « ties · paid », as shown on the right. */
  figures: string;
  /** The bar's length, in percent of the largest sector's ties. */
  bar: number;
}

/** « Les liens par secteur, selon Lobbywatch ». */
export interface SectorsView {
  /** From most ties to fewest, then by name. */
  rows: SectorRow[];
  /** How ties are counted, and how many have no sector (so the sectors do not add up to the top count). */
  counting: string;
  /** The note on « dont rémunérés »: pay is known for only n of the m ties, so the paid figure is a minimum. */
  payNote: string;
  /** Lobbywatch's credit under the section: its sectors and figures are Lobbywatch's, under CC BY-SA 4.0. */
  credit: LobbywatchCredit;
}

export interface LobbywatchCredit {
  name: string;
  /** Lobbywatch's page on its data exports. */
  url: string;
  /** The export date, DD.MM.YYYY. */
  date: string;
  /** The licence's short name. */
  license: string;
  licenseUrl: string;
}

/** The « représentants de milieux intéressés » holding a badge from a member of one council: a count, never a name. */
export interface BadgeCount {
  council: Council;
  count: number;
  figure: string;
  label: string;
  /** The register's date, DD.MM.YYYY. */
  date: string;
  /** The register's id in data/state-sites.json. */
  register: string;
}

/** « Qui entre au Palais fédéral ? ». */
export interface BadgesView {
  /** The Conseil national, then the Conseil des États. */
  counts: BadgeCount[];
  /** Who counted, in which registers and as of when: `lead`, then one link per register (its address read by id). */
  source: { lead: string; links: { text: string; register: string }[] };
}

export interface LobbiesView {
  /** The line under the title, with the number of members. */
  intro: string;
  declared: DeclaredCount;
  recorded: RecordedCount;
  sectors: SectorsView;
  badges: BadgesView;
}

const COUNCIL_NAMES: Record<Council, string> = { CN: "Conseil national", CE: "Conseil des États" };

function badgesView(badges: AccessBadgeCount[]): BadgesView {
  const counts = COUNCILS.flatMap((council) => badges.filter((b) => b.council === council)).map((b) => ({
    council: b.council,
    count: b.count,
    figure: amount(b.count),
    label: plural(b.count, "représentant", "représentants") + " de milieux intéressés, " + COUNCIL_NAMES[b.council],
    date: swissDate(b.register_on),
    register: b.register,
  }));
  const oneDate = counts.every((c) => c.date === counts[0]?.date);
  return {
    counts,
    source: {
      lead: "Comptés par nous dans le registre des accrédités " + (oneDate ? "du " + (counts[0]?.date ?? "") : "de chaque conseil"),
      links: counts.map((c) => ({ text: COUNCIL_NAMES[c.council] + (oneDate ? "" : ", état au " + c.date), register: c.register })),
    },
  };
}

/** French agreement: 0 and 1 take the singular. */
const plural = (n: number, one: string, many: string) => (n >= 2 ? many : one);

function sectorsView(lobbywatch: Lobbywatch): SectorsView {
  const largest = Math.max(0, ...lobbywatch.sectors.map((s) => s.ties));
  const rows = [...lobbywatch.sectors]
    .sort((a, b) => b.ties - a.ties || a.name.localeCompare(b.name, "fr"))
    .map((s) => ({ id: s.id, name: s.name, figures: amount(s.ties) + " · " + amount(s.paid), bar: largest === 0 ? 0 : Math.round((s.ties / largest) * 100) }));
  const { without_sector: without, pay_known: known, current_ties: all } = lobbywatch.summary;
  return {
    rows,
    counting:
      "Chaque lien est compté une fois, dans le secteur que Lobbywatch donne à l'organisation ; " +
      (without === 0 ? "tous les liens ont un secteur." : amount(without) + " " + plural(without, "lien n'a", "liens n'ont") + " pas de secteur."),
    payNote:
      "Rémunérés selon Lobbywatch : " +
      (known >= all
        ? "la rémunération est connue pour tous les liens."
        : "la rémunération n'est connue que pour " + amount(known) + " " + plural(known, "lien", "liens") + " sur " + amount(all) + ", le nombre réel est donc plus élevé."),
    credit: {
      name: lobbywatch.attribution,
      url: lobbywatch.source_page,
      date: swissDate(lobbywatch.retrieved_on),
      license: "CC BY-SA 4.0",
      licenseUrl: lobbywatch.license_url,
    },
  };
}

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
    sectors: sectorsView(data.lobbywatch),
    badges: badgesView(data.badges),
  };
}
