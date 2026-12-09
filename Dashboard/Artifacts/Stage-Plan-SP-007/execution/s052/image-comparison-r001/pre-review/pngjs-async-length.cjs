// 只核同步失败两例的公开异步parse替代能力，非通用解析器或UUT。
const fs = require('node:fs')
const path = require('node:path')
const { PNG } = require(path.resolve('core/core-frontend/tests/quality/s052-tooling/node_modules/pngjs'))
const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '../completion-contract.json')))
;(async () => {
  const results = []
  for (const kind of process.argv[2] ? [process.argv[2]] : ['short_scanline', 'trailing_scanline_bytes']) {
    const entry = contract.fixture_entries.find(x => x.case_id === 'S052-PNG-LIB-ERROR/' + kind)
    const raw = Buffer.from(entry.fixture.files['after.png'].content, 'base64')
    const result = await new Promise(resolve => {
      const timeout = setTimeout(() => resolve({ status: 'probe_timeout' }), 3000)
      new PNG().parse(raw, (error, data) => {
        clearTimeout(timeout)
        resolve(error ? { rejected: true, error: error.message } : { rejected: false, width: data.width, height: data.height, bytes: data.data.length })
      })
    })
    results.push({ case_id: entry.case_id, ...result })
  }
  const report = { public_api: 'new PNG().parse(buffer, callback)', results, product_or_network: false }
  fs.writeFileSync(path.join(__dirname, 'pngjs-async-' + (process.argv[2] || 'combined') + '.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
})().catch(error => { console.error(error); process.exitCode = 1 })
