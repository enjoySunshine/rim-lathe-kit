const geom2 = require('../../geometries/geom2')
const mirror = require('../transforms/mirror')

/*
 * Fold a 2D profile that spans both sides of the rotation axis (X = 0) into a
 * single geometry lying entirely on the non-negative side of the axis.
 *
 * A lathe revolves the profile around the Y axis, i.e. radius |X|. A profile
 * that crosses X = 0 therefore contributes two distinct solids of revolution:
 * one from the X >= 0 portion, and one from the mirrored X <= 0 portion. The
 * correct result is the union of those two solids, which is equivalent to
 * revolving the exact 2D union of the two halves after mirroring.
 *
 * All computations use the profile's original coordinates only (no epsilon
 * snapping), so measured radii and volumes of single-side profiles are
 * unchanged, while both rims of a cross-axis profile are retained.
 */

const EPS = 1e-12

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

const onSegment = (p, a, b) =>
  Math.min(a[0], b[0]) - EPS <= p[0] && p[0] <= Math.max(a[0], b[0]) + EPS &&
  Math.min(a[1], b[1]) - EPS <= p[1] && p[1] <= Math.max(a[1], b[1]) + EPS &&
  cross(a, b, p) === 0

// Clip every outline of the geometry to the X >= 0 half-plane (Sutherland-Hodgman).
// Points on the axis are kept; edges crossing the axis are split exactly.
const clipToNonNegativeX = (geometry) => {
  const outlines = geom2.toOutlines(geometry)
  const loops = []
  for (const outline of outlines) {
    const loop = []
    const n = outline.length
    for (let i = 0; i < n; i++) {
      const a = outline[i]
      const b = outline[(i + 1) % n]
      const aIn = a[0] >= 0
      const bIn = b[0] >= 0
      if (aIn && bIn) {
        loop.push(b)
      } else if (aIn && !bIn) {
        const t = a[0] / (a[0] - b[0])
        loop.push([0, a[1] + t * (b[1] - a[1])])
      } else if (!aIn && bIn) {
        const t = a[0] / (a[0] - b[0])
        loop.push([0, a[1] + t * (b[1] - a[1])])
        loop.push(b)
      }
    }
    if (loop.length >= 3) loops.push(loop)
  }
  return loops
}

const segmentIntersection = (a, b, c, d) => {
  const o1 = cross(a, b, c)
  const o2 = cross(a, b, d)
  const o3 = cross(c, d, a)
  const o4 = cross(c, d, b)
  if (o1 === 0 && onSegment(c, a, b)) return c
  if (o2 === 0 && onSegment(d, a, b)) return d
  if (o3 === 0 && onSegment(a, c, d)) return a
  if (o4 === 0 && onSegment(b, c, d)) return b
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) &&
      ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) {
    const t = o3 / (o3 - o4)
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
  }
  return null
}

// Returns 1 if strictly inside, -1 if strictly outside, 0 if on the boundary.
const pointInPolygon = (point, polygon) => {
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    if (onSegment(point, polygon[j], polygon[i])) return 0
  }
  const [x, y] = point
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j]
    const b = polygon[i]
    if ((b[1] > y) !== (a[1] > y) &&
      x < a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) {
      inside = !inside
    }
  }
  return inside ? 1 : -1
}

const samePoint = (a, b) => Math.abs(a[0] - b[0]) < EPS && Math.abs(a[1] - b[1]) < EPS

// Split each edge of polygon P at every intersection with polygon Q, returning
// the resulting directed sub-edges with their original orientation preserved.
const splitEdges = (P, Q) => {
  const edges = []
  for (let i = 0; i < P.length; i++) {
    const a = P[i]
    const b = P[(i + 1) % P.length]
    const hits = []
    for (let j = 0; j < Q.length; j++) {
      const hit = segmentIntersection(a, b, Q[j], Q[(j + 1) % Q.length])
      if (hit && !samePoint(hit, a) && !samePoint(hit, b)) hits.push(hit)
    }
    hits.sort((u, v) =>
      ((u[0] - a[0]) ** 2 + (u[1] - a[1]) ** 2) -
      ((v[0] - a[0]) ** 2 + (v[1] - a[1]) ** 2))
    const chain = [a]
    let previous = a
    for (const hit of hits) {
      if (!samePoint(hit, previous)) {
        chain.push(hit)
        previous = hit
      }
    }
    chain.push(b)
    for (let k = 0; k < chain.length - 1; k++) {
      if (!samePoint(chain[k], chain[k + 1])) edges.push([chain[k], chain[k + 1]])
    }
  }
  return edges
}

const midpoint = (edge) => [(edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2]

const signedArea = (loop) => {
  let sum = 0
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i]
    const b = loop[(i + 1) % loop.length]
    sum += a[0] * b[1] - b[0] * a[1]
  }
  return sum / 2
}

// Exact union of two counter-clockwise polygons living in X >= 0.
// Returns an array of counter-clockwise loops describing the union.
const unionPolygons = (A, B) => {
  const edgesA = splitEdges(A, B)
  const edgesB = splitEdges(B, A)
  // A sub-edge is on the union boundary unless its midpoint lies strictly
  // inside the other polygon. Shared (coincident) boundary edges are kept from
  // the first polygon only so they are not duplicated.
  const keptA = edgesA.filter((edge) => pointInPolygon(midpoint(edge), B) !== 1)
  const keptB = edgesB.filter((edge) => pointInPolygon(midpoint(edge), A) === -1)
  const edges = keptA.concat(keptB)

  const keyOf = (p) => p.toString()
  const adjacency = new Map()
  const coordinates = new Map()
  for (const [p, q] of edges) {
    coordinates.set(keyOf(p), p)
    coordinates.set(keyOf(q), q)
    if (!adjacency.has(keyOf(p))) adjacency.set(keyOf(p), [])
    adjacency.get(keyOf(p)).push(q)
  }

  // Trace the boundary loops; at a junction take the most clockwise outgoing
  // edge so the exterior is traversed counter-clockwise.
  const used = new Set()
  const loops = []
  for (const [p] of edges) {
    const startKey = keyOf(p)
    if ((adjacency.get(startKey) || []).every((q) => used.has(`${startKey}>${keyOf(q)}`))) continue
    const loop = []
    let currentKey = startKey
    let incoming = null
    let guard = 0
    while (guard++ < 100000) {
      loop.push(coordinates.get(currentKey))
      const candidates = (adjacency.get(currentKey) || [])
        .filter((q) => !used.has(`${currentKey}>${keyOf(q)}`))
      if (candidates.length === 0) break
      let pick
      if (candidates.length === 1 || incoming === null) {
        pick = candidates[0]
      } else {
        const origin = coordinates.get(currentKey)
        let best = Infinity
        for (const q of candidates) {
          const outgoing = [q[0] - origin[0], q[1] - origin[1]]
          const turn = Math.atan2(
            incoming[0] * outgoing[1] - incoming[1] * outgoing[0],
            incoming[0] * outgoing[0] + incoming[1] * outgoing[1])
          if (turn < best) {
            best = turn
            pick = q
          }
        }
      }
      used.add(`${currentKey}>${keyOf(pick)}`)
      incoming = [pick[0] - coordinates.get(currentKey)[0], pick[1] - coordinates.get(currentKey)[1]]
      currentKey = keyOf(pick)
      if (currentKey === startKey) break
    }
    // drop repeated consecutive vertices (pinch points can be visited twice)
    const clean = []
    for (const point of loop) {
      const previous = clean[clean.length - 1]
      if (!previous || !samePoint(previous, point)) clean.push(point)
    }
    if (clean.length >= 3 && samePoint(clean[0], clean[clean.length - 1])) clean.pop()
    if (clean.length >= 3 && signedArea(clean) > 0) loops.push(clean)
  }
  return loops
}

const loopsToSides = (loops) => {
  const sides = []
  for (const loop of loops) {
    for (let i = 0; i < loop.length; i++) {
      sides.push([loop[i], loop[(i + 1) % loop.length]])
    }
  }
  return sides
}

// Fold a cross-axis profile into an equivalent geometry in X >= 0.
const foldToAxis = (geometry) => {
  const rightLoops = clipToNonNegativeX(geometry)
  const leftLoops = clipToNonNegativeX(mirror.mirrorX(geometry))

  if (rightLoops.length === 0 && leftLoops.length === 0) return geometry
  if (rightLoops.length === 0) return geom2.create(loopsToSides(leftLoops))
  if (leftLoops.length === 0) return geom2.create(loopsToSides(rightLoops))

  // Both halves exist; unite each right-hand loop with the mirrored left loops.
  let merged = rightLoops
  for (const leftLoop of leftLoops) {
    const next = []
    for (const rightLoop of merged) {
      next.push(...unionPolygons(rightLoop, leftLoop))
    }
    merged = next
  }
  return geom2.create(loopsToSides(merged))
}

module.exports = foldToAxis
