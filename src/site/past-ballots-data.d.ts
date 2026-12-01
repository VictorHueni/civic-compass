/*
 * The kept past ballots of data/ballots/<date>/, latest first, maintainer fields removed: tools/build.ts resolves
 * the import "past-ballots" to this list at build time (pastBallotsForSite in tools/maintainer-fields.ts).
 * Named apart from src/site/past-ballots.ts, the page, which TypeScript would otherwise take this file for.
 */
declare module "past-ballots" {
  import type { PastBallot } from "../types.ts";
  const pastBallots: PastBallot[];
  export default pastBallots;
}
