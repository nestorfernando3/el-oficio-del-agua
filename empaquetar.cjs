// Static Blender export profile. Merge each part's material slots into vertex
// colours, keep joint boundaries and retain submillimetre precision for faces.
const fs = require('fs'),
  assert = require('node:assert/strict')

function classifyMaterial(name = '') {
  if (name === 'Ojo') return 4
  if (name === 'Pestaña') return 5
  if (/vidrio_farol|ambar_luz|farol_luz|emissive/i.test(name)) return 8
  if (/metal|bronce|oro|dorado|laton|brass|hierro/i.test(name)) return 6
  if (
    !/carpinteria|paja|tronco|bark|stem|cesto/i.test(name) &&
    /follaje|foliage|hoja|palma|frond|fronda|rachis|flor|begonia|blossom|leaf|canopy|manglar/i.test(name)
  )
    return 7
  if (/teja/i.test(name)) return 1
  if (/estuco|piedra|ladrillo|barro|coral/i.test(name)) return 2
  if (/madera|cedro|banca|canoa|mecedora|carpinteria/i.test(name)) return 3
  return 0
}

function pack(path) {
  const data = fs.readFileSync(path),
    out = {}
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  assert.equal(data.readUInt32LE(8), data.length)
  const end = 20 + data.readUInt32LE(12),
    doc = JSON.parse(data.subarray(20, end))
  function read(id) {
    const a = doc.accessors[id],
      v = doc.bufferViews[a.bufferView]
    assert(!v.byteStride && !a.sparse)
    const type = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[
      a.componentType
    ]
    return new type(
      data.buffer,
      data.byteOffset + end + 8 + (v.byteOffset || 0) + (a.byteOffset || 0),
      a.count * { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type],
    )
  }
  for (const node of doc.nodes) {
    if (node.mesh === undefined) continue
    assert(!node.translation && !node.rotation && !node.scale && !node.matrix)
    const head = node.name.endsWith('_head')
    const verts = [],
      normals = [],
      indices = [],
      colors = [],
      categories = []
    for (const prim of doc.meshes[node.mesh].primitives) {
      const v = read(prim.attributes.POSITION),
        n = read(prim.attributes.NORMAL),
        base = verts.length / 3
      const m = doc.materials[prim.material] || { name: '', pbrMetallicRoughness: {} },
        rgb = ((m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorFactor) || [1, 1, 1]).slice(0, 3)
      const tint = prim.attributes.COLOR_0
      const pigment = tint === undefined ? null : read(tint)
      const stride = pigment ? (pigment.length * 3) / v.length : 0
      if (head) assert(stride === 3 || stride === 4, 'Missing pigment on ' + node.name)
      const divisor = pigment instanceof Uint16Array ? 65535 : pigment instanceof Uint8Array ? 255 : 1
      const kind = classifyMaterial(m.name)
      for (const i of read(prim.indices)) indices.push(i + base)
      for (let i = 0; i < v.length; i++) {
        assert(Number.isFinite(v[i]) && Math.abs(v[i]) < 32 && Number.isFinite(n[i]))
        // A finer grid keeps eyelid, lip and iris layers separated.
        verts.push(Math.round((head ? 16000 : 1000) * v[i]))
        normals.push(Math.round(n[i] * 127))
        const channel = pigment ? pigment[stride * Math.floor(i / 3) + (i % 3)] / divisor : rgb[i % 3]
        colors.push(Math.round(Math.sqrt(Math.max(0, Math.min(1, channel))) * 255))
        if (i % 3 === 0) categories.push(kind)
      }
    }
    assert(verts.length < 65536 * 3 && indices.length > 0)
    out[node.name] = [
      new Int16Array(verts),
      new Int8Array(normals),
      new Uint8Array(colors),
      new Uint16Array(indices),
      new Uint8Array(categories),
    ].map((v) => Buffer.from(v.buffer).toString('base64'))
  }
  return out
}
module.exports = () =>
  Object.fromEntries(
    fs
      .readdirSync('modelos/glb')
      .filter((f) => f.endsWith('.glb'))
      .sort()
      .map((f) => [f.slice(0, -4), pack('modelos/glb/' + f)]),
  )
