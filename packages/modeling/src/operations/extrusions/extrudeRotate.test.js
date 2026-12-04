const test = require('ava')

const { comparePoints, comparePolygonsAsPoints } = require('../../../test/helpers')

const { TAU } = require('../../maths/constants')

const { geom2, geom3 } = require('../../geometries')

const measurements = require('../../measurements')

const { extrudeRotate } = require('./index')

test('extrudeRotate: (defaults) extruding of a geom2 produces an expected geom3', (t) => {
  const geometry2 = geom2.fromPoints([[10, 8], [10, -8], [26, -8], [26, 8]])

  const geometry3 = extrudeRotate({ }, geometry2)
  const pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 96)
})

test('extrudeRotate: (angle) extruding of a geom2 produces an expected geom3', (t) => {
  const geometry2 = geom2.fromPoints([[10, 8], [10, -8], [26, -8], [26, 8]])

  // test angle
  let geometry3 = extrudeRotate({ segments: 4, angle: TAU / 8 }, geometry2)
  let pts = geom3.toPoints(geometry3)
  const exp = [
    [[10, 0, 8], [26, 0, 8], [18.38477631085024, 18.384776310850235, 8]],
    [[10, 0, 8], [18.38477631085024, 18.384776310850235, 8], [7.0710678118654755, 7.071067811865475, 8]],
    [[10, 0, -8], [10, 0, 8], [7.0710678118654755, 7.071067811865475, 8]],
    [[10, 0, -8], [7.0710678118654755, 7.071067811865475, 8], [7.0710678118654755, 7.071067811865475, -8]],
    [[26, 0, -8], [10, 0, -8], [7.0710678118654755, 7.071067811865475, -8]],
    [[26, 0, -8], [7.0710678118654755, 7.071067811865475, -8], [18.38477631085024, 18.384776310850235, -8]],
    [[26, 0, 8], [26, 0, -8], [18.38477631085024, 18.384776310850235, -8]],
    [[26, 0, 8], [18.38477631085024, 18.384776310850235, -8], [18.38477631085024, 18.384776310850235, 8]],
    [[7.0710678118654755, 7.071067811865475, -8], [7.0710678118654755, 7.071067811865475, 8], [18.38477631085024, 18.384776310850235, 8]],
    [[18.38477631085024, 18.384776310850235, 8], [18.38477631085024, 18.384776310850235, -8], [7.0710678118654755, 7.071067811865475, -8]],
    [[26, 0, 8], [10, 0, 8], [10, 0, -8]],
    [[10, 0, -8], [26, 0, -8], [26, 0, 8]]
  ]
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 12)
  t.true(comparePolygonsAsPoints(pts, exp))

  geometry3 = extrudeRotate({ segments: 4, angle: -250 * 0.017453292519943295 }, geometry2)
  pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 28)

  geometry3 = extrudeRotate({ segments: 4, angle: 250 * 0.017453292519943295 }, geometry2)
  pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 28)
})

test('extrudeRotate: (startAngle) extruding of a geom2 produces an expected geom3', (t) => {
  const geometry2 = geom2.fromPoints([[10, 8], [10, -8], [26, -8], [26, 8]])

  // test startAngle
  let geometry3 = extrudeRotate({ segments: 5, startAngle: TAU / 8 }, geometry2)
  let pts = geom3.toPoints(geometry3)
  let exp = [
    [7.0710678118654755, 7.071067811865475, 8],
    [18.38477631085024, 18.384776310850235, 8],
    [-11.803752993228215, 23.166169628897567, 8]
  ]
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 40)
  t.true(comparePoints(pts[0], exp))

  geometry3 = extrudeRotate({ segments: 5, startAngle: -TAU / 8 }, geometry2)
  pts = geom3.toPoints(geometry3)
  exp = [
    [7.0710678118654755, -7.071067811865475, 8],
    [18.38477631085024, -18.384776310850235, 8],
    [23.166169628897567, 11.803752993228215, 8]
  ]
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 40)
  t.true(comparePoints(pts[0], exp))
})

test('extrudeRotate: (segments) extruding of a geom2 produces an expected geom3', (t) => {
  let geometry2 = geom2.fromPoints([[10, 8], [10, -8], [26, -8], [26, 8]])

  // test segments
  let geometry3 = extrudeRotate({ segments: 4 }, geometry2)
  let pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 32)

  geometry3 = extrudeRotate({ segments: 64 }, geometry2)
  pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 512)

  // test overlapping edges
  geometry2 = geom2.fromPoints([[0, 0], [2, 1], [1, 2], [1, 3], [3, 4], [0, 5]])
  geometry3 = extrudeRotate({ segments: 8 }, geometry2)
  pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 64)

  // test overlapping edges that produce hollow shape
  geometry2 = geom2.fromPoints([[30, 0], [30, 60], [0, 60], [0, 50], [10, 40], [10, 30], [0, 20], [0, 10], [10, 0]])
  geometry3 = extrudeRotate({ segments: 8 }, geometry2)
  pts = geom3.toPoints(geometry3)
  t.notThrows(() => geom3.validate(geometry3))
  t.is(pts.length, 80)
})

test('extrudeRotate: (overlap +/-) extruding of a geom2 produces an expected geom3', (t) => {
  // A profile crossing the Y axis is folded onto the non-negative side, so the
  // solids of revolution from both halves are retained instead of one being capped.
  // Rectangle spanning x = -1..7 revolves into an annulus with rims 1 and 7.
  let geometry = geom2.fromPoints([[-1, 8], [-1, -8], [7, -8], [7, 8]])

  let obs = extrudeRotate({ segments: 4, angle: TAU / 4 }, geometry)
  t.notThrows(() => geom3.validate(obs))
  const radii1 = new Set()
  for (const polygon of geom3.toPolygons(obs)) {
    for (const vertex of polygon.vertices) {
      radii1.add(Number(Math.hypot(vertex[0], vertex[1]).toFixed(6)))
    }
  }
  // both the negative-side rim (radius 1) and positive-side rim (radius 7) survive
  t.true(radii1.has(1))
  t.true(radii1.has(7))

  // Irregular polygon crossing the axis; both rims survive and the result is a
  // valid manifold with the largest radius taken from the positive side.
  geometry = geom2.fromPoints([[-1, 8], [-2, 4], [-1, -8], [7, -8], [7, 8]])

  obs = extrudeRotate({ segments: 8, angle: TAU / 4 }, geometry)
  t.notThrows(() => geom3.validate(obs))
  const radii2 = new Set()
  let maxRadius = 0
  for (const polygon of geom3.toPolygons(obs)) {
    for (const vertex of polygon.vertices) {
      const radius = Math.hypot(vertex[0], vertex[1])
      radii2.add(Number(radius.toFixed(6)))
      maxRadius = Math.max(maxRadius, radius)
    }
  }
  t.true(radii2.has(1))
  t.true(radii2.has(7))
  t.is(maxRadius, 7)
})

// Test for mat4 reuse optimization: verify rotation matrices are computed correctly
// This ensures the optimization of computing xRotationMatrix once doesn't break anything
test('extrudeRotate: (mat4 reuse) rotation matrices produce correct geometry', (t) => {
  // Simple rectangle that will be rotated to form a tube-like shape
  const geometry2 = geom2.fromPoints([[5, -1], [5, 1], [6, 1], [6, -1]])

  // Full rotation with many segments to test matrix reuse across iterations
  const geometry3 = extrudeRotate({ segments: 32 }, geometry2)
  const pts = geom3.toPoints(geometry3)

  t.notThrows(() => geom3.validate(geometry3))
  // 32 segments * 8 walls per segment (4 edges * 2 triangles) = 256 polygons
  t.is(pts.length, 256)

  // Verify the geometry is closed (first and last slices connect properly)
  // This tests the Zrotation rounding error fix at index === segments
  const geometry3b = extrudeRotate({ segments: 16 }, geometry2)
  t.notThrows(() => geom3.validate(geometry3b))
})

// Test for mat4 reuse with partial rotation (tests both capped and matrix reuse)
test('extrudeRotate: (mat4 reuse) partial rotation produces correct caps', (t) => {
  const geometry2 = geom2.fromPoints([[5, -1], [5, 1], [6, 1], [6, -1]])

  // Quarter rotation - should have start and end caps
  const geometry3 = extrudeRotate({ segments: 8, angle: TAU / 4 }, geometry2)
  const pts = geom3.toPoints(geometry3)

  t.notThrows(() => geom3.validate(geometry3))
  // Should produce valid geometry with caps
  t.true(pts.length > 0)
})

// A cross-axis profile must revolve BOTH rims; the negative side must not be dropped.
test('extrudeRotate: (cross-axis) retains both rims and measures from the mesh', (t) => {
  const maxRadius = (geometry, predicate) => {
    let best = 0
    for (const polygon of geom3.toPolygons(geometry)) {
      for (const vertex of polygon.vertices) {
        if (predicate && !predicate(vertex[2])) continue
        best = Math.max(best, Math.hypot(vertex[0], vertex[1]))
      }
    }
    return best
  }

  // wide hub: rim 4 on the low band (z < 1) and hub radius 2 on the high band (z > 1.2)
  const wide = geom2.fromPoints([
    [4, 0], [4, 1], [1, 1], [1, 0.15],
    [-1, 0.15], [-1, 3], [-2, 3], [-2, 0]
  ])
  const spunWide = extrudeRotate({ segments: 16 }, wide)
  t.notThrows(() => geom3.validate(spunWide))
  t.true(measurements.measureVolume(spunWide) > 0)
  t.true(Math.abs(maxRadius(spunWide, (z) => z < 1) - 4) < 1e-9)
  t.true(Math.abs(maxRadius(spunWide, (z) => z > 1.2) - 2) < 1e-9)

  // tall hub: rim 3.5 on the low band and hub radius 1.5 on the high band
  const tall = geom2.fromPoints([
    [1.5, 0], [1.5, 2.6], [1, 2.6], [1, 0.12],
    [-1, 0.12], [-1, 0.8], [-3.5, 0.8], [-3.5, 0]
  ])
  const spunTall = extrudeRotate({ segments: 16 }, tall)
  t.notThrows(() => geom3.validate(spunTall))
  t.true(measurements.measureVolume(spunTall) > 0)
  t.true(Math.abs(maxRadius(spunTall, (z) => z < 1) - 3.5) < 1e-9)
  t.true(Math.abs(maxRadius(spunTall, (z) => z > 1.2) - 1.5) < 1e-9)
})

// TEST HOLES
