/*
 * Builders of ballots and campaign financing for the tests (tools/campaign-financing.test.ts, tools/financing.test.ts,
 * tools/past-ballots.test.ts). Not a test file itself: `npm test` runs tools/*.test.ts only.
 */
import type { Ballot, BallotItem, CampaignFinancingFile } from "../src/types.ts";

export function item(id: string, financingId: number | null): BallotItem {
  return { id, short: id, title: id, kind: "popular_initiative", question: "?", yes: "", no: "", federal_council: null, url: "https://www.admin.ch/", parties: {}, financing_id: financingId };
}
export function ballot(...items: BallotItem[]): Ballot {
  return { date: "2026-11-29", label: "", voting_material: "", page: "https://www.admin.ch/", brochure: "https://www.admin.ch/", items, cantons: {}, sources: [] };
}
/** A small valid file: one item, a committee on each side, one donation by a company, one by a person, one removed. */
export function financingFile(): CampaignFinancingFile {
  return {
    _readme: "Généré.",
    campaign_financing: {
      source_page: "https://politikfinanzierung.efk.admin.ch/app/fr/",
      disclaimer: "Le CDF publie les déclarations telles qu'elles lui ont été remises.",
      retrieved_on: "2026-11-19",
      items: [
        {
          ballot_item: "avs",
          financing_id: 33,
          request: "https://politikfinanzierung.efk.admin.ch/api/frontend/latest/fr/downloads/financings/33?with_budget=true",
          declared_on: "2026-11-10",
          campaigns: [
            {
              actor_id: 374,
              actor: "Union syndicale suisse (USS)",
              actor_type: "Personne morale ou société de personnes",
              side: "yes",
              total: 225000,
              money_donations: 50000,
              in_kind_donations: 25000,
              events: 0,
              sales: 0,
              own_funds: 150000,
            },
            {
              actor_id: 625,
              actor: "Syndicat suisse des services publics (SSP)",
              actor_type: "Personne morale ou société de personnes",
              side: "no",
              total: 54221.27,
              money_donations: 1000,
              in_kind_donations: 19077.27,
              events: 0,
              sales: 0,
              own_funds: 34144,
            },
          ],
          donations: [
            { id: 4639, actor_id: 374, donor: { type: "company", name: "Schweizerischer Gewerkschaftsbund" }, value: 25000, kind: "in_kind", given_on: "2026-10-01" },
            { id: 4670, actor_id: 625, donor: { type: "person", first_name: "Anne", name: "Exemple" }, value: 25000, kind: "money", given_on: "2026-11-05" },
            { id: 4671, actor_id: 625, donor: { type: "removed" }, value: 20000, kind: "money", given_on: "2026-11-01" },
          ],
        },
      ],
    },
  };
}
