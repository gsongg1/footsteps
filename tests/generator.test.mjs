import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import demo from '../docs/demo.js'

const valid = {school:'UBC',companies:'Apple, Meta',jobs:'Analyst -> PM',mode:'path',target:'Designer'}
const generate = patch => demo.buildPrompt({...valid,...patch})

test('path mode preserves order, quotes fields and excludes the hidden current role',()=>{
  const {text}=generate({school:'École "A"',companies:'Apple, Meta, IBM'})
  assert.ok(text.includes(JSON.stringify('École "A"')))
  assert.ok(text.includes('"Apple", "Meta", or "IBM"'))
  assert.ok(text.includes('"Analyst" → "PM"'))
  assert.ok(!text.includes('Designer'))
  assert.match(text,/Keep my job history out of queries/)
  for (const jobs of ['分析师，经理','Sales, PM','Sales → PM','Sales -> PM'])
    assert.ok(generate({jobs}).text.includes(' → '))
})

test('role mode excludes all history and requires a current title',()=>{
  const {text}=generate({mode:'role',jobs:'Sensitive role',companies:'Nintendo'})
  assert.ok(text.includes('"Designer"'))
  assert.ok(!text.includes('Sensitive'))
  assert.equal(generate({mode:'role',target:''}).field,'target')
})

test('invalid or unsafe inputs never produce a prompt',()=>{
  for (const patch of [{school:''},{school:'a'.repeat(101)},{jobs:'Sales,'},{jobs:'\nSales'},
    {companies:'A,B,C,D'},{companies:'Apple,apple'},{companies:'A,,B'},{companies:' '},
    {school:'<b>school</b>'},{school:'a@b.com'},{jobs:'https://example.org'},{school:'school\u202e'}]){
    const result=generate(patch)
    assert.ok(result.error)
    assert.equal(result.text,undefined)
  }
})

test('page has no submission or automatic data transfer and only writes text',()=>{
  const read=f=>readFileSync(new URL('../docs/'+f,import.meta.url),'utf8')
  assert.doesNotMatch(read('demo.js'),/innerHTML|outerHTML|document\.write|insertAdjacentHTML|\beval\b|\bfetch\b|WebSocket|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|location\.|document\.cookie|clipboard\.read/)
  assert.doesNotMatch(read('index.html'),/<form\b|\son\w+=/i)
  for(const policy of ["base-uri 'none'","form-action 'none'","connect-src 'none'","object-src 'none'"])
    assert.ok(read('index.html').includes(policy))
})
