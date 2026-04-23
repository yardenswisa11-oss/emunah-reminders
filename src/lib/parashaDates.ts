import { HebrewCalendar, HDate, ParshaEvent, Locale } from "@hebcal/core";

/**
 * Returns a map of parasha-name (Hebrew) → formatted Hebrew date string
 * for the current civil year (and a small overlap into next year so that
 * future parshiot up to ~Tishrei of next year are covered).
 *
 * Diaspora schedule is used by default (matches most users in Israel that
 * follow the standard published luach as well, with minor differences for
 * combined parshiot — acceptable approximation for a navigation list).
 */
export function getParashaDatesForYear(
  year: number = new Date().getFullYear(),
  il: boolean = true,
): Record<string, string> {
  const events = HebrewCalendar.calendar({
    year,
    isHebrewYear: false,
    numYears: 2,
    sedrot: true,
    noHolidays: true,
    il,
  });

  const map: Record<string, string> = {};

  for (const ev of events) {
    if (!(ev instanceof ParshaEvent)) continue;

    const parshaNames = ev.parsha; // e.g. ["Vayakhel", "Pekudei"]
    const date = ev.getDate(); // HDate (Saturday — Shabbat reading)

    const heDate = formatHebrewDate(date);

    for (const enName of parshaNames) {
      const heName = Locale.lookupTranslation(`Parashat ${enName}`, "he") ||
        Locale.lookupTranslation(enName, "he") ||
        enName;
      // Strip "פרשת " prefix if present
      const cleanName = heName.replace(/^פרשת\s+/, "").trim();
      // Only keep the first (upcoming) date if multiple
      if (!map[cleanName]) {
        map[cleanName] = heDate;
      }
    }
  }

  return map;
}

function formatHebrewDate(hdate: HDate): string {
  const greg = hdate.greg();
  const dd = String(greg.getDate()).padStart(2, "0");
  const mm = String(greg.getMonth() + 1).padStart(2, "0");
  const yyyy = greg.getFullYear();
  return `שבת ${dd}/${mm}/${yyyy}`;
}
