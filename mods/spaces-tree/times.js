// How long each agent has been in its status, as Herdr's Agents list shows it ("<1m", "5m",
// "3h", "2d"). Pure: no Herdr imports, so `node --test mods/spaces-tree/tests/*.test.js` runs it.

export function duration(ms) {
  const m = Math.floor(ms / 60000);
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

const MONTH = 30 * 86400000;

// changed: address -> { s, at } (when its status last changed; "done" counts as "idle", as the
// Agents list does). An agent seen for the first time starts at seedOf(agent) (its tab's last
// change) or now. Agents gone for 30 days are forgotten. Returns { changed, dirty }.
export function track(changed, list, now, seedOf) {
  const out = { ...changed };
  let dirty = false;
  for (const a of list) {
    const s = a.status === "done" ? "idle" : a.status;
    if (out[a.address]?.s === s) continue;
    out[a.address] = { s, at: out[a.address] ? now : seedOf(a) ?? now };
    dirty = true;
  }
  const listed = new Set(list.map((a) => a.address));
  for (const [k, c] of Object.entries(out)) {
    if (!listed.has(k) && now - c.at > MONTH) { delete out[k]; dirty = true; }
  }
  return { changed: out, dirty };
}

// How fresh a time is, 1 to 0: 1 up to a minute, 0 from a day on, falling evenly on a log scale
// between (an hour is a little over halfway down). A sidebar row's time is colored by it.
const MINUTE = 60000, DAY = 24 * 60 * MINUTE;
export function freshness(ms) {
  if (typeof ms !== "number" || Number.isNaN(ms)) return 0;
  if (ms <= MINUTE) return 1;
  if (ms >= DAY) return 0;
  return 1 - Math.log(ms / MINUTE) / Math.log(DAY / MINUTE);
}

// Two colors mixed: `by` of the way from a to b (colors with alpha are read by their first six digits).
export function mix(a, b, by) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = rgb(a), y = rgb(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * by).toString(16).padStart(2, "0")).join("");
}

// A color by age: `old` from a day on, `fresh` up to a minute, between on freshness()'s log scale.
// A sidebar row's time and its agent's name are colored this way, so newer ones are brighter.
export const ageColor = (ms, old, fresh) => mix(old, fresh, freshness(ms));
