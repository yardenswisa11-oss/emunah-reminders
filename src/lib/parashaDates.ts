import { HebrewCalendar, HDate, ParshaEvent, Locale } from "@hebcal/core";

export interface ParashaDateInfo {
  gregorian: string; // e.g. "שבת 12/04/2025"
  hebrew: string;    // e.g. "י״ד בניסן ה׳תשפ״ה"
  iso: string;       // e.g. "2025-04-12"
}

/**
 * Returns a map of parasha-name (Hebrew) → { gregorian, hebrew } date strings
 * for the current civil year (and a small overlap into next year).
 */
export function getParashaDatesForYear(
  year: number = new Date().getFullYear(),
  il: boolean = true,
): Record<string, ParashaDateInfo> {
  const events = HebrewCalendar.calendar({
    year,
    isHebrewYear: false,
    numYears: 2,
    sedrot: true,
    noHolidays: true,
    il,
  });

  const map: Record<string, ParashaDateInfo> = {};

  for (const ev of events) {
    if (!(ev instanceof ParshaEvent)) continue;

    const parshaNames = ev.parsha;
    const date = ev.getDate();

    const gregorian = formatGregorian(date);
    const hebrew = formatHebrew(date);
    const g = date.greg();
    const iso = `${g.getFullYear()}-${String(g.getMonth() + 1).padStart(2, "0")}-${String(g.getDate()).padStart(2, "0")}`;

    for (const enName of parshaNames) {
      const heName = Locale.lookupTranslation(`Parashat ${enName}`, "he") ||
        Locale.lookupTranslation(enName, "he") ||
        enName;
      const cleanName = heName.replace(/^פרשת\s+/, "").trim();
      if (!map[cleanName]) {
        map[cleanName] = { gregorian, hebrew, iso };
      }
    }
  }

  return map;
}

function formatGregorian(hdate: HDate): string {
  const greg = hdate.greg();
  const dd = String(greg.getDate()).padStart(2, "0");
  const mm = String(greg.getMonth() + 1).padStart(2, "0");
  const yyyy = greg.getFullYear();
  return `שבת ${dd}/${mm}/${yyyy}`;
}

function formatHebrew(hdate: HDate): string {
  return hdate.renderGematriya();
}

// ============= Rosh Chodesh Dates =============

export interface RoshChodeshInfo {
  hebrew: string;     // e.g. "א׳ בניסן ה׳תשפ״ה" (or two-day range)
  gregorian: string;  // e.g. "30/03/2025" (or "30-31/03/2025")
}

const HEB_MONTH_TO_EN: Record<string, string[]> = {
  "ניסן": ["Nisan"],
  "אייר": ["Iyyar"],
  "סיוון": ["Sivan"],
  "תמוז": ["Tamuz"],
  "אב": ["Av"],
  "אלול": ["Elul"],
  "תשרי": ["Tishrei"],
  "חשוון": ["Cheshvan"],
  "כסלו": ["Kislev"],
  "טבת": ["Tevet"],
  "שבט": ["Shevat"],
  "אדר": ["Adar I", "Adar II", "Adar"],
};

/**
 * Returns the upcoming Rosh Chodesh date for each Hebrew month
 * (relative to today). Result includes both Hebrew and Gregorian dates.
 */
export function getRoshChodeshDates(
  fromDate: Date = new Date(),
): Record<string, RoshChodeshInfo> {
  const startYear = fromDate.getFullYear();
  const events = HebrewCalendar.calendar({
    year: startYear,
    isHebrewYear: false,
    numYears: 2,
    noHolidays: false,
    il: true,
  });

  const map: Record<string, RoshChodeshInfo> = {};
  const todayTime = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate()).getTime();

  // Group RC events by their target Hebrew month
  const rcEvents: { date: HDate; monthName: string }[] = [];

  for (const ev of events) {
    const desc = ev.getDesc();
    if (!desc.startsWith("Rosh Chodesh ")) continue;
    const enMonth = desc.replace("Rosh Chodesh ", "").trim();
    rcEvents.push({ date: ev.getDate(), monthName: enMonth });
  }

  // Sort by date
  rcEvents.sort((a, b) => a.date.greg().getTime() - b.date.greg().getTime());

  // For each Hebrew month, find the upcoming RC (group consecutive 30/1 day pairs)
  for (const [hebMonth, enNames] of Object.entries(HEB_MONTH_TO_EN)) {
    if (map[hebMonth]) continue;

    // Find first matching RC event from today onward
    const matches = rcEvents.filter(
      (e) =>
        enNames.includes(e.monthName) &&
        e.date.greg().getTime() >= todayTime,
    );
    if (matches.length === 0) continue;

    const first = matches[0];
    // Check if there's a second consecutive day (RC can be 2 days)
    const second = matches.find((e) => {
      const diff = e.date.greg().getTime() - first.date.greg().getTime();
      return diff > 0 && diff <= 1000 * 60 * 60 * 24 * 1.5 && e.monthName === first.monthName;
    });

    map[hebMonth] = {
      hebrew: second
        ? `${first.date.renderGematriya()} – ${second.date.renderGematriya()}`
        : first.date.renderGematriya(),
      gregorian: second
        ? `${formatGregShort(first.date)} – ${formatGregShort(second.date)}`
        : formatGregShort(first.date),
    };
  }

  return map;
}

function formatGregShort(hdate: HDate): string {
  const g = hdate.greg();
  const dd = String(g.getDate()).padStart(2, "0");
  const mm = String(g.getMonth() + 1).padStart(2, "0");
  const yyyy = g.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
