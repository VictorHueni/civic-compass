/*
 * Rules of `npm run check` on the declared interest ties of data/parliament-current.json (PRD-0001 US-30).
 * The schema already checks each tie's fields; these rules check what the schema cannot.
 * Messages are in French: the maintainers read them in French.
 */
import type { Parliament, ParliamentPerson } from "../src/types.ts";

function who(p: ParliamentPerson): string {
  return `personne ${p.id} (${p.firstName} ${p.lastName})`;
}

/** Every member of a council has a list (possibly empty); every tie names its organisation. */
export function checkInterests(parliament: Parliament): string[] {
  const errors: string[] = [];
  for (const p of parliament.persons) {
    if (p.activeInterests === null) {
      if (p.council) errors.push(`${who(p)} : liste des liens d'intérêts absente (null) pour un membre du ${p.council.abbreviation}`);
      continue;
    }
    p.activeInterests.forEach((t, i) => {
      if (t.designation.trim() === "") errors.push(`${who(p)} : lien ${i + 1} sans organisation (designation vide)`);
    });
  }
  return errors;
}

/** "liens d'intérêts déclarés : 1979, dont 933 rémunéré(s)", for the members of the councils. */
export function interestsSummary(parliament: Parliament): string {
  const ties = parliament.persons.filter((p) => p.council).flatMap((p) => p.activeInterests ?? []);
  return `liens d'intérêts déclarés : ${ties.length}, dont ${ties.filter((t) => t.isPaid).length} rémunéré(s)`;
}
