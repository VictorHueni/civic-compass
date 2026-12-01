/*
 * Tests of what `npm run check` says about data/access-badges.json (PRD-0001 US-34; spec: issue #81, ticket #84): the
 * schema of src/types.ts, then the rules of tools/access-badges.ts. The files are built here. Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DATA_FILES, type AccessBadgesFile, type StateSite, type StateSitesFile } from "../src/types.ts";
import { checkAccessBadges } from "./access-badges.ts";
import { checkFile, Report } from "./schema.ts";

const site = (id: string, status: StateSite["status"] = "verified"): StateSite => ({
  id,
  territory: "CH",
  name: "Registre fictif",
  description: "Registre fictif.",
  url: status === "not_found" ? null : "https://example.org/" + id + ".pdf",
  status,
  checked_on: "2026-12-01",
  evidence: "PDF fictif",
  previous_urls: [],
});
const SITES = [site("register-cn"), site("register-ce")];

const entry = (council: string, count: unknown, register: string) => ({
  council,
  count,
  register_on: "2026-11-02",
  evidence: "Compté à la main dans le PDF fictif",
  register,
});
const VALID = [entry("CN", 195, "register-cn"), entry("CE", 43, "register-ce")];

/** What `npm run check` reports on this content of data/access-badges.json: the schema first, then the rules. */
function errors(entries: unknown[], sites: StateSite[] = SITES): string[] {
  const report = new Report();
  checkFile({ _readme: "Fichier fictif.", access_badges: entries }, DATA_FILES.access_badges.schema, "data/access-badges.json", report);
  if (report.errors.length) return report.errors;
  return checkAccessBadges(entries as Parameters<typeof checkAccessBadges>[0], sites);
}

test("a file with one count per council, each with its date, evidence and a known register, passes", () => {
  assert.deepEqual(errors(VALID), []);
});

test("a negative count fails", () => {
  assert.deepEqual(errors([entry("CN", -1, "register-cn"), entry("CE", 43, "register-ce")]), ["CN : nombre de badges négatif (-1)"]);
});

test("a count that is not an integer fails", () => {
  assert.deepEqual(errors([entry("CN", 19.5, "register-cn"), entry("CE", "43", "register-ce")]), [
    "data/access-badges.json, entrée 1 : « count » doit être un nombre entier, trouvé 19.5",
    "data/access-badges.json, entrée 2 : « count » doit être un nombre entier, trouvé 43",
  ]);
});

test("a missing register date or evidence fails", () => {
  const { register_on: _, ...noDate } = entry("CN", 195, "register-cn");
  const { evidence: __, ...noEvidence } = entry("CE", 43, "register-ce");
  assert.deepEqual(errors([noDate, noEvidence]), [
    "data/access-badges.json, entrée 1 : champ « register_on » manquant",
    "data/access-badges.json, entrée 2 : champ « evidence » manquant",
  ]);
});

test("an empty evidence fails", () => {
  assert.deepEqual(errors([{ ...entry("CN", 195, "register-cn"), evidence: " " }, entry("CE", 43, "register-ce")]), ["CN : preuve du décompte vide (evidence)"]);
});

test("a register id absent from data/state-sites.json fails", () => {
  assert.deepEqual(errors([entry("CN", 195, "register-cn"), entry("CE", 43, "register-xx")]), [
    "CE : registre « register-xx » absent de data/state-sites.json",
  ]);
});

test("a register whose link is not verified fails: the page links to it", () => {
  assert.deepEqual(errors(VALID, [site("register-cn"), site("register-ce", "to_confirm")]), [
    "CE : le site renvoie vers le registre « register-ce », son lien doit être verified",
  ]);
});

test("a council twice, or a council without its count, fails", () => {
  assert.deepEqual(errors([entry("CN", 195, "register-cn"), entry("CN", 190, "register-cn")]), ["CN : conseil en double", "CE : pas de décompte pour ce conseil"]);
});

test("the committed data/access-badges.json passes, against the committed data/state-sites.json", () => {
  const read = (file: string): unknown => JSON.parse(readFileSync(new URL("../data/" + file, import.meta.url), "utf8"));
  const sites = (read(DATA_FILES.state_sites.file) as StateSitesFile).state_sites;
  assert.deepEqual(errors((read(DATA_FILES.access_badges.file) as AccessBadgesFile).access_badges, sites), []);
});
