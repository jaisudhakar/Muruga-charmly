'use strict';
// Pure reminder logic: no Electron here, so it can be tested with plain Node.

const MIN = 60 * 1000;

const KINDS = {
  water: { title: '💧 Water break', ask: 'Did you drink some water?' },
  stretch: { title: '🧘 Stretch break', ask: 'Will you stand up and stretch for a minute?' },
  eyes: { title: '👀 Eye rest', ask: 'Look at something far away for 20 seconds?' }
};

const DEFAULTS = {
  reminders: {
    water: { on: true, every: 45 },
    stretch: { on: true, every: 60 },
    eyes: { on: true, every: 20 }
  },
  snooze: 5,
  hours: { on: false, from: '09:00', to: '18:00' },
  startAtLogin: false,
  firstRunDone: false
};

const clamp = (v, lo, hi, dflt) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt;
};
const time = (v, dflt) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : dflt);

/** Turn anything read from disk or a form into a complete, safe settings object. */
function normalise(input) {
  const s = input && typeof input === 'object' ? input : {};
  const reminders = {};
  for (const [kind, d] of Object.entries(DEFAULTS.reminders)) {
    const r = (s.reminders && s.reminders[kind]) || {};
    reminders[kind] = { on: r.on === undefined ? d.on : !!r.on, every: clamp(r.every, 1, 480, d.every) };
  }
  const h = s.hours || {};
  return {
    reminders,
    snooze: clamp(s.snooze, 1, 120, DEFAULTS.snooze),
    hours: { on: !!h.on, from: time(h.from, DEFAULTS.hours.from), to: time(h.to, DEFAULTS.hours.to) },
    startAtLogin: !!s.startAtLogin,
    firstRunDone: !!s.firstRunDone
  };
}

function withinHours(hours, date) {
  if (!hours.on || hours.from === hours.to) return true;
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const now = date.getHours() * 60 + date.getMinutes();
  const from = toMin(hours.from);
  const to = toMin(hours.to);
  return from < to ? now >= from && now < to : now >= from || now < to; // overnight shift
}

class Scheduler {
  constructor(settings, now) {
    this.settings = settings;
    this.next = {};
    this.reset(now);
  }

  reset(now) {
    for (const [kind, r] of Object.entries(this.settings.reminders)) this.next[kind] = now + r.every * MIN;
  }

  update(settings, now) {
    this.settings = settings;
    this.reset(now);
  }

  /** The most overdue reminder, or null. */
  due(now) {
    if (!withinHours(this.settings.hours, new Date(now))) return null;
    let best = null;
    for (const [kind, r] of Object.entries(this.settings.reminders)) {
      if (r.on && this.next[kind] <= now && (best === null || this.next[kind] < this.next[best])) best = kind;
    }
    return best;
  }

  answer(kind, result, now) {
    const wait = result === 'done' ? this.settings.reminders[kind].every : this.settings.snooze;
    this.next[kind] = now + wait * MIN;
    // Leave a gap so two visits never arrive back to back.
    for (const k of Object.keys(this.next)) {
      if (k !== kind && this.next[k] < now + 2 * MIN) this.next[k] = now + 2 * MIN;
    }
  }
}

module.exports = { MIN, KINDS, DEFAULTS, normalise, withinHours, Scheduler };
