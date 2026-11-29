/*
 * Tests of the declared interests of federal members of Parliament (PRD-0001 US-29, US-30, Plan-0001-interests). Run: npm test.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DATA_FILES, type Interest, type ParliamentFile, type ParliamentPerson } from "../src/types.ts";
import { checkInterests, interestsSummary } from "./interests.ts";
import { checkFile, Report } from "./schema.ts";

const tie = (designation: string, isPaid: boolean, extra: Partial<Interest> = {}): Interest => ({
  designation,
  legalForm: { name: "Association" },
  function: { name: "Président/e" },
  body: { name: "Comité directeur" },
  isPaid,
  isAuthorityRepresentation: false,
  ...extra,
});

const member = (id: number, activeInterests: ParliamentPerson["activeInterests"]): ParliamentPerson => ({
  id,
  firstName: "Eva",
  lastName: "Keller",
  council: { abbreviation: "CN" },
  party: { shortName: "PLR" },
  canton: { abbreviation: "GE" },
  activeFederalCouncilMandates: [],
  activeInterests,
});

/** A small generated file: one member with two ties, one person outside the councils whose list the API gives as null. */
function parliamentFile(persons: unknown[] = [member(1, [tie("Union syndicale suisse, Berne", true), tie("Pro Natura", false)]), { ...member(2, null), council: null }]): ParliamentFile {
  return {
    _readme: "Généré.",
    parliament: {
      request: "GET https://ws.parl.ch/api/v1/persons (en-tête X-API-KEY)",
      api_docs: "https://ws.parl.ch/doc/v3/api-docs",
      terms_page: "https://www.parlament.ch/fr/",
      attribution: "Source : Services du Parlement de l'Assemblée fédérale, Berne",
      license: "Conditions des Services Web du Parlement",
      retrieved_on: "2026-11-29",
      persons: persons as ParliamentPerson[],
      party_mapping: { PLR: "PLR" },
    },
  };
}

function schemaErrors(file: unknown): string[] {
  const report = new Report();
  checkFile(file, DATA_FILES.parliament.schema, "data/parliament-current.json", report);
  return report.errors;
}

/* ---------- Schema of the ties in data/parliament-current.json (increment 01) ---------- */

test("a member's declared ties pass the Parliament file's schema", () => {
  assert.deepEqual(schemaErrors(parliamentFile()), []);
});

test("a tie whose paid flag is text fails, naming the field", () => {
  const bad = parliamentFile([member(1, [{ ...tie("Pro Natura", false), isPaid: "oui" } as unknown as Interest])]);
  assert.ok(schemaErrors(bad).some((e) => e.includes("isPaid")), schemaErrors(bad).join("\n"));
});

test("a tie with a field the slice does not request (start) fails", () => {
  const bad = parliamentFile([member(1, [{ ...tie("Pro Natura", false), start: "2019-12-02" } as unknown as Interest])]);
  assert.ok(schemaErrors(bad).some((e) => e.includes("start")), schemaErrors(bad).join("\n"));
});

test("a tie without its organisation fails, naming the field", () => {
  const { designation: _, ...rest } = tie("Pro Natura", false);
  const bad = parliamentFile([member(1, [rest as unknown as Interest])]);
  assert.ok(schemaErrors(bad).some((e) => e.includes("designation")), schemaErrors(bad).join("\n"));
});

test("a person without the list of ties fails", () => {
  const { activeInterests: _, ...rest } = member(1, []);
  const bad = parliamentFile([rest]);
  assert.ok(schemaErrors(bad).some((e) => e.includes("activeInterests")), schemaErrors(bad).join("\n"));
});

/* ---------- Rules of `npm run check` on the ties (increment 02) ---------- */

const real = JSON.parse(readFileSync(new URL("../data/parliament-current.json", import.meta.url), "utf8")) as ParliamentFile;

test("checkInterests passes on the committed file", () => {
  assert.deepEqual(checkInterests(real.parliament), []);
});

test("a member of a council without a list of ties fails; a person outside the councils may have none", () => {
  const p = parliamentFile([member(7, null), { ...member(8, null), council: null }]).parliament;
  assert.deepEqual(checkInterests(p), ["personne 7 (Eva Keller) : liste des liens d'intérêts absente (null) pour un membre du CN"]);
});

test("a tie whose organisation is empty or white space fails", () => {
  const p = parliamentFile([member(9, [tie("  ", true), tie("Pro Natura", false)])]).parliament;
  assert.deepEqual(checkInterests(p), ["personne 9 (Eva Keller) : lien 1 sans organisation (designation vide)"]);
});

test("the summary counts the councils' ties and the paid ones", () => {
  assert.equal(interestsSummary(parliamentFile().parliament), "liens d'intérêts déclarés : 2, dont 1 rémunéré(s)");
});
