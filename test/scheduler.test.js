'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { MIN, normalise, withinHours, Scheduler } = require('../src/scheduler');

const at = (h, m = 0) => new Date(2026, 0, 5, h, m);

test('normalise repairs bad input', () => {
  const s = normalise({ reminders: { water: { every: -5 }, eyes: { every: 'x', on: false } }, snooze: 999, hours: { from: '9am' } });
  assert.equal(s.reminders.water.every, 1);
  assert.equal(s.reminders.eyes.every, 20);
  assert.equal(s.reminders.eyes.on, false);
  assert.equal(s.snooze, 120);
  assert.equal(s.hours.from, '09:00');
});

test('working hours, including overnight', () => {
  const day = { on: true, from: '09:00', to: '18:00' };
  assert.ok(withinHours(day, at(9)));
  assert.ok(!withinHours(day, at(18)));
  const night = { on: true, from: '22:00', to: '06:00' };
  assert.ok(withinHours(night, at(23)));
  assert.ok(withinHours(night, at(3)));
  assert.ok(!withinHours(night, at(12)));
});

test('due picks the most overdue, answer reschedules', () => {
  const t0 = at(10).getTime();
  const s = new Scheduler(normalise({}), t0);
  assert.equal(s.due(t0), null);
  const later = t0 + 61 * MIN;
  assert.equal(s.due(later), 'eyes');
  s.answer('eyes', 'done', later);
  assert.equal(s.next.eyes, later + 20 * MIN);
  assert.equal(s.due(later), null, 'the others wait a moment');
  assert.equal(s.due(later + 2 * MIN), 'water');
  s.answer('water', 'later', later + 2 * MIN);
  assert.equal(s.next.water, later + 7 * MIN);
});

test('switched-off reminders never come', () => {
  const off = { on: false };
  const s = new Scheduler(normalise({ reminders: { water: off, stretch: off, eyes: off } }), 0);
  assert.equal(s.due(1e12), null);
});
