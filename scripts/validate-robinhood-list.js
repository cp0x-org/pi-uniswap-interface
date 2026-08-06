/* eslint-disable */
// Validates public/robinhood.tokenlist.json against the same schema the interface uses
// (@uniswap/token-lists) via ajv — mirrors src/lib/hooks/useTokenList/validateTokenList.ts.
const path = require('path')
const fs = require('fs')
const Ajv = require('ajv')
const schema = require('@uniswap/token-lists/src/tokenlist.schema.json')

const listPath = path.resolve(__dirname, '../public/robinhood.tokenlist.json')
const list = JSON.parse(fs.readFileSync(listPath, 'utf8'))

const ajv = new Ajv({ allErrors: true })
const validate = ajv.compile(schema)
const ok = validate(list)

console.log('tokens:', list.tokens.length)
console.log('name:', list.name, '| version:', JSON.stringify(list.version), '| timestamp:', list.timestamp)
if (ok) {
  console.log('VALID ✓ — passes @uniswap/token-lists schema')
} else {
  console.log('INVALID ✗')
  console.log(
    (validate.errors || [])
      .slice(0, 20)
      .map((e) => `${e.dataPath} ${e.message}`)
      .join('\n')
  )
  process.exit(1)
}
