# Boussole citoyenne

Un lanceur pour la politique suisse et genevoise : les sites des partis classés **de gauche à droite**, les outils qui aident à décider lors des votations, et les sites de l'État.

Site statique écrit en TypeScript. Une fois construit, il tient en un dossier `dist/` : ouvrez `dist/index.html`, par double clic (file://) ou depuis n'importe quel hébergement statique.

## Contenu

- **Partis** : navigation de gauche à droite, au niveau suisse et genevois. Le classement est indicatif : pour les partis nationaux et leurs sections, il s'appuie sur l'enquête d'experts Chapel Hill (CHES 2024, variable `lrgen`), dont le score est gardé dans `data/parties.json` (`left_right`) comme aide et n'est pas affiché ; `npm run check` signale tout ordre qui le contredit, sans bloquer. Les partis sans score (PST-POP, solidaritéS, partis uniquement cantonaux) sont placés à la main. Voir `docs/architecture/research/0001-left-right-placement-sources.md`.
- **Aider à décider** : smartvote, smartmonitor, PolitPro, easyvote, Swissvotes, Année politique suisse.
- **Sites de l'État** : Confédération, Parlement, Chancellerie, canton et Grand Conseil de Genève.

## Construire et ouvrir le site

Il faut Node 26 (il exécute directement les fichiers `.ts`, sans compilation).

```
npm ci              # installe typescript, esbuild, @types/node, cytoscape et cytoscape-fcose (versions épinglées)
npm run build       # construit dist/ : index.html, css/, js/site.js, js/media-graph.js, licenses/
```

`dist/js/site.js` est un script classique (pas un module, qu'un navigateur refuse en file://) qui contient aussi les données de `data/*.json` : le site ne télécharge rien au chargement. `dist/js/media-graph.js`, un second script classique minifié, contient Cytoscape.js et sa disposition fcose pour les vues du graphe des médias ; la page Médias l'ajoute la première fois qu'on ouvre une de ces vues, si bien que le reste du site garde son poids.

## Organisation

```
data/*.json        référentiel : partis, sites officiels, outils, territoires, votation
src/types.ts       types du référentiel, partagés par le site et l'outil
src/site/*.ts      le site (modules TypeScript)
tools/cli.ts       outil local : check, links, parliament, cantonal-parliaments
tools/xlsx.ts      lecteur xlsx (zip et XML, modules intégrés de Node)
tools/*.test.ts    tests de l'outil (npm test)
tools/build.ts     construction de dist/
index.html, css/   page et styles (Design System de la Confédération)
dist/              site construit (non versionné)
```

## Modifier les données

Les données sont des fichiers JSON dans `data/`, pas du code :

- `data/parties.json` : partis par territoire (`territory`, `CH` = Confédération), de gauche à droite (l'ordre du tableau compte).
- `data/state-sites.json` : sites officiels par territoire (le premier site d'un canton est son site officiel).
- `data/tools.json` : outils d'aide à la décision.
- `data/territories.json` : la Confédération et les 26 cantons.
- `data/ballot.json` : le prochain scrutin, ses objets (`items`, chacun avec sa nature `kind`) et les mots d'ordre sourcés (`parties`, valeurs `yes`, `no` ou `free`, clés = `abbr` des partis CH). Ce qui n'est pas encore relevé vaut `null` (question, oui, non, brochure, matériel de vote, objets d'un canton) et le site affiche « pas encore relevé ». Voir « Passer au scrutin suivant » ci-dessous.
- `data/ballots/<date>/` : chaque scrutin passé gardé, avec ses objets, ses mots d'ordre et son financement (`ballot.json` et `campaign-financing.json`, mêmes formes que les fichiers courants). Copiés par `npm run archive-ballot`, ensuite modifiés seulement par `npm run past-ballots` ; ne jamais les modifier à la main.
- `data/cantonal-governments.json` : le gouvernement de chaque canton couvert, tenu à la main. Pour chaque membre : nom, parti (`id` d'un parti du canton), département et présidence comme la page officielle les écrit, la page officielle (`source`), la page qui nomme son parti (`party_source` : page officielle, résultat d'élection ou page du parti) et la date `checked_on`. Un canton absent n'affiche pas de gouvernement (Fribourg jusqu'à la publication du Conseil d'État élu au second tour du 29.11.2026). `npm run check` exige le bon nombre de membres et des partis du canton, et avertit sans échouer pour toute fiche vérifiée il y a plus de 180 jours.
- `data/media.json` : les médias de Suisse romande, leur éditeur, les sociétés et autres détenteurs, les participations et les valeurs du fög, tenus à la main. Chaque fait porte sa source et sa date `checked_on` ; le Medienmonitor se lit dans le navigateur, aucun script ne le lit. `npm run check` contrôle les références, la somme des parts (une part disputée comptée une fois), les éditeurs et les retraits. Voir « Médias : corrections et retraits » ci-dessous.
- `data/campaign-financing.json` : budgets des campagnes et dons de plus de 15 000 francs de chaque objet de `data/ballot.json`, générés par `npm run campaign-financing` depuis le Contrôle fédéral des finances (CDF) ; ne jamais le modifier à la main. Chaque objet du scrutin nomme son id du CDF (`financing_id`, `null` s'il n'en a pas).
- `data/lobbywatch.json` : pour chaque membre des conseils fédéraux, son id chez Lobbywatch et le nombre de ses liens actuels selon Lobbywatch (déclarés au Parlement ou non) ; pour ces mêmes liens, les 14 secteurs de Lobbywatch (id, nom français, liens, liens rémunérés) et un résumé (liens sans secteur, liens dont la rémunération est connue, liens actuels), générés par `npm run lobbywatch` ; ne jamais le modifier à la main. Ni nom de personne ou d'organisation ni lien n'y est repris.
- `data/access-badges.json` : pour chaque conseil, le nombre de « représentants de milieux intéressés » qui ont un badge d'accès permanent d'un membre, compté à la main dans le registre des accrédités, avec la date du registre et la preuve du décompte ; jamais de nom. Voir « Lobbies : recompter les badges » ci-dessous.
- `data/donor-removals.json` : les empreintes des donateurs retirés à leur demande, tenues à la main, jamais leur nom. Voir « Financement des campagnes : corrections et retraits » ci-dessous.

Chaque lien porte un `status` (`verified`, `to_confirm`, `not_found` avec `url: null`), une date `checked_on`, une preuve `evidence` (par exemple le titre de la page) et la liste `previous_urls` des adresses abandonnées (`url`, `seen_on`, `note`), gardées pour mémoire. La forme exacte de chaque fichier est décrite par `src/types.ts`.

Le site n'affiche que les liens `verified` et ne montre jamais le statut au visiteur : un parti dont le lien n'est pas vérifié propose une recherche, un site officiel ou un outil non vérifié n'apparaît pas. Pour publier un lien, vérifiez-le puis passez-le en `verified`.

Le site ne contient aucune URL en dur : il retrouve Fedlex, le Parlement, ch.ch, smartvote et les autres dans le référentiel par leur `id` (liste dans `src/site/links.ts`).

Après une modification :

```
npm run check       # types TypeScript + contrôle de data/*.json
npm run links       # teste les URL actuelles
```

Le workflow **Contrôle des liens** lance les deux à chaque push et chaque lundi.

## Outil local

`tools/cli.ts` tourne sur votre machine avec Node 26, sans étape de compilation :

```
npm run check                    # contrôle data/*.json : champs, types, id uniques, territoires, statuts, dates, mots d'ordre
npm run links                    # teste les URL actuelles de data/*.json (--all : affiche aussi les liens OK)
npm run parliament               # écrit data/parliament-current.json (clé de l'API du Parlement requise)
npm run cantonal-parliaments     # écrit data/cantonal-parliaments.json (tableau OFS des élections cantonales)
node tools/cli.ts media-fingerprint   # lit un nom sur l'entrée standard et affiche son empreinte (retrait d'un nom)
npm run media-register           # écrit data/media-register.json (registre du commerce) et liste les différences avec data/media.json
npm run campaign-financing       # écrit data/campaign-financing.json (Contrôle fédéral des finances), retraits de data/donor-removals.json appliqués
npm run lobbywatch               # écrit data/lobbywatch.json (export hebdomadaire de Lobbywatch.ch), à lancer après npm run parliament
npm run archive-ballot           # après le vote, copie data/ballot.json et data/campaign-financing.json dans data/ballots/<date>/
npm run past-ballots             # met à jour data/ballots/ sans réseau : retraits appliqués, dons de plus de cinq ans retirés
npm test                         # tests de l'outil (lecteur xlsx, parlements cantonaux)
```

`links` ne teste pas les `previous_urls`. Un lien est cassé s'il répond par une erreur, ou s'il redirige vers un autre domaine (par exemple un ancien domaine de parti renvoyé vers une page de recherche) : la commande échoue alors. Les erreurs passagères (réseau, délai dépassé, erreur 5xx) sont retentées avant d'être signalées. Les réponses 403 et 429 (sites qui bloquent les robots) sont à vérifier à la main et ne font pas échouer.

Pour les votations : voir Swissvotes (CSV).

La composition actuelle des chambres fédérales et du Conseil fédéral vient de l'API du Parlement (`ws.parl.ch`, documentation publique sur https://ws.parl.ch/doc/v3/api-docs). L'API demande une clé personnelle : `npm run parliament` la lit dans la variable `PARL_API_KEY` ou dans `~/.config/civic-compass/env` (ligne `PARL_API_KEY=...`, droits 600), hors du dépôt ; elle n'est jamais écrite dans le dépôt, le fichier produit ni la console. La commande ne demande que le nom, le conseil, le parti, le canton, la fonction au Conseil fédéral et les liens d'intérêts déclarés (LParl art. 11 : organisation, forme juridique, fonction, organe, rémunéré ou non, au titre d'une autorité ou non ; sans dates), garde la réponse de l'API telle quelle (`persons`) et range à part la correspondance avec les partis CH (`party_mapping` : PLD compté avec le PLR, Al avec les Verts). Elle refuse d'écrire si le téléchargement échoue ou si la composition est inattendue ; `npm run check` vérifie ensuite 200 membres au Conseil national, 46 au Conseil des États, 7 au Conseil fédéral, un président, un vice-président et un chancelier de la Confédération, et des abréviations connues ; chaque membre des conseils doit avoir sa liste de liens (vide s'il n'en déclare aucun), et la ligne du contrôle donne le nombre de liens et de liens rémunérés. L'API ne donne pas la date de mise à jour du registre des intérêts : le site affiche la date de téléchargement. Conditions d'utilisation : source « Services du Parlement de l'Assemblée fédérale, Berne » et date de téléchargement affichées avec chaque chiffre, données inchangées, site présenté comme non officiel. `data/parliament-current.json` est commité et ne se modifie jamais à la main.

Le nombre de liens selon Lobbywatch et le lien « Voir sa page sur Lobbywatch » sous chaque membre viennent de l'export JSON hebdomadaire de Lobbywatch.ch (https://lobbywatch.ch/datenexport/, mis à jour le lundi), sous licence CC BY-SA 4.0. `npm run lobbywatch` ne demande pas de clé : elle télécharge l'export, le lit avec `tools/xlsx.ts` (archive zip), rapproche chaque membre par `parlament_biografie_id` (l'id de la personne dans l'API du Parlement) et n'écrit que trois nombres par membre. La lancer après `npm run parliament`, au plus une fois par semaine. Code de sortie 0 : écrit (un membre absent de l'export est signalé par son nom et n'aura pas de lien « Aller plus loin ») ; 1 : export inattendu, rien n'est écrit ; 2 : téléchargement échoué, rien n'est écrit. Si `npm run parliament` a été relancée seule, `npm run check` signale les membres sans ligne chez Lobbywatch sans échouer : relancer `npm run lobbywatch`. L'adresse de la page d'un membre est celle de l'entrée `lobbywatch` de `data/tools.json` suivie de son id. `data/lobbywatch.json` est commité et ne se modifie jamais à la main.

Le tableau « Les liens par secteur, selon Lobbywatch » de la page Lobbies vient du même export et se rafraîchit avec la même commande : `npm run lobbywatch` lit aussi les secteurs (`flat_branche.json`), les groupes d'intérêts (`flat_interessengruppe.json`), les organisations (`flat_organisation.json`) et la rémunération par année (`flat_interessenbindung_jahr.json`). Elle compte les liens actuels des membres rapprochés (sans fin, ou finissant aujourd'hui ou plus tard, comme pour le nombre de chaque membre) : le secteur d'un lien est celui du groupe d'intérêts principal de son organisation ; un lien sans organisation, dont l'organisation n'a pas de groupe, ou dont le groupe n'a pas de secteur, est compté « sans secteur ». Un lien est rémunéré si sa rémunération de la dernière année connue est supérieure à zéro ; un lien sans aucune année a une rémunération inconnue, d'où la note « n sur m » de la page. Elle écrit les 14 secteurs (id, nom français, liens, liens rémunérés) et un résumé (`summary` : liens actuels, liens sans secteur, liens dont la rémunération est connue), jamais les notes ou classements de Lobbywatch. Une table ou un champ manquant donne le code 1 et rien n'est écrit. `npm run check` échoue si un secteur figure deux fois, si les liens des secteurs plus les liens sans secteur ne font pas les liens actuels, si un secteur a plus de liens rémunérés que de liens, si la rémunération est connue pour plus de liens qu'il n'y en a, ou si les liens actuels ne font pas la somme des liens des membres. L'adresse de la page d'un secteur est celle de l'entrée `lobbywatch-sectors` de `data/tools.json` suivie de son id.

Les sièges des parlements cantonaux viennent du tableau OFS je-f-17.02.05.01.03 (« Élections des parlements cantonaux : répartition des mandats par parti et par canton »). `npm run cantonal-parliaments` trouve sa version courante par l'API DAM de l'OFS, vérifie que ses conditions sont toujours OPEN-BY (utilisation libre, source obligatoire), télécharge le xlsx et le lit avec `tools/xlsx.ts`, sans dépendance. Elle garde tels quels les libellés des colonnes, la ligne de chaque canton couvert et les notes du tableau, et range à part la correspondance entre les colonnes de l'OFS et les partis du canton (`party_mapping`, dans `tools/cantonal-parliaments.ts`) ; une colonne sans parti du canton sur le site (VD « Sol. », NE « Le Centre », les « Autres » de VD, VS et FR) garde le libellé de l'OFS. Ce sont des résultats au jour de l'élection : l'OFS ne compte pas les changements de groupe ultérieurs et ne donne que l'année de l'élection, pas sa date. La commande refuse d'écrire si le téléchargement échoue ou si le tableau est inattendu ; `npm run check` vérifie ensuite qu'il y a une ligne par canton couvert, que les sièges par parti s'additionnent au total et à la taille du parlement (GE 100, VD 150, VS 130, NE 100, JU 60, FR 110) et que chaque parti de la correspondance existe dans le canton. `data/cantonal-parliaments.json` est commité et ne se modifie jamais à la main.

## Lobbies : recompter les badges

La section « Qui entre au Palais fédéral ? » de la page Lobbies montre, pour chaque conseil, combien de « représentants de milieux intéressés » ont un badge d'accès permanent d'un membre. Ces nombres sont tenus à la main dans `data/access-badges.json` : les registres sont des PDF qu'aucune commande ne lit, et les badges recensés par Lobbywatch ne sont pas le registre du Parlement.

1. Ouvrir les deux registres des accrédités par leurs entrées `registre-accredites-cn` et `registre-accredites-ce` de `data/state-sites.json` (PDF du Parlement). Relever la date en tête de chaque PDF (« Stand / état / stato »).
2. Dans chaque registre, compter les personnes de la catégorie des représentants de milieux intéressés. La catégorie est écrite dans la langue du membre : compter « Interessenvertreter/in » et « Représentant/e de milieux intéressés » (et sa forme italienne si elle apparaît). Les collaborateurs personnels (« Persönliche/r Mitarbeiter/in », « Collaborateur/trice personnel/le ») et les invités (« Gast », « Invité/e ») ne comptent pas. Le texte du PDF peut être extrait pour compter les libellés (par exemple `pdftotext` ou pypdf) ; vérifier ensuite une page à l'œil. Un nom n'est jamais recopié, ni dans `data/`, ni dans une note, un message de commit, une PR ou une issue.
3. Dans l'entrée du conseil (`CN` ou `CE`), mettre à jour `count`, `register_on` (la date du registre, AAAA-MM-JJ) et `evidence` : comment le compte a été fait et dans quel document, par exemple « compté à la main dans le PDF du registre, état au JJ.MM.AAAA, catégorie Représentant/e de milieux intéressés ». Ne pas changer `register` tant que l'adresse ne change pas.
4. Si le Parlement déplace un registre : changer l'`url` de son entrée dans `data/state-sites.json`, garder l'ancienne dans `previous_urls`, mettre à jour `checked_on` et `evidence`. `npm run links` teste les deux adresses (sans `-- --all`, il n'affiche que les liens en erreur).
5. Lancer `npm run check` : il échoue si un nombre est négatif ou non entier, si une date ou une preuve manque, si un registre est inconnu ou non vérifié, ou si un conseil manque ou figure deux fois. Puis `npm run links`.

La page affiche la date de chaque registre ; si les deux registres n'ont pas la même date, chaque lien porte la sienne.

## Passer au scrutin suivant

Le site passe au scrutin suivant dès que le précédent est gardé, et affiche « pas encore relevé » pour chaque étape tant que sa source n'a pas publié et que le mainteneur ne l'a pas relevée (Plan-0001-ballot-transition, décisions 2, 5 et 6). Le lendemain du vote, `npm run check` l'annonce sans échouer : « est passé : npm run archive-ballot ».

1. `npm run archive-ballot` : copie `data/ballot.json` et `data/campaign-financing.json` dans `data/ballots/<date>/`, octet pour octet. Elle refuse avant le lendemain du vote et si le scrutin est déjà gardé (code de sortie 1, rien copié). `npm run check` dit ensuite « votations passées : N » et « est archivé : passer au suivant ».
2. Remplacer `data/ballot.json` par le scrutin suivant, depuis le communiqué du Conseil fédéral qui fixe ses objets : date, libellé, `page` (la page admin.ch du scrutin si elle répond, sinon le communiqué), chaque objet avec `id`, `short`, `title` et `kind` tels que le communiqué les écrit et `url` (sa page admin.ch si elle répond, sinon le communiqué), `null` pour `question`, `yes`, `no`, `federal_council`, `financing_id`, `brochure` et `voting_material`, `parties` vide, les cantons couverts avec leur page générale des votations et `items: null`, le communiqué dans `sources`. Aucune URL sans l'avoir ouverte : un canton sans page qui réponde n'a pas d'entrée.
3. `npm run campaign-financing` : `items` vide tant que le CDF n'a rien publié (code de sortie 1 : des objets sans `financing_id`, attendu). La commande signale un objet du CDF à la date du scrutin qu'aucun objet ne nomme.
4. `npm run check`, `npm test`, `npm run links`, `npm run build`, puis ouvrir `dist/index.html` : chaque objet avec sa nature et la case « Ce que le site affiche aujourd'hui ».

Ensuite, remplir chaque étape quand sa source publie, avec la source dans `sources` : les explications du Conseil fédéral (`brochure`, puis `question`, `yes`, `no` et `federal_council` de chaque objet), le matériel de vote (`voting_material`), les mots d'ordre des partis (`parties`), les objets cantonaux (`items` de chaque canton, `[]` si aucun), et l'id du CDF de chaque objet (`financing_id`) suivi de `npm run campaign-financing`. La case disparaît quand tout est relevé.

## Médias : corrections et retraits

La fiche d'un média, d'une personne ou d'une famille propose « Signaler une erreur ou demander un retrait », qui écrit à l'adresse du mainteneur. Chaque demande est traitée dans les 30 jours.

**Répondre.** Accuser réception à l'expéditeur, sans recopier la demande dans une issue publique.

**Une erreur.** Vérifier la source donnée (ou en trouver une), corriger l'entrée de `data/media.json` avec sa `source` et la date du jour dans `checked_on`, puis `npm run check`. Sans source, ne rien changer et le dire à l'expéditeur.

**Le registre du commerce.** `npm run media-register` demande au registre (données liées de Zefix sur lindas.admin.ch, sans clé) le nom, la forme juridique et le siège de chaque société ou détenteur qui a un IDE dans `data/media.json`, écrit sa réponse dans `data/media-register.json` (généré, ne jamais le modifier à la main) et liste les différences : nom, forme ou siège différents, société en liquidation, IDE absent du registre (radiée ou erroné). Elle ne modifie jamais `data/media.json` : corriger à la main, source à l'appui. Code de sortie 0 sans différence, 1 avec des différences, 2 si le registre ne répond pas (rien n'est alors écrit).

**Les valeurs du fög.** Quand le fög publie une nouvelle édition, remplacer l'édition et les valeurs de `fog` dans `data/media.json`, avec la source et la date ; `npm run check` avertit quand l'édition a été vérifiée il y a plus de 180 jours.

**Le retrait d'un nom.** Une personne nommée comme détentrice (personne ou famille) peut demander que son nom soit retiré. La participation reste, avec sa part : le site affiche « actionnaire privé », sans fiche, sans nom.

1. Calculer l'empreinte du nom, tapé sur l'entrée standard pour qu'il ne reste pas dans l'historique du shell : `node tools/cli.ts media-fingerprint`, taper le nom tel que la source l'écrit, puis Entrée et Ctrl+D.
2. Dans `holders`, supprimer `name` et ajouter `"removal": { "fingerprint": "<empreinte>", "date": "<AAAA-MM-JJ>", "reason": "person_request" }`.
3. Remplacer son `id` par un id neutre, `removed_1`, `removed_2`... (un id comme `p_prenom_nom` garderait le nom), dans `holders` et dans chacune de ses participations. Retirer le nom de toute `note` qui le citerait.
4. `npm run check`, `npm test`, `npm run build`, puis ouvrir la page Médias : le nom ne doit apparaître nulle part. Le contrôle échoue si une mise à jour remet ce nom, sous n'importe quel id, et ses messages ne l'affichent jamais.
5. Refaire les captures de la fiche de conception, qui montrent les noms des détenteurs et que le contrôle ne lit pas : `node docs/plans/active/transparency-media/capture-screens.ts` (après le `npm run build` de l'étape 4), vérifier dans `views/` que le nom a disparu, puis reconstruire et republier la fiche selon le README de ce dossier.
6. Ne pas écrire le nom dans le message de commit, la pull request ni une issue. Répondre à la personne une fois le site publié.

L'empreinte a deux limites (PRD-0001 §8), à dire à la personne dans la réponse : quelqu'un qui soupçonne déjà un nom peut le tester contre l'empreinte, et le nom reste dans l'historique git des versions publiées avant le retrait, données comme captures de la fiche.

## Financement des campagnes : corrections et retraits

L'étape « Suivre l'argent » de chaque objet montre les budgets que les comités ont déclarés au CDF avant le vote et les dons de plus de 15 000 francs, avec « Signaler une erreur ou demander un retrait », qui écrit à l'adresse du mainteneur. Chaque demande est traitée dans les 30 jours, sans recopier la demande dans une issue publique.

**Quand lancer la commande.** Le CDF publie les budgets au plus tard une trentaine de jours avant le vote (Research-0004, §Q3). Lancer `npm run campaign-financing` une fois qu'ils sont publiés, puis à nouveau avant de publier le site. Elle télécharge l'export XLSX de chaque objet qui a un `financing_id`, applique les retraits et écrit `data/campaign-financing.json` avec l'adresse de chaque export, la date et l'avertissement du CDF tel quel. Code de sortie 0 : écrit ; 1 : écrit, mais un objet n'a pas de `financing_id` ; 2 : un téléchargement ou un export a échoué, rien n'est écrit. Un objet du CDF à la date du scrutin qu'aucun objet ne nomme est signalé sans faire échouer la commande. Au scrutin suivant, `npm run check` échoue tant que la commande n'a pas été relancée ; le financement du scrutin passé reste dans sa copie gardée (`data/ballots/<date>/`, voir « Passer au scrutin suivant »), jamais touchée par cette commande.

**Les scrutins gardés.** Les dons d'un scrutin gardé quittent le site cinq ans après son plus ancien don (`given_on`) : le CDF publie les informations « pendant 5 ans après leur réception » ([OFipo, RS 161.18, art. 17 al. 1](https://fedlex.data.admin.ch/filestore/fedlex.data.admin.ch/eli/cc/2022/490/20221023/fr/html/fedlex-data-admin-ch-eli-cc-2022-490-20221023-fr-html-3.html), version du 23.10.2022, lue le 01.12.2026) et un don est reçu après avoir été fait, donc le site ne garde jamais un donateur plus longtemps que le CDF (Plan-0001-ballot-transition, décision 3). Les budgets des comités restent. Ce jour-là, `npm run check`, lancé chaque lundi par le workflow **Contrôle des liens**, échoue en nommant `npm run past-ballots`, qui retire les dons du scrutin, garde ses budgets et note la date ; la commande ne télécharge rien.

**Une erreur.** Les chiffres sont ceux que les comités ont déclarés ; le CDF ne garantit pas leur exactitude et le site ne les corrige jamais à la main. Relancer la commande : si le CDF a corrigé sa publication, le site suit. Sinon, répondre à l'expéditeur que la correction passe par le comité qui a déclaré, ou par le CDF. Une erreur du site lui-même (un regroupement, un total) se corrige dans `src/site/financing-model.ts`, avec un test.

**Le retrait d'un nom.** Une personne qui a donné peut demander que son nom soit retiré. Le don reste, avec son montant et le comité qui l'a reçu : le site affiche « une personne privée ».

1. Calculer l'empreinte du nom, tapé sur l'entrée standard pour qu'il ne reste pas dans l'historique du shell : `node tools/cli.ts media-fingerprint`, taper « Prénom Nom » tel que le CDF l'écrit, puis Entrée et Ctrl+D (l'ordre « Nom Prénom » est reconnu aussi).
2. Ajouter à `donor_removals` dans `data/donor-removals.json` : `{ "fingerprint": "<empreinte>", "date": "<AAAA-MM-JJ>", "reason": "person_request" }`.
3. `npm run campaign-financing` : le donateur devient « removed » dans `data/campaign-financing.json`, et la commande compte les donateurs retirés sans les nommer. Puis `npm run past-ballots` : la même chose dans chaque scrutin gardé (`data/ballots/<date>/campaign-financing.json`), que la première commande ne touche jamais.
4. `npm run check`, `npm test`, `npm run build`, puis ouvrir l'étape « Suivre l'argent » de l'objet : le nom ne doit apparaître nulle part. Le contrôle échoue si le nom revient, comme personne ou comme société, et ses messages ne l'affichent jamais.
5. Si la personne figure dans un export enregistré pour les tests (`tools/fixtures/cdf-financing-33.xlsx`, `tools/fixtures/cdf-financing-35.xlsx`), y remplacer son nom et son prénom (colonnes L et M de la feuille « Libéralités », texte de `xl/worksheets/sheet2.xml` dans le classeur, qui est un zip) par « Exemple » et « Anne », puis `npm test`.
6. Ne pas écrire le nom dans le message de commit, la pull request ni une issue. Répondre à la personne une fois le site publié.

L'empreinte a les mêmes limites que pour les médias (PRD-0001 §8), à dire à la personne dans la réponse : quelqu'un qui soupçonne déjà un nom peut le tester contre l'empreinte, et le nom reste dans l'historique git des versions publiées avant le retrait, fichier de données et exports de test compris. Le nom reste aussi publié par le CDF, qui le publie en vertu de la loi : le retrait ne vaut que pour ce site.

## Design

Apparence basée sur le [Design System de la Confédération](https://swiss.github.io/designsystem/) (licence MIT, voir `css/DESIGNSYSTEM-LICENSE.txt`). Ce site est indépendant et n'est pas un site officiel : il ne reprend ni les armoiries ni les logos de la Confédération.

## Publication

Le workflow `pages.yml` construit le site (`npm run build`) et publie `dist/` sur GitHub Pages. Dans le dépôt : Settings, Pages, Source : GitHub Actions.

## Licence

Code du site : MIT. Fichiers `css/designsystem.css` et `css/fonts` : voir la licence du Design System de la Confédération. Bibliothèques incluses dans `js/media-graph.js` ([Cytoscape.js](https://github.com/cytoscape/cytoscape.js), [cytoscape-fcose](https://github.com/iVis-at-Bilkent/cytoscape.js-fcose) et ses dépendances cose-base et layout-base) : MIT, licences copiées dans `dist/licenses/`.
