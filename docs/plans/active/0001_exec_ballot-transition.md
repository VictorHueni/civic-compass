---
type: Implementation Plan
title: "Implementation Plan: Ballot transition, with past ballots kept"
description: "Moves the site from the ballot of 29.11.2026 to the next federal ballot of 28.02.2027 (owner's option A: switch now, each step « pas encore relevé » until its source publishes) and keeps past ballots with their items, recommendations and financing on a « Votations passées » page, PRD-0001 US-32. Kept ballots are committed files under data/ballots/<date>/, frozen except for removals and expired donations. 12 increments, 3 milestones."
tags: [implementation-plan, civic-compass, ballot, financing, past-ballots, transparency]
timestamp: 2026-11-29T18:00:00Z
status: done
owner: Victor Hueni
last_reviewed: 2026-12-01
review_interval: 30d
prd: docs/product-specs/prds/prd-0001-swiss-politics-launcher.md
---

# Implementation Plan: Ballot transition, with past ballots kept

## Summary

This plan builds the ballot transition of [PRD-0001](../../product-specs/prds/prd-0001-swiss-politics-launcher.md): story US-32 (past ballots kept with their financing, owner ruling 7 of [Research-0004](../../architecture/research/0004-lobby-and-influence-sources.md)), the switch of `data/ballot.json` to the federal ballot of 28.02.2027, and the fixes the first transition exposes (a hard-coded date, no warning when the ballot is past, no written procedure). It follows the owner-approved transition mockup (private canvas https://claude.ai/artifact/1hsU4htp82wXBWmUXBe4mP: artboard A1 the list, A2 an item's « Comparer » step, C « Votations passées »; option B, a waiting page, rejected). There is no slice design sheet: the mockup and this plan stand in for it, and the modules follow the campaign-financing slice (`docs/plans/active/0001_exec_campaign-financing.md`).

The milestones go in this order, one pull request each: M1 the kept ballots in the data and the check, M2 the switch to 28.02.2027, M3 the « Votations passées » page. The order is forced: the switch must not run before the archive exists, or `npm run check` forces the 29.11 financing off the site (`tools/financing.ts:193`, `checkFinancing`); and the site shows « scrutin passé » from 30.11.2026 (`src/site/ballot.ts:62`), so the switch comes before the page.

Out of scope: the Lobbies page (its stories record the approved Lobbies v2 mockup and its « dont rémunérés » note) and US-31.

Facts read on 2026-11-29 that shape the increments:

- **The next ballot.** The Federal Council's [communiqué of 28 October 2026](https://www.admin.ch/fr/newnsb/jySr77K8EibE) sets 28.02.2027 with 5 items: initiative foie gras (FF 2026 2712), initiative pour la démocratie (FF 2026 2714), arrêté AELE-Malaisie (FF 2026 1777), modification de la LENu (FF 2026 1772), extension des CCT et salaires minimaux (FF 2026 1770). The parties' recommendations, the Federal Council's explanations and the CDF budgets were not checked.
- **OFipo art. 17 counts from receipt, not from the vote.** « Le CDF publie les informations et les documents pendant 5 ans après leur réception » ([OFipo, RS 161.18, art. 17 al. 1](https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2022/490/20221023/fr/html/fedlex-data-admin-ch-eli-cc-2022-490-20221023-fr-html-3.html), read 2026-11-29). US-32, PRD §8 and ruling 7 say « five years after the vote ». The data holds no receipt date: `declared_on` is the date of the CDF's database at export (`src/types.ts`, `FinancedItem`), and each donation has `given_on`, which is on or before its receipt. For 29.11.2026 the earliest `given_on` is 2026-05-11 (item `armes`), the latest declaration date 2026-11-18. See decision 3.
- **The current ballot's files.** `data/ballot.json` is 8,960 bytes and `data/campaign-financing.json` 17,356 bytes: about 26 KB per kept ballot, before the build strips maintainer fields (`tools/maintainer-fields.ts`).
- **The build strips top-level files only.** `stripMaintainerFields` in `tools/build.ts` matches `data/<file>.json`, not a nested `data/ballots/<date>/<file>.json`; `npm run links` reads the top level of `data/` only (`tools/cli.ts:417`); `loadReferential` loads the fixed list `DATA_FILES` (`tools/cli.ts:74`). Each must learn the kept folders.
- **What « Aucune déclaration » means today.** `checkFinancing` requires a financing entry for every item with a `financing_id`, so the « Aucune déclaration publiée par le CDF » state (`src/site/financing.ts:64`) appears only for an item whose `financing_id` is null. Under option A every item of 28.02 starts with a null id while the CDF has not yet published, so that copy would claim what the site has not checked.
- **Hard-coded 29 November.** `DAY_LABEL` (`src/site/ballot.ts:32`) and the « Décider » step (« le dimanche 29 novembre », `src/site/ballot.ts:93`).
- **The scheduled CI runs the check.** `.github/workflows/links.yml` runs `npm test`, `npm run check` and `npm run links` every Monday, so a rule that starts failing on a date surfaces within a week without a visit.

Decisions this plan takes, each with its reason. All eight are the owner's of 2026-11-29, 3 to 8 confirmed one by one on this plan:

1. **Kept ballots are committed files** (owner, 2026-11-29, option 1). A kept ballot is the pair `data/ballots/<date>/ballot.json` and `data/ballots/<date>/campaign-financing.json`, copies of the two current files made by `npm run archive-ballot`, with the same schemas, bundled at build like the rest of `data/`. An expired or removed donor stays in the git history, as US-24 already accepts for media owners. Rejected: fetching the CDF data at build time in CI, which would make the build depend on the CDF site.
2. **Option A: switch now** (owner, 2026-11-29). The site moves to 28.02.2027 as soon as 29.11.2026 is archived; each step shows « pas encore relevé » until its source publishes and the maintainer records it, never « pas encore publié ».
3. **The donations of a kept ballot leave at its earliest `given_on` plus five years** (owner, 2026-11-29, option a). One date per ballot (11.05.2031 for 29.11.2026), shown on the page. It is never later than the CDF's own removal, since a donation is received after it is given; at worst a few months early. The committees' budgets stay: ruling 7 sends only the donations away, and a committee is not a person. Alternatives: the vote date plus five years, as the PRD says, which can keep a donor a few weeks longer than the CDF; or each donation on its own `given_on` plus five years, which empties a ballot line by line. US-32's third criterion, §8 and ruling 7 are amended with the article's wording.
4. **Kept financing is frozen; one command maintains it** (owner, 2026-11-29). `npm run campaign-financing` never touches `data/ballots/`. A new `npm run past-ballots`, without network, is the only writer of kept files: it applies `data/donor-removals.json` to every kept ballot (« une personne privée », as at generation) and drops the donations of a ballot whose date of decision 3 has passed, keeping its budgets and noting the date. `npm run check` fails, naming this command, when a kept ballot holds a removed or expired donor.
5. **A field not yet recorded is null** (owner, 2026-11-29). For a ballot just announced, `question`, `yes` and `no` of an item, and `brochure` and `voting_material` of the ballot, become nullable, and the site says « pas encore relevé ». Each item gains `kind` (« Initiative populaire », « Arrêté fédéral », « Modification de loi »), shown on A1 and A2 and read from the communiqué. The null `financing_id` copy becomes « Aucune déclaration du CDF relevée pour cet objet (consulté le JJ.MM.AAAA) », true whether the CDF has not published yet or will publish nothing.
6. **Cantonal items not yet recorded are null** (owner, 2026-11-29). `CantonBallot.items` becomes nullable: `null` is « pas encore relevé », `[]` stays « aucun objet cantonal retrouvé ». For 28.02.2027, VS, FR, NE and JU keep their general voting page (their 29.11 URLs are not ballot-specific) with `items: null`; VD and GE, whose 29.11 URLs are ballot-specific, get their general voting page only if it answers on the day of the switch, else no entry and the existing fallback (`src/site/ballot.ts:25`). The note reads « objets cantonaux pas encore relevés » with the canton's link. The cantons' 29.11 pages stay in the kept ballot. Rejected: `cantons: {}`, which shows « aucun objet cantonal retrouvé » and sends every canton to ch.ch.
7. **Route and menu** (owner, 2026-11-29). The page is `#past-ballots/<scope>`, like every page: the router reads `#<page>/<scope>` and rewrites the address on each render (`src/site/app.ts:75`, `:100`), so the kept ballot and item open as page state, as the ballot page's item does, never in the address. The menu entry goes in « Je veux... » right after the next ballot, long label « Revoir les votations passées », short « Votations passées ». A kept item shows « Comprendre », « Comparer » and « Suivre l'argent » as they stood, without « Décider ». Rejected: `#past-ballots/<date>/<item>`, which the router would overwrite; the entry under « Transparence », since the page is looked up for a vote first.
8. **No new URL for results** (owner, 2026-11-29). « Résultats officiels » links the kept ballot's own `page` (`https://www.admin.ch/fr/votation-populaire-du-29-novembre-2026`, HTTP 200 on 2026-11-29, checked every Monday by `npm run links`), and « Swissvotes » the `swissvotes` entry of `data/tools.json` (`verified`); the home page's « Résultats du 29 novembre 2026 » of A1 links the latest kept ballot's `page` too. The mockups' other addresses are not used (no URL in `src/site`, `CLAUDE.md`). Whether that page shows the results could not be checked on the vote day: increment 11 checks it, and if it does not, the owner is offered admin.ch's results page as a new referential entry with its evidence. **Owner ruling of 2026-12-01:** on that day neither the kept ballot's admin.ch page nor the item pages nor the Federal Chancellery's `https://www.bk.admin.ch/fr/votation-populaire?date=2026-11-29` showed figures (only a link to the press conference); the link stays the kept ballot's `page`, labelled « Page officielle du scrutin » rather than « Résultats officiels », and the home page's link reads « Le scrutin du 29 novembre 2026 »; Swissvotes stays for the results. A results page is proposed as a new entry once one is verified to show them.

Principles:

1. One increment equals one coherent change set.
2. Every increment is test-driven: write-first tests observed red, then a green test gate.
3. **The pure modules carry the logic.** The rules on kept ballots live in one module, `tools/past-ballots.ts` (design pass of 2026-11-29, owner-approved), whose interface is four functions: `checkPastBallots(folders, next, removals, today)` (every rule, returning the valid kept ballots and the errors), `maintainPastBallots(kept, removals, today)` (what `npm run past-ballots` would write, pure), `ballotState(next, kept, today)` (« upcoming », « to-archive » or « archived », for the check's notice and the archive's refusal) and `runArchiveBallot(next, kept, today, deps)` (the copy passed in). The check derives its removal and expiry errors from `maintainPastBallots`, so it fails exactly when the command would write, and those two rules exist once. The module never reads the disk: `tools/cli.ts` reads `data/ballots/*/` into `{ name, ballot, financing }` and writes what the module returns, as for the other commands; the folder name `ballots` is a constant next to `DATA_FILES` in `src/types.ts`, read by the check, the links and the build. The next ballot's status lines and the past page's summaries (`src/site/ballot-model.ts`, `src/site/past-ballots-model.ts`) are unit-tested with `node --test`. The code that writes HTML is exempt from red-first and checked on the built site, as elsewhere.
4. **A kept ballot is never retyped.** It is copied by a command, then changed only by `npm run past-ballots`; its URLs stay checked by `npm run links`.
5. **Never claim what was not checked.** An empty field says « pas encore relevé », what the site recorded, never what the source did or did not publish.
6. **The site keeps working from disk.** The kept ballots are bundled at build time; `dist/index.html` works opened from disk with the network cut after every milestone (goal 4).

**Overall Status:** done
**Current Increment:** none (all done)

## Increment Plan

### Increment 01: Kept ballots loaded and checked

**Status:** done

As built (2026-11-29): a kept date equal to the next ballot's passes, since between increment 04's archive and increment 07's switch `data/ballot.json` still holds the archived ballot; the first rule (« on or after ») would have failed the check in that interval, found by running the check on a scratch copy of `data/` with a kept folder. `checkFinancing` gained an optional `origin` (the ballot file and the remedy in its messages), so that a kept ballot's mismatch says « rétablir le dossier depuis git, ne jamais le régénérer » instead of « relancer npm run campaign-financing »; its messages for `data/ballot.json` are unchanged. Kept ballots are checked against no removal here: increment 03's `maintainPastBallots` owns that rule. Two items with different CDF ids give one error, not two, as `checkFinancing` already did.

Scope:

1. **Write first, expect red:** new `tools/past-ballots.test.ts` (no test covers kept ballots; the builders `item()` and `ballot()` of `tools/campaign-financing.test.ts` and `financingFile()` of `tools/financing.test.ts` move to a shared `tools/test-ballots.ts`, as `tools/test-zip.ts` was, and both files import them). Cases of `checkPastBallots(folders, next, removals, today)`:
   - A folder whose files pass their schemas and `checkFinancing` gives no error and one kept ballot; several come back latest first.
   - A folder name that is not its ballot's `date`, and a kept date after the next ballot's date, each fail, naming the folder (two folders cannot share a name, so no duplicate rule); a kept date equal to the next ballot's passes, the state between the archive and the switch.
   - A folder missing either file, or with a file that fails its schema, fails, naming the folder and the file, and is left out of `kept` (decision 4 drops the donations, never the file).
2. `src/types.ts`: `PAST_BALLOTS_DIR = "ballots"`. `tools/past-ballots.ts` (new): `KeptFolder`, `Kept`, `checkPastBallots`, validating with the schemas of `DATA_FILES.ballot` and `DATA_FILES.campaign_financing` through `checkFile`. `tools/cli.ts`: a reader of `data/ballots/*/` (a missing or unreadable file is `undefined`), `cmdCheck` adds the errors and « votations passées : N » to its summary line.
3. `tools/cli.ts`: `cmdLinks` also walks `data/ballots/*/*.json`, labelled `data/ballots/<date>/<file>`.

Primary files:

1. `tools/past-ballots.ts` (new), `tools/past-ballots.test.ts` (new), `tools/test-ballots.ts` (new)
2. `tools/campaign-financing.test.ts`, `tools/financing.test.ts`
3. `tools/cli.ts`

Test gate:

1. `npm test`
2. `npm run check` (no kept ballot yet: « votations passées : 0 »)

Exit criteria:

1. A kept ballot whose files disagree with each other fails the check.
2. `npm run links` lists the same 254 links as on 2026-11-29 (no kept ballot yet).

### Increment 02: The date the donations leave

**Status:** done

As built (2026-11-29): the date on the committed file is a literal, « 2031-05-11 » (earliest `given_on` 2026-05-11, item `armes`), not recomputed by the test, so that it cannot agree with the code by construction. The case without donations passed on first run, its branch written in slice 1 because TypeScript requires handling an empty list; a mutation (the branch returning a date) turned it red, so it guards the branch.

Scope:

1. **Write first, expect red:** extend `tools/financing-model.test.ts`: `donationsLeaveOn(financing)` gives the earliest `given_on` plus five years (« 2031-05-11 » on the committed file, read by the test, not typed), a 29 February plus five years gives the 28 February, a financing without donations gives null.
2. `src/site/financing-model.ts`: `donationsLeaveOn` (shared by `maintainPastBallots` and the page, as `financingView` is).

Primary files:

1. `src/site/financing-model.ts`, `tools/financing-model.test.ts`

Test gate:

1. `npm test && npm run check`

Exit criteria:

1. The rule uses decision 3 as the owner confirmed it; if the owner chose another rule, the tests name it.

### Increment 03: `npm run past-ballots`

**Status:** done

As built (2026-11-29): each write carries `pending`, the words of what it does (« 1 donateur retiré à sa demande », « 3 dons de plus de cinq ans (OFipo art. 17), à retirer le 2031-10-01 »), from which the command's log and the check's error are both made; the check's error gives the count, not the fingerprint's start, since the removal is already identified in `data/donor-removals.json`. Expiry wins over removals: an expired ballot is emptied in one write. Two cases passed on first run and were proved by mutation: a ballot already emptied has neither a date nor a donor, and « nothing to change » rests on the `count === 0` guard, whose removal turned two tests red. End to end on a scratch copy of `data/` with `data/ballots/2026-11-29/` and a real donor's removal (fingerprint only, the name piped from the file to `media-fingerprint`, never printed): the check failed on the kept file, `npm run past-ballots --data` wrote it, the name was gone, the check then failed only on the current `data/campaign-financing.json`, which `npm run campaign-financing` owns; a second run said « rien à changer ». So a removal needs both commands: increment 08 writes it in the README.

Scope:

1. **Write first, expect red:** extend `tools/past-ballots.test.ts`. Cases of `maintainPastBallots(kept, removals, today)`:
   - A kept donor matching a removal comes back « removed » with value, receiver and date kept, as `applyRemovals` does at generation; the log counts removals and never holds a name.
   - On or after `donationsLeaveOn`, a kept ballot comes back with its donations emptied, its campaigns kept and `donations_left_on` set to that date; the day before, nothing comes back.
   - Nothing to change gives no write; a ballot already emptied is not written again.
   - Cases of `checkPastBallots`: it fails exactly when `maintainPastBallots` would write, one error per kept ballot naming the reason (« donateur retiré (empreinte 1a2b3c4d5e6f…) » or « dons de plus de cinq ans (OFipo art. 17) ») and « relancer npm run past-ballots », never a name.
2. `tools/campaign-financing.ts`: `applyRemovals` exported. `src/types.ts`: `CampaignFinancing.donations_left_on` (date, optional) and its schema. `tools/past-ballots.ts`: `maintainPastBallots`, and `checkPastBallots` calling it. `tools/cli.ts`: the command `past-ballots` (reads the folders through the increment 01 reader, writes each returned file into `data/ballots/<date>/`, prints the log) and `HELP`; `package.json`: `"past-ballots": "node tools/cli.ts past-ballots"`.

Primary files:

1. `tools/past-ballots.ts`, `tools/past-ballots.test.ts`
2. `tools/campaign-financing.ts`, `src/types.ts`, `tools/cli.ts`, `package.json`

Test gate:

1. `npm test && npm run past-ballots && npm run check`

Exit criteria:

1. A removed or expired donor in any kept ballot fails the check, and one command, without network, clears it.

### Increment 04: `npm run archive-ballot` and the past-date notice

**Status:** done

As built (2026-11-29, code): `deps.copy` takes paths relative to `data/` (`ballot.json` to `ballots/2026-11-29/ballot.json`); the adapter creates the folder and copies with `COPYFILE_EXCL`, so it never overwrites a kept file even if called outside `runArchiveBallot`. The tools keep their own `swissDate`, since `src/site/dom.ts` needs the DOM types the tools' project does not compile. On 2026-11-29 the real command refused (« n'a pas encore eu lieu »); on a scratch copy of `data/` with the ballot dated 22.11.2026 the check gave the « est passé » notice, the archive copied both files byte for byte (`cmp`), the check then said « votations passées : 1 » with the « est archivé » notice, and a second run refused. Scope 3 on 2026-12-01: the real `npm run archive-ballot` copied both files into `data/ballots/2026-11-29/` (`cmp` identical to `data/ballot.json` and `data/campaign-financing.json`); `npm run check` exit 0 with « votations passées : 1 » and the notice « le scrutin du 29.11.2026 est archivé : passer au suivant (README) »; `npm test` 169 pass, 0 fail; `npm run links` 254 links, 0 broken, 4 to check by hand (agefi, anneepolitique, 24heures, tdg), as before.

Scope:

1. **Write first, expect red:** extend `tools/past-ballots.test.ts`:
   - `ballotState(next, kept, today)` is « upcoming » up to and including the vote day, « to-archive » after it while no kept ballot has its date, « archived » once one has.
   - `runArchiveBallot(next, kept, today, deps)` in « to-archive » asks `deps.copy` for `data/ballot.json` and `data/campaign-financing.json` into `data/ballots/<date>/` and exits 0; in the other two states it copies nothing and exits 1, the log saying why (« le scrutin du JJ.MM.AAAA n'a pas encore eu lieu », « … est déjà archivé »).
2. `tools/past-ballots.ts`: both. `tools/cli.ts`: the command `archive-ballot` (its `copy` is `mkdirSync` plus `copyFileSync`, byte for byte), `HELP`, and in `cmdCheck` an « Avis (ne bloque pas) » from `ballotState`: « le scrutin du JJ.MM.AAAA est passé : npm run archive-ballot, puis passer au suivant (README) » or « … est archivé : passer au suivant (README) »; `package.json`: `"archive-ballot"`.
3. On 30.11.2026 or later, run `npm run archive-ballot` for real and commit the kept copy.

Primary files:

1. `tools/past-ballots.ts`, `tools/past-ballots.test.ts`, `tools/cli.ts`, `package.json`
2. `data/ballots/2026-11-29/ballot.json` (new), `data/ballots/2026-11-29/campaign-financing.json` (new)

Test gate:

1. `npm test && npm run check && npm run links`

Exit criteria:

1. `cmp` finds both kept files identical to the current ones; `npm run check` says « votations passées : 1 » and prints the « est archivé » notice.

Prediction:

1. `data/ballots/2026-11-29/` created with the two files, identical to `data/ballot.json` and `data/campaign-financing.json`; no other data file changes. `npm run links` checks the same URLs, now also found under `data/ballots/2026-11-29/`.

### Increment 05: A ballot not yet documented

**Status:** done

As built (2026-12-01, code): enum values in English per `CLAUDE.md`, `popular_initiative`, `federal_decree`, `law_amendment`; the kinds of 29.11.2026 read on its admin.ch page (HTTP 200 on 2026-12-01): `avs` « l'arrêté fédéral sur le financement additionnel de l'AVS », `feux` and `couples` « l'initiative populaire », `armes` « la modification de la loi fédérale sur le matériel de guerre ». `ballotStatus` says « oui » for the explanations when the brochure and every item's question, yes and no are recorded, for the parties when every item has one, and for the CDF budgets as soon as one item has them (the CDF may publish none for an item, decision 5). `dayLabel` writes « 1er » for the first of the month. The type checker forced three lines of increment 06 into this one, each keeping the 29.11 page unchanged: `src/site/ballot.ts` leaves out the brochure link and the voting-material step while null, and a canton with `items: null` shows « objets cantonaux pas encore relevés » with its link, never « aucun objet cantonal retrouvé »; `src/site/app.ts` reads `items?.length`. `npm test` 179 pass, 0 fail; `npm run check` exit 0; `npm run build` exit 0.

Scope:

1. **Write first, expect red:** extend `tools/financing.test.ts::errorsOf` with the ballot schema (no test checks `BALLOT_SCHEMA` yet; it already takes a schema): an item with `question`, `yes` and `no` null and a ballot with `brochure` and `voting_material` null pass; an item without `kind`, or with an unknown `kind`, fails; a canton with `items: null` passes. New `tools/ballot-model.test.ts` (no model of the ballot page exists): `ballotStatus(ballot, financing)` gives the four lines of A1 (« Les objets et leurs titres officiels : oui », « Les explications du Conseil fédéral », « Les mots d'ordre des partis », « Les budgets de campagne (CDF) », each « oui » or « pas encore relevé »); `dayLabel("2027-02-28")` gives « Dimanche 28 février 2027 ».
2. `src/types.ts`: the nullable fields (`CantonBallot.items` included) and `BallotItem.kind` with `BALLOT_ITEM_KINDS`; `data/ballot.json` and the kept copy of 29.11 gain `kind` (the kept file's only change ever made by hand, in this increment, because the schema needs it; to be recorded in its commit). `src/site/ballot-model.ts` (new): `ballotStatus`, `dayLabel`.

Primary files:

1. `src/types.ts`, `src/site/ballot-model.ts` (new)
2. `tools/financing.test.ts`, `tools/ballot-model.test.ts` (new)
3. `data/ballot.json`, `data/ballots/2026-11-29/ballot.json`

Test gate:

1. `npm test && npm run check`

Exit criteria:

1. A ballot announced with titles only passes the check.

Prediction:

1. `data/ballot.json` and `data/ballots/2026-11-29/ballot.json`: each item gains `kind`; nothing else.

### Increment 06: The ballot page's empty states

**Status:** done

As built (2026-12-01, code): the kicker from `dayLabel`, « Décider » from the same date in the middle of the sentence (« le dimanche 28 février 2027 », the year now shown); the list and each item's kicker show the item's `kind` (`KIND_LABEL` in `src/site/ballot-model.ts`), and the list shows the question, or the title while it is null; A1's box sits after the cantonal note, before the list. « Comprendre » without yes and no: « Le site affiche le titre officiel et le lien vers la source du Conseil fédéral ; la question et les arguments suivent avec ses explications. » (A2's note, « source » rather than « communiqué », since `url` is the item's page once it answers), and « Recommandation du Conseil fédéral : pas encore relevée. » while neither the recommendation nor the brochure is recorded. « Comparer » without any recommendation: A2's list of the national parties by `abbr`, each « pas encore relevé ». A null `financing_id`: decision 5's copy. The cantonal note of decision 6 came with increment 05. Checked from disk at 360 px with a scratch capture adapted from `docs/plans/active/transparency-media/capture-screens.ts`, three builds: `main`, this branch on the 29.11 data (text differs only by the kinds and the year in « Décider »; the kicker reads the same, now derived), and a scratch copy whose ballot holds A1's five titles and kinds with every other field null (A1 and A2 matched; no horizontal scroll on any screen). `grep -rn "29 novembre" src/site` is empty; `npm test` 179 pass, 0 fail; `npm run check` and `npm run build` exit 0.

Scope:

1. Exempt from red-first: HTML only, its logic tested in increment 05; checked on the built site at 360 px against artboards A1 and A2.
2. `src/site/ballot.ts`: the kicker from `dayLabel(ballot.date)` (`DAY_LABEL` removed); A1's box « Ce que le site affiche aujourd'hui » from `ballotStatus`, shown while a line says « pas encore relevé »; the item list with its `kind`; « Comprendre » without question, yes and no shows A2's note; « Comparer » with no recommendation for the item shows A2's list of parties « pas encore relevé » instead of the half-circle; « Décider » names the day from the date and leaves out the voting material while it is null.
3. `src/site/financing.ts`: the null `financing_id` copy of decision 5. The cantonal note of decision 6.

Primary files:

1. `src/site/ballot.ts`, `src/site/financing.ts`, `css/` (if a class is needed)

Test gate:

1. `npm test && npm run check && npm run build`; the built site opened from disk at 360 px on the 29.11 data shows no change except the kicker and the « Décider » day, derived from the date.

Exit criteria:

1. No « 29 novembre » left in `src/site/` (`grep -rn "29 novembre" src/site` is empty).

### Increment 07: Switch to 28.02.2027

**Status:** done

As built (2026-12-01, data): read on the day with the link checker's headers (plain curl gets 403 from admin.ch): the communiqué answers 200 and lists the five items as on 2026-11-29; `https://www.admin.ch/fr/votation-populaire-du-28-fevrier-2027` answers 404 and no item page was found (the communiqué links none, admin.ch's VoteInfo page lists none, a web search found none), so `page`, each item's `url` and `sources` are the communiqué. Titles are the communiqué's, `short` A1's; ids `foie-gras`, `democratie`, `aele-malaisie`, `lenu`, `cct`. All six cantons get a general page with `items: null`, each answering 200 on the day: VS, FR, NE and JU their 29.11 URLs, VD `https://www.vd.ch/etat-droit-finances/votations-et-elections`, GE `https://www.ge.ch/votations/`. `_readme` says what null means. `npm run campaign-financing` exit 1 as designed (written, five items without a CDF id), `items` empty, `retrieved_on` 2026-12-01, the disclaimer unchanged, and no « Attention » line: the CDF's tree lists no item of 28.02.2027. Two changes outside the prediction: the tests that used the current files as the 29.11 worked example (`tools/financing-model.test.ts`, `real()` in `tools/financing.test.ts`) now read the kept copy in `data/ballots/2026-11-29/`, assertions unchanged; and the list's title is `ballot.label`, as on A1, the count opening the lede, since no page showed the label the exit criterion names. `data/ballots/` unchanged. `npm test` 179 pass, 0 fail; `npm run check` exit 0, the « est archivé » notice gone; `npm run links` 257 links, 0 broken, 4 to check by hand (agefi, anneepolitique, 24heures, tdg); `npm run build` exit 0; from disk at 360 px the list, A1's box and the five items with their kinds, each step as A2, no horizontal scroll.

Scope:

1. Exempt from red-first: data only, under the rules of increments 01 to 05.
2. Requires increment 04's kept copy of 29.11.2026.
3. `data/ballot.json`: the ballot of 28.02.2027 from the communiqué, read again on the day: label, date, `page` (the admin.ch page of the ballot only if it answers, else the communiqué), the five items with `id`, `short`, `title`, `kind`, `url` (the item's admin.ch page if it answers, else the communiqué), `question`, `yes`, `no`, `federal_council`, `brochure`, `voting_material` null unless published, `parties` `{}`, `financing_id` null, `cantons` as decision 6 (VS, FR, NE, JU with their general page and `items: null`; VD and GE only with a general page that answers), `sources` the communiqué. No URL typed without having answered (CLAUDE.md).
4. Run `npm run campaign-financing` (items empty, the CDF's tree warned about if it already lists 28.02.2027), then `npm run check` and `npm run links`.

Primary files:

1. `data/ballot.json`, `data/campaign-financing.json`

Test gate:

1. `npm test && npm run check && npm run links && npm run build`, then the built site from disk at 360 px matches A1 and A2.

Exit criteria:

1. The home page shows « Votation populaire du 28 février 2027 », 5 items, and each step « pas encore relevé »; `data/ballots/2026-11-29/` is unchanged (`git diff --stat` names only the two files above).

Prediction:

1. `data/ballot.json`: replaced by 28.02.2027. `data/campaign-financing.json`: `items` empty, `retrieved_on` today, the disclaimer as the CDF gives it. No other file changes.

### Increment 08: The transition procedure in the README

**Status:** done

As built (2026-12-01, docs): `README.md` gains « Passer au scrutin suivant » after « Outil local » (archive, the next ballot from the communiqué with null for what is not published, `npm run campaign-financing`, the gate, then each step as its source publishes), the `data/ballot.json` entry says what null means, a `data/ballots/<date>/` entry, the two commands in « Outil local »; « Financement des campagnes : corrections et retraits » gains « Les scrutins gardés » (the five-year rule with OFipo art. 17 al. 1, wording read again on Fedlex on 2026-12-01) and `npm run past-ballots` in step 3 of a removal; the sentence « les donateurs d'un scrutin passé quittent le site avec lui » is replaced, since a kept ballot now keeps them. `CLAUDE.md`: `data/ballots/` is never edited by hand. Milestone M2 done.

Scope:

1. Exempt from red-first: documentation only.
2. `README.md`: a section « Passer au scrutin suivant » (after the vote: `npm run archive-ballot`, edit `data/ballot.json` from the communiqué with null for what is not published, `npm run campaign-financing`, `npm run check`, `npm run links`; then fill each step as its source publishes); « Financement des campagnes : corrections et retraits » gains `npm run past-ballots` for kept ballots (a removal is applied by `npm run campaign-financing` then `npm run past-ballots`, increment 03) and the five-year rule. `CLAUDE.md`: `data/ballots/` is never edited by hand (`npm run archive-ballot`, `npm run past-ballots`).

Primary files:

1. `README.md`, `CLAUDE.md`

Test gate:

1. `npm run check && npm run links`

Exit criteria:

1. The README names every command and file the transition touches.

### Increment 09: The kept ballots in the bundle

**Status:** done

As built (2026-12-01, code): `pastBallotsForSite(dataDir)` returns `PastBallot[]` (new in `src/types.ts`: `ballot` and `financing`), reading the folders without validating them, which `npm run check` does. The declaration is `src/site/past-ballots-data.d.ts`, not `past-ballots.d.ts`: TypeScript ignores a `.d.ts` next to a `.ts` of the same name, and increment 11 creates `src/site/past-ballots.ts`. esbuild drops `pastBallots` while no page reads it, so the shipped bundle is unchanged (697,302 bytes) until increment 11; the exit criterion was checked on a build with a temporary reader in `src/site/main.ts`, reverted: 712,913 bytes (+15,611), the 29.11 label and its committees present, `politikfinanzierung.efk.admin.ch/api` 0 times, `_readme` and `fingerprint` only in the schema code, as without the reader. `npm test` 181 pass, 0 fail; `npm run check` and `npm run build` exit 0.

Scope:

1. **Write first, expect red:** extend `tools/maintainer-fields.test.ts`: `pastBallotsForSite(dataDir)` returns the kept ballots latest first, each with its ballot and financing passed through `parseForSite` (no `_readme`, `request` or `fingerprint`), and an empty list for no folder.
2. `tools/maintainer-fields.ts`: `pastBallotsForSite`; `tools/build.ts`: an esbuild plugin resolving the import `past-ballots` to that list as JSON; `src/site/past-ballots.d.ts` (new) types it; `src/site/referential.ts`: `pastBallots`.

Primary files:

1. `tools/maintainer-fields.ts`, `tools/maintainer-fields.test.ts`
2. `tools/build.ts`, `src/site/referential.ts`, `src/site/past-ballots.d.ts` (new)

Test gate:

1. `npm test && npm run check && npm run build`, and `grep -c "politikfinanzierung.efk.admin.ch/api" dist/js/site.js` is 0 (no `request` in the bundle).

Exit criteria:

1. `dist/js/site.js` holds the ballot of 29.11.2026 and its financing, without maintainer fields; its size is recorded in the commit.

### Increment 10: What the past page shows

**Status:** done

As built (2026-12-01, code): `pastBallotView(kept)` returns ISO dates; the page formats them (`swissDate`) and writes « dons retirés le JJ.MM.AAAA » from `donations_left_on`. Recommendation counts, the Federal Council's and the budgets are asserted against artboard C (a kept ballot's budgets never change); the donations are read from the kept file by the test, since `npm run past-ballots` empties them on 11.05.2031. `donations_leave_on` is `donationsLeaveOn(financing)`, null by itself once the donations are emptied. Artboard C's « jusqu'au 29.11.2031, cinq ans après le vote » predates decision 3: the page will say 11.05.2031. An item without CDF declaration gives `budgets: null`. Mutations: free not counted, sides swapped, latest declaration date, donations of one item, either date dropped, an item's total zeroed, zero budgets for null: each turned a test red. `npm test` 186 pass, 0 fail; `npm run check` exit 0.

Scope:

1. **Write first, expect red:** new `tools/past-ballots-model.test.ts` (no model of the page exists), on the kept 29.11 files: `pastBallotView(kept)` gives per item the counts of recommendations (« AVS et TVA » : 5 oui, 4 non; « Feux d'artifice » : 4 oui, 3 non, 1 liberté de vote), the Federal Council's, the budgets per side (`financingView`), and the number and total of donations; per ballot the declaration dates, the retrieval date and `donationsLeaveOn`; a ballot whose donations left gives « dons retirés le JJ.MM.AAAA » and keeps the budgets. Figures read from the kept files by the test, not typed.
2. `src/site/past-ballots-model.ts` (new): `pastBallotView`.

Primary files:

1. `src/site/past-ballots-model.ts` (new), `tools/past-ballots-model.test.ts` (new)

Test gate:

1. `npm test`

Exit criteria:

1. Every figure of artboard C comes from the model.

### Increment 11: The « Votations passées » page

**Status:** done

As built (2026-12-01, code): decision 8 as ruled by the owner on 2026-12-01 (see the decision). `src/site/ballot.ts` exports `understandHtml(ballot, item)`, `compareHtml(item, sources)` and `drawMiniHemicycle(root, item, selected, onSelect)`, the half-circle drawn in a given container rather than by element id, since both pages stay in the DOM; `financingHtml(financing, id, subject)` in `src/site/financing.ts`. The past page uses its own `data-past-*` attributes so that the ballot page's click handler never catches its buttons. « Comparer » of a kept item lists the ballot's `sources` (« Sources de ce scrutin »). The scope bar is hidden on the page, as on Médias: past ballots are federal. The next ballot's page gains, under its list, « Le scrutin du 29 novembre 2026 » and a link to the page. The source line says « jusqu'au 11.05.2031, cinq ans après le premier don déclaré », decision 3, where artboard C said 29.11.2031. Checked from disk at 360 px with every host unresolvable: the menu entry, the list (artboard C's figures), item 2's three steps with a party selected in the half-circle, and the next ballot's page, whose text is unchanged but for the new link; no horizontal scroll. `dist/js/site.js` 722,334 bytes, `politikfinanzierung.efk.admin.ch/api` absent. `npm test` 186 pass, 0 fail; `npm run check` and `npm run build` exit 0.

Scope:

1. Exempt from red-first: HTML only, its logic tested in increment 10; checked on the built site at 360 px against artboard C.
2. `index.html` and `src/site/app.ts`: the page `past-ballots` and its menu entry (decision 7). `src/site/ballot.ts`: A1's « Résultats du JJ mois AAAA » link to the latest kept ballot's `page` (decision 8), checked first to show the results; if it does not, stop and offer the owner a referential entry. `src/site/past-ballots.ts` (new): the list of artboard C (latest first, per item its summary line, the CDF source line with « Les dons restent sur le site jusqu'au JJ.MM.AAAA », « Résultats officiels » and « Swissvotes » of decision 8, the removal box with the US-27 address, the closing line on Swissvotes); a kept item, opened as page state, with « Comprendre », « Comparer » (with the ballot's `sources`) and « Suivre l'argent » from the kept files. `src/site/ballot.ts` and `src/site/financing.ts` take the ballot and its financing as arguments instead of the module's `ballot` and `campaignFinancing`, so both pages share them.

Primary files:

1. `index.html`, `src/site/app.ts`, `src/site/past-ballots.ts` (new)
2. `src/site/ballot.ts`, `src/site/financing.ts`, `css/` (if a class is needed)

Test gate:

1. `npm test && npm run check && npm run build`, then from disk with the network cut at 360 px: the menu entry, the list, one kept item's three steps, the next ballot unchanged.

Exit criteria:

1. The page matches artboard C, its dates following decision 3; no horizontal scroll at 360 px.

### Increment 12: Close the slice

**Status:** done

As built (2026-12-01, docs): PRD-0001 US-32 done, each criterion ticked with its « As built », the third reworded with OFipo art. 17 al. 1 (decision 3) and the fifth with the owner's ruling of 2026-12-01 on decision 8; §8 records decision 3's wording and decisions 1 and 2; US-27's fourth criterion and US-01's first carry their « As built ». Research-0004 ruling 7 amended with the article's wording, in its changelog. Plan and milestones M1 to M3 done.

Scope:

1. Exempt from red-first: documentation only.
2. PRD-0001: US-32 ticked and marked done, each departure written as « As built » on its criterion; its third criterion and §8 take decision 3's wording of OFipo art. 17; US-27's fourth criterion drops « until US-32 is built »; §8 records option A (decision 2) and the storage ruling (decision 1); US-01's first criterion notes that a field not yet recorded reads « pas encore relevé ».
3. Research-0004: ruling 7 gains the article's wording and decision 3, in the change log.
4. This plan marked done, each increment's « As built » written.

Primary files:

1. `docs/product-specs/prds/prd-0001-swiss-politics-launcher.md`
2. `docs/architecture/research/0004-lobby-and-influence-sources.md`
3. `docs/plans/active/0001_exec_ballot-transition.md`

Test gate:

1. `npm test && npm run check && npm run build && npm run links`

Exit criteria:

1. Every criterion of US-32 is ticked or carries its reason.

## Delivery Rules

1. One increment per commit.
2. **Commit scope:** `ballot`, the capability this slice changes (the repository has no capability map; earlier slices used `media`, `financing` and `interests` the same way). The increment goes in a `Refs: Plan-0001-ballot-transition increment NN` trailer, never in the scope.
3. Each increment must be independently runnable and reversible.
4. Tests named in Scope are written or extended first and observed failing before the implementation lands; the commit message records the red run (failing test names) and the green run. A write-first test that already passes is wrong or redundant: fix it, or log why. An increment whose tests were written after its code is not done. Exempt increments say `Exempt from red-first: <reason>` in Scope. To prove a red run, stash only the implementation file, never the tests.
5. Every commit is gated with `npm run check && npm test` first; a failing check is never committed.
6. One pull request per milestone, merged on a green CI (`npm test`, `npm run check`, `npm run links`); the branch says what the change does (`feat/kept-past-ballots`, `feat/switch-to-next-ballot`, `feat/past-ballots-page`). Watch the checks, then merge in a separate call.
7. Code, file names, keys and enum values in English; everything shown on the site, the tool's messages and the data values in French; no long dash in any text (`CLAUDE.md`).
8. No item, recommendation, URL or amount typed without a source: the next ballot comes from the communiqué, kept ballots from the commands. A removed donor's name never appears in a file, an output, a commit, a PR or an issue (`CLAUDE.md`).
9. Increment 04's real run and increment 07 wait until 30.11.2026 or later; `npm run archive-ballot` refuses earlier.

## Milestone Chunks (Standalone Delivery Groups)

| Milestone | Increments | Status | Coherent Outcome | Standalone Test Gate | Exit Criteria | Commit Guidance |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| M1: Kept ballots (US-32 data) | 01-04 | done | `data/ballots/<date>/` loaded, checked and link-checked; the five-year rule; `npm run past-ballots` applies removals and expiry; `npm run archive-ballot` keeps 29.11.2026; a notice when the ballot is past | `npm test && npm run check && npm run links` | 29.11.2026 kept byte for byte; a removed or expired donor in a kept ballot fails the check | `feat(ballot): …`, PR "feat(ballot): keep past ballots with their financing" |
| M2: Switch to 28.02.2027 | 05-08 | done | The site shows 28.02.2027 with option A's « pas encore relevé » on each step; no hard-coded date; the procedure written | `npm test && npm run check && npm run links && npm run build`, from disk at 360 px | Matches A1 and A2; the kept 29.11 files unchanged | PR "feat(ballot): move to the ballot of 28 February 2027" |
| M3: « Votations passées » (US-32 page) | 09-12 | done | The page lists 29.11.2026 with recommendations, budgets, donations and their leaving date; a kept item opens its three steps; the slice closed in the PRD and Research-0004 | `npm test && npm run check && npm run build`, from disk offline at 360 px | Matches artboard C; criteria of US-32 ticked | PR "feat(ballot): show past ballots and their money" |
