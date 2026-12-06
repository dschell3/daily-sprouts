import assert from 'node:assert/strict'
import {test} from 'node:test'
import {B, pieces, RING, TUBE, torusPoint} from './torusMap.ts'

const close = (
  a: {x: number; y: number; z: number},
  b: {x: number; y: number; z: number},
) => {
  for (const k of ['x', 'y', 'z'] as const)
    assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `${k}: ${a[k]} vs ${b[k]}`)
}

test('the left and right edges are glued', () => {
  for (const y of [0, 123, 250, 499]) close(torusPoint(0, y), torusPoint(B, y))
})

test('the top and bottom edges are glued', () => {
  for (const x of [0, 77, 250, 499]) close(torusPoint(x, 0), torusPoint(x, B))
})

test('the middle of the board sits on the outer equator, the top edge on the inner', () => {
  const mid = torusPoint(250, 250)
  assert.ok(Math.abs(Math.hypot(mid.x, mid.z) - (RING + TUBE)) < 1e-9)
  assert.ok(Math.abs(mid.y) < 1e-9)
  const top = torusPoint(0, 0)
  assert.ok(Math.abs(Math.hypot(top.x, top.z) - (RING - TUBE)) < 1e-9)
})

test('lift moves a point straight off the surface', () => {
  const p = torusPoint(100, 60)
  const q = torusPoint(100, 60, 0.1)
  const d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)
  assert.ok(Math.abs(d - 0.1) < 1e-9)
})

test('pieces cuts a point list at the breaks', () => {
  assert.deepEqual(pieces([1, 2, 3, 4, 5], []), [[1, 2, 3, 4, 5]])
  assert.deepEqual(pieces([1, 2, 3, 4, 5], [2, 4]), [[1, 2], [3, 4], [5]])
})
