/*
 * The kept past ballots (PRD-0001 US-32, Plan-0001-ballot-transition): each data/ballots/<date>/ holds a copy of
 * data/ballot.json and data/campaign-financing.json made by `npm run archive-ballot`, never regenerated.
 * This module holds every rule on them and never reads the disk: tools/cli.ts reads the folders and writes what it
 * returns. Messages are in French: the maintainers read them in French. They never hold a donor's name.
 */
import { DATA_FILES, PAST_BALLOTS_DIR, type Ballot, type BallotFile, type CampaignFinancing, type CampaignFinancingFile, type Removal } from "../src/types.ts";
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
 * Every rule on the kept folders, against the next ballot (data/ballot.json) and the recorded removals.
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
  return { kept, errors: report.errors };
}

/** « data/ballots/2026-11-29/ballot.json ». */
function label(folder: string, file: string): string {
  return `data/${PAST_BALLOTS_DIR}/${folder}/${file}`;
}
