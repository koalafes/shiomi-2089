// Run from the repository root with Node.js 18+.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { Script } = require('node:vm')
const path = require('node:path')
const dist = path.join(__dirname, '..', 'dist')
const read = file => fs.readFileSync(path.join(dist, file), 'utf8')
const html = read('index.html')
const scripts = Array.from(html.matchAll(/<script src="([^"]+)"/g), m => m[1])
for (const file of ['islands.js', 'catalog.js', 'architecture.js', 'models.js', 'kit.js', 'weather.js', 'view.js']) assert(scripts.includes(file))
assert(scripts.indexOf('models.js') < scripts.indexOf('view.js'))
assert(scripts.indexOf('kit.js') < scripts.indexOf('view.js'))
for (const file of scripts) new Script(read(file), { filename:file })

assert(scripts.indexOf('weather.js') < scripts.indexOf('view.js'))
assert(fs.statSync(path.join(dist,'catalog.webp')).size>1000)
assert.equal(read('catalog.js').match(/^plan\('/gm).length,24)
const kit = JSON.parse(read('models.js').split('const shiomiMeshes=')[1])
for (const [, name] of (read('view.js')+read('coast.js')+read('architecture.js')).matchAll(/kit\.(?:place\(|attach\(\w+,)'(\w+)'/g)) {
  assert(Object.hasOwn(kit, name), 'Missing model ' + name)
}
let triangles = 0
for (const [name, [palette, vertices, faces]] of Object.entries(kit)) {
  const v = Buffer.from(vertices,'base64'), f = Buffer.from(faces,'base64')
  assert(v.length && v.length % 6 === 0, name)
  assert(f.length && f.length % 7 === 0, name)
  for (const token of palette) assert.match(token, /^[!?]?[a-f0-9]{6}$/i)
  for (let offset = 0; offset < f.length; offset += 7) {
    const ids = [0,2,4].map(delta=>f.readUInt16LE(offset+delta))
    assert(ids.every(i=>6*i < v.length) && new Set(ids).size === 3, name)
    assert(f[offset+6] < palette.length, name)
    triangles++
  }
}
console.log(Object.keys(kit).length, 'models,', triangles, 'triangles,', scripts.length, 'scripts OK')
