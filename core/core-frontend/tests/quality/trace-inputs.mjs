// Packaging aid only: records successfully attempted repository reads, never content.
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const seen = new Set()
const dir = process.env.QUALITY_TRACE_DIR
const repo = path.resolve(fileURLToPath(new URL('../../../..', import.meta.url)))
const record = filename => {
  if (filename instanceof URL) filename = fileURLToPath(filename)
  if (typeof filename !== 'string') return
  filename = path.resolve(filename)
  if (filename.startsWith(repo + path.sep) && !filename.includes('/node_modules/'))
    seen.add(filename)
}
const readSync = fs.readFileSync.bind(fs),
  write = fs.writeFileSync.bind(fs)
fs.readFileSync = (filename, ...args) => {
  record(filename)
  return readSync(filename, ...args)
}
const readPromise = fsp.readFile.bind(fsp)
fsp.readFile = (filename, ...args) => {
  record(filename)
  return readPromise(filename, ...args)
}
const readCallback = fs.readFile.bind(fs)
fs.readFile = (filename, ...args) => {
  record(filename)
  return readCallback(filename, ...args)
}
syncBuiltinESMExports()
process.on('exit', () => {
  if (dir) write(path.join(dir, `${process.pid}.json`), JSON.stringify([...seen]))
})
