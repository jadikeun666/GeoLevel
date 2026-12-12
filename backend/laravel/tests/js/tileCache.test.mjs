import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSwUrl } from '../../resources/js/Components/Outdoor/tileCache.js'

test('buildSwUrl memakai nilai config, urutan max, ttl, trim', () => {
  assert.equal(
    buildSwUrl({ max_mb: 200, ttl_days: 30, trim_every: 100 }),
    '/sw.js?max=200&ttl=30&trim=100',
  )
})

test('buildSwUrl berubah bila config berubah (memicu update SW)', () => {
  assert.notEqual(
    buildSwUrl({ max_mb: 200, ttl_days: 30, trim_every: 100 }),
    buildSwUrl({ max_mb: 300, ttl_days: 30, trim_every: 100 }),
  )
})
