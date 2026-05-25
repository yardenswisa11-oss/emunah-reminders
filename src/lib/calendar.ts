// Utilities for exporting reminders to .ics calendar files
// Compatible with Google Calendar, Apple Calendar, Outlook, etc.

export interface IcsEvent {
  uid: string;
  title: string;
  description?: string;
  startUtc: Date;
  durationMinutes?: number;
  // Optional recurrence rule (e.g. "FREQ=DAILY", "FREQ=WEEKLY;BYDAY=FR")
  rrule?: string;
  // Reminder before event in minutes
  alarmMinutesBefore?: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

const toIcsDate = (d: Date): string =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

const escapeText = (s: string): string =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export const buildIcs = (events: IcsEvent[], calendarName = "תזכורות יהודיות"): string => {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BeEmunaShlema//Jewish Reminders//HE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
  ];

  const now = toIcsDate(new Date());

  for (const ev of events) {
    const end = new Date(ev.startUtc.getTime() + (ev.durationMinutes ?? 30) * 60_000);
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.uid}`);
    lines.push(`DTSTAMP:${now}`);
    lines.push(`DTSTART:${toIcsDate(ev.startUtc)}`);
    lines.push(`DTEND:${toIcsDate(end)}`);
    lines.push(`SUMMARY:${escapeText(ev.title)}`);
    if (ev.description) lines.push(`DESCRIPTION:${escapeText(ev.description)}`);
    if (ev.rrule) lines.push(`RRULE:${ev.rrule}`);
    if (ev.alarmMinutesBefore !== undefined) {
      lines.push("BEGIN:VALARM");
      lines.push("ACTION:DISPLAY");
      lines.push(`DESCRIPTION:${escapeText(ev.title)}`);
      lines.push(`TRIGGER:-PT${ev.alarmMinutesBefore}M`);
      lines.push("END:VALARM");
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
};

export const downloadIcs = (filename: string, content: string) => {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Open Google Calendar "add event" page in a new tab (single event)
export const openInGoogleCalendar = (ev: IcsEvent) => {
  const end = new Date(ev.startUtc.getTime() + (ev.durationMinutes ?? 30) * 60_000);
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
      d.getUTCHours()
    )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.title,
    dates: `${fmt(ev.startUtc)}/${fmt(end)}`,
    details: ev.description ?? "",
  });
  if (ev.rrule) params.append("recur", `RRULE:${ev.rrule}`);
  window.open(`https://calendar.google.com/calendar/render?${params.toString()}`, "_blank");
};
