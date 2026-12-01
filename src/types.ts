/*
 * Types of the referential in data/*.json, shared by the site (src/site) and the tool (tools/cli.ts).
 *
 * Each interface has a schema next to it. The type `Schema<T>` forces the schema to list every key of
 * the interface, with `optional: true` exactly on the optional keys, so `tsc` fails as soon as the two
 * drift apart. `npm run check` validates data/*.json against these schemas.
 */

/* ---------- Schema description ---------- */

type Flags = { readonly optional?: true; readonly nullable?: true };
export type Rule = Flags &
  (
    | { readonly kind: "string" }
    | { readonly kind: "integer" }
    | { readonly kind: "number" } // any finite number, decimals allowed
    | { readonly kind: "boolean" } // true or false
    | { readonly kind: "date" } // AAAA-MM-JJ
    | { readonly kind: "url" } // http:// or https://
    | { readonly kind: "enum"; readonly values: readonly string[] }
    | { readonly kind: "list"; readonly item: Rule }
    | { readonly kind: "object"; readonly schema: AnySchema }
    | { readonly kind: "record"; readonly value: Rule } // free keys, every value follows `value`
    // An object whose field `key` picks its schema among `schemas` (a tagged union); `key` is listed in none of them.
    | { readonly kind: "variant"; readonly key: string; readonly schemas: { readonly [tag: string]: AnySchema } }
  );
export type AnySchema = { readonly [key: string]: Rule };

type IsOptional<T, K extends keyof T> = {} extends Pick<T, K> ? true : false;
type IsNullable<V> = null extends V ? true : false;
type RuleFor<T, K extends keyof T> = Rule &
  (IsOptional<T, K> extends true ? { readonly optional: true } : { readonly optional?: never }) &
  (IsNullable<T[K]> extends true ? { readonly nullable: true } : { readonly nullable?: never });

/** One rule per key of T, no more, no less. */
export type Schema<T> = { readonly [K in keyof T]-?: RuleFor<T, K> };

/* ---------- Links (parties, state sites, tools) ---------- */

export const LINK_STATUSES = ["verified", "to_confirm", "not_found"] as const;
/** verified: checked by hand; to_confirm: plausible, not proven; not_found: no site found, url is null. */
export type LinkStatus = (typeof LINK_STATUSES)[number];

/** An address no longer used, kept for the record. Never tested by `npm run links`. */
export interface PreviousUrl {
  url: string;
  seen_on: string;
  note: string;
}
export const PREVIOUS_URL_SCHEMA: Schema<PreviousUrl> = {
  url: { kind: "url" },
  seen_on: { kind: "date" },
  note: { kind: "string" },
};

/** Fields shared by every entry that points to a web site. `url` is null if and only if status is not_found. */
export interface LinkEntry {
  id: string;
  name: string;
  description: string;
  url: string | null;
  status: LinkStatus;
  checked_on: string;
  evidence: string;
  previous_urls: PreviousUrl[];
}
const LINK_ENTRY_SCHEMA: Schema<LinkEntry> = {
  id: { kind: "string" },
  name: { kind: "string" },
  description: { kind: "string" },
  url: { kind: "url", nullable: true },
  status: { kind: "enum", values: LINK_STATUSES },
  checked_on: { kind: "date" },
  evidence: { kind: "string" },
  previous_urls: { kind: "list", item: { kind: "object", schema: PREVIOUS_URL_SCHEMA } },
};

/* ---------- Territories ---------- */

/** "CH" for the Confederation, else a canton code. */
export interface Territory {
  code: string;
  name: string;
  /** The canton's own name for its parliament ("Grand Conseil", "Parlement" in the Jura); required for a covered canton. */
  parliament?: string;
  note?: string;
}
export const TERRITORY_SCHEMA: Schema<Territory> = {
  code: { kind: "string" },
  name: { kind: "string" },
  parliament: { kind: "string", optional: true },
  note: { kind: "string", optional: true },
};

/* ---------- Parties ---------- */

/**
 * A fact about a party. The site shows it only once it has a source (PRD-0001 goal 2:
 * no fact without a source); until then it is kept here with source and checked_on null.
 */
export interface SourcedFact {
  value: number;
  source: string | null;
  checked_on: string | null;
}
export const SOURCED_FACT_SCHEMA: Schema<SourcedFact> = {
  value: { kind: "integer" },
  source: { kind: "url", nullable: true },
  checked_on: { kind: "date", nullable: true },
};

/**
 * Left-right score of a party from a published survey. An aid for the maintainers to order
 * the parties (the order shown stays indicative and editorial): never shown on the site.
 * A cantonal section inherits the score of its national party: `inherited_from` names that
 * party's id and the value, dataset and source are copied from it.
 */
export interface LeftRight {
  value: number;
  /** E.g. "0 = extrême gauche, 10 = extrême droite". */
  scale: string;
  /** E.g. "CHES 2024, variable lrgen". */
  dataset: string;
  source: string;
  checked_on: string;
  inherited_from?: string;
}
export const LEFT_RIGHT_SCHEMA: Schema<LeftRight> = {
  value: { kind: "number" },
  scale: { kind: "string" },
  dataset: { kind: "string" },
  source: { kind: "url" },
  checked_on: { kind: "date" },
  inherited_from: { kind: "string", optional: true },
};

/**
 * Who leads a party, kept by hand from the party's own site (Research-0002 Q6: no aggregated source).
 * Several names for a co-presidency. Absent when the party's site names nobody: the card then shows nothing.
 */
export interface Presidency {
  names: string[];
  /** The party's page that names them. */
  source: string;
  /** The words of that page that name them. */
  evidence: string;
  checked_on: string;
}
export const PRESIDENCY_SCHEMA: Schema<Presidency> = {
  names: { kind: "list", item: { kind: "string" } },
  source: { kind: "url" },
  evidence: { kind: "string" },
  checked_on: { kind: "date" },
};

export interface PartyFacts {
  founded?: SourcedFact;
  presidency?: Presidency;
}
export const PARTY_FACTS_SCHEMA: Schema<PartyFacts> = {
  founded: { kind: "object", schema: SOURCED_FACT_SCHEMA, optional: true },
  presidency: { kind: "object", schema: PRESIDENCY_SCHEMA, optional: true },
};

export interface Party extends LinkEntry {
  territory: string;
  abbr: string;
  short: string;
  position: string;
  facts?: PartyFacts;
  left_right?: LeftRight;
}
export const PARTY_SCHEMA: Schema<Party> = {
  ...LINK_ENTRY_SCHEMA,
  territory: { kind: "string" },
  abbr: { kind: "string" },
  short: { kind: "string" },
  position: { kind: "string" },
  facts: { kind: "object", schema: PARTY_FACTS_SCHEMA, optional: true },
  left_right: { kind: "object", schema: LEFT_RIGHT_SCHEMA, optional: true },
};

/* ---------- State sites and tools ---------- */

export interface StateSite extends LinkEntry {
  territory: string;
}
export const STATE_SITE_SCHEMA: Schema<StateSite> = {
  ...LINK_ENTRY_SCHEMA,
  territory: { kind: "string" },
};

/** Decision aids, valid for every territory. */
export type Tool = LinkEntry;
export const TOOL_SCHEMA: Schema<Tool> = LINK_ENTRY_SCHEMA;

/* ---------- Access badges ---------- */

/** The two chambers of the federal Parliament, by the Parliament's abbreviation. */
export const COUNCILS = ["CN", "CE"] as const;
export type Council = (typeof COUNCILS)[number];

/**
 * The « représentants de milieux intéressés » holding a permanent badge from a member of one council, counted by hand in
 * that council's register of accredited persons (PRD-0001 US-33, US-34). A count only: never a holder's name.
 */
export interface AccessBadgeCount {
  council: Council;
  count: number;
  /** The date the register states (« Stand / état / stato »). */
  register_on: string;
  /** How the count was made, and in which document. */
  evidence: string;
  /** The id of that council's register in data/state-sites.json. */
  register: string;
}
export const ACCESS_BADGE_COUNT_SCHEMA: Schema<AccessBadgeCount> = {
  council: { kind: "enum", values: COUNCILS },
  count: { kind: "integer" },
  register_on: { kind: "date" },
  evidence: { kind: "string" },
  register: { kind: "string" },
};

/* ---------- Ballot ---------- */

export const RECOMMENDATIONS = ["yes", "no"] as const;
export type Recommendation = (typeof RECOMMENDATIONS)[number];
/** A party may also leave the vote free ("liberté de vote"), when its own source says so. */
export const PARTY_RECOMMENDATIONS = ["yes", "no", "free"] as const;
export type PartyRecommendation = (typeof PARTY_RECOMMENDATIONS)[number];
/** The kind of a federal item, as the Federal Council's communiqué names it: « Initiative populaire », « Arrêté fédéral », « Modification de loi ». */
export const BALLOT_ITEM_KINDS = ["popular_initiative", "federal_decree", "law_amendment"] as const;
export type BallotItemKind = (typeof BALLOT_ITEM_KINDS)[number];

export interface BallotItem {
  id: string;
  short: string;
  title: string;
  kind: BallotItemKind;
  /** The question, and what a yes and a no change, from the Federal Council's explanations; null while not yet recorded. */
  question: string | null;
  yes: string | null;
  no: string | null;
  /** Recommendation of the Federal Council and Parliament, null when not stated. */
  federal_council: Recommendation | null;
  url: string;
  /** Party recommendations, keyed by the `abbr` of a CH party. Only sourced ones. */
  parties: Record<string, PartyRecommendation>;
  /** Id of the item on the Federal Audit Office's political financing portal; null when it publishes none. */
  financing_id: number | null;
}
export const BALLOT_ITEM_SCHEMA: Schema<BallotItem> = {
  id: { kind: "string" },
  short: { kind: "string" },
  title: { kind: "string" },
  kind: { kind: "enum", values: BALLOT_ITEM_KINDS },
  question: { kind: "string", nullable: true },
  yes: { kind: "string", nullable: true },
  no: { kind: "string", nullable: true },
  federal_council: { kind: "enum", values: RECOMMENDATIONS, nullable: true },
  url: { kind: "url" },
  parties: { kind: "record", value: { kind: "enum", values: PARTY_RECOMMENDATIONS } },
  financing_id: { kind: "integer", nullable: true },
};

export interface CantonBallot {
  /** Titles of the cantonal items voted the same day: [] when none was found, null while not yet recorded. */
  items: string[] | null;
  url: string;
}
export const CANTON_BALLOT_SCHEMA: Schema<CantonBallot> = {
  items: { kind: "list", nullable: true, item: { kind: "string" } },
  url: { kind: "url" },
};

export interface Source {
  title: string;
  url: string;
}
export const SOURCE_SCHEMA: Schema<Source> = {
  title: { kind: "string" },
  url: { kind: "url" },
};

export interface Ballot {
  date: string;
  label: string;
  /** When the voting material arrives, and the Federal Council's explanations (PDF); null while not yet published. */
  voting_material: string | null;
  page: string;
  brochure: string | null;
  items: BallotItem[];
  /** Keyed by canton code. */
  cantons: Record<string, CantonBallot>;
  sources: Source[];
}
export const BALLOT_SCHEMA: Schema<Ballot> = {
  date: { kind: "date" },
  label: { kind: "string" },
  voting_material: { kind: "string", nullable: true },
  page: { kind: "url" },
  brochure: { kind: "url", nullable: true },
  items: { kind: "list", item: { kind: "object", schema: BALLOT_ITEM_SCHEMA } },
  cantons: { kind: "record", value: { kind: "object", schema: CANTON_BALLOT_SCHEMA } },
  sources: { kind: "list", item: { kind: "object", schema: SOURCE_SCHEMA } },
};

/* ---------- Parliament (generated by `npm run parliament`, never edited by hand) ---------- */

/**
 * Current composition of the federal chambers and the Federal Council, from the Parliament's API
 * (ws.parl.ch). The terms of use require the data to stay unchanged: `persons` holds the API's
 * answer as it came (only the fields asked for with `include`), and the mapping to the site's
 * parties is kept apart in `party_mapping` (Research-0002, owner ruling 3).
 */
export interface Parliament {
  /** The request sent, without the API key (it goes in a header). Not a link: the API refuses calls without a key. */
  request: string;
  /** The public description of the API. */
  api_docs: string;
  /** The page that publishes the terms of use. */
  terms_page: string;
  /** Shown next to every figure, required by the terms of use. */
  attribution: string;
  license: string;
  /** Download date, shown next to every figure. */
  retrieved_on: string;
  /** Every active person (members of both chambers, the Federal Council and the Federal Chancellery), sorted by id. */
  persons: ParliamentPerson[];
  /** API party short name -> `abbr` of a CH party in parties.json. Labels absent here have no CH party on the site (MCG, Lega, UDF, "-"). */
  party_mapping: Record<string, string>;
}
/** A person as the API returns it (field names of the API, in camelCase). */
export interface ParliamentPerson {
  id: number;
  firstName: string;
  lastName: string;
  /** null for the Federal Council and the Federal Chancellery. */
  council: { abbreviation: string } | null;
  /** null when the API records no party; "-" is the API's label for members without a party. */
  party: { shortName: string } | null;
  canton: { abbreviation: string } | null;
  activeFederalCouncilMandates: FederalCouncilMandate[];
  /** The ties the person has declared (LParl art. 11), as the API returns them; null for some persons outside the councils. */
  activeInterests: Interest[] | null;
}
/**
 * One declared interest tie (the API's InterestV1), limited to the fields shown (no dates, PRD-0001 US-30).
 * The labels are the API's French ones, kept unchanged as the terms of use require.
 */
export interface Interest {
  /** The organisation, with its seat when the member gives it ("Union syndicale suisse, Berne"). */
  designation: string;
  legalForm: { name: string };
  function: { name: string };
  /** The body the function is held in; "Aucune indication" when the member did not say. */
  body: { name: string };
  isPaid: boolean;
  /** The member holds the seat on behalf of an authority (a canton, a commune). */
  isAuthorityRepresentation: boolean;
}
export interface FederalCouncilMandate {
  department: { abbreviation: string; name: string };
  /** `key` identifies the function (see PARLIAMENT_FUNCTIONS); `name` is its French label. */
  function: { key: string; name: string };
}
/** Function keys of the API (master data category 160), seen on 2026-11-17. */
export const PARLIAMENT_FUNCTIONS = {
  president: "1601000",
  vicePresident: "1601002",
  federalCouncillor: "1601001",
  deputy: "1601003", // "Suppléant/e": stands in for another department, not the member's own
  chancellor: "1601004",
  viceChancellor: "1601005",
} as const;
const FEDERAL_COUNCIL_MANDATE_SCHEMA: Schema<FederalCouncilMandate> = {
  department: { kind: "object", schema: { abbreviation: { kind: "string" }, name: { kind: "string" } } },
  function: { kind: "object", schema: { key: { kind: "string" }, name: { kind: "string" } } },
};
const NAMED: Schema<{ name: string }> = { name: { kind: "string" } };
const INTEREST_SCHEMA: Schema<Interest> = {
  designation: { kind: "string" },
  legalForm: { kind: "object", schema: NAMED },
  function: { kind: "object", schema: NAMED },
  body: { kind: "object", schema: NAMED },
  isPaid: { kind: "boolean" },
  isAuthorityRepresentation: { kind: "boolean" },
};
const PARLIAMENT_PERSON_SCHEMA: Schema<ParliamentPerson> = {
  id: { kind: "integer" },
  firstName: { kind: "string" },
  lastName: { kind: "string" },
  council: { kind: "object", nullable: true, schema: { abbreviation: { kind: "string" } } },
  party: { kind: "object", nullable: true, schema: { shortName: { kind: "string" } } },
  canton: { kind: "object", nullable: true, schema: { abbreviation: { kind: "string" } } },
  activeFederalCouncilMandates: { kind: "list", item: { kind: "object", schema: FEDERAL_COUNCIL_MANDATE_SCHEMA } },
  activeInterests: { kind: "list", nullable: true, item: { kind: "object", schema: INTEREST_SCHEMA } },
};
export const PARLIAMENT_SCHEMA: Schema<Parliament> = {
  request: { kind: "string" },
  api_docs: { kind: "url" },
  terms_page: { kind: "url" },
  attribution: { kind: "string" },
  license: { kind: "string" },
  retrieved_on: { kind: "date" },
  persons: { kind: "list", item: { kind: "object", schema: PARLIAMENT_PERSON_SCHEMA } },
  party_mapping: { kind: "record", value: { kind: "string" } },
};

/* ---------- Lobbywatch (generated by `npm run lobbywatch`, never edited by hand) ---------- */

/**
 * Lobbywatch's id and its own count of current ties for each member of the councils, from its weekly flat JSON export,
 * matched on `parlament_biografie_id` (the Parliament API's person id). Only these three numbers are kept: no name,
 * no tie (Research-0004 §Q1, PRD-0001 US-30). Shown as Lobbywatch's, under CC BY-SA 4.0.
 */
export interface Lobbywatch {
  /** The page that describes the exports. */
  source_page: string;
  /** The export downloaded (maintainer-only, like the other `request` fields). */
  request: string;
  /** Shown next to Lobbywatch's count. */
  attribution: string;
  license: string;
  license_url: string;
  /** Download date. */
  retrieved_on: string;
  /** One row per member of the councils found in the export, sorted by `parliament_id`. */
  members: LobbywatchMember[];
  /** Lobbywatch's sectors (« branches »), sorted by id, each with the current ties of these members in it. */
  sectors: LobbywatchSector[];
  /** The same ties in all: the sectors' ties plus the ties without a sector make the current ties. */
  summary: LobbywatchSummary;
}
export interface LobbywatchSummary {
  /** Current ties of the members, the same as the sum of the members' counts. */
  current_ties: number;
  /** Current ties whose organisation has no interest group, or whose group has no sector: in no sector. */
  without_sector: number;
  /** Current ties with at least one year of pay known to Lobbywatch, zero included. */
  pay_known: number;
}
const LOBBYWATCH_SUMMARY_SCHEMA: Schema<LobbywatchSummary> = {
  current_ties: { kind: "integer" },
  without_sector: { kind: "integer" },
  pay_known: { kind: "integer" },
};
/**
 * A tie's sector is its organisation's main interest group's sector; each tie counts in one sector at most.
 * daten.lobbywatch.ch/fr/branche/<id> is the sector's page.
 */
export interface LobbywatchSector {
  /** Lobbywatch's id of the sector. */
  id: number;
  /** Lobbywatch's French name. */
  name: string;
  /** Current ties of the members in this sector. */
  ties: number;
  /** Those whose pay in their latest year known to Lobbywatch is above zero: a minimum, the pay of many ties is unknown. */
  paid: number;
}
const LOBBYWATCH_SECTOR_SCHEMA: Schema<LobbywatchSector> = {
  id: { kind: "integer" },
  name: { kind: "string" },
  ties: { kind: "integer" },
  paid: { kind: "integer" },
};
export interface LobbywatchMember {
  /** The person's id in the Parliament's API (data/parliament-current.json), Lobbywatch's `parlament_biografie_id`. */
  parliament_id: number;
  /** Lobbywatch's own id, the last part of daten.lobbywatch.ch/fr/parlamentarier/<id>. */
  lobbywatch_id: number;
  /** Lobbywatch's count of the member's current ties, declared to the Parliament or not. */
  ties: number;
}
const LOBBYWATCH_MEMBER_SCHEMA: Schema<LobbywatchMember> = {
  parliament_id: { kind: "integer" },
  lobbywatch_id: { kind: "integer" },
  ties: { kind: "integer" },
};
export const LOBBYWATCH_SCHEMA: Schema<Lobbywatch> = {
  source_page: { kind: "url" },
  request: { kind: "url" },
  attribution: { kind: "string" },
  license: { kind: "string" },
  license_url: { kind: "url" },
  retrieved_on: { kind: "date" },
  members: { kind: "list", item: { kind: "object", schema: LOBBYWATCH_MEMBER_SCHEMA } },
  sectors: { kind: "list", item: { kind: "object", schema: LOBBYWATCH_SECTOR_SCHEMA } },
  summary: { kind: "object", schema: LOBBYWATCH_SUMMARY_SCHEMA },
};

/* ---------- Cantonal parliaments (generated by `npm run cantonal-parliaments`) ---------- */

/**
 * Seats per party at the latest election of each covered canton's parliament, from the OFS table
 * je-f-17.02.05.01.03 (Research-0002 Q4, owner rulings 1, 5 and 6). Election-day results: later changes
 * of group are not counted. The OFS gives the election year only, not its date.
 */
export interface CantonalParliaments {
  /** The OFS DAM API search that finds the current version of the table. */
  request: string;
  /** The xlsx downloaded. */
  asset_url: string;
  /** The table's title and number, as written in its first row. */
  title: string;
  table: string;
  sheet: string;
  /** Shown next to every figure. */
  attribution: string;
  license: string;
  retrieved_on: string;
  /** Column labels of the table, unchanged (footnote marks and spaces included), from the election year to the total. */
  columns: string[];
  /** The row of each covered canton, unchanged. */
  rows: CantonalParliamentRow[];
  /** The notes under the table, unchanged, one per line (scope, footnotes, the parties counted as "Autres", last change). */
  notes: string[];
  /** Kept apart from the OFS data: per canton code, column label without its footnote mark -> id of a party of that canton in parties.json. */
  party_mapping: Record<string, Record<string, string>>;
}
/** A row of the table: its label and, per column label, the cell's text ("22", "*" for no list, absent when empty). */
export interface CantonalParliamentRow {
  label: string;
  cells: Record<string, string>;
}
const CANTONAL_PARLIAMENT_ROW_SCHEMA: Schema<CantonalParliamentRow> = {
  label: { kind: "string" },
  cells: { kind: "record", value: { kind: "string" } },
};
export const CANTONAL_PARLIAMENTS_SCHEMA: Schema<CantonalParliaments> = {
  request: { kind: "string" },
  asset_url: { kind: "url" },
  title: { kind: "string" },
  table: { kind: "string" },
  sheet: { kind: "string" },
  attribution: { kind: "string" },
  license: { kind: "string" },
  retrieved_on: { kind: "date" },
  columns: { kind: "list", item: { kind: "string" } },
  rows: { kind: "list", item: { kind: "object", schema: CANTONAL_PARLIAMENT_ROW_SCHEMA } },
  notes: { kind: "list", item: { kind: "string" } },
  party_mapping: { kind: "record", value: { kind: "record", value: { kind: "string" } } },
};

/* ---------- Cantonal governments (kept by hand) ---------- */

/**
 * The government of a covered canton (PRD-0001 US-14 and US-18, owner rulings 6 to 8 of Research-0002).
 * Kept by hand: every member carries the page that shows the function and the one that names the party,
 * with the date they were checked. A canton without an entry shows no government section (Fribourg until
 * its new Conseil d'État is published).
 */
export interface CantonalGovernment {
  canton: string;
  /** The body's name in the canton: "Conseil d'État", "Gouvernement". */
  body: string;
  members: GovernmentMember[];
}
/** A member: name, party, department and function only (ruling 7). */
export interface GovernmentMember {
  name: string;
  /** id of a party of the canton in parties.json. */
  party: string;
  /** The department, as the official page names it. */
  department: string;
  /** The presidency or vice-presidency as the official page writes it ("Présidente du Conseil d'Etat"), else null. */
  role: string | null;
  /** The official page that shows the member, the department and the role. */
  source: string;
  /** The page that names the member's party (official page, election result or Parliament record). */
  party_source: string;
  checked_on: string;
}
const GOVERNMENT_MEMBER_SCHEMA: Schema<GovernmentMember> = {
  name: { kind: "string" },
  party: { kind: "string" },
  department: { kind: "string" },
  role: { kind: "string", nullable: true },
  source: { kind: "url" },
  party_source: { kind: "url" },
  checked_on: { kind: "date" },
};
export const CANTONAL_GOVERNMENT_SCHEMA: Schema<CantonalGovernment> = {
  canton: { kind: "string" },
  body: { kind: "string" },
  members: { kind: "list", item: { kind: "object", schema: GOVERNMENT_MEMBER_SCHEMA } },
};

/* ---------- Media ownership (PRD-0001 US-20 to US-25, Research-0003) ---------- */

/**
 * Kept by hand in data/media.json: Medienmonitor Schweiz is read in the browser, never downloaded or scraped.
 * Every fact carries the page it was read on and the date it was checked. Shapes and rules: the slice design
 * sheet docs/plans/active/transparency-media/ (database and API tabs); the rules across entries are in tools/media.ts.
 */
export const MEDIA_GENRES = ["press", "radio", "television", "online"] as const;
export type MediaGenre = (typeof MEDIA_GENRES)[number];

/** person, family, public body, association or foundation. */
export const HOLDER_KINDS = ["person", "family", "public", "association"] as const;
export type HolderKind = (typeof HOLDER_KINDS)[number];

/** The only reason a name is removed: the person asked for it (US-24). */
export const REMOVAL_REASONS = ["person_request"] as const;

/** A newspaper, radio, TV channel or news site. */
export interface Medium {
  id: string;
  name: string;
  genre: MediaGenre;
  /** Codes of the cantons it covers, from territories.json. */
  regions: string[];
  /** id of the publishing company, or of the association or foundation that publishes it (a holder). */
  publisher: string;
  /** The medium's own page (imprint) that names the publisher. */
  publisher_source: string;
  source: string;
  checked_on: string;
  note?: string;
}
const MEDIUM_SCHEMA: Schema<Medium> = {
  id: { kind: "string" },
  name: { kind: "string" },
  genre: { kind: "enum", values: MEDIA_GENRES },
  regions: { kind: "list", item: { kind: "string" } },
  publisher: { kind: "string" },
  publisher_source: { kind: "url" },
  source: { kind: "url" },
  checked_on: { kind: "date" },
  note: { kind: "string", optional: true },
};

/** A company as the commercial register names it. */
export interface Company {
  id: string;
  name: string;
  /** SA, Sàrl, AG... as the register writes it. */
  legal_form: string;
  /** null when the register does not know the company that the Medienmonitor names (owner, 2026-11-18). */
  seat: string | null;
  /** CHE-123.456.789 when known. */
  uid: string | null;
  source: string;
  checked_on: string;
  note?: string;
}
const COMPANY_SCHEMA: Schema<Company> = {
  id: { kind: "string" },
  name: { kind: "string" },
  legal_form: { kind: "string" },
  seat: { kind: "string", nullable: true },
  uid: { kind: "string", nullable: true },
  source: { kind: "url" },
  checked_on: { kind: "date" },
  note: { kind: "string", optional: true },
};

/** A removal asked by the person (US-24): the name is not kept, only its fingerprint (PRD-0001 §8, 2026-11-18). */
export interface Removal {
  /** SHA-256, in hexadecimal, of the name in lower case, without accents, spaces collapsed (tools/media.ts). */
  fingerprint: string;
  date: string;
  reason: (typeof REMOVAL_REASONS)[number];
}
export const REMOVAL_SCHEMA: Schema<Removal> = {
  fingerprint: { kind: "string" },
  date: { kind: "date" },
  reason: { kind: "enum", values: REMOVAL_REASONS },
};

/**
 * A holder that is not a company. A person is stored with name only, as the source publishes it:
 * no photo, age, address or contact (US-24). After a removal, the name is gone and `removal` is set.
 */
export interface Holder {
  id: string;
  name?: string;
  kind: HolderKind;
  /** Association or foundation only, as the register names it. */
  legal_form?: string;
  seat?: string;
  uid?: string | null;
  source: string;
  checked_on: string;
  note?: string;
  removal?: Removal;
}
const HOLDER_SCHEMA: Schema<Holder> = {
  id: { kind: "string" },
  name: { kind: "string", optional: true },
  kind: { kind: "enum", values: HOLDER_KINDS },
  legal_form: { kind: "string", optional: true },
  seat: { kind: "string", optional: true },
  uid: { kind: "string", nullable: true, optional: true },
  source: { kind: "url" },
  checked_on: { kind: "date" },
  note: { kind: "string", optional: true },
  removal: { kind: "object", schema: REMOVAL_SCHEMA, optional: true },
};

/** Who holds a company, with the share when the source publishes it (null otherwise, never estimated). */
export interface Holding {
  /** id of a company or of a holder. */
  holder: string;
  /** id of a company. */
  held: string;
  /** Percentage as published, two decimals; null when the source gives none. */
  share: number | null;
  source: string;
  checked_on: string;
  /** When sources disagree: a key shared by the disagreeing holdings of one company; their share counts once in the 100 % rule. */
  dispute?: string;
  /** Names the sources that disagree; required with `dispute`. */
  note?: string;
}
const HOLDING_SCHEMA: Schema<Holding> = {
  holder: { kind: "string" },
  held: { kind: "string" },
  share: { kind: "number", nullable: true },
  source: { kind: "url" },
  checked_on: { kind: "date" },
  dispute: { kind: "string", optional: true },
  note: { kind: "string", optional: true },
};

/** The fög edition the values come from: tone of the coverage of federal ballots (US-22). */
export interface FogEdition {
  label: string;
  period: string;
  ballots: number;
  scale_min: number;
  scale_max: number;
  /** The average of the media studied. */
  average: number;
  source: string;
  checked_on: string;
}
const FOG_EDITION_SCHEMA: Schema<FogEdition> = {
  label: { kind: "string" },
  period: { kind: "string" },
  ballots: { kind: "integer" },
  scale_min: { kind: "integer" },
  scale_max: { kind: "integer" },
  average: { kind: "number" },
  source: { kind: "url" },
  checked_on: { kind: "date" },
};

/** The value of one medium, under the name the fög measured it as ("24heures.ch"). */
export interface FogValue {
  medium: string;
  measured_as: string;
  value: number;
}
const FOG_VALUE_SCHEMA: Schema<FogValue> = {
  medium: { kind: "string" },
  measured_as: { kind: "string" },
  value: { kind: "number" },
};

export interface Fog {
  edition: FogEdition;
  values: FogValue[];
}
const FOG_SCHEMA: Schema<Fog> = {
  edition: { kind: "object", schema: FOG_EDITION_SCHEMA },
  values: { kind: "list", item: { kind: "object", schema: FOG_VALUE_SCHEMA } },
};

export interface MediaOwnership {
  media: Medium[];
  companies: Company[];
  holders: Holder[];
  holdings: Holding[];
  fog: Fog;
}
export const MEDIA_OWNERSHIP_SCHEMA: Schema<MediaOwnership> = {
  media: { kind: "list", item: { kind: "object", schema: MEDIUM_SCHEMA } },
  companies: { kind: "list", item: { kind: "object", schema: COMPANY_SCHEMA } },
  holders: { kind: "list", item: { kind: "object", schema: HOLDER_SCHEMA } },
  holdings: { kind: "list", item: { kind: "object", schema: HOLDING_SCHEMA } },
  fog: { kind: "object", schema: FOG_SCHEMA },
};

/* ---------- The commercial register's answer for the media publishers (generated) ---------- */

/** One company as the register's linked data returned it (PRD-0001 US-25). */
export interface RegisterCompany {
  /** CHE-123.456.789. */
  uid: string;
  name: string;
  /** The legal form as the register names it in French. */
  legal_form: string;
  seat: string | null;
}
const REGISTER_COMPANY_SCHEMA: Schema<RegisterCompany> = {
  uid: { kind: "string" },
  name: { kind: "string" },
  legal_form: { kind: "string" },
  seat: { kind: "string", nullable: true },
};

/** Written by `npm run media-register`, never by hand: what the register returned, with the request and the date. */
export interface MediaRegister {
  /** The SPARQL request as one GET address, to run it again. */
  request: string;
  dataset: string;
  attribution: string;
  terms: string;
  terms_url: string;
  retrieved_on: string;
  companies: RegisterCompany[];
}
const MEDIA_REGISTER_SCHEMA: Schema<MediaRegister> = {
  request: { kind: "url" },
  dataset: { kind: "url" },
  attribution: { kind: "string" },
  terms: { kind: "string" },
  terms_url: { kind: "url" },
  retrieved_on: { kind: "date" },
  companies: { kind: "list", item: { kind: "object", schema: REGISTER_COMPANY_SCHEMA } },
};

/* ---------- Campaign financing (generated by `npm run campaign-financing`, never edited by hand) ---------- */

/**
 * The receipts a committee budgeted for a ballot item, as it declared them to the Federal Audit Office (CDF);
 * amounts in CHF as published (PRD-0001 US-28).
 */
export interface Campaign {
  /** The CDF's id of the actor (column « ID acteur »). */
  actor_id: number;
  /** As the CDF publishes it, sometimes in German. */
  actor: string;
  actor_type: string;
  /** yes: campaigns for the adoption of the item; no: for its rejection. */
  side: Recommendation;
  total: number;
  money_donations: number;
  in_kind_donations: number;
  events: number;
  sales: number;
  own_funds: number;
}
const CAMPAIGN_SCHEMA: Schema<Campaign> = {
  actor_id: { kind: "integer" },
  actor: { kind: "string" },
  actor_type: { kind: "string" },
  side: { kind: "enum", values: RECOMMENDATIONS },
  total: { kind: "number" },
  money_donations: { kind: "number" },
  in_kind_donations: { kind: "number" },
  events: { kind: "number" },
  sales: { kind: "number" },
  own_funds: { kind: "number" },
};

/**
 * Who gave. A person keeps first name and name only, never the commune or anything else the CDF publishes
 * (PRD-0001 §3, US-27); after a removal on request, only `type: "removed"` stays.
 */
export type Donor = { type: "company"; name: string } | { type: "person"; first_name: string; name: string } | { type: "removed" };
const DONOR_RULE = {
  kind: "variant",
  key: "type",
  schemas: {
    company: { name: { kind: "string" } } satisfies Schema<Omit<Extract<Donor, { type: "company" }>, "type">>,
    person: { first_name: { kind: "string" }, name: { kind: "string" } } satisfies Schema<Omit<Extract<Donor, { type: "person" }>, "type">>,
    removed: {} satisfies Schema<Omit<Extract<Donor, { type: "removed" }>, "type">>,
  },
} as const;

export const DONATION_KINDS = ["money", "in_kind"] as const;

/** A donation above CHF 15,000 declared by the committee that received it. */
export interface Donation {
  /** The CDF's id of the donation (column « ID libéralité »). */
  id: number;
  /** The receiving committee: the `actor_id` of a campaign of the same item. */
  actor_id: number;
  donor: Donor;
  value: number;
  kind: (typeof DONATION_KINDS)[number];
  given_on: string;
}
const DONATION_SCHEMA: Schema<Donation> = {
  id: { kind: "integer" },
  actor_id: { kind: "integer" },
  donor: DONOR_RULE,
  value: { kind: "number" },
  kind: { kind: "enum", values: DONATION_KINDS },
  given_on: { kind: "date" },
};

/** One ballot item's declarations, from one CDF export. */
export interface FinancedItem {
  /** id of the ballot item in data/ballot.json. */
  ballot_item: string;
  financing_id: number;
  /** The export the command read, to read it again. */
  request: string;
  /** The date of the CDF's database when exported (column « Base de données »). */
  declared_on: string;
  campaigns: Campaign[];
  donations: Donation[];
}
const FINANCED_ITEM_SCHEMA: Schema<FinancedItem> = {
  ballot_item: { kind: "string" },
  financing_id: { kind: "integer" },
  request: { kind: "url" },
  declared_on: { kind: "date" },
  campaigns: { kind: "list", item: { kind: "object", schema: CAMPAIGN_SCHEMA } },
  donations: { kind: "list", item: { kind: "object", schema: DONATION_SCHEMA } },
};

export interface CampaignFinancing {
  source_page: string;
  /** The CDF's own warning on what its data is, shown with the figures. */
  disclaimer: string;
  retrieved_on: string;
  items: FinancedItem[];
  /** On a kept past ballot only: the day its donations left the site, five years after its earliest gift (npm run past-ballots, US-32). */
  donations_left_on?: string;
}
const CAMPAIGN_FINANCING_SCHEMA: Schema<CampaignFinancing> = {
  source_page: { kind: "url" },
  disclaimer: { kind: "string" },
  retrieved_on: { kind: "date" },
  items: { kind: "list", item: { kind: "object", schema: FINANCED_ITEM_SCHEMA } },
  donations_left_on: { kind: "date", optional: true },
};

/* ---------- Files in data/ ---------- */

/** Every file wraps its content in one key, next to a free note for editors (`_readme`). */
export interface PartiesFile {
  _readme: string;
  parties: Party[];
}
export interface StateSitesFile {
  _readme: string;
  state_sites: StateSite[];
}
export interface ToolsFile {
  _readme: string;
  tools: Tool[];
}
export interface TerritoriesFile {
  _readme: string;
  territories: Territory[];
}
export interface BallotFile {
  _readme: string;
  ballot: Ballot;
}
export interface ParliamentFile {
  _readme: string;
  parliament: Parliament;
}
export interface CantonalParliamentsFile {
  _readme: string;
  cantonal_parliaments: CantonalParliaments;
}
export interface CantonalGovernmentsFile {
  _readme: string;
  cantonal_governments: CantonalGovernment[];
}
export interface MediaFile {
  _readme: string;
  media_ownership: MediaOwnership;
}
export interface MediaRegisterFile {
  _readme: string;
  media_register: MediaRegister;
}
export interface CampaignFinancingFile {
  _readme: string;
  campaign_financing: CampaignFinancing;
}
export interface LobbywatchFile {
  _readme: string;
  lobbywatch: Lobbywatch;
}
/** Kept by hand: one count of badge holders per council (PRD-0001 US-34); README « Lobbies : recompter les badges ». */
export interface AccessBadgesFile {
  _readme: string;
  access_badges: AccessBadgeCount[];
}
/** Kept by hand: the fingerprints of donors removed on request (US-27); `npm run campaign-financing` applies them. */
export interface DonorRemovalsFile {
  _readme: string;
  donor_removals: Removal[];
}

const list =(schema: AnySchema) => ({ kind: "list", item: { kind: "object", schema } }) as const;

/**
 * The folder of data/ holding the kept past ballots (PRD-0001 US-32): one data/ballots/<date>/ per ballot, with its
 * ballot.json and campaign-financing.json, under the schemas of DATA_FILES.ballot and DATA_FILES.campaign_financing.
 */
export const PAST_BALLOTS_DIR = "ballots";

/** A kept past ballot as the site gets it: its ballot and its financing, maintainer fields removed. */
export interface PastBallot {
  ballot: Ballot;
  financing: CampaignFinancing;
}

/** data/ file name, then the schema of its whole content. */
export const DATA_FILES = {
  territories: {
    file: "territories.json",
    schema: { _readme: { kind: "string" }, territories: list(TERRITORY_SCHEMA) } satisfies Schema<TerritoriesFile>,
  },
  parties: {
    file: "parties.json",
    schema: { _readme: { kind: "string" }, parties: list(PARTY_SCHEMA) } satisfies Schema<PartiesFile>,
  },
  state_sites: {
    file: "state-sites.json",
    schema: { _readme: { kind: "string" }, state_sites: list(STATE_SITE_SCHEMA) } satisfies Schema<StateSitesFile>,
  },
  tools: {
    file: "tools.json",
    schema: { _readme: { kind: "string" }, tools: list(TOOL_SCHEMA) } satisfies Schema<ToolsFile>,
  },
  ballot: {
    file: "ballot.json",
    schema: { _readme: { kind: "string" }, ballot: { kind: "object", schema: BALLOT_SCHEMA } } satisfies Schema<BallotFile>,
  },
  parliament: {
    file: "parliament-current.json",
    schema: { _readme: { kind: "string" }, parliament: { kind: "object", schema: PARLIAMENT_SCHEMA } } satisfies Schema<ParliamentFile>,
  },
  cantonal_parliaments: {
    file: "cantonal-parliaments.json",
    schema: {
      _readme: { kind: "string" },
      cantonal_parliaments: { kind: "object", schema: CANTONAL_PARLIAMENTS_SCHEMA },
    } satisfies Schema<CantonalParliamentsFile>,
  },
  cantonal_governments: {
    file: "cantonal-governments.json",
    schema: { _readme: { kind: "string" }, cantonal_governments: list(CANTONAL_GOVERNMENT_SCHEMA) } satisfies Schema<CantonalGovernmentsFile>,
  },
  media_ownership: {
    file: "media.json",
    schema: { _readme: { kind: "string" }, media_ownership: { kind: "object", schema: MEDIA_OWNERSHIP_SCHEMA } } satisfies Schema<MediaFile>,
  },
  media_register: {
    file: "media-register.json",
    schema: { _readme: { kind: "string" }, media_register: { kind: "object", schema: MEDIA_REGISTER_SCHEMA } } satisfies Schema<MediaRegisterFile>,
  },
  campaign_financing: {
    file: "campaign-financing.json",
    schema: {
      _readme: { kind: "string" },
      campaign_financing: { kind: "object", schema: CAMPAIGN_FINANCING_SCHEMA },
    } satisfies Schema<CampaignFinancingFile>,
  },
  donor_removals: {
    file: "donor-removals.json",
    schema: { _readme: { kind: "string" }, donor_removals: list(REMOVAL_SCHEMA) } satisfies Schema<DonorRemovalsFile>,
  },
  lobbywatch: {
    file: "lobbywatch.json",
    schema: { _readme: { kind: "string" }, lobbywatch: { kind: "object", schema: LOBBYWATCH_SCHEMA } } satisfies Schema<LobbywatchFile>,
  },
  access_badges: {
    file: "access-badges.json",
    schema: { _readme: { kind: "string" }, access_badges: list(ACCESS_BADGE_COUNT_SCHEMA) } satisfies Schema<AccessBadgesFile>,
  },
} as const;

/** The whole referential, once loaded. */
export interface Referential {
  territories: Territory[];
  parties: Party[];
  state_sites: StateSite[];
  tools: Tool[];
  ballot: Ballot;
  parliament: Parliament;
  cantonal_parliaments: CantonalParliaments;
  cantonal_governments: CantonalGovernment[];
  media_ownership: MediaOwnership;
  media_register: MediaRegister;
  campaign_financing: CampaignFinancing;
  donor_removals: Removal[];
  lobbywatch: Lobbywatch;
  access_badges: AccessBadgeCount[];
}
