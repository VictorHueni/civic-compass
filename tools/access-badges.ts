/*
 * Rules of `npm run check` on data/access-badges.json, kept by hand (PRD-0001 US-34; README « Lobbies : recompter les
 * badges »). The schema already checks each entry's fields; these rules check what the schema cannot.
 * Messages are in French: the maintainers read them in French.
 */
import { COUNCILS, type AccessBadgeCount, type StateSite } from "../src/types.ts";

/** One count per council, never negative, with its evidence, and a register the page can link to. */
export function checkAccessBadges(badges: AccessBadgeCount[], stateSites: StateSite[]): string[] {
  const errors: string[] = [];
  const sites = new Map(stateSites.map((s) => [s.id, s]));
  const seen = new Set<string>();
  for (const b of badges) {
    if (seen.has(b.council)) errors.push(`${b.council} : conseil en double`);
    seen.add(b.council);
    const register = sites.get(b.register);
    if (!register) errors.push(`${b.council} : registre « ${b.register} » absent de data/state-sites.json`);
    else if (register.status !== "verified") errors.push(`${b.council} : le site renvoie vers le registre « ${b.register} », son lien doit être verified`);
    if (b.count < 0) errors.push(`${b.council} : nombre de badges négatif (${b.count})`);
    if (b.evidence.trim() === "") errors.push(`${b.council} : preuve du décompte vide (evidence)`);
  }
  for (const c of COUNCILS) if (!seen.has(c)) errors.push(`${c} : pas de décompte pour ce conseil`);
  return errors;
}
