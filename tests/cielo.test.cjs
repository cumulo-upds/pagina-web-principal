const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

test('el cielo inicial y su actualización usan los límites de Bolivia', () => {
  const source = readFileSync(join(__dirname, '../assets/cielo.js'), 'utf8');
  const dataset = {};
  const window = {};
  let utc = '08:59';
  runInNewContext(source, {
    document: { documentElement: { dataset } }, window,
    Date: function () { return new Date(`2026-01-01T${utc}:00Z`); }
  });
  assert.equal(dataset.sky, 'noche');

  for (const [time, sky] of [
    ['09:00', 'amanecer'], ['11:59', 'amanecer'], ['12:00', 'dia'],
    ['20:59', 'dia'], ['21:00', 'atardecer'], ['22:59', 'atardecer'],
    ['23:00', 'noche'], ['04:00', 'noche']
  ]) {
    utc = time;
    window.CUMULO_ACTUALIZAR_CIELO();
    assert.equal(dataset.sky, sky, time);
  }
});
