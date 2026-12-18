import closures from "./farm-closures.json";
import review from "./reviewed-opening-hours.json";
import type { Farm, FarmOpeningDay } from "./types/farm";

type Hours = Pick<Farm,
  "opening_hours_note" | "opening_hours_checked_at" | "opening_hours_source_name" | "opening_hours_source_url"
> & { farm_opening_hours?: FarmOpeningDay[] };
type HoursInput = Partial<Hours> & { id: string };
type Reviewed = { note: string | null; source: string; until?: string; after?: string; resumeSchedule?: boolean };
const entries: Record<string, Reviewed> = review.farms;
// Existing editorial information from the farm profiles, without a new external check.
const profileNotes: Record<string, string> = {
  "knudsens-oeko-graesaeg": "Æg kan hentes i den selvbetjente bod alle ugens dage.",
  "vestermark-skovlandbrug": "Træer og planter afhentes efter aftale. Udvalget i vejboden varierer med sæsonen.",
  "lykkegaardens-geder": "Aftal afhentning og bekræft dagens udvalg inden besøget.",
  "projekt-livsalling": "Afhentning efter aftale. Ring i forvejen."
};
const weekdays = ["mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag", "søndag"];
const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit",
});

const unknown: Hours = {
  opening_hours_note: null, farm_opening_hours: [],
  opening_hours_source_name: null, opening_hours_source_url: null, opening_hours_checked_at: null,
};

/** Explicit null notes retire outdated information, e.g. a single week in November. */
export function reviewedHoursFor(id: string, now = new Date()): Hours | undefined {
  if (Object.hasOwn(closures, id)) return unknown;
  if (!Object.hasOwn(entries, id)) return undefined;
  const entry = entries[id];
  const expired = entry.until && localDate.format(now) > entry.until;
  if (expired && entry.resumeSchedule) return undefined;
  const note = expired ? entry.after : entry.note;
  if (!note) return unknown;
  return {
    opening_hours_note: note,
    farm_opening_hours: [],
    opening_hours_source_name: new URL(entry.source).hostname.replace(/^www\./, ""),
    opening_hours_source_url: entry.source,
    opening_hours_checked_at: review.checkedAt,
  };
}

// The portal marks changes to hours separately, including intentional deletions.
// Saving an unrelated field (e.g. the logo) must not disable reviewed hours.
export function openingHoursFor(farm: HoursInput, now = new Date()): Hours {
  if (Object.hasOwn(closures, farm.id)) return unknown;
  const owner = farm.opening_hours_source_name === "Gårdbutikkens profiladministrator";
  const updated = (farm.opening_hours_checked_at ?? "") >= review.checkedAt;
  if (!owner && !updated) {
    const reviewed = reviewedHoursFor(farm.id, now);
    if (reviewed) return reviewed;
    if (!farm.opening_hours_note && !farm.farm_opening_hours?.length && Object.hasOwn(profileNotes, farm.id)) {
      return {
        ...unknown,
        opening_hours_note: profileNotes[farm.id],
        opening_hours_source_name: "gårdens profil",
      };
    }
  }
  return {
    opening_hours_note: farm.opening_hours_note?.trim() || null,
    farm_opening_hours: farm.farm_opening_hours,
    opening_hours_source_name: farm.opening_hours_source_name,
    opening_hours_source_url: /^https?:\/\//i.test(farm.opening_hours_source_url ?? "")
      ? farm.opening_hours_source_url : null,
    opening_hours_checked_at: farm.opening_hours_checked_at,
  };
}

function time(value: string) {
  return value.slice(0, 5).replace(/^0(?=\d)/, "").replace(/:00$/, "").replace(":", ".");
}

function hoursForDay(day: FarmOpeningDay) {
  if (day.status === "all_day") return "døgnåbent";
  if (day.status === "appointment") return "efter aftale";
  if (day.status === "closed") return "lukket";
  if (!day.periods?.length) return "";
  return "kl. " + day.periods.map(p => time(p.opens) + "–" + time(p.closes)).join(" og ");
}

export function formatOpeningHours(hours: Hours) {
  const ranges: { start: number; end: number; label: string }[] = [];
  for (const day of [...(hours.farm_opening_hours ?? [])].sort((a, b) => a.weekday - b.weekday)) {
    const label = hoursForDay(day);
    if (!label) continue;
    const prev = ranges[ranges.length - 1];
    // Missing days are unknown. Never bridge them or label them closed.
    if (prev && prev.end + 1 === day.weekday && prev.label === label) prev.end = day.weekday;
    else ranges.push({ start: day.weekday, end: day.weekday, label });
  }
  const lines = ranges.map(({ start, end, label }) => {
    if (start === 1 && end === 7 && label === "døgnåbent") return "Døgnåbent";
    const days = start === 1 && end === 7 ? "alle dage"
      : weekdays[start - 1] + (start === end ? "" : "–" + weekdays[end - 1]);
    return days[0].toUpperCase() + days.slice(1) + " " + label;
  });
  if (hours.opening_hours_note) {
    if (lines[0] === "Døgnåbent" && /^døgnåben/i.test(hours.opening_hours_note)) lines.shift();
    lines.push(hours.opening_hours_note);
  }
  return lines.join("\n") || null;
}
