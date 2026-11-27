// When black-sun's screensaver (the black-sun-saver mod, a hidden block of the layout) starts.
// A hidden block's mod doesn't run, so the brand bar, always shown, watches for it: macOS's own
// idle time, read from ioreg. Pure, with tests; main.js runs it.

// Whether the screensaver is due: on, and nothing typed, clicked or moved for that many minutes.
export const due = (opts, idleSeconds) => opts?.saver !== false && Number.isFinite(idleSeconds) && idleSeconds >= Math.max(1, opts?.saverMinutes ?? 5) * 60;

// macOS's idle time in seconds, from `ioreg -c IOHIDSystem` (HIDIdleTime, in nanoseconds).
export function idleSeconds(out) {
  const m = /"HIDIdleTime"\s*=\s*(\d+)/.exec(out ?? "");
  return m ? Number(m[1]) / 1e9 : NaN;
}
