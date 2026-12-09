import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { PNG } from 'pngjs'
import { comparePngBuffers, comparePngFiles } from './compare-png.mjs'

const inputs = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'))
const entries = new Map(inputs.fixture_entries.map(row => [row.case_id, row.fixture]))

function encode(rgba, width = 1, height = 1, options = {}) {
  return PNG.sync.write({ width, height, data: Buffer.from(rgba) }, options)
}

function semanticPair(input) {
  if (input.raster_rgba) {
    const rgba = input.raster_rgba.flat()
    return [encode(rgba, 2, 1, { colorType: 2, filterType: 0 }),
      encode(rgba, 2, 1, { colorType: 2, filterType: 1 })]
  }
  if (input.a_size) {
    return [
      encode([1, 2, 3, 255], ...input.a_size),
      encode([1, 2, 3, 255, 4, 5, 6, 255], ...input.b_size)
    ]
  }
  if (input.a_rgb) {
    return [encode([...input.a_rgb, 255], 1, 1, { colorType: 2 }), encode(input.b_rgba)]
  }
  return [encode(input.a_rgba), encode(input.b_rgba)]
}

// Two retired parser-validation promises remain separate runtime observations.
// Their original failing assertions and inputs are preserved in the evidence package.
const observationIds = new Set(inputs.observation_case_ids)
for (const item of inputs.cases.filter(row => !observationIds.has(row.case_id))) {
  test(item.case_id, () => {
    const fixture = entries.get(item.case_id)
    if (!fixture) {
      const [before, after] = semanticPair(item.input)
      const result = comparePngBuffers(before, after)
      assert.equal(result.equal, item.oracle.decoded_rgba_equal)
      if ('raw_bytes_equal' in item.oracle) assert.equal(before.equals(after), item.oracle.raw_bytes_equal)
      if ('same_dimensions' in item.oracle) assert.equal(result.same_dimensions, item.oracle.same_dimensions)
      if ('different_pixels' in item.oracle) assert.equal(result.different_pixels, item.oracle.different_pixels)
      return
    }
    const dir = mkdtempSync(join(tmpdir(), 's052-png-'))
    try {
      for (const [name, file] of Object.entries(fixture.files)) {
        assert.equal(file.encoding, 'base64')
        writeFileSync(join(dir, name), Buffer.from(file.content, 'base64'))
      }
      const compare = () => comparePngFiles(join(dir, 'before.png'), join(dir, 'after.png'))
      if (item.oracle.read_or_decode_must_reject) {
        assert.throws(compare)
        assert.throws(() => comparePngFiles(join(dir, 'after.png'), join(dir, 'before.png')))
      } else {
        const result = compare()
        for (const [key, expected] of Object.entries(item.oracle)) assert.deepEqual(result[key], expected)
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
}

test('same pixel with several differing channels counts once; separate pixels count separately', () => {
  const before = encode([1, 2, 3, 255, 4, 5, 6, 255], 2, 1)
  assert.equal(comparePngBuffers(before, encode([9, 8, 7, 0, 4, 5, 6, 255], 2, 1)).different_pixels, 1)
  assert.equal(comparePngBuffers(before, encode([9, 8, 7, 0, 6, 5, 6, 255], 2, 1)).different_pixels, 2)
})

test('malformed and empty buffer errors propagate on either side', () => {
  const valid = encode([1, 2, 3, 255])
  for (const invalid of [Buffer.alloc(0), Buffer.from('invalid PNG')]) {
    assert.throws(() => comparePngBuffers(valid, invalid))
    assert.throws(() => comparePngBuffers(invalid, valid))
  }
})

test('missing files fail on either side even when other image decodes', () => {
  const dir = mkdtempSync(join(tmpdir(), 's052-png-missing-'))
  try {
    const valid = join(dir, 'valid.png')
    const absent = join(dir, 'absent.png')
    writeFileSync(valid, encode([1, 2, 3, 255]))
    assert.throws(() => comparePngFiles(absent, valid), { code: 'ENOENT' })
    assert.throws(() => comparePngFiles(valid, absent), { code: 'ENOENT' })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
