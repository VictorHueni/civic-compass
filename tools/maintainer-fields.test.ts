/*
 * Tests of the fields kept for the maintainers only (tools/maintainer-fields.ts): removed from data/*.json
 * when the site is bundled. Run: npm test.
 */
import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { DATA_FILES, PAST_BALLOTS_DIR } from "../src/types.ts";
import { parseForSite, pastBallotsForSite } from "./maintainer-fields.ts";
import { ballot, financingFile, item } from "./test-ballots.ts";

test("parseForSite removes _readme, request, left_right and fingerprint at any depth, and keeps the other keys", () => {
  const text = JSON.stringify({
    _readme: "r",
    media_ownership: {
      holders: [{ id: "removed_1", kind: "person", removal: { fingerprint: "ab", date: "2026-11-18", reason: "person_request" } }],
      note: "kept",
    },
    parties: [{ id: "p", left_right: 3, name: "P" }],
    parliament: { request: "GET https://example.org", retrieved_on: "2026-11-18" },
  });
  assert.deepEqual(parseForSite(text), {
    media_ownership: {
      holders: [{ id: "removed_1", kind: "person", removal: { date: "2026-11-18", reason: "person_request" } }],
      note: "kept",
    },
    parties: [{ id: "p", name: "P" }],
    parliament: { retrieved_on: "2026-11-18" },
  });
});

/* ---------- The kept past ballots in the bundle (Plan-0001-ballot-transition increment 09) ---------- */

/** A data/ folder in a temporary directory, with the given kept ballots under ballots/<date>/. */
function dataDirWith(dates: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "past-ballots-"));
  for (const date of dates) {
    mkdirSync(join(dir, PAST_BALLOTS_DIR, date), { recursive: true });
    writeFileSync(join(dir, PAST_BALLOTS_DIR, date, DATA_FILES.ballot.file), JSON.stringify({ _readme: "r", ballot: { ...ballot(item("avs", 33)), date } }));
    writeFileSync(join(dir, PAST_BALLOTS_DIR, date, DATA_FILES.campaign_financing.file), JSON.stringify(financingFile()));
  }
  return dir;
}

test("pastBallotsForSite gives the kept ballots latest first, each ballot and financing without maintainer fields", () => {
  const dir = dataDirWith(["2026-09-27", "2026-11-29"]);
  try {
    const past = pastBallotsForSite(dir);
    assert.deepEqual(past.map((p) => p.ballot.date), ["2026-11-29", "2026-09-27"]);
    const text = JSON.stringify(past);
    assert.ok(!/_readme|"request"|fingerprint/.test(text), text);
    assert.equal(past[0].financing.items[0].donations.length, 3);
    assert.equal(past[0].financing.items[0].ballot_item, "avs");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("pastBallotsForSite gives an empty list when data/ has no kept ballot", () => {
  const dir = mkdtempSync(join(tmpdir(), "past-ballots-"));
  try {
    assert.deepEqual(pastBallotsForSite(dir), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
