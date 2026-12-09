import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'

function decode(bytes) {
  const image = PNG.sync.read(bytes, { checkCRC: true })
  const length = image.width * image.height * 4
  if (
    !Number.isSafeInteger(image.width) || image.width <= 0 ||
    !Number.isSafeInteger(image.height) || image.height <= 0 ||
    !Number.isSafeInteger(length) ||
    !Buffer.isBuffer(image.data) || image.data.length !== length
  ) {
    throw new Error('PNG decoder returned an invalid RGBA image')
  }
  return image
}

// Strict decoded RGBA equality, including RGB values hidden by alpha=0.
// Decoder errors propagate. This function does not validate all PNG syntax.
export function comparePngBuffers(beforeBytes, afterBytes) {
  const before = decode(beforeBytes)
  const after = decode(afterBytes)
  const sizes = [[before.width, before.height], [after.width, after.height]]
  const sameDimensions = before.width === after.width && before.height === after.height
  if (!sameDimensions) {
    return { sizes, same_dimensions: false, comparable: false, equal: false, different_pixels: null }
  }
  let differentPixels = 0
  for (let offset = 0; offset < before.data.length; offset += 4) {
    if (
      before.data[offset] !== after.data[offset] ||
      before.data[offset + 1] !== after.data[offset + 1] ||
      before.data[offset + 2] !== after.data[offset + 2] ||
      before.data[offset + 3] !== after.data[offset + 3]
    ) {
      differentPixels++
    }
  }
  return {
    sizes, same_dimensions: true, comparable: true,
    equal: differentPixels === 0, different_pixels: differentPixels
  }
}

export function comparePngFiles(beforePath, afterPath) {
  return comparePngBuffers(readFileSync(beforePath), readFileSync(afterPath))
}
