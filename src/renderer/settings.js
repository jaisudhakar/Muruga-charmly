'use strict';
const $ = (id) => document.getElementById(id);
const kinds = ['water', 'stretch', 'eyes'];

window.vel.getSettings().then((s) => {
  for (const k of kinds) {
    $(`${k}-on`).checked = s.reminders[k].on;
    $(`${k}-every`).value = s.reminders[k].every;
  }
  $('snooze').value = s.snooze;
  $('hours-on').checked = s.hours.on;
  $('from').value = s.hours.from;
  $('to').value = s.hours.to;
  $('login').checked = s.startAtLogin;
});

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const reminders = {};
  for (const k of kinds) reminders[k] = { on: $(`${k}-on`).checked, every: $(`${k}-every`).value };
  await window.vel.setSettings({
    reminders,
    snooze: $('snooze').value,
    hours: { on: $('hours-on').checked, from: $('from').value, to: $('to').value },
    startAtLogin: $('login').checked
  });
  $('saved').textContent = 'Saved';
});
$('form').addEventListener('input', () => ($('saved').textContent = ''));
