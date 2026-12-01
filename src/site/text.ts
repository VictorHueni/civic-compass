/* Text helpers without DOM, shared by the pages and the pure modules that the tools also compile. */

/** Lower case, without accents, for the search. */
export function normalize(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** "2026-11-17" -> "17.11.2026" */
export function swissDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return d + "." + m + "." + y;
}
