/*
 * Tests of `npm run lobbywatch` (tools/lobbywatch.ts, PRD-0001 US-30). The export is a zip built here with invented
 * members, so the tests hold no real name and need no network; the disk is replaced. Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DATA_FILES, type Lobbywatch, type LobbywatchFile, type LobbywatchMember, type Parliament, type ParliamentFile, type ParliamentPerson } from "../src/types.ts";
import { checkLobbywatch, EXPORT_URL, runLobbywatch } from "./lobbywatch.ts";
import { checkFile, Report } from "./schema.ts";
import { zip, type Entry } from "./test-zip.ts";

const TODAY = "2026-11-29";

const person = (id: number, firstName: string, lastName: string, council: string | null = "CN"): ParliamentPerson => ({
  id,
  firstName,
  lastName,
  council: council === null ? null : { abbreviation: council },
  party: null,
  canton: null,
  activeFederalCouncilMandates: [],
  activeInterests: council === null ? null : [],
});
/** Three members of the councils and one Federal Councillor, who is not matched. */
const PARLIAMENT = {
  persons: [person(4001, "Anna", "Muster"), person(4002, "Luca", "Beispiel", "CE"), person(4003, "Léa", "Exemple"), person(5000, "Paul", "Conseil", null)],
} as unknown as Parliament;

/** Lobbywatch's rows for the first two members and for a former member (9999); the third member is not in the export. */
const MPS = [
  { id: 11, parlament_biografie_id: 4001, nachname: "Muster" },
  { id: 12, parlament_biografie_id: 4002, nachname: "Beispiel" },
  { id: 13, parlament_biografie_id: 9999, nachname: "Ancien" },
];
const TIES = [
  { id: 1, parlamentarier_id: 11, bis: null },
  { id: 2, parlamentarier_id: 11, bis: null },
  { id: 3, parlamentarier_id: 11, bis: "2026-01-31" }, // ended: not counted
  { id: 4, parlamentarier_id: 11, bis: "2027-06-30" }, // ends later: counted
  { id: 5, parlamentarier_id: 12, bis: null },
  { id: 6, parlamentarier_id: 13, bis: null },
];
const exportZip = (entries: Entry[] = [
  { name: "flat_parlamentarier.json", text: JSON.stringify(MPS) },
  { name: "flat_interessenbindung.json", text: JSON.stringify(TIES) },
  { name: "lobbywatch_daten_merkblatt.pdf", text: "%PDF", method: 0 },
]) => zip(entries);

type Answer = { status: number; body: Buffer | string } | Error;

async function run(answer: Answer = { status: 200, body: exportZip() }) {
  const writes: { path: string; content: string }[] = [];
  const lines: string[] = [];
  const asked: string[] = [];
  const f = async (input: string | URL | Request) => {
    asked.push(String(input));
    if (answer instanceof Error) throw answer;
    return new Response(answer.body, { status: answer.status });
  };
  const code = await runLobbywatch(PARLIAMENT, "/data", {
    fetch: f as typeof fetch,
    today: TODAY,
    write: (path, content) => writes.push({ path, content }),
    log: (line) => lines.push(line),
  });
  return { code, writes, lines, asked };
}

test("a run writes only data/lobbywatch.json, valid, one row per matched member with its current ties", async () => {
  const { code, writes, asked } = await run();
  assert.equal(code, 0);
  assert.deepEqual(asked, [EXPORT_URL]);
  assert.deepEqual(writes.map((w) => w.path), ["/data/" + DATA_FILES.lobbywatch.file]);
  const file = JSON.parse(writes[0]?.content ?? "{}") as LobbywatchFile;
  const report = new Report();
  checkFile(file, DATA_FILES.lobbywatch.schema, "data/lobbywatch.json", report);
  assert.deepEqual(report.errors, []);
  assert.equal(file.lobbywatch.retrieved_on, TODAY);
  assert.equal(file.lobbywatch.request, EXPORT_URL);
  assert.deepEqual(file.lobbywatch.members, [
    { parliament_id: 4001, lobbywatch_id: 11, ties: 3 },
    { parliament_id: 4002, lobbywatch_id: 12, ties: 1 },
  ]);
});

test("a member absent from the export is reported by name and the file is still written", async () => {
  const { code, writes, lines } = await run();
  assert.equal(code, 0);
  assert.equal(writes.length, 1);
  assert.ok(lines.some((l) => l.includes("Léa Exemple") && l.includes("4003")), lines.join("\n"));
});

test("a Lobbywatch row that is not a current member is left out and counted", async () => {
  const { lines } = await run();
  assert.ok(lines.some((l) => l.includes("1 ligne(s) de Lobbywatch sans membre actuel")), lines.join("\n"));
});

test("a network error or an HTTP error writes nothing and exits 2", async () => {
  for (const answer of [new Error("ECONNRESET"), { status: 503, body: "indisponible" }]) {
    const { code, writes, lines } = await run(answer);
    assert.equal(code, 2);
    assert.deepEqual(writes, []);
    assert.ok(lines.some((l) => l.includes("Rien écrit")), lines.join("\n"));
  }
});

test("an export without the members' file, or a member without parlament_biografie_id, writes nothing and exits 1", async () => {
  const noMembers = exportZip([{ name: "flat_interessenbindung.json", text: JSON.stringify(TIES) }]);
  const noKey = exportZip([
    { name: "flat_parlamentarier.json", text: JSON.stringify([{ id: 11, nachname: "Muster" }]) },
    { name: "flat_interessenbindung.json", text: JSON.stringify(TIES) },
  ]);
  for (const body of [noMembers, noKey, Buffer.from("pas une archive")]) {
    const { code, writes, lines } = await run({ status: 200, body });
    assert.equal(code, 1);
    assert.deepEqual(writes, []);
    assert.ok(lines.some((l) => l.includes("réponse inattendue de Lobbywatch")), lines.join("\n"));
  }
});

/* ---------- Rules of `npm run check` (increment 04) ---------- */

const lobbywatch = (members: LobbywatchMember[]): Lobbywatch => ({
  source_page: "https://lobbywatch.ch/datenexport/",
  request: EXPORT_URL,
  attribution: "Lobbywatch.ch",
  license: "CC BY-SA 4.0",
  license_url: "https://creativecommons.org/licenses/by-sa/4.0/deed.fr",
  retrieved_on: TODAY,
  members,
});

test("checkLobbywatch passes on the committed files", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL("../data/" + f, import.meta.url), "utf8"));
  const result = checkLobbywatch((read(DATA_FILES.lobbywatch.file) as LobbywatchFile).lobbywatch, (read(DATA_FILES.parliament.file) as ParliamentFile).parliament);
  assert.deepEqual(result.errors, []);
});

test("a duplicated id or a negative count fails", () => {
  const { errors } = checkLobbywatch(
    lobbywatch([
      { parliament_id: 4001, lobbywatch_id: 11, ties: 3 },
      { parliament_id: 4001, lobbywatch_id: 12, ties: 1 },
      { parliament_id: 4002, lobbywatch_id: 12, ties: -1 },
    ]),
    PARLIAMENT,
  );
  assert.deepEqual(errors, [
    "membre 4001 du Parlement en double",
    "id Lobbywatch 12 en double",
    "membre 4002 : nombre de liens négatif (-1)",
  ]);
});

test("a member without a row, or a row without a current member, is a notice and never an error", () => {
  const result = checkLobbywatch(lobbywatch([{ parliament_id: 4001, lobbywatch_id: 11, ties: 3 }, { parliament_id: 9999, lobbywatch_id: 13, ties: 1 }]), PARLIAMENT);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.notices, [
    "Luca Beispiel (4002) : pas de ligne dans data/lobbywatch.json",
    "Léa Exemple (4003) : pas de ligne dans data/lobbywatch.json",
    "ligne 9999 de data/lobbywatch.json : pas un membre actuel des conseils",
  ]);
});
