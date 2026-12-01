/* Entry point, bundled by `npm run build` into dist/js/site.js (classic script, works from file://). */
import { start as startApp } from "./app.ts";
import { start as startBallot } from "./ballot.ts";
import { start as startInstitutions } from "./institutions.ts";
import { start as startLobbies } from "./lobbies.ts";
import { start as startMedia } from "./media.ts";
import { start as startPastBallots } from "./past-ballots.ts";

startApp();
startBallot();
startInstitutions();
startMedia();
startLobbies();
startPastBallots();
