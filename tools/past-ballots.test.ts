/*
 * Tests of the kept past ballots (tools/past-ballots.ts, PRD-0001 US-32, Plan-0001-ballot-transition), through the
 * module's interface only: folders as tools/cli.ts reads them from data/ballots/, no disk. Run: npm test.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Ballot, Removal } from "../src/types.ts";
import { fingerprint } from "./media.ts";
import { ballotState, checkPastBallots, maintainPastBallots, runArchiveBallot, type Kept, type KeptFolder } from "./past-ballots.ts";
import { ballot, financingFile, item } from "./test-ballots.ts";

/** The next ballot, after every kept one. */
const NEXT: Ballot = { ...ballot(item("foie-gras", null)), date: "2027-02-28" };
const TODAY = "2026-12-01";

/** A kept folder as tools/cli.ts reads it: the ballot of `date` with the item « avs » (CDF 33) and its financing. */
function folder(date: string, name = date): KeptFolder {
  return { name, ballot: { _readme: "Gardé.", ballot: { ...ballot(item("avs", 33)), date } }, financing: financingFile() };
}

/** The same ballot once kept, as checkPastBallots returns it; its donations were given from 2026-10-01 to 2026-11-05. */
function kept(date = "2026-11-29"): Kept {
  return { date, ballot: { ...ballot(item("avs", 33)), date }, financing: financingFile().campaign_financing };
}
/** The removal of the person who gives in financingFile(), as media-fingerprint records it. */
const ANNE: Removal = { fingerprint: fingerprint("Anne Exemple"), date: "2026-12-01", reason: "person_request" };

test("a kept folder whose two files agree is kept, without error", () => {
  const { kept, errors } = checkPastBallots([folder("2026-11-29")], NEXT, [], TODAY);
  assert.deepEqual(errors, []);
  assert.deepEqual(kept.map((k) => k.date), ["2026-11-29"]);
  assert.equal(kept[0]?.ballot.items[0]?.id, "avs");
  assert.equal(kept[0]?.financing.items[0]?.financing_id, 33);
});

test("kept ballots come back latest first, whatever the order of the folders", () => {
  const { kept } = checkPastBallots([folder("2026-06-14"), folder("2026-11-29"), folder("2026-09-27")], NEXT, [], TODAY);
  assert.deepEqual(kept.map((k) => k.date), ["2026-11-29", "2026-09-27", "2026-06-14"]);
});

test("a folder with a missing file is not kept, and the error names the folder and the file", () => {
  const { kept, errors } = checkPastBallots([{ ...folder("2026-11-29"), financing: undefined }], NEXT, [], TODAY);
  assert.deepEqual(kept, []);
  assert.deepEqual(errors, ["data/ballots/2026-11-29/campaign-financing.json : absent ou illisible"]);
});

test("a folder whose file fails its schema is not kept, and the error names the file", () => {
  const broken = folder("2026-11-29");
  delete (broken.ballot as { ballot: Partial<Ballot> }).ballot.label;
  const { kept, errors } = checkPastBallots([broken], NEXT, [], TODAY);
  assert.deepEqual(kept, []);
  assert.equal(errors.length, 1);
  assert.match(errors[0] ?? "", /^data\/ballots\/2026-11-29\/ballot\.json.*label/);
});

test("a folder not named after its ballot's date fails, naming the folder", () => {
  const { errors } = checkPastBallots([folder("2026-11-29", "2026-11-30")], NEXT, [], TODAY);
  assert.deepEqual(errors, ["data/ballots/2026-11-30 : le dossier doit porter la date de son scrutin, 2026-11-29"]);
});

test("a kept ballot after the next ballot's date fails, naming the folder", () => {
  const { errors } = checkPastBallots([folder("2027-06-13")], NEXT, [], TODAY);
  assert.deepEqual(errors, ["data/ballots/2027-06-13 : scrutin gardé du 2027-06-13, postérieur au prochain scrutin de data/ballot.json (2027-02-28)"]);
});

test("a kept ballot of the next ballot's own date passes: archived, data/ballot.json not yet moved on", () => {
  const { kept, errors } = checkPastBallots([folder("2027-02-28")], NEXT, [], TODAY);
  assert.deepEqual(errors, []);
  assert.deepEqual(kept.map((k) => k.date), ["2027-02-28"]);
});

test("a kept folder whose two files disagree fails, sending to git rather than to a regeneration", () => {
  const f = folder("2026-11-29");
  (f.ballot as { ballot: Ballot }).ballot.items = [item("avs", 34)];
  const { errors } = checkPastBallots([f], NEXT, [], TODAY);
  const remedy = "rétablir le dossier depuis git, ne jamais le régénérer";
  assert.deepEqual(errors, [
    `data/ballots/2026-11-29/campaign-financing.json : objet avs (CDF 33) absent de data/ballots/2026-11-29/ballot.json ou d'un autre id : fichier d'un autre scrutin, ${remedy}`,
  ]);
});

test("maintenance turns a removed donor of a kept ballot into « une personne privée », keeping value, receiver and date", () => {
  const { writes, log } = maintainPastBallots([kept()], [ANNE], TODAY);
  assert.equal(writes.length, 1);
  assert.equal(writes[0]?.date, "2026-11-29");
  const gift = writes[0]?.financing.items[0]?.donations.find((d) => d.id === 4670);
  assert.deepEqual(gift, { id: 4670, actor_id: 625, donor: { type: "removed" }, value: 25000, kind: "money", given_on: "2026-11-05" });
  assert.deepEqual(log, ["data/ballots/2026-11-29/campaign-financing.json : 1 donateur retiré à sa demande."]);
  assert.ok(!JSON.stringify({ writes, log }).includes("Exemple"));
});

test("on the day five years after its earliest gift, a kept ballot's donations leave and its budgets stay", () => {
  // financingFile()'s earliest gift is 2026-10-01: the donations leave on 2031-10-01.
  assert.deepEqual(maintainPastBallots([kept()], [], "2031-09-30").writes, []);
  const { writes, log } = maintainPastBallots([kept()], [], "2031-10-01");
  const f = writes[0]?.financing;
  assert.deepEqual(f?.items[0]?.donations, []);
  assert.equal(f?.items[0]?.campaigns.length, 2);
  assert.equal(f?.donations_left_on, "2031-10-01");
  assert.deepEqual(log, ["data/ballots/2026-11-29/campaign-financing.json : 3 dons retirés le 2031-10-01, cinq ans après le premier (OFipo art. 17) ; budgets gardés."]);
});

test("maintenance with nothing to change writes nothing, and a ballot already emptied is not written again", () => {
  assert.deepEqual(maintainPastBallots([kept()], [], TODAY), { writes: [], log: [] });
  const emptied = maintainPastBallots([kept()], [], "2031-10-01").writes[0];
  assert.ok(emptied);
  assert.deepEqual(maintainPastBallots([{ ...kept(), financing: emptied.financing }], [ANNE], "2040-01-01"), { writes: [], log: [] });
});

test("the check fails exactly when npm run past-ballots would write, giving the reason and never a name", () => {
  const remedy = "pas encore appliqué : relancer npm run past-ballots";
  assert.deepEqual(checkPastBallots([folder("2026-11-29")], NEXT, [ANNE], TODAY).errors, [
    `data/ballots/2026-11-29/campaign-financing.json : 1 donateur retiré à sa demande, ${remedy}`,
  ]);
  assert.deepEqual(checkPastBallots([folder("2026-11-29")], NEXT, [], "2031-10-01").errors, [
    `data/ballots/2026-11-29/campaign-financing.json : 3 dons de plus de cinq ans (OFipo art. 17), à retirer le 2031-10-01, ${remedy}`,
  ]);
  assert.deepEqual(checkPastBallots([folder("2026-11-29")], NEXT, [], "2031-09-30").errors, []);
});

test("the next ballot is upcoming up to its vote day, to archive after it, archived once kept", () => {
  const current = { ...NEXT, date: "2026-11-29" };
  assert.equal(ballotState(current, [], "2026-11-28"), "upcoming");
  assert.equal(ballotState(current, [], "2026-11-29"), "upcoming");
  assert.equal(ballotState(current, [], "2026-11-30"), "to-archive");
  assert.equal(ballotState(current, [kept("2026-06-14")], "2026-11-30"), "to-archive");
  assert.equal(ballotState(current, [kept("2026-11-29")], "2026-11-30"), "archived");
});

/** runArchiveBallot with a recording copy and log, as tools/campaign-financing.test.ts records writes. */
function archive(kept: Kept[], today: string) {
  const copies: [string, string][] = [];
  const log: string[] = [];
  const code = runArchiveBallot({ ...NEXT, date: "2026-11-29" }, kept, today, { copy: (from, to) => copies.push([from, to]), log: (l) => log.push(l) });
  return { code, copies, log };
}

test("the archive copies data/ballot.json and data/campaign-financing.json into data/ballots/<date>/, after the vote only", () => {
  assert.deepEqual(archive([], "2026-11-30"), {
    code: 0,
    copies: [
      ["ballot.json", "ballots/2026-11-29/ballot.json"],
      ["campaign-financing.json", "ballots/2026-11-29/campaign-financing.json"],
    ],
    log: ["Scrutin du 29.11.2026 gardé dans data/ballots/2026-11-29/ : passer au suivant (README, « Passer au scrutin suivant »)."],
  });
  assert.deepEqual(archive([], "2026-11-29"), { code: 1, copies: [], log: ["Rien copié : le scrutin du 29.11.2026 n'a pas encore eu lieu."] });
  assert.deepEqual(archive([kept("2026-11-29")], "2026-12-01"), { code: 1, copies: [], log: ["Rien copié : le scrutin du 29.11.2026 est déjà gardé dans data/ballots/2026-11-29/."] });
});
