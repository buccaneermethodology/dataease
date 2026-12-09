// 独立有限公开API探针，不是待实现的图片比较模块。
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const project = path.resolve('core/core-frontend/tests/quality/s052-tooling')
const { PNG } = require(path.join(project, 'node_modules/pngjs'))
const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '../completion-contract.json')))
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const results = []
for (const item of contract.fixture_entries) {
  const spec = contract.cases.find(x => x.case_id === item.case_id)
  const fixture = item.fixture
  const record = { case_id: item.case_id, input_sha256: {}, oracle: spec.oracle }
  const decoded = {}
  const errors = {}
  for (const name of ['before.png', 'after.png']) {
    try {
      const raw = fixture.files[name]
        ? Buffer.from(fixture.files[name].content, 'base64')
        : fs.readFileSync(path.join(__dirname, 'intentionally-absent-image.png'))
      record.input_sha256[name] = sha(raw)
      decoded[name] = PNG.sync.read(raw)
    } catch (error) {
      errors[name] = { name: error.name, message: error.message }
    }
  }
  record.decode_errors = errors
  if (spec.oracle.read_or_decode_must_reject) {
    record.actual_rejected = Object.keys(errors).length > 0
    record.matches_frozen_oracle = record.actual_rejected
    if (!record.actual_rejected) {
      record.accepted_decoded_shape = Object.fromEntries(Object.entries(decoded).map(([n, d]) => [n, { width: d.width, height: d.height, bytes: d.data.length }]))
    }
  } else if (Object.keys(errors).length) {
    record.matches_frozen_oracle = false
  } else {
    const a = decoded['before.png'], b = decoded['after.png']
    const same = a.width === b.width && a.height === b.height
    let count = null
    if (same) {
      count = 0
      for (let p = 0; p < a.data.length; p += 4) {
        if (!a.data.subarray(p, p + 4).equals(b.data.subarray(p, p + 4))) count++
      }
    }
    record.actual = { same_dimensions: same, comparable: same, equal: same && a.data.equals(b.data), different_pixels: count }
    record.matches_frozen_oracle = Object.entries(spec.oracle).every(([k, v]) => record.actual[k] === v)
    record.decoded_sizes = [[a.width, a.height, a.data.length], [b.width, b.height, b.data.length]]
  }
  results.push(record)
}

// 六项预期直接来自冻结常量；编码器不是预期计算器。
const write = (width, height, pixels, options = {}) => PNG.sync.write({ width, height, data: Buffer.from(pixels) }, options)
for (const spec of contract.cases.filter(x => x.case_id.startsWith('S052-LIB-IMAGE/'))) {
  const input = spec.input
  const record = { case_id: spec.case_id, frozen_input: input, oracle: spec.oracle }
  let a, b, expectedA, expectedB
  switch (spec.case_id.split('/')[1]) {
    case 'bytes_vs_pixels':
      expectedA = expectedB = input.raster_rgba.flat()
      a = write(2, 1, expectedA, { colorType: 2, filterType: 0 })
      b = write(2, 1, expectedB, { colorType: 2, filterType: 1 })
      break
    case 'implicit_opaque_alpha':
      expectedA = [...input.a_rgb, 255]; expectedB = input.b_rgba
      a = write(1, 1, input.a_rgb, { inputColorType: 2, colorType: 2, inputHasAlpha: false })
      b = write(1, 1, expectedB)
      break
    case 'dimensions':
      expectedA = [1, 2, 3, 255]; expectedB = [1, 2, 3, 255, 4, 5, 6, 255]
      a = write(...input.a_size, expectedA); b = write(...input.b_size, expectedB)
      break
    default:
      expectedA = input.a_rgba; expectedB = input.b_rgba
      a = write(1, 1, expectedA); b = write(1, 1, expectedB)
  }
  const da = PNG.sync.read(a), db = PNG.sync.read(b)
  record.encoded_sha256 = { a: sha(a), b: sha(b) }
  record.decoded_constant_matches = { a: da.data.equals(Buffer.from(expectedA)), b: db.data.equals(Buffer.from(expectedB)) }
  record.actual = { raw_bytes_equal: a.equals(b), decoded_rgba_equal: da.width === db.width && da.height === db.height && da.data.equals(db.data), same_dimensions: da.width === db.width && da.height === db.height }
  record.matches_frozen_oracle = record.decoded_constant_matches.a && record.decoded_constant_matches.b &&
    Object.entries(spec.oracle).filter(([k]) => ['raw_bytes_equal', 'decoded_rgba_equal', 'same_dimensions'].includes(k)).every(([k, v]) => record.actual[k] === v)
  results.push(record)
}
const report = { node: process.version, pngjs: require(path.join(project, 'node_modules/pngjs/package.json')).version,
  public_api: 'PNG.sync.read/write; fs.readFileSync for missing path',
  results, total: results.length, mismatches: results.filter(r => !r.matches_frozen_oracle).map(r => r.case_id),
  no_product_or_network_or_UUT: true }
fs.writeFileSync(path.join(__dirname, 'pngjs-capability.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ node: report.node, pngjs: report.pngjs, total: report.total,
  mismatches: report.mismatches, error_cases: results.filter(r => r.oracle.read_or_decode_must_reject).map(r => ({ case_id: r.case_id, rejected: r.actual_rejected, errors: r.decode_errors })) }))
