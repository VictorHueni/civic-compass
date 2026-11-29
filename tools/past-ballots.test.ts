/*
 * Tests of the kept past ballots (tools/past-ballots.ts, PRD-0001 US-32, Plan-0001-ballot-transition), through the
 * module's interface only: folders as tools/cli.ts reads them from data/ballots/, no disk. Run: npm test.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Ballot } from "../src/types.ts";
import { checkPastBallots, type KeptFolder } from "./past-ballots.ts";
import { ballot, financingFile, item } from "./test-ballots.ts";

/** The next ballot, after every kept one. */
const NEXT: Ballot = { ...ballot(item("foie-gras", null)), date: "2027-02-28" };
const TODAY = "2026-12-01";

/** A kept folder as tools/cli.ts reads it: the ballot of `date` with the item « avs » (CDF 33) and its financing. */
function folder(date: string, name = date): KeptFolder {
  return { name, ballot: { _readme: "Gardé.", ballot: { ...ballot(item("avs", 33)), date } }, financing: financingFile() };
}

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
