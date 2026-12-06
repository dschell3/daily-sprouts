// Map the square board onto a donut. The board is the torus unrolled: x runs around the ring
// and y runs around the tube, so the left and right edges meet, and so do the top and bottom.
// The middle of the board sits on the outside of the ring, where the eye lands, and the top and
// bottom edges meet on the inside.
// Pure math, shared with the tests. Units: the board is B wide; the donut has ring radius R
// and tube radius r, in scene units.

export const B = 500
export const RING = 1.55
export const TUBE = 0.68

export type Vec3 = {x: number; y: number; z: number}

/** The point on the donut for board point (x, y), lifted `lift` above the surface. */
export function torusPoint(x: number, y: number, lift = 0): Vec3 {
  const u = (x / B) * 2 * Math.PI // around the ring
  const v = (y / B) * 2 * Math.PI + Math.PI // around the tube, centre row outside
  const rr = TUBE + lift
  const w = RING + rr * Math.cos(v)
  return {x: w * Math.cos(u), y: rr * Math.sin(v), z: -w * Math.sin(u)}
}

/** A vine's points cut at the seams: each piece is a run of consecutive points. */
export function pieces<T>(pts: T[], breaks: number[]): T[][] {
  const starts = [0, ...breaks]
  return starts.map((s, i) =>
    pts.slice(s, i + 1 < starts.length ? starts[i + 1] : pts.length),
  )
}
