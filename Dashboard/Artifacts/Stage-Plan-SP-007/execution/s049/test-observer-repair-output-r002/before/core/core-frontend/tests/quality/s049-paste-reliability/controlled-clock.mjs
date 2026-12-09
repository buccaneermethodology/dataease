import assert from 'node:assert/strict'

const nativeSetTimeout = globalThis.setTimeout
const safetyDeadlines = new Set([10000, 12000, 15000, 30000, 31000, 32000, 35000])

export function createControlledClock() {
  let now = 0
  const records = []
  return {
    controls(ms) {
      return safetyDeadlines.has(ms)
    },
    schedule(callback, ms, layer, ...args) {
      const handle = {
        _idleTimeout: ms,
        _destroyed: false,
        ref() {
          return this
        },
        unref() {
          return this
        },
        hasRef() {
          return true
        }
      }
      records.push({
        id: records.length + 1,
        handle,
        requested_ms: ms,
        registered_at: now,
        due_at: now + ms,
        layer,
        callback,
        args,
        fired: false,
        cleared: false
      })
      return handle
    },
    owns(handle) {
      return records.some(record => record.handle === handle)
    },
    clear(handle) {
      const record = records.find(value => value.handle === handle)
      if (record) {
        record.cleared = true
        handle._destroyed = true
      }
    },
    async advanceTo(target, flush) {
      assert.ok(target >= now, 'CONTROLLED_CLOCK_BACKWARDS')
      let executed = 0
      while (true) {
        const next = records
          .filter(record => !record.fired && !record.cleared && record.due_at <= target)
          .sort((left, right) => left.due_at - right.due_at || left.id - right.id)[0]
        if (!next) break
        assert.ok(executed++ < 200, 'CONTROLLED_CLOCK_UNBOUNDED_SCHEDULE')
        now = next.due_at
        next.fired = true
        next.handle._destroyed = true
        next.callback(...next.args)
        await flush()
      }
      now = target
      await flush()
    },
    async waitFor(ms, flush) {
      for (let attempt = 0; attempt < 1000; attempt++) {
        await flush()
        const record = records.find(value => value.requested_ms === ms && !value.cleared)
        if (record) return record
        await new Promise(resolve => nativeSetTimeout(resolve, 5))
      }
      throw Error('CONTROLLED_DEADLINE_NOT_REGISTERED:' + ms)
    },
    snapshot() {
      return records.map(({ callback, args, handle, ...record }) => ({ ...record }))
    },
    dispose() {
      for (const record of records) this.clear(record.handle)
    },
    get now() {
      return now
    }
  }
}
