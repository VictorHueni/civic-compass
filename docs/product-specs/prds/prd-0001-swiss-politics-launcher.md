---
type: Product Requirements Document
title: "PRD-0001: Swiss politics launcher (Boussole citoyenne)"
description: The whole civic-compass static site as one slice, from the voter's screens to the sourced data referential that feeds them.
resource: https://github.com/VictorHueni/civic-compass
tags: [civic-compass, static-site, referential, ballot, parties]
timestamp: 2026-11-16T19:30:00Z
status: draft
owner: Victor Hueni
last_reviewed: 2026-12-01
review_interval: 30d
---

# PRD-0001: Swiss politics launcher (Boussole citoyenne)

**Status:** draft

The site is named "Boussole citoyenne" in French; the repository and the code use `civic-compass`. User-facing copy quoted below stays in French, as on the site.

Sources of this PRD: `HANDOFF.md`, `README.md` and `CLAUDE.md` of the repository at commit `8f9edd8`, the site as built at that commit, and the owner's decisions of 2026-11-16 (data referential, TypeScript only, repository name). The institutions part (US-13 to US-18) adds Research-0002 (`docs/architecture/research/0002-institution-composition-sources.md`, owner rulings included) and the owner-approved mockup (https://claude.ai/artifact/RZzydkbydCD9SCxurJdBBc, private). The media part (US-20 to US-25) adds Research-0003 (`docs/architecture/research/0003-media-ownership-and-leaning-sources.md`, owner rulings included) and the owner-approved mockup of the ownership graph (https://claude.ai/artifact/VbRVXNFMna9BdXTkiFgRnk, private). No persona, capability map or FBS exists yet, so §0 is omitted and stories name the role instead of a `P-NN`.

## 1. Problem Statement

A Swiss voter who wants to prepare a ballot has to assemble the picture from a dozen sites: the official brochure (admin.ch), the cantonal voting page, each party's site for its recommendation, and comparison tools (smartvote, smartmonitor, Swissvotes, easyvote). Nothing places the parties of their own canton from left to right with a working link to each, and party sites move without notice: on 2026-11-16, 5 of 51 recorded party addresses had moved to a new domain (four `vertliberaux.ch` sites to `pvl.swiss`, `cg-pcs-fribourg.ch` to `cg-fribourg.ch`), and one (`ensembleagauche.ch`) silently redirected to a Google search. A launcher that is wrong is worse than none, so the cost of not solving this is either no tool or a tool that sends voters to dead or wrong pages.

## 2. Goals

1. **Reach the official source fast (voter goal).** From the home page, a voter reaches the official page and the official brochure of any federal ballot object in at most 2 taps.
2. **No invented fact (trust goal).** 100 % of URLs and party recommendations shown on the site come from a recorded source; an unknown one is shown as unknown ("à confirmer" or a search), never guessed.
3. **Links stay true (maintenance goal).** A party or official link that breaks, or that redirects to another domain, is detected within 7 days by the scheduled check.
4. **Usable everywhere (access goal).** Every page works at 360 px width without sideways scroll, and the built site works when `dist/index.html` is opened from disk with no network for the site itself.
5. **Editable without code (owner goal).** Adding a party, a canton or an official site means editing one JSON file and running one command; no JavaScript or TypeScript file changes.

## 3. Non-Goals

- **German and Italian versions.** The site is French only in this slice; German-speaking and Italian-speaking cantons come with translated copy in a later PRD (see §8).
- **Cantons beyond GE, VD, VS, NE, JU, FR.** The other 20 cantons appear on the map as "bientôt"; adding them is data work under goal 5, not part of this slice.
- **Ballot results.** Results per canton on the map after the vote are deferred: the data source (OFS) is identified but not integrated.
- **Names of cantonal parliament members.** Cantonal parliaments show seats per party from the latest election only (US-14); listing their 60 to 150 members by name, or tracking changes since the election, is out of scope.
- **Personal data beyond the function.** People are shown with name, party, canton and function only: no photo, address, date of birth or contact, even when a source provides them. A media owner who is a person is shown with name and share only, as the source publishes them, under the conditions of US-24 (owner, 2026-11-17). A campaign donor who is a person is shown with first name, name, amount and receiving committee, as the Federal Audit Office publishes them, without the commune, under the conditions of US-27 (owner, 2026-11-19).
- **A measurement of media leaning of the site's own.** The site shows the fög index for the titles it covers and nothing for the others; rating articles itself, or collecting visitors' reports, needs its own method and a backend (Research-0003, ruling 1).
- **Cantonal lobby data.** The cantons' registers of interests and campaign financing are linked, not imported (US-31): none publishes them as data, and each reserves reproduction to written authorisation ([Research-0004](../../architecture/research/0004-lobby-and-influence-sources.md) §Q4).
- **Lobbywatch's own ratings.** The effectiveness of a lobby group and the disclosure rating of a member are Lobbywatch's judgment, not facts with an official source; the site does not show them (Research-0004 §Q1).
- **Any backend, account, tracking or personal data.** The site is static; the only stored state is the last territory chosen, in the visitor's own browser.

## 4. User Stories

Roles: **voter**, a Swiss citizen preparing a vote, usually on a phone, a few times a year around each ballot; **maintainer**, the person who keeps the data true (today the owner), on a computer.

### PRD-0001.US-01 · See the next ballot

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want to see on the home page the date of the next ballot and the list of its objects so that I know what I am voting on before opening anything else.

**Acceptance Criteria:**
- [ ] The home page (`#ballot`) shows the ballot label, its date, when the voting material arrives, and a numbered list of the federal objects with a short title and the question. As built (2026-12-01, Plan-0001-ballot-transition decision 5): a field not yet recorded reads « pas encore relevé », what the site has recorded and never what the source published; the list shows each object's kind and its title while the question is null, and the voting material is left out while null.
- [ ] When a canton is chosen and it has cantonal objects recorded with an official source, they are listed; otherwise only its official voting page is linked.
- [ ] Tapping an object opens its own page; previous and next buttons move between objects.
- [ ] Typecheck passes; verified in a browser at 360 px.

### PRD-0001.US-02 · Understand one object

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want a plain summary of what a yes and a no change for one object so that I understand the stakes before reading the official brochure.

**Acceptance Criteria:**
- [ ] The "Comprendre" tab shows "Si vous votez OUI" and "Si vous votez NON", the Federal Council and Parliament recommendation when recorded, and the note "Résumé indicatif. La brochure officielle fait foi."
- [ ] It links the object's official page and the official brochure (PDF), plus easyvote.
- [ ] No summary text is published without the object's official page as source.

### PRD-0001.US-03 · Compare party positions on an object

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want to see which national parties recommend yes or no on an object so that I can situate my vote against the parties I know.

**Acceptance Criteria:**
- [ ] The "Comparer" tab shows the national parties as a half-circle, left to right, coloured by recommendation: yes, no, free vote ("liberté de vote", only when the party's own source says so), or unknown.
- [ ] A recommendation appears only if a source for it is listed under the chart; every other party shows "à confirmer" with a link to its site.
- [ ] The tab links smartvote, smartmonitor and Swissvotes.

### PRD-0001.US-04 · Know how to vote

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want the practical steps to cast my vote so that I do not miss the deadline or the procedure.

**Acceptance Criteria:**
- [ ] The "Décider" tab lists the steps: material received, postal vote or vote at the commune on the day, whom to contact in case of doubt.
- [ ] It links the voting page of the chosen canton (or a generic one at federal level) and ch.ch.

### PRD-0001.US-05 · Choose my territory

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want to pick the Confederation or my canton once so that every page shows the parties and official sites that concern me.

**Acceptance Criteria:**
- [ ] A territory button opens a sheet with "Confédération" and a tile map of the 26 cantons; covered cantons are selectable, the others are marked "bientôt" and disabled; cantons with a cantonal object on the next ballot carry a marker.
- [ ] The choice applies to every page, is kept in the address (`#<page>/<territory>`, for example `#parties/ge`; the Confederation is `ch`) and is remembered for the next visit in the browser.
- [ ] The sheet closes with the close button, the backdrop or Escape, and gives focus back to the territory button.

### PRD-0001.US-06 · Browse the parties from left to right

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want to see the parties of my territory ordered from left to right and open a short card for each so that I can locate a party and reach its site.

**Acceptance Criteria:**
- [ ] `#parties` shows a half-circle with one sector per party, left to right in the order of the data file; the active party's short name and rank ("3 sur 9") show in the centre.
- [ ] Moving works by tapping a sector, the arrow buttons, the keyboard arrows and a horizontal swipe.
- [ ] The card shows the name, a one-line description, the position, the facts that have a source (founding year; for a party of the Confederation, its federal members and seats, see US-15), and a link to the party site when that link is verified; otherwise (not found or to confirm), a link that searches for the party name instead.
- [ ] A fact without a source and a check date is never shown.
- [ ] The page states that the left-right order is indicative.

### PRD-0001.US-07 · Find decision aids

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want the independent decision tools grouped by what they help with so that I pick the right one quickly.

**Acceptance Criteria:**
- [ ] `#tools` groups the tools in three steps: "Comprendre" (easyvote, Année politique suisse), "Comparer" (smartvote, smartmonitor, PolitPro, Swissvotes), "Décider" (the territory's voting page and the next ballot).
- [ ] Each tool shows its name, one line on what it does, and its host name; only tools whose link is verified are listed.

### PRD-0001.US-08 · Find official sites

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want the official sites of my territory in one searchable list, plus shortcuts in the menu, so that I can read a law, find an elected member or see results without searching the web.

**Acceptance Criteria:**
- [ ] `#state` lists the official sites of the chosen territory with a search box that ignores accents and case; an empty result says so. Only sites whose link is verified are listed.
- [ ] The menu group "Voir ce que fait l'État" offers "Lire une loi", "Trouver un élu", "Voir les résultats", "Consulter les chiffres" for the chosen territory, and "Tous les sites".
- [ ] Every shortcut URL comes from the data referential, none is written in the code.

### PRD-0001.US-09 · Edit the data without touching code

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want parties, official sites, tools, territories and the ballot in separate JSON files so that I add or correct an entry without reading code.

**Acceptance Criteria:**
- [ ] The data lives in `data/` in one file per referential: parties, state sites, tools, territories, ballot.
- [ ] One command checks every file and prints, in French, each error with its file and entry (missing field, duplicate id, unknown territory, invalid status or date, ballot recommendation for a party that does not exist).
- [ ] A canton becomes available on the map as soon as it has parties in the parties file.

### PRD-0001.US-10 · Record the proof of every link

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want each link to carry its status, the date it was checked, the evidence, and the addresses it used to have so that I know what is verified and never lose the history of a party's site.

**Acceptance Criteria:**
- [ ] Each party, state site and tool entry has a status (verified, to confirm, not found), a check date, an evidence line (for example the page title) and a list of previous URLs with the date seen and a note.
- [ ] A not-found entry has no URL, and an entry with no URL is not-found; the check rejects anything else.
- [ ] A URL or a recommendation is never added without a source; without one, it stays null or "à confirmer".

### PRD-0001.US-11 · Detect broken and hijacked links

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want every current link tested on each push and every Monday so that a dead or moved site is caught before voters hit it.

**Acceptance Criteria:**
- [ ] The check tests every current URL of the data files and skips previous URLs.
- [ ] A redirect to another domain fails the check and is named, so a hijacked domain is never reported as working.
- [ ] A transient failure is retried before a link is declared broken; a site that refuses robots (403, 429) or does not answer in time after every attempt is listed for a manual check and does not fail. A refused connection, a DNS error or a 404 fail.
- [ ] Every non-working link is printed with its reason, then a summary.

### PRD-0001.US-12 · Build and publish

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want one command to build the site and the deployment to run on each push to main so that what I edit is online without manual steps.

**Acceptance Criteria:**
- [ ] One command produces `dist/` with the data inside the script, so `dist/index.html` works when opened from disk.
- [ ] A push to `main` builds and deploys to GitHub Pages.
- [ ] The data check and the link check run on every pull request and their result shows on it.

### PRD-0001.US-13 · See who governs and sits for the Confederation

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want one page that shows the Federal Council and the two federal chambers so that I know who governs and who represents the parties today.

**Acceptance Criteria:**
- [ ] The menu group "Voir ce que fait l'État" opens a page "Qui gouverne et qui siège" (route `#institutions/ch`); it replaces the external "Trouver un élu" link.
- [ ] Federal Council: the 7 members with party and department, the President and Vice-President of the Confederation marked, and the Federal Chancellor on a separate line.
- [ ] National Council: a half-circle proportional to the 200 seats, parties from left to right, with a legend of seats per party; current composition.
- [ ] Council of States: the 46 seats per party.
- [ ] Every figure carries "Source : Services du Parlement de l'Assemblée fédérale, Berne" and the download date; the page states the site is independent and not an official publication; it links to parlament.ch for all members.

### PRD-0001.US-14 · See who governs and sits for my canton

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want the same page for my canton so that I know my cantonal government, the balance of my cantonal parliament and who represents my canton in Bern.

**Acceptance Criteria:**
- [ ] Route `#institutions/<canton>` for each covered canton.
- [ ] Conseil d'État: each member with name, party, department and the presidency, with its source and check date.
- [ ] Grand Conseil: a half-circle proportional to the seats per party from the latest election, labelled with that election's date, and a note that the composition may have changed since; source OFS.
- [ ] "Les élus <du canton> à Berne": Council of States and National Council members of the canton, by name and grouped by party; source Parliament with its date.
- [ ] A section whose data is not yet sourced is not shown; nothing appears as "unknown".

### PRD-0001.US-15 · See a party's seats and leadership on its card

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want a party's card to tell me who leads it and how many seats it holds so that I can weigh it.

**Acceptance Criteria:**
- [ ] Presidency: the name or names (co-presidency), shown only with a source and a check date.
- [ ] A party of the Confederation: its Federal Council members by name, its National Council and Council of States seats (current composition).
- [ ] A cantonal section: its Conseil d'État members (count out of the total), its Grand Conseil seats (with the election year) and the canton's National Council and Council of States seats it holds.
- [ ] Regional parties counted with a national one show it ("dont 1 PLD Bâle-Ville").
- [ ] Each line appears only when its data is sourced; the sources are named under the card.

### PRD-0001.US-16 · Generate the federal composition from the Parliament

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want one command to fetch the current federal chambers and Federal Council from the Parliament's API so that these figures stay current without hand work.

**Acceptance Criteria:**
- [ ] `npm run parliament` reads the API key from `PARL_API_KEY` or `~/.config/civic-compass/env`; the key is never written to the repository, the generated file or the logs.
- [ ] It writes a generated file with the Parliament's data unchanged (raw) and, apart, the mapping to `parties.json` abbreviations (PLD counted with PLR, Al with the Greens), plus the download date.
- [ ] `npm run check` validates it: 200 National Council seats, 46 Council of States seats, 7 Federal Council members, every mapped abbreviation exists.
- [ ] The file is never edited by hand; a failed fetch writes nothing.

### PRD-0001.US-17 · Generate the cantonal election results

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want one command to fetch the latest cantonal parliament results from the OFS so that each covered canton shows its seats per party.

**Acceptance Criteria:**
- [ ] The command finds and downloads the OFS table of cantonal parliament results and reads it with a reader written in the tool (no new dependency).
- [ ] It writes one generated file with, per covered canton, the election year, the seats per party (raw labels and mapping to `parties.json` ids) and the source. The OFS gives the year of the election, not its date (owner, 2026-11-17).
- [ ] `npm run check` fails when a canton's seats do not add up to its parliament's size or a mapped id does not exist.
- [ ] A canton that elected recently (Fribourg, November 2026) shows that election as soon as the OFS publishes it.

### PRD-0001.US-18 · Keep hand-kept records fresh

**Persona:** maintainer
**Status:** pending
**Covers:** _TODO_

**Description:**
As a maintainer, I want the records kept by hand (cantonal governments, party presidencies) to carry a source and a date and to remind me when they are old so that the site never shows a stale name for long.

**Acceptance Criteria:**
- [ ] Each Conseil d'État member and each presidency has a source URL and a `checked_on` date; without them it is not shown.
- [ ] `npm run check` warns, never fails, for any such record checked more than 180 days ago, and lists them.
- [ ] A cantonal government changes on the site only after the official result is published and checked (Fribourg: after the second round of 29 November 2026).

### PRD-0001.US-19 · See the members of a party in a federal chamber

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want to tap a party on the Confederation page to see who sits for it so that I find my canton's members of that party.

**Acceptance Criteria:**
- [ ] On `#institutions/ch`, each legend line of the National Council and of the Council of States is a button; tapping it, or the party's sector in the half-circle or the bar, opens the list of that group's members right under the legend; tapping it again closes it, and tapping another party replaces it. One group is open at a time per chamber.
- [ ] The list shows "Prénom Nom (GE)", sorted by canton then by name; a member under a label other than the party's main one says so ("Paul Roux (BS, PLD)"), and "Autres" names each member's label ("sans parti" when the Parliament records none).
- [ ] Each list counts as many members as its legend line has seats.
- [ ] A Grand Conseil does not take this: the OFS table gives counts, not names.
- [ ] The source line of the page covers the list; each button states whether its list is open (`aria-expanded`), and the half-circle stays decorative for screen readers.

### PRD-0001.US-20 · See who publishes and who owns a media outlet

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to see, for a newspaper, radio, TV channel or news site of my region, which company publishes it and who owns that company so that I know whose interests stand behind what I read.

**Acceptance Criteria:**
- [x] A new page, under a "Transparence" menu group, lists the media of the six covered cantons that Medienmonitor Schweiz covers, plus any title whose publisher is sourced (Research-0003, ruling 2), grouped by genre (presse, radio, télévision, en ligne).
- [x] Each title has an "Éditeur" line: the publishing company as the commercial register names it, with its legal form and seat, sourced to the register and to the title's own imprint for the link between them.
- [x] Each title has a "Propriétaire" line only when a source names the owner (Medienmonitor, the company's annual report, the partners of a Sàrl in the register), with each holder's share when published; otherwise the line is absent, never guessed.
- [x] When two sources disagree (Léman Bleu: the same 24.66 % share given to ESH Médias on one Medienmonitor page and to Philippe Hersant on another), both are shown and the line says the sources disagree.
- [x] Every line names its source with a link and its check date; the page names Medienmonitor (Publicom for OFCOM) as required by its terms ("nur unter Quellenangabe").

### PRD-0001.US-21 · Explore the ownership graph

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to see the media and their owners as one picture so that I notice who holds several media and how far up the chains go.

**Acceptance Criteria:**
- [x] Two views of the same data with a switch (Research-0003, ruling 5): **Réseau**, every owner including minority holders, an arrow from owner to owned with the share; **Soleil**, three rings (kind of top owner, top owner, media), each media under the holder of the largest published share, the centre ring in colour only.
- [x] Tapping a node or a sector opens the same card as US-20 (holders, holdings, sources, dates); a search by name (media, company or person) works in both views.
- [x] The page always shows every medium of French-speaking Switzerland: the site's "Territoire" selector is hidden on this page and filters nothing (owner, 2026-11-17).
- [x] A list "Ils relient plusieurs médias" names the people and families present in the chain of at least two media.
- [x] Readable at 360 px width without sideways scroll of the page; the graph pans and zooms by touch inside its own box.
- [x] Keyboard and screen-reader users reach the same facts through the list of US-20; the drawing has a text label and does not trap focus.
- [x] The built site still works from `dist/index.html` with no network (goal 4).

### PRD-0001.US-22 · See the fög index of a media outlet

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to see how a media outlet covered federal ballots, as measured by researchers, so that I can weigh its coverage without being told it is "left" or "right".

**Acceptance Criteria:**
- [x] For the titles the fög measures (Le Matin Dimanche, lematin.ch, tdg.ch, letemps.ch, 24heures.ch, 20minutes.ch, RTS), the card shows the value under the fög's own label: tone of the coverage of federal ballots, number of ballots and period (61 ballots, 2018 to 2025), on a scale from −100 (support for centre-left proposals) to +100 (support for centre-right proposals).
- [x] The media average (−4) is shown beside the value, and the card says this is not the outlet's political position.
- [x] The words "gauche" and "droite" are never used as a badge of the outlet.
- [x] A title the fög does not measure shows "Pas de mesure du fög pour ce média", never a guess.
- [x] The value is stored as a sourced fact (value, edition, source URL, check date) and updated when the fög publishes new figures. The update is the maintainer's: `npm run check` warns when the edition was checked more than 180 days ago (US-23), which prompts a look for a newer edition.

### PRD-0001.US-23 · Keep the media data by hand, checked

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want the media, their publishers and their owners in one data file checked by `npm run check` so that adding or correcting an owner is data work only (goal 5).

**Acceptance Criteria:**
- [x] One hand-kept file holds the media (name, genre, regions, publisher), the companies (name, legal form, seat, UID when known), the other holders (person, family, public body, association or foundation) and the holdings (holder, held, share or none, source URL, `checked_on`, and, when sources disagree, a dispute key shared by the disagreeing holdings with a note naming the sources); its schema lives in `src/types.ts`.
- [x] `npm run check` fails when a holding names a missing holder, when published shares in one company add up to more than 100 %, when a fact has no source, or when a media has no publisher. In that sum a disputed share counts once, as one holding: Léman Bleu's 24.66 %, given to two holders, makes 92.47 %, not 117.13 % (owner, 2026-11-18).
- [x] `npm run check` warns, never fails, when a holding or a fög value was checked more than 180 days ago (as US-18).
- [x] Medienmonitor is read by hand (HTML only, no download); the file says so, and no script scrapes it into the site.

### PRD-0001.US-24 · Respect the people named as owners

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want every person named as a media owner to be shown fairly and to be able to have an error corrected or the entry removed so that the site meets the data protection act (Research-0003, ruling 3).

**Acceptance Criteria:**
- [x] A person is shown with name and share only, as the source publishes them, with the source and the check date; no photo, age, address or contact.
- [x] The media page offers a way to report an error or ask for removal ("Signaler une erreur"): the address huni.victor@gmail.com, shown as selectable text with a `mailto:` link, and what to write (the media or person concerned, the error, the source if any).
- [x] A removal is recorded in the data (a fingerprint of the person's name, date, reason "demande de la personne") so that the next update does not bring the entry back; the name itself is not kept, and `npm run check` fails when a named person matches a recorded fingerprint. The page then shows the holding without the name ("actionnaire privé") (owner, 2026-11-18).
- [x] A correction or removal request is handled within 30 days. The procedure is written in the README ("Médias : corrections et retraits"); keeping the 30 days is the maintainer's commitment, which no check can enforce.

### PRD-0001.US-25 · Check publishers against the commercial register

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want one command to check every publishing company against the commercial register so that a renamed, merged or deleted company is noticed.

**Acceptance Criteria:**
- [x] The command reads the register's linked open data (Zefix on `lindas.admin.ch`, no credentials) by UID and writes the result to a generated file with the download date.
- [x] It reports a company whose name, legal form or seat differs from the hand-kept file, or that is in liquidation or deleted; it never changes the hand-kept file.
- [x] A failed fetch writes nothing; the register is named as the source ("OGD Open use. Must provide the source.").

### PRD-0001.US-26 · Follow the money behind a ballot item

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to see who finances the yes and the no campaigns of the item I am about to vote on so that I know which interests stand behind each side (Research-0004 §Q3).

**Acceptance Criteria:**
- [x] Each ballot item has a step "Suivre l'argent" between "Comparer" and "Décider" (owner, 2026-11-19).
- [x] It shows the budgets declared to the Federal Audit Office (CDF) by each committee spending more than CHF 50,000, grouped "Pour" and "Contre" with the total and the number of committees per side, each committee with its amount and a bar; the copy says they are declared budgets, not spending, and that only campaigns above CHF 50,000 must declare.
- [x] It shows the donations above CHF 15,000 grouped by the committee that receives them: one block per committee with its side, "Reçu par", its total and number of donations, then one line per donor starting with "de"; committees without such donations are named in one line (owner, 2026-11-19).
- [x] The source line names the CDF ("Contrôle fédéral des finances, financement de la politique") with the declaration date and the retrieval date, repeats its accuracy disclaimer, and links to its page.
- [x] An item with no declaration published says so with the retrieval date ("Aucune déclaration publiée par le CDF au 18.11.2026"), never an empty block. As built: « Aucune déclaration publiée par le CDF pour cet objet (consulté le 18.11.2026) », with the CHF 50,000 threshold and the link to the CDF; tested in the model (`tools/financing-model.test.ts`), not visible on the site while all four items of 29.11.2026 have declarations.
- [x] Amounts are written in Swiss French ("889 590 CHF"), and the step works at 360 px without sideways scroll.

### PRD-0001.US-27 · Respect the people named as donors

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want every person named as a campaign donor to be shown as the Federal Audit Office publishes them and to be able to have an error corrected or the name removed so that the site meets the data protection act, as for media owners (US-24).

**Acceptance Criteria:**
- [x] A donor who is a person is shown with first name, name, amount and receiving committee only, as the CDF publishes them; not the commune, nor anything else the CDF publishes (owner, 2026-11-19).
- [x] The step offers "Signaler une erreur ou demander un retrait", with the same address and procedure as US-24.
- [x] A removal is recorded by fingerprint (as in US-24) and applied when the financing data is generated: the donation stays with its amount and committee and shows "une personne privée"; `npm run check` fails when a named donor matches a recorded fingerprint.
- [x] A ballot's financing leaves the site once the ballot is past, so no donor stays on the site longer than the CDF keeps the data (five years, OFipo art. 17). As built: `npm run check` fails as soon as `data/ballot.json` holds the next ballot and the command has not been rerun, so the past ballot's donors leave with the update to the next ballot, not on a date; the maintainer's update of the ballot is what keeps this well within five years. Amended 2026-11-29 (owner): a past ballot is kept with its financing, donors included (US-32). As built (2026-12-01, US-32): the past ballot's financing is kept in `data/ballots/<date>/`, and its donations leave five years after its earliest donation (US-32's third criterion).

### PRD-0001.US-28 · Generate the campaign financing from the Federal Audit Office

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want one command to fetch the campaign financing of the next ballot's items from the Federal Audit Office so that the figures are never typed by hand.

**Acceptance Criteria:**
- [x] `npm run campaign-financing` reads, for each item of `data/ballot.json`, the CDF's documented download (one XLSX per item, sheets "Recettes totales" and "Libéralités") and writes a generated file with the request, the CDF's declaration date and the retrieval date; the file is never edited by hand.
- [x] Each ballot item names its CDF financing by id in `data/ballot.json`; an item without one, or a CDF item without a ballot item, is reported.
- [x] A failed fetch, or a sheet whose columns are not the expected ones, writes nothing and exits with an error.
- [x] The command needs no key and reads the XLSX with the tool's own reader (US-17), no new dependency.

### PRD-0001.US-29 · See the declared interests of a member of Parliament

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to see the ties a federal member of Parliament has declared, and whether each is paid, so that I know which interests may weigh on their votes (Research-0004 §Q2).

**Acceptance Criteria:**
- [x] A member listed under a party (US-19) opens "Liens d'intérêts déclarés": the count, how many are paid, and one line per tie with the organisation, the function, the legal form and "rémunéré" or "bénévole". As built: the function reads with its body (« Membre · Conseil d'administration »), the API's « Aucune indication » left out; a seat held on behalf of an authority says « au titre d'une autorité » (Plan-0001-interests, decisions 2 and 3).
- [x] The copy says the law requires saying whether a mandate is paid, not its amount (LParl art. 11), and the source line names "Services du Parlement de l'Assemblée fédérale, Berne" with the retrieval date. Amended 2026-11-19 (owner): « the update and retrieval dates » became « the retrieval date », because the new API states no update date for the register (neither `PersonV1` nor `InterestV1` has one; the OData `Modified` and the PDFs' « Stand » are not in it).
- [x] "Aller plus loin" links to the member's page on Lobbywatch (`daten.lobbywatch.ch/fr/parlamentarier/<id>`) with Lobbywatch's own count of ties, credited to Lobbywatch under CC BY-SA 4.0 (owner, 2026-11-19). As built: the address is the `lobbywatch` entry of `data/tools.json` followed by the id; a member without a Lobbywatch row has no « Aller plus loin ».
- [x] A member with no declared tie says so; the view works at 360 px. As built: « Aucun lien déclaré au Parlement »; checked from disk with the network cut, in a 360 px frame, no sideways scroll.

### PRD-0001.US-30 · Generate the declared interests from the Parliament

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want the declared interests to come with the members from the Parliament's API so that they are never typed by hand and stay as fresh as the composition (US-16).

**Acceptance Criteria:**
- [x] `npm run parliament` also requests each member's active interests (`activeInterests`, with `isPaid`) and writes them, unchanged, in the generated file with the members (owner, 2026-11-19). As built: only the fields shown are requested (designation, legal form, function, body, `isPaid`, `isAuthorityRepresentation`; no dates); `npm run check` requires each council member's list (1,979 ties on 2026-11-29).
- [x] The key stays on the maintainer's machine (§8); the public OData service is not used.
- [x] The Lobbywatch id and count of each member come from Lobbywatch's export, matched on the Parliament's member number, in a generated file credited to Lobbywatch (CC BY-SA 4.0). As built: the match key is Lobbywatch's `parlament_biografie_id`, which is the API's person `id`, not `parlament_number` (another number of ws.parlament.ch); `npm run lobbywatch` writes `data/lobbywatch.json` (246 of 246 members on 2026-11-29).

### PRD-0001.US-31 · Find my canton's interest registers and campaign financing

**Persona:** voter
**Status:** pending
**Covers:** _TODO_

**Description:**
As a voter, I want to find where my canton publishes its members' interests and its campaign financing so that I can check them at the source (Research-0004 §Q4).

**Acceptance Criteria:**
- [ ] For each covered canton: a link to its members' register of interests and, where one exists, to its campaign financing page, each marked "en ligne"; otherwise "sur place" (consulted at the authority), "sur demande" (given on written request) or "bientôt" (law in force, no data yet).
- [ ] The links live in the referential with status, date and evidence like every other link, and are checked by `npm run links`; a canton with no verified link shows the label only.

### PRD-0001.US-32 · Look back at past ballots, their recommendations and their money

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to look back at a past federal ballot, who recommended what and who financed each side, so that I can compare a party's or a donor's positions over time (owner, 2026-11-29).

**Acceptance Criteria:**
- [x] A page "Votations passées" lists the federal ballots the site has covered, from 29.11.2026, the latest first; each opens its items, the parties' recommendations with their sources, and the step "Suivre l'argent" as it stood, with the CDF's declaration date and the retrieval date. As built (2026-12-01): the page `#past-ballots`, menu entry « Revoir les votations passées » after the next ballot (Plan-0001-ballot-transition decision 7); each item's line counts the recommendations and gives the budgets and donations (artboard C); a kept item opens « Comprendre », « Comparer » with the ballot's sources and « Suivre l'argent », without « Décider »; the declaration and retrieval dates are on the ballot's source line.
- [x] Moving `data/ballot.json` to the next ballot keeps the past one: its items, recommendations and financing are kept as they were and no longer regenerated. As built: `npm run archive-ballot` copies `data/ballot.json` and `data/campaign-financing.json` into `data/ballots/<date>/` byte for byte, `npm run campaign-financing` never touches them, and only `npm run past-ballots` changes them (decisions 1 and 4); the procedure is the README's « Passer au scrutin suivant ».
- [x] A ballot's donations leave the site five years after its earliest donation (`given_on`): the CDF publishes the information « pendant 5 ans après leur réception » ([OFipo, RS 161.18, art. 17 al. 1](https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2022/490/20221023/fr/html/fedlex-data-admin-ch-eli-cc-2022-490-20221023-fr-html-3.html), version of 23.10.2022, read on 2026-12-01) and a donation is received after it is given, so no donor stays longer than at the CDF; `npm run check` fails on a kept ballot still holding donations after that day, naming `npm run past-ballots`. Amended 2026-12-01 from « five years after the vote » (Plan-0001-ballot-transition decision 3). As built: 11.05.2031 for 29.11.2026, shown on the page; the committees' budgets stay.
- [x] A removal (US-27) applies to every kept ballot as well as the next one: the donor shows "une personne privée" everywhere, and `npm run check` fails when a named donor of any kept ballot matches a recorded fingerprint. As built: `npm run past-ballots` applies the removals to every kept ballot, after `npm run campaign-financing` for the next one.
- [x] The page sends to the official results (admin.ch) and to Swissvotes; the site does not import results (§3). As built (owner ruling of 2026-12-01): on that day no official page showed the 29.11 results, so the link is the kept ballot's admin.ch page labelled « Page officielle du scrutin », and Swissvotes carries the results; a results page becomes a new entry once one is verified to show them.

### PRD-0001.US-33 · See the lobbies in the federal Parliament by sector

**Persona:** voter
**Status:** done
**Covers:** _TODO_

**Description:**
As a voter, I want to see how many ties the members of the federal Parliament have with companies, associations and foundations, and in which sectors, so that I know which interests are present in Parliament before I look at a member or a ballot item (Research-0004 rulings 6 and 8; mockup [lobbies-page-v2.html](../mockups/lobbies-page-v2.html)).

**Acceptance Criteria:**
- [x] A page « Lobbies au Parlement fédéral » in the Transparence panel replaces « Lobbies (bientôt) »; it is federal only, so it shows no territory selector, as on the media page (US-21). As built (2026-12-01, PR #86): the page `#lobbies`, menu entry « Voir les lobbies » (« Lobbies » on narrow screens); it keeps the mockup's breadcrumb « Transparence › Lobbies », the only page with one (owner, 2026-12-01).
- [x] At the top, two counts side by side, each with its own source line: the ties declared to the Parliament and how many are paid, with the Parliament's retrieval date (US-30); the ties Lobbywatch records, declared or not, with the export date. As built: the declared count's source line reads « Services du Parlement de l'Assemblée fédérale, Berne », as in US-29, not the mockup's « Parlement » (owner, 2026-12-01); on 01.12.2026, 1,979 ties declared and 933 paid (retrieved 29.11.2026), 7,798 ties at Lobbywatch (export of 01.12.2026).
- [x] « Les liens par secteur, selon Lobbywatch »: Lobbywatch's 14 sectors with their French names, the most ties first, each with its count of ties and « dont rémunérés », each linking to its Lobbywatch page (`daten.lobbywatch.ch/fr/branche/<id>`). The section says each tie is counted once, in the sector Lobbywatch gives the organisation, and how many ties have no sector and are left out. As built: the sector address is the `lobbywatch-sectors` entry of `data/tools.json` followed by the id; the 14 sector pages answered 200 on 01.12.2026; 15 ties without a sector on the export of 01.12.2026.
- [x] The « dont rémunérés » column carries the note that Lobbywatch knows the pay of only part of its ties (« n sur m »), so the real number is higher (Research-0004 ruling 8). As built: « n sur m » comes from the same export (pay known for 3,582 of 7,798 ties, 1,119 paid, on 01.12.2026).
- [x] The section's credit reads « Source : Lobbywatch.ch », association indépendante, the export date, CC BY-SA 4.0 with its link, and that the sectors and figures of the section fall under the same licence (ruling 6); Lobbywatch's ratings are not shown (§3).
- [x] « Les liens de chaque élu » sends to « Qui gouverne et qui siège », where each member's declared ties are listed (US-29). As built: the link opens « Qui gouverne et qui siège » at the federal level (`#institutions/ch`).
- [x] « Qui entre au Palais fédéral ? »: each member may give a permanent badge to two people and Switzerland has no register of lobbyists; the number of « représentants de milieux intéressés » at the Conseil national and at the Conseil des États, without names (Research-0004 §Q2), with the register's date and a link to each council's register of accredited persons. As built: 195 and 43, register of 02.11.2026, recounted on 01.12.2026 by extracting the PDFs' text; a member's guest is labelled in the member's language, so the count adds « Interessenvertreter/in » and « Représentant/e de milieux intéressés » (`data/access-badges.json`). The registers are the Parliament's German addresses (no French version) and are also listed under « Sites officiels », as the CDF entry is (owner, 2026-12-01).
- [x] The page works at 360 px without sideways scroll and from `dist/index.html` with the network cut (goal 4). As built: checked from disk with the network cut, in a 360 px frame, no sideways scroll; the desktop menu stays on one row at 1280 px.

### PRD-0001.US-34 · Generate the lobby counts from Lobbywatch and the Parliament

**Persona:** maintainer
**Status:** done
**Covers:** _TODO_

**Description:**
As a maintainer, I want the Lobbies page's counts to be generated from their sources so that they are never typed by hand and are as fresh as the members' ties (US-30, goal 5).

**Acceptance Criteria:**
- [x] `npm run lobbywatch` also writes, from the same weekly export, the 14 sectors (Lobbywatch id and French name) with their count of current ties and of paid ties, the number of ties without a sector, and the numbers of ties whose pay is known and of all current ties; no name of a person or an organisation is kept. As in US-30, a current tie has no end or ends today or later. As built: a tie's sector is its organisation's main interest group's sector; a tie is paid when its most recent year of pay is above zero; the command fails and writes nothing when a table or field is missing.
- [x] `npm run check` fails when the sector counts plus the ties without a sector do not add up to the current ties, or when a sector appears twice. As built: it also fails when a sector's paid ties exceed its ties, and when the current ties differ from the sum of the members' Lobbywatch counts.
- [x] The declared and paid counts at the top of the page are computed from `data/parliament-current.json` (US-30), not stored a second time.
- [x] The badge counts are recorded by hand in a data file, one count per council with the register's date and the evidence of the count, without names, the two registers of accredited persons being entries of the referential checked by `npm run links`; `npm run check` validates the file. Owner, 2026-12-01: the registers are PDFs the repository cannot read, and Lobbywatch's badge records are not the Parliament's register (Research-0004 ruling 8). As built: `data/access-badges.json`, recounted by the README's « Lobbies : recompter les badges »; the registers are the entries `registre-accredites-cn` and `registre-accredites-ce` of `data/state-sites.json`.

## 5. Design Considerations

- **Institutions mockup.** Owner-approved on 2026-11-16: https://claude.ai/artifact/RZzydkbydCD9SCxurJdBBc (menu entry, Confederation page, canton page, party cards). Party colours: palette B2 (§8).
- **Media ownership mockup.** Owner-approved on 2026-11-17: https://claude.ai/artifact/VbRVXNFMna9BdXTkiFgRnk (Réseau and Soleil views, card, region filter, search). Holder colours: media red, company grey, person or family violet, public body blue, association or foundation green.
- **Lobbies and financing mockup.** Owner-approved on 2026-11-19: https://claude.ai/artifact/7KRYhRJiiwAGCxzKewia1g ("Suivre l'argent" on a ballot item, a member's declared interests, the Lobbies page by sector, the cantons by link); deleted, found missing on 2026-11-30.
- **Lobbies page mockup, version of 29.11.2026.** Owner-approved on 2026-11-29, kept in the repository: [lobbies-page-v2.html](../mockups/lobbies-page-v2.html) (§8).
- **Mobile first.** The voter's device is a phone; the menu folds into a hamburger on a phone and is open on a computer.
- **Look.** The Swiss Confederation design system (MIT licence), without its coat of arms or logos; the site states it is independent and not official.
- **Editorial tone.** Airy layout, numbered lists, no coloured "AI-looking" cards; no long dash in any text.
- **Accessibility.** Keyboard access to the half-circle, the map and the sheet; ARIA labels on sectors and tiles; focus returned on close.

## 6. Technical Considerations

- **Static, no backend.** Plain HTML and CSS, the site script in TypeScript bundled into one classic script (not an ES module, which browsers block on `file://`), data embedded at build time.
- **One language.** Site and tooling in TypeScript; the tooling runs with Node 26 directly from `.ts` files. Development dependencies only: `typescript`, `esbuild`, `@types/node`.
- **Shared types.** One `src/types.ts` describes the data and is used by both the site and the check, so the schema has a single description.
- **Code in English, copy in French.** File names, identifiers, JSON keys and enum values in English; data values and everything shown on the site in French.
- **Starts from the current site.** Routes, markup and behaviour are those of commit `8f9edd8`; the migration changes the language and the data source, not the screens.
- **Parliament API.** The new `ws.parl.ch` (key in the `X-API-KEY` header, filters in `q`); the key lives outside the repository; terms of use met by keeping raw data unchanged, naming the source with the download date and staying non-official (Research-0002, rulings 2 and 3).
- **OFS tables in xlsx.** Read by a small reader in the tool (zip and XML with Node's built-ins); a library only if needed (ruling 5).
- **Rejected source:** OpenParlData, whose counts do not match the seats of the covered cantons (Research-0002).
- **Media sources (Research-0003).** Medienmonitor Schweiz for owners (HTML only, reuse with attribution, accuracy disclaimed); the commercial register's linked open data for publishers (`lindas.admin.ch`, terms "OGD Open use. Must provide the source."); the fög factsheet of February 2026 for the index ("Copyright fög", cited, not reproduced).
- **Lobby and financing sources (Research-0004).** The Federal Audit Office's political financing portal for campaign budgets and donations (documented XLSX download per ballot item, no key, accuracy disclaimed, no licence stated; official data published under LDP art. 76f); the Parliament's new API for declared interests (`activeInterests`, open-data terms as in Research-0002); Lobbywatch's export for its ids and counts (CC BY-SA 4.0).
- **Graph libraries (§8).** Cytoscape.js and cytoscape-fcose bundled from npm into a separate script loaded by the media page; the sunburst in the site's own SVG. This lifts the "development dependencies only" rule for these two packages.
- **Other public sources identified** (not yet integrated): Swissvotes (CC BY 4.0), the Federal Chancellery's ballot calendar.

## 7. Success Metrics

There is no analytics on the site, so metrics come from the repository and its checks.

### 7.1 Leading Indicators

- **Verified party links:** 33 of 51 on 2026-11-16 (16 not found, 2 to confirm). Success: 45 of 51 by the 29 November 2026 ballot; stretch: 51.
- **Official sites and tools verified:** 21 of 22 (admin.ch to confirm). Success: 22.
- **Scheduled check:** green on at least 3 of 4 Mondays per month, every failure explained by a named link.
- **Sourced recommendations:** 32 of 36 recorded for the 29 November ballot on 2026-11-16 (7 at the start of the day), each from the national party's own page or communiqué and cross-checked against Swissvotes; the 4 left are solidaritéS on two items, with no national position found.

### 7.2 Lagging Indicators

- **Coverage:** cantons with data, 6 of 26 today; next target set by the multilingual PRD.
- **Time to correct a moved site:** from failed check to fixed entry, target under 7 days.

## 8. Open Questions

None open on 2026-11-29.

Settled on 2026-11-29 by the owner, on the ballot transition (Research-0004, owner ruling 7):

- **Past ballots are kept, donations included.** A past ballot stays on the site with its items, recommendations and financing (US-32); its donations leave five years after its earliest donation, since the CDF publishes them « pendant 5 ans après leur réception » (OFipo art. 17 al. 1; amended 2026-12-01 from « after the vote », Plan-0001-ballot-transition decision 3), and a removal applies to every kept ballot. This amends ruling 5's "the financing leaving the site once the ballot is past" and US-27's fourth criterion.

Settled on 2026-11-29 by the owner, on the ballot transition plan (Plan-0001-ballot-transition, decisions 1 and 2):

- **Kept ballots are committed files.** A kept ballot is `data/ballots/<date>/ballot.json` and `campaign-financing.json`, copied by `npm run archive-ballot` and bundled at build like the rest of `data/`; fetching the CDF data at build time was rejected, as it would make the build depend on the CDF site.
- **Option A: switch at once.** The site moves to the next ballot as soon as the past one is kept; each step reads « pas encore relevé » until its source publishes and the maintainer records it, never « pas encore publié ». A waiting page (option B) was rejected.

Settled on 2026-11-29 by the owner, on the Lobbies artboards of the lobbies and financing mockup (Research-0004, owner rulings 6 and 8):

- **Lobbywatch's sectors on the Lobbies page.** The page reuses Lobbywatch's 14 sectors and its counts of ties per sector, each sector linking to its Lobbywatch page, credited « Source : Lobbywatch.ch » with the export date under CC BY-SA 4.0, which then applies to that content; linking to Lobbywatch only would leave the page with little of its own. Lobbywatch's own ratings stay off the site (§3).
- **The Lobbies page mockup of 29.11.2026 is the reference for its stories** ([lobbies-page-v2.html](../mockups/lobbies-page-v2.html), Research-0004 owner ruling 8). Two counts at the top, each with its source: the ties declared to the Parliament with how many are paid (US-30), and the ties Lobbywatch records, declared or not. The 14 sectors counted from the current Lobbywatch export, each current tie once, in the organisation's sector, ties without a sector left out and said so. The « dont rémunérés » column is kept with a note: Lobbywatch knows the pay of only 3,581 of its 7,797 ties (29.11.2026), so its figure is a minimum. A link « Les liens de chaque élu » to « Qui gouverne et qui siège » (US-29). The access badges counted, without names.

Settled on 2026-11-19 by the owner, on the lobbies and financing mockup (Research-0004, owner rulings):

- **Order of phase 2.** "Suivre l'argent" on each ballot item first (US-26 to US-28), then the members' declared interests (US-29, US-30), the Lobbies page, the cantons by link (US-31).
- **Donors who are persons are named.** As the Federal Audit Office publishes them ("la donnée est publique"), with first name, name, amount and receiving committee, under the conditions of US-27.
- **Declared interests from the Parliament's new API** through `npm run parliament`; Lobbywatch stays a link with its own count (US-29, US-30).
- **"Suivre l'argent"** names the financing step, a verb like the other steps; donations are read by the committee that receives them (US-26).

Settled on 2026-11-18 by the owner, raised while writing the media slice design sheet (`docs/plans/active/transparency-media/`):

- **A disputed share counts once (US-23).** When sources give the same share to two holders, the disagreeing holdings carry one shared dispute key and a note naming the sources; both holders are still shown (US-20), but the more-than-100 % rule counts the share once. Without this, TV Léman Bleu SA sums to 117.13 % (50.75 + 24.66 + 24.66 + 17.06) and fails the check on the very case US-20 requires.
- **Vimentis is not linked (US-02, US-07).** Its French section (vimentis.ch/fr/) still shows the ballots of 27 September 2020, while only its German section follows the 2026 ballots; a French-speaking voter would get outdated or German explanations. easyvote and Année politique suisse explain the objects in French. The entry stays in `data/tools.json` as `to_confirm`, with the reason, to restore if the French section is kept up to date again.
- **A removal keeps no name (US-24).** The removal record holds a fingerprint of the person's name (SHA-256 of the name in lower case, without accents, spaces collapsed), the date and the reason, never the name, so the public repository does not keep it in `data/media.json`. The check compares each named person against the recorded fingerprints. Two limits stay: someone who already suspects a name can test it against the fingerprint, and the name remains in the git history of the versions before the removal.

Settled on 2026-11-16 by the owner:

- **Facts without sources** are hidden until each carries a source and a check date (US-06); the 18 current facts are kept in the data with a null source.
- **Link status is never shown to voters.** Every link a voter sees must simply work; a link that is not verified is not shown (a party card offers a search instead). The maintainer runs the check and promotes links to verified (US-06, US-07, US-08, US-10).
- **Languages.** The MVP stays French only; German, Italian and the other cantons come in a later PRD.
- **Analytics.** None for the MVP: no counter, no third-party script. Visit measurement comes later with dedicated SEO work.
- **Left-right order.** It stays indicative and every party stays on the half-circle. For the national parties and their cantonal sections it rests on the Chapel Hill Expert Survey 2024 (`lrgen`), kept in the data as an aid and not shown; the footer names the survey. Parties the survey does not cover are placed by hand. The PS label becomes "Gauche" (its score, 1.67, is next to the Greens'). See `docs/architecture/research/0001-left-right-placement-sources.md`.
- **Institutions (Research-0002, eight rulings).** Election result for cantonal parliaments, current composition for the federal chambers; the new Parliament API; terms of use with three safeguards; PLD and Al counted with PLR and the Greens; an xlsx reader in the tool; Fribourg shown with its November 2026 election; names for small bodies only; a 180-day staleness warning. Everything goes in this PRD (US-13 to US-18), no separate PRD.
- **Party colours (2026-11-17), palette B2 of the mockup.** Verts `#eda100`, PS `#e34948`, PVL `#6250d6`, Centre `#eb6834`, PEV `#1baf7a`, PLR `#2a78d6`, UDC `#008300`, Autres `#898781`. It passes the colour checks (colour-blind separation, normal vision); yellow and aqua are light on white, so the legend and labels stay mandatory. A party keeps its colour on every page; at most 8 colours per half-circle, smaller parties fold into "Autres"; canton-only parties: settled on 2026-11-17 (rule A), in each Grand Conseil the party without a colour that holds the most seats takes an 8th colour, magenta `#b8338f` (MCG in GE, POP in VD and NE, PCSI in JU, CG-PCS in FR), and the others fold into "Autres", named in the legend. The magenta passes the colour checks against each B2 colour (normal vision ΔE ≥ 15.5, colour-blind ΔE ≥ 8.5, contrast ≥ 3:1); the same colour names a different party from one canton to another, so the legend stays mandatory.
- **Election year, not date (2026-11-17).** Cantonal parliaments are labelled with the year of their latest election, as the OFS table gives it ("élection de 2023"); exact dates are not hand-kept (US-17).
- **Lines of a cantonal party's card (2026-11-17), mockup board 4.** "Conseil d'État" (the canton's own name for the body) as a count only, "2 membres sur 7", without names (the word "membres" keeps it from reading as the party's rank shown in the half-circle, "3 sur 7"); "Grand Conseil (élection 2023)" as "18 sièges sur 100"; "Conseil national (GE)" and "Conseil des États (GE)" as "3 sièges sur 12", "1 siège sur 2" (owner, 2026-11-17: the zero already reads "Aucun siège sur 12", and a bare "3 sur 12" reads as a rank like "2 sur 7"). A sourced zero is written out ("Aucun siège sur 100", "Aucun membre sur 7"); a line without data is not shown (a party the OFS does not count, Fribourg's government until it is recorded). A party of the canton only matches its federal members by the Parliament's label equal to its abbreviation, on the site side; the generated mapping stays CH parties only (US-15).
- **Each canton's own name for its parliament (2026-11-17).** The site names a cantonal parliament as the canton does: "Parlement" in the Jura (jura.ch, "Le Parlement jurassien"), "Grand Conseil" in the other covered cantons. The name is kept per canton in `territories.json`, as the government's name is kept in `cantonal-governments.json`, and used for the institutions section, the card line and its source (US-14, US-15).
- **Party presidency (2026-11-17).** Kept by hand in `parties.json` under `facts.presidency`: the names (several for a co-presidency), the party's own page, its words as evidence and the check date. On the card, a "Présidence" line right after "Position" ("A et B", "A, B et C") and "Présidence : <site>, vérifié le <date>" in the sources under the card. A party whose site names nobody has no entry and no line (US-15, US-18).
- **A figure stays with its word (2026-11-17).** On a party's card, a no-break space joins a count to its noun and "sur" to the total ("14 sièges sur 100", "27 sièges, dont 1 PLD Bâle-Ville"), so a narrow screen wraps "14 sièges / sur 100", never "14 sièges sur / 100". Names keep their own break points, as blocking them would push a long name off the screen (US-15, US-18).
- **The Parliament API key stays off CI (2026-11-17).** For now the key stays on the maintainer's machine and is not stored as a CI secret: `npm run parliament` runs by hand, and the pipeline does not refresh the federal composition (US-16).
- **Media and their owners (2026-11-17, Research-0003, five rulings).** The fög index shown under its own label with the media average, updated when the fög publishes, nothing for titles it does not measure; scope: everything Medienmonitor covers in the six cantons plus titles with a sourced publisher, each with an "Éditeur" line (commercial register) and a "Propriétaire" line only when a source names one; owners who are people named with their share, as published, with source, date, a way to report an error and the 180-day warning (LPD art. 6, 30, 31, 32); the stories go in this PRD (US-20 to US-25), lobbies follow here too; the ownership graph has two views, Réseau and Soleil.
- **Channel for "Signaler une erreur" (2026-11-17).** The owner's own address, huni.victor@gmail.com, for now: an e-mail keeps a removal request private, which a public GitHub issue would not; it can later be replaced by a dedicated address with no other change (US-24).
- **Graph libraries (2026-11-17).** The Réseau view uses Cytoscape.js with the fcose layout, installed with npm and bundled at build time (the site's first runtime dependency); the Soleil view is drawn by the site's own SVG code, as the half-circles are, so ECharts is not used; the graph code is a second script loaded only when the media page opens, so the rest of the site keeps its weight and everything works without network (US-21, goal 4). Integrated mockup: https://claude.ai/artifact/HxqpCXiRyjFpUqxXhiyTcb (private): a "Transparence" menu group with "Médias" and "Lobbies (bientôt)". On reviewing it, the owner ruled that the media page shows every medium whatever the territory, so the "Territoire" selector is hidden there (US-21).
- **Timeouts** are listed for a manual check and never fail the run, locally or in CI (US-11), because some Swiss sites do not answer servers abroad.

## 9. Open Items

The repository has no central open-items ledger yet. Actionable items surfaced while writing this PRD, to file once the ledger exists:

- execution-item: source the founding years (US-06). Federal Council members and federal seats now come from the Parliament's data (US-15).
