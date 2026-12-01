/*
 * The kept past ballots (PRD-0001 US-32, Plan-0001-ballot-transition): each data/ballots/<date>/ holds a copy of
 * data/ballot.json and data/campaign-financing.json made by `npm run archive-ballot`, never regenerated.
 * This module holds every rule on them and never reads the disk: tools/cli.ts reads the folders and writes what it
 * returns. Messages are in French: the maintainers read them in French. They never hold a donor's name.
 */
import { DATA_FILES, PAST_BALLOTS_DIR, type Ballot, type BallotFile, type CampaignFinancing, type CampaignFinancingFile, type Removal } from "../src/types.ts";
import { donationsLeaveOn } from "../src/site/financing-model.ts";
import { applyRemovals } from "./campaign-financing.ts";
import { checkFinancing } from "./financing.ts";
import { checkFile, Report } from "./schema.ts";

/** One folder of data/ballots/ as tools/cli.ts reads it: its name and its two files parsed, undefined when missing or unreadable. */
export interface KeptFolder {
  name: string;
  ballot: unknown;
  financing: unknown;
}

/** A kept ballot whose files passed every rule. */
export interface Kept {
  date: string;
  ballot: Ballot;
  financing: CampaignFinancing;
}

/**
 * Every rule on the kept folders, against the next ballot (data/ballot.json), the recorded removals and today.
 * Returns the kept ballots whose files are valid, latest first, and the errors for npm run check.
 */
export function checkPastBallots(folders: KeptFolder[], next: Ballot, removals: Removal[], today: string): { kept: Kept[]; errors: string[] } {
  const report = new Report();
  const kept: Kept[] = [];
  for (const f of folders) {
    const files = [
      { label: label(f.name, DATA_FILES.ballot.file), content: f.ballot, schema: DATA_FILES.ballot.schema },
      { label: label(f.name, DATA_FILES.campaign_financing.file), content: f.financing, schema: DATA_FILES.campaign_financing.schema },
    ];
    const before = report.errors.length;
    for (const { label, content, schema } of files) {
      if (content === undefined) report.add([label], "absent ou illisible");
      else checkFile(content, schema, label, report);
    }
    if (report.errors.length > before) continue;
    const ballot = (f.ballot as BallotFile).ballot;
    const at = [`data/${PAST_BALLOTS_DIR}/${f.name}`];
    if (f.name !== ballot.date) report.add(at, `le dossier doit porter la date de son scrutin, ${ballot.date}`);
    // The same date is the state between npm run archive-ballot and the move of data/ballot.json to the next ballot.
    if (ballot.date > next.date) report.add(at, `scrutin gardé du ${ballot.date}, postérieur au prochain scrutin de data/ballot.json (${next.date})`);
    const financing = (f.financing as CampaignFinancingFile).campaign_financing;
    // Removals are not passed: maintainPastBallots owns that rule for kept ballots, with its own remedy.
    const origin = { ballot: files[0].label, remedy: "rétablir le dossier depuis git, ne jamais le régénérer" };
    for (const e of checkFinancing(financing, ballot, [], origin)) report.add([files[1].label], e);
    kept.push({ date: ballot.date, ballot, financing });
  }
  kept.sort((a, b) => b.date.localeCompare(a.date));
  // The removals and the five-year rule live in maintainPastBallots only: the check fails exactly when it would write.
  for (const w of maintainPastBallots(kept, removals, today).writes) {
    report.add([label(w.date, DATA_FILES.campaign_financing.file)], `${w.pending}, pas encore appliqué : relancer npm run past-ballots`);
  }
  return { kept, errors: report.errors };
}

/** « data/ballots/2026-11-29/ballot.json ». */
function label(folder: string, file: string): string {
  return `data/${PAST_BALLOTS_DIR}/${folder}/${file}`;
}

/** A kept ballot's financing as npm run past-ballots must write it back into data/ballots/<date>/. */
export interface KeptWrite {
  date: string;
  financing: CampaignFinancing;
  /** What the write does, for the check's message while it is not done: « 1 donateur retiré à sa demande ». */
  pending: string;
}

/**
 * What npm run past-ballots changes, without network: each kept ballot with the recorded removals applied (US-27,
 * « une personne privée » as at generation). Only the ballots that change come back; the log never holds a name.
 */
export function maintainPastBallots(kept: Kept[], removals: Removal[], today: string): { writes: KeptWrite[]; log: string[] } {
  const removed = new Set(removals.map((r) => r.fingerprint));
  const writes: KeptWrite[] = [];
  const log: string[] = [];
  for (const k of kept) {
    let count = 0;
    const items = k.financing.items.map((i) => {
      const r = applyRemovals(i.donations, removed);
      count += r.count;
      return { ...i, donations: r.donations };
    });
    const at = label(k.date, DATA_FILES.campaign_financing.file);
    const leaveOn = donationsLeaveOn(k.financing);
    if (leaveOn && today >= leaveOn) {
      const gifts = items.reduce((n, i) => n + i.donations.length, 0);
      const financing = { ...k.financing, items: items.map((i) => ({ ...i, donations: [] })), donations_left_on: leaveOn };
      writes.push({ date: k.date, financing, pending: `${gifts} dons de plus de cinq ans (OFipo art. 17), à retirer le ${leaveOn}` });
      log.push(`${at} : ${gifts} dons retirés le ${leaveOn}, cinq ans après le premier (OFipo art. 17) ; budgets gardés.`);
      continue;
    }
    if (count === 0) continue;
    const pending = `${count} donateur${count > 1 ? "s" : ""} retiré${count > 1 ? "s à leur" : " à sa"} demande`;
    writes.push({ date: k.date, financing: { ...k.financing, items }, pending });
    log.push(`${at} : ${pending}.`);
  }
  return { writes, log };
}

/**
 * Where the next ballot (data/ballot.json) stands in the transition: « upcoming » up to and including its vote day,
 * « to-archive » after it while no kept ballot has its date, « archived » once one has (then move on, README).
 */
export function ballotState(next: Ballot, kept: Kept[], today: string): "upcoming" | "to-archive" | "archived" {
  if (kept.some((k) => k.date === next.date)) return "archived";
  return today > next.date ? "to-archive" : "upcoming";
}

/** What npm run archive-ballot needs from the outside: `copy` takes paths relative to data/ and creates the folder. */
export interface ArchiveDeps {
  copy: (from: string, to: string) => void;
  log: (line: string) => void;
}

/**
 * npm run archive-ballot: once the vote is past, copies data/ballot.json and data/campaign-financing.json, byte for
 * byte, into data/ballots/<date>/. Exit 0: copied; 1: nothing copied, the vote not yet held or the ballot already kept.
 */
export function runArchiveBallot(next: Ballot, kept: Kept[], today: string, deps: ArchiveDeps): number {
  const day = swissDate(next.date);
  const folder = `${PAST_BALLOTS_DIR}/${next.date}`;
  const state = ballotState(next, kept, today);
  if (state === "upcoming") {
    deps.log(`Rien copié : le scrutin du ${day} n'a pas encore eu lieu.`);
    return 1;
  }
  if (state === "archived") {
    deps.log(`Rien copié : le scrutin du ${day} est déjà gardé dans data/${folder}/.`);
    return 1;
  }
  for (const file of [DATA_FILES.ballot.file, DATA_FILES.campaign_financing.file]) deps.copy(file, `${folder}/${file}`);
  deps.log(`Scrutin du ${day} gardé dans data/${folder}/ : passer au suivant (README, « Passer au scrutin suivant »).`);
  return 0;
}

/** « 2026-11-29 » -> « 29.11.2026 », as the site writes dates (src/site/dom.ts, which the tools cannot import: it needs the DOM). */
function swissDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}
