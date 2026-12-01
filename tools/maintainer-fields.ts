/*
 * Fields of data/*.json kept for the maintainers only: removed from the bundle, the site never reads them.
 * Kept apart from tools/build.ts, which empties dist/ and builds as soon as it is imported, so that it can be tested.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_FILES, PAST_BALLOTS_DIR, type BallotFile, type CampaignFinancingFile, type PastBallot } from "../src/types.ts";

/**
 * _readme: notes to editors; request: the query behind a generated file; left_right: kept for a later use;
 * fingerprint: the hash of a name removed on request (US-24), which the page must not carry.
 */
export const MAINTAINER_ONLY = new Set(["_readme", "left_right", "request", "fingerprint"]);

/** The JSON text of a data file as the site gets it: every maintainer-only key removed, at any depth. */
export function parseForSite(text: string): unknown {
  return JSON.parse(text, (key, value) => (MAINTAINER_ONLY.has(key) ? undefined : value));
}

/**
 * The kept past ballots of data/ballots/<date>/ as the site gets them (US-32): latest first, each ballot and its
 * financing parsed by parseForSite. `npm run check` validates the folders; the build trusts it.
 */
export function pastBallotsForSite(dataDir: string): PastBallot[] {
  const root = join(dataDir, PAST_BALLOTS_DIR);
  if (!existsSync(root)) return [];
  const read = <T>(date: string, file: string) => parseForSite(readFileSync(join(root, date, file), "utf8")) as T;
  return readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
    .reverse()
    .map((date) => ({
      ballot: read<BallotFile>(date, DATA_FILES.ballot.file).ballot,
      financing: read<CampaignFinancingFile>(date, DATA_FILES.campaign_financing.file).campaign_financing,
    }));
}
