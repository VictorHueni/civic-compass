/*
 * `npm run lobbywatch` (PRD-0001 US-30): downloads Lobbywatch's weekly flat JSON export and writes, for each member of
 * the councils in data/parliament-current.json, Lobbywatch's id and its count of the member's current ties
 * (data/lobbywatch.json). The match is Lobbywatch's `parlament_biografie_id`, the Parliament API's person id. Only
 * these numbers are kept: no name and no tie leave the export. No key is needed.
 *
 * Messages are in French: the maintainers read them in French.
 */
import { join } from "node:path";
import { DATA_FILES, type Lobbywatch, type LobbywatchFile, type LobbywatchMember, type Parliament } from "../src/types.ts";
import { checkFile, isPlainObject, Report } from "./schema.ts";
import { unzip } from "./xlsx.ts";

/** Refreshed every Monday early morning (lobbywatch.ch/datenexport/). */
export const EXPORT_URL = "https://cms.lobbywatch.ch/sites/lobbywatch.ch/files/exports/lobbywatch_export_flat.json.zip";
export const SOURCE_PAGE = "https://lobbywatch.ch/datenexport/";
/** Lobbywatch's own wording of its licence, on its French data pages (Research-0004 §Q1). */
const ATTRIBUTION = "Lobbywatch.ch";
const LICENSE = "Creative Commons Attribution - Partage dans les mêmes conditions 4.0 International (CC BY-SA 4.0)";
const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/deed.fr";

const README =
  "Généré par « npm run lobbywatch » depuis l'export JSON hebdomadaire de Lobbywatch.ch : ne pas modifier à la main, relancer la commande. " +
  "Pour chaque membre des conseils de data/parliament-current.json : son id chez Lobbywatch et le nombre de ses liens actuels selon Lobbywatch " +
  "(déclarés au Parlement ou non), rapprochés par parlament_biografie_id (l'id de la personne dans l'API du Parlement). " +
  "Aucun nom ni lien n'est repris. Données de Lobbywatch.ch sous licence CC BY-SA 4.0, à créditer à côté du nombre affiché.";

/** What the command needs from the outside, so that the tests can replace the network and the disk. */
export interface LobbywatchDeps {
  fetch: typeof fetch;
  /** YYYY-MM-DD. */
  today: string;
  write: (path: string, content: string) => void;
  log: (line: string) => void;
}

class Unexpected extends Error {}

/** The JSON list in entry `name` of the export, each row with the integer fields `ints` (and anything else). */
function rows(files: Map<string, Buffer>, name: string, ints: string[]): Record<string, unknown>[] {
  const buf = files.get(name);
  if (!buf) throw new Unexpected(`fichier ${name} absent de l'export`);
  let list: unknown;
  try {
    list = JSON.parse(buf.toString("utf8"));
  } catch (e) {
    throw new Unexpected(`${name} illisible (${(e as Error).message})`);
  }
  if (!Array.isArray(list)) throw new Unexpected(`${name} n'est pas une liste`);
  list.forEach((row, i) => {
    if (!isPlainObject(row)) throw new Unexpected(`${name}, ligne ${i + 1} : pas un objet`);
    for (const k of ints) if (!Number.isInteger(row[k])) throw new Unexpected(`${name}, ligne ${i + 1} : « ${k} » absent ou pas un entier`);
  });
  return list as Record<string, unknown>[];
}

/** A tie is current when it has no end, or ends today or later. */
function current(bis: unknown, today: string): boolean {
  return bis === null || bis === undefined || (typeof bis === "string" && bis.slice(0, 10) >= today);
}

/**
 * Downloads, matches and writes. Exit 0: written (members missing from the export are only reported); 1: the export
 * is not what is expected, nothing written; 2: the download failed, nothing written. data/parliament-current.json is
 * only read.
 */
export async function runLobbywatch(parliament: Parliament, dataDir: string, deps: LobbywatchDeps): Promise<number> {
  let body: Buffer;
  try {
    const res = await deps.fetch(EXPORT_URL);
    if (!res.ok) throw new Error(`Lobbywatch répond ${res.status} pour ${EXPORT_URL}`);
    body = Buffer.from(await res.arrayBuffer());
  } catch (e) {
    deps.log(`Échec du téléchargement : ${(e as Error).message}. Rien écrit.`);
    return 2;
  }

  let mps: Record<string, unknown>[];
  let ties: Record<string, unknown>[];
  try {
    let files: Map<string, Buffer>;
    try {
      files = unzip(body);
    } catch (e) {
      throw new Unexpected(`archive illisible (${(e as Error).message})`);
    }
    mps = rows(files, "flat_parlamentarier.json", ["id", "parlament_biografie_id"]);
    ties = rows(files, "flat_interessenbindung.json", ["parlamentarier_id"]);
  } catch (e) {
    if (!(e instanceof Unexpected)) throw e;
    deps.log(`Échec : réponse inattendue de Lobbywatch : ${e.message}. Rien écrit.`);
    return 1;
  }

  const countByLobbywatchId = new Map<number, number>();
  for (const t of ties) {
    if (!current(t.bis, deps.today)) continue;
    const id = t.parlamentarier_id as number;
    countByLobbywatchId.set(id, (countByLobbywatchId.get(id) ?? 0) + 1);
  }
  const lobbywatchIdOf = new Map(mps.map((m) => [m.parlament_biografie_id as number, m.id as number]));
  const councils = parliament.persons.filter((p) => p.council).sort((a, b) => a.id - b.id);
  const memberIds = new Set(councils.map((p) => p.id));

  const members: LobbywatchMember[] = [];
  const absent: string[] = [];
  for (const p of councils) {
    const lobbywatchId = lobbywatchIdOf.get(p.id);
    if (lobbywatchId === undefined) absent.push(`${p.firstName} ${p.lastName} (${p.id}) : absent de l'export de Lobbywatch, pas de lien « Aller plus loin ».`);
    else members.push({ parliament_id: p.id, lobbywatch_id: lobbywatchId, ties: countByLobbywatchId.get(lobbywatchId) ?? 0 });
  }
  const leftOut = mps.filter((m) => !memberIds.has(m.parlament_biografie_id as number)).length;

  const file: LobbywatchFile = {
    _readme: README,
    lobbywatch: {
      source_page: SOURCE_PAGE,
      request: EXPORT_URL,
      attribution: ATTRIBUTION,
      license: LICENSE,
      license_url: LICENSE_URL,
      retrieved_on: deps.today,
      members,
    },
  };
  const report = new Report();
  checkFile(file, DATA_FILES.lobbywatch.schema, `data/${DATA_FILES.lobbywatch.file}`, report);
  if (report.errors.length) {
    deps.log(report.errors.join("\n") + "\nLe fichier ne suivrait pas src/types.ts : rien écrit.");
    return 1;
  }
  deps.write(join(dataDir, DATA_FILES.lobbywatch.file), JSON.stringify(file, null, 2) + "\n");
  const total = members.reduce((n, m) => n + m.ties, 0);
  deps.log(`Écrit data/${DATA_FILES.lobbywatch.file} : ${members.length} membres sur ${councils.length}, ${total} liens selon Lobbywatch.`);
  for (const line of absent) deps.log(line);
  if (leftOut > 0) deps.log(`${leftOut} ligne(s) de Lobbywatch sans membre actuel dans data/${DATA_FILES.parliament.file}, laissée(s) de côté.`);
  return 0;
}

/**
 * Rules of `npm run check` on data/lobbywatch.json. Errors: a duplicated id, a negative count. Notices, which never fail
 * the check because `npm run parliament` and `npm run lobbywatch` run at different times: a member of the councils
 * without a row, a row whose member is no longer in the councils.
 */
export function checkLobbywatch(lobbywatch: Lobbywatch, parliament: Parliament): { errors: string[]; notices: string[] } {
  const errors: string[] = [];
  const parliamentIds = new Set<number>();
  const lobbywatchIds = new Set<number>();
  for (const m of lobbywatch.members) {
    if (parliamentIds.has(m.parliament_id)) errors.push(`membre ${m.parliament_id} du Parlement en double`);
    if (lobbywatchIds.has(m.lobbywatch_id)) errors.push(`id Lobbywatch ${m.lobbywatch_id} en double`);
    if (m.ties < 0) errors.push(`membre ${m.parliament_id} : nombre de liens négatif (${m.ties})`);
    parliamentIds.add(m.parliament_id);
    lobbywatchIds.add(m.lobbywatch_id);
  }
  const councils = parliament.persons.filter((p) => p.council).sort((a, b) => a.id - b.id);
  const memberIds = new Set(councils.map((p) => p.id));
  const file = `data/${DATA_FILES.lobbywatch.file}`;
  const notices = [
    ...councils.filter((p) => !parliamentIds.has(p.id)).map((p) => `${p.firstName} ${p.lastName} (${p.id}) : pas de ligne dans ${file}`),
    ...[...parliamentIds].filter((id) => !memberIds.has(id)).map((id) => `ligne ${id} de ${file} : pas un membre actuel des conseils`),
  ];
  return { errors, notices };
}
