/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require("node:assert/strict");
require("./lib/load-ts.cjs");
const { formatOpeningHours, openingHoursFor } = require("../shared/opening-hours.ts");
const { applyPublicProfile } = require("../src/lib/public-profiles.ts");
const { locations } = require("../src/data/locations.ts");
const { farms, checkedAt } = require("../shared/reviewed-opening-hours.json");
const closures = require("../shared/farm-closures.json");

const snapshot = new Date(checkedAt + "T12:00:00Z");
const ids = new Set(locations.map(farm => farm.id));
for (const [id, entry] of Object.entries(farms)) {
  assert(ids.has(id) && !closures[id], id);
  assert.match(new URL(entry.source).protocol, /^https?:$/);
  assert(entry.note === null || entry.note.trim().length > 0);
  assert(!entry.until || (entry.until >= checkedAt && !isNaN(Date.parse(entry.until))));
  assert(!(entry.after && entry.resumeSchedule));
  const result = openingHoursFor({ id }, snapshot);
  assert.equal(formatOpeningHours(result), entry.note, id);
  if (entry.note) assert.equal(result.opening_hours_source_url, entry.source);
}

const day = weekday => ({ weekday, status: "open", periods: [{ opens: "08:00", closes: "17:30" }] });
const week = [1, 2, 3, 4, 5, 6, 7].map(day);
const regular = { id: "test", farm_opening_hours: week };
assert.equal(formatOpeningHours(openingHoursFor(regular)), "Alle dage kl. 8–17.30");
assert.equal(formatOpeningHours({
  farm_opening_hours: [
    { ...day(5), periods: [{ opens: "09:30", closes: "12:00" }, { opens: "13:00", closes: "16:00" }] },
    day(2), day(1), day(4),
    { weekday: 6, status: "appointment" }, { weekday: 7, status: "closed" },
  ],
  opening_hours_note: "Ring først.",
}), "Mandag–tirsdag kl. 8–17.30\nTorsdag kl. 8–17.30\nFredag kl. 9.30–12 og 13–16\nLørdag efter aftale\nSøndag lukket\nRing først.");
assert.equal(formatOpeningHours({ farm_opening_hours: week.map(d => ({ ...d, status: "all_day" })) }), "Døgnåbent");
assert.equal(formatOpeningHours(openingHoursFor({ ...regular, id: "oekoladen" })), null);
assert.equal(formatOpeningHours(openingHoursFor({ id: "unknown" })), null);

const noteOnly = { id: "knudsens-oeko-graesaeg" };
assert.match(openingHoursFor(noteOnly).opening_hours_note, /æg/i);
assert.equal(openingHoursFor({ ...noteOnly, opening_hours_note: "Fredag" }).opening_hours_note, "Fredag");
assert.equal(openingHoursFor({ ...noteOnly, opening_hours_source_name: "Gårdbutikkens profiladministrator" }).opening_hours_note, null);

const id = "copenhagen-goat-milk";
const owner = { id, opening_hours_source_name: "Gårdbutikkens profiladministrator" };
assert.equal(openingHoursFor({ ...owner, opening_hours_note: "Ring først" }).opening_hours_note, "Ring først");
assert.equal(openingHoursFor({ ...owner, opening_hours_note: null }).opening_hours_note, null);
assert.equal(openingHoursFor({ id, opening_hours_note: "Ny tid", opening_hours_checked_at: checkedAt }).opening_hours_note, "Ny tid");
const profile = { ownerUpdated: false, hours: "Efter aftale", hoursSource: "https://example.com/", products: [] };
const farm = { id, openingHoursNote: "Gammel tid" };
const updated = applyPublicProfile(farm, profile);
assert.equal(updated.openingHoursNote, profile.hours);
assert.equal(updated.openingHoursSource, profile.hoursSource);
assert.deepEqual(applyPublicProfile(updated, profile), updated);
assert.equal(applyPublicProfile(updated, { ...profile, ownerUpdated: true, hours: null, hoursSource: null }).openingHoursNote, undefined);

const christmas = { id: "den-lille-bondegaard", opening_hours_note: "Udløbet" };
assert.match(openingHoursFor(christmas, new Date("2026-12-22T22:59Z")).opening_hours_note, /17.–22./);
assert.equal(openingHoursFor(christmas, new Date("2026-12-22T23:00Z")).opening_hours_note, null);
assert.equal(formatOpeningHours(openingHoursFor({ ...regular, id: "gothenborg" }, new Date("2027-01-20T08:00Z"))), "Alle dage kl. 8–17.30");
console.log("PASS: reviewed hours and sources, day ranges, exceptions, owner edits, local dates and website profiles.");
