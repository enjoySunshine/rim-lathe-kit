const m = require("../packages/modeling")

const spin = (geometry) => m.extrusions.extrudeRotate({ segments: 16 }, geometry)

const maxRadius = (geometry, pred) => {
  let best = 0
  for (const poly of m.geometries.geom3.toPolygons(geometry)) {
    for (const vertex of poly.vertices) {
      if (pred && !pred(vertex[2])) continue
      const radius = Math.hypot(vertex[0], vertex[1])
      if (radius > best) best = radius
    }
  }
  return best
}

const bush = m.primitives.rectangle({ center: [4, 0], size: [2, 1] })
const disk = m.geometries.geom2.fromPoints([[0, -0.5], [2, -0.5], [2, 0.5], [0, 0.5]])
const wide = m.geometries.geom2.fromPoints([
  [4, 0], [4, 1], [1, 1], [1, 0.15],
  [-1, 0.15], [-1, 3], [-2, 3], [-2, 0]
])
const tall = m.geometries.geom2.fromPoints([
  [1.5, 0], [1.5, 2.6], [1, 2.6], [1, 0.12],
  [-1, 0.12], [-1, 0.8], [-3.5, 0.8], [-3.5, 0]
])

const spunBush = spin(bush)
const spunDisk = spin(disk)
const spunWide = spin(wide)
const spunTall = spin(tall)

console.log("轴套", m.measurements.measureVolume(spunBush), maxRadius(spunBush))
console.log("贴轴", m.measurements.measureVolume(spunDisk), maxRadius(spunDisk))
console.log("宽毂", maxRadius(spunWide, (z) => z < 1), maxRadius(spunWide, (z) => z > 1.2))
console.log("高毂", maxRadius(spunTall, (z) => z < 1), maxRadius(spunTall, (z) => z > 1.2))
