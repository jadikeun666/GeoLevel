import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// sw.js adalah skrip klasik (bukan ESM), jadi dimuat lewat vm.
const src = fs.readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
const sandbox = { module: { exports: {} }, URL };
vm.runInNewContext(src, sandbox);
const api = sandbox.module.exports;
const { cacheKey, isExpired, isTileHost } = api;
// Array dari konteks vm punya prototype berbeda; normalkan agar deepEqual strict valid.
const pickEvictions = (...args) => Array.from(api.pickEvictions(...args));

const DAY = 86400000;
const MB = 1048576;

test('cacheKey CARTO: tanpa subdomain dan tanpa query key', () => {
  const a = cacheKey('https://a.basemaps.cartocdn.com/rastertiles/voyager/10/20/30.png?api_key=SECRET');
  const b = cacheKey('https://d.basemaps.cartocdn.com/rastertiles/voyager/10/20/30.png');
  assert.equal(a, 'https://basemaps.cartocdn.com/rastertiles/voyager/10/20/30.png');
  assert.equal(a, b);
  assert.ok(!a.includes('SECRET'));
});

test('cacheKey Esri: URL apa adanya', () => {
  const u = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/10/30/20';
  assert.equal(cacheKey(u), u);
});

test('cacheKey host lain: null (tidak di-cache)', () => {
  assert.equal(cacheKey('https://example.com/a.png'), null);
  assert.equal(cacheKey('https://evil-basemaps.cartocdn.com.example.com/a.png'), null);
  assert.equal(cacheKey('https://geolevel.local/build/app.js'), null);
});

test('isTileHost', () => {
  assert.equal(isTileHost('b.basemaps.cartocdn.com'), true);
  assert.equal(isTileHost('server.arcgisonline.com'), true);
  assert.equal(isTileHost('tile.openstreetmap.org'), false);
});

test('isExpired: batas TTL tepat tidak dianggap kedaluwarsa', () => {
  const now = 100 * DAY;
  assert.equal(isExpired(now - 30 * DAY, now, 30), false);
  assert.equal(isExpired(now - 30 * DAY - 1, now, 30), true);
});

test('pickEvictions: kedaluwarsa dibuang dulu', () => {
  const now = 100 * DAY;
  const entries = [
    { key: 'old', cachedAt: now - 40 * DAY, size: 1 },
    { key: 'new', cachedAt: now - 1 * DAY, size: 1 },
  ];
  assert.deepEqual(pickEvictions(entries, now, 30, 10 * MB), ['old']);
});

test('pickEvictions: tertua dibuang sampai total <= batas', () => {
  const now = 100 * DAY;
  const entries = [
    { key: 'c', cachedAt: now - 1 * DAY, size: 4 * MB },
    { key: 'a', cachedAt: now - 3 * DAY, size: 4 * MB },
    { key: 'b', cachedAt: now - 2 * DAY, size: 4 * MB },
  ];
  // total 12 MB, batas 8 MB -> buang a (tertua) saja
  assert.deepEqual(pickEvictions(entries, now, 30, 8 * MB), ['a']);
  // batas 4 MB -> buang a lalu b
  assert.deepEqual(pickEvictions(entries, now, 30, 4 * MB), ['a', 'b']);
});

test('pickEvictions: di bawah batas tidak ada yang dibuang', () => {
  const now = 100 * DAY;
  const entries = [{ key: 'a', cachedAt: now - DAY, size: MB }];
  assert.deepEqual(pickEvictions(entries, now, 30, 200 * MB), []);
});
