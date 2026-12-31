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
  assert.doesNotMatch(text,/shared jobs/)
  assert.match(text,/current title at that employer/)
  assert.equal(generate({mode:'role',target:''}).field,'target')
})

test('manual queries stay separate by employer and only include the active public criteria',()=>{
  const input={school:'  Harbour  School ',companies:'Cedar AI,  Bright Hill; North Pier',jobs:'Private Assistant, Designer',target:'Editor'}
  const queries=['"Harbour School" "Cedar AI"','"Harbour School" "Bright Hill"','"Harbour School" "North Pier"']
  assert.deepEqual(generate(input).queries,queries)
  assert.deepEqual(generate({...input,mode:'role'}).queries,queries.map(q=>q+' "Editor"'))
  assert.deepEqual(generate({...input,companies:'North Pier'}).queries,[queries[2]])
})

test('invalid or unsafe inputs never produce a prompt',()=>{
  for (const patch of [{school:''},{school:'a'.repeat(101)},{jobs:'Sales,'},{jobs:'\nSales'},
    {companies:'A,B,C,D'},{companies:'Apple,apple'},{companies:'A,,B'},{companies:' '},
    {school:'<b>school</b>'},{school:'a@b.com'},{jobs:'https://example.org'},{school:'school\u202e'}]){
    const result=generate(patch)
    assert.ok(result.error)
    assert.equal(result.text,undefined)
    assert.equal(result.queries,undefined)
  }
})

test('page has no submission or automatic data transfer and only writes text',()=>{
  const read=f=>readFileSync(new URL('../docs/'+f,import.meta.url),'utf8')
  assert.doesNotMatch(read('demo.js'),/innerHTML|outerHTML|document\.write|insertAdjacentHTML|\beval\b|\bfetch\b|WebSocket|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|location\.|document\.cookie|clipboard\.read/)
  assert.doesNotMatch(read('index.html'),/<form\b|\son\w+=/i)
  for(const policy of ["base-uri 'none'","form-action 'none'","connect-src 'none'","object-src 'none'"])
    assert.ok(read('index.html').includes(policy))
})

test('obvious contact details and equivalent duplicate employers never reach copy controls',()=>{
  for(const patch of [{school:'Example 555-013-0123'},{jobs:'Analyst (555) 333 1212'},
    {companies:'Maple, Ｍａｐｌｅ'},{target:'Manager +1 212.555.1234',mode:'role'},
    {school:'www.example.org'},{school:'www。example.org'},
    {companies:'Testing  Lab, Testing Lab'},{target:'555‑013‑0123',mode:'role'},
    {jobs:'555–1212'},{target:'Director 555/0100',mode:'role'},{jobs:'555•0100'},{companies:'(555) 123 4567'}]) {
    assert.ok(generate(patch).error)
    assert.equal(generate(patch).queries,undefined)
  }
  assert.ok(generate({jobs:'Level 3, 3D Designer',companies:'3M, 7-Eleven'}).text)
})
