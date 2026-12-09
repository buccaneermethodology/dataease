import assert from 'node:assert/strict'
import { mkdtemp, rm, access } from 'node:fs/promises'
import path from 'node:path'

// A harness owns only the descriptors it actually changes. Register before mount so a
// throwing setup/render is still owned; one failed cleanup cannot skip another app/global.
export async function createHarnessScope(root, label, globals, options = {}) {
  globals = [...new Set([...globals, 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'])]
  const native = {
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval
  }
  const timeouts = new Set(),
    intervals = new Set()
  const descriptors = new Map(
    globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  )
  const temp = await mkdtemp(path.join(root, `.quality-${label}-`))
  globalThis.setTimeout = (fn, ms, ...args) => {
    let timer
    timer = native.setTimeout(
      (...values) => {
        timeouts.delete(timer)
        fn(...values)
      },
      ms,
      ...args
    )
    timeouts.add(timer)
    return timer
  }
  globalThis.clearTimeout = timer => {
    timeouts.delete(timer)
    return native.clearTimeout(timer)
  }
  globalThis.setInterval = (...args) => {
    const timer = native.setInterval(...args)
    intervals.add(timer)
    return timer
  }
  globalThis.clearInterval = timer => {
    intervals.delete(timer)
    return native.clearInterval(timer)
  }
  const apps = []
  let closing = false
  const report = {
    label,
    temp,
    registered: 0,
    unmount_attempts: 0,
    cleanup_errors: [],
    descriptors_restored: false,
    temp_removed: false
  }
  return {
    temp,
    report,
    mount(app, ...args) {
      const original = app.unmount.bind(app)
      const record = { app, done: false }
      apps.push(record)
      report.registered++
      app.unmount = () => {
        if (record.done) return
        record.done = true
        report.unmount_attempts++
        original()
        if (options.cleanupFailure && closing && !report.cleanup_errors.length)
          throw Error('CONTROLLED_CLEANUP_FAILURE')
      }
      const value = app.mount(...args)
      if (options.failAt === 'mount' && report.registered === (options.failMount || 1))
        throw Error('CONTROLLED_MOUNT_FAILURE')
      return value
    },
    async close(primary) {
      closing = true
      for (const { app, done } of apps) {
        if (!done) {
          try {
            app.unmount()
          } catch (error) {
            report.cleanup_errors.push(error.message)
          }
        }
      }
      report.cancelled_timers = timeouts.size + intervals.size
      for (const timer of timeouts) native.clearTimeout(timer)
      for (const timer of intervals) native.clearInterval(timer)
      timeouts.clear()
      intervals.clear()
      for (const [key, descriptor] of descriptors) {
        try {
          if (descriptor) Object.defineProperty(globalThis, key, descriptor)
          else delete globalThis[key]
        } catch (error) {
          report.cleanup_errors.push(`${key}: ${error.message}`)
        }
      }
      try {
        await rm(temp, { recursive: true, force: true })
      } catch (error) {
        report.cleanup_errors.push(error.message)
      }
      report.descriptors_restored = [...descriptors].every(([key, descriptor]) => {
        try {
          assert.deepEqual(Object.getOwnPropertyDescriptor(globalThis, key), descriptor)
          return true
        } catch {
          return false
        }
      })
      report.temp_removed = await access(temp).then(
        () => false,
        () => true
      )
      if (!report.descriptors_restored || !report.temp_removed)
        report.cleanup_errors.push('RESOURCE_RESTORE_FAILED')
      const error =
        primary || (report.cleanup_errors.length ? Error('HARNESS_CLEANUP_FAILURE') : null)
      if (error) {
        error.qualityReport = report
        throw error
      }
      return report
    }
  }
}
export async function harnessCLI(run) {
  if (!process.argv[1]) return
  try {
    console.log(JSON.stringify({ harness_cleanup: await run() }))
  } catch (error) {
    console.error(error)
    console.error(JSON.stringify({ harness_cleanup: error.qualityReport || null }))
    process.exitCode = 1
  }
}
