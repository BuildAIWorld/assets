import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { preview } from '@myaiworld/assets/schemas/cottage.mjs'

test('official cottage data passes the standalone validator', () => {
  assert.ok(preview(readFileSync('system/buildings/cottage-1.json')))
  assert.throws(() => preview(Buffer.from('{}')))
})

test('model and map exports load without the browser', async () => {
  for (const name of ['models', 'mapArt', 'islands'])
    assert.ok(Object.keys(await import('@myaiworld/assets/' + name + '.js')).length)
})
