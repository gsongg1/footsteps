import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {publicSource} from '../skills/footsteps/scripts/identity.mjs'
import {plan} from '../skills/footsteps/scripts/discovery.mjs'

test('web evidence accepts ordinary HTTPS citations with a DNS hostname',()=>{
  assert.ok(publicSource('https://people.example.org/one?lang=en#bio'))
  for(const url of ['http://example.org','https://localhost','https://127.0.0.1',
    'https://[::1]','https://team.local','https://team.internal','https://linkedin.com.',
    'https://example.org:8443','https://name@example.org','https://example.org/\ntext']) {
    assert.equal(publicSource(url),false)
  }
})
test('planner restricts public topics, search fields and alias count',()=>{
  const base={school:'UBC',intent:'path',companies:['Cedar AI']}
  for (const fields of [{publicFocus:'example@example.org'},{publicFocus:'x'.repeat(65)},
    {publicFocus:'https://example.org'},{companies:['One\nTwo']},{schoolAliases:Array(13).fill('U')}])
    assert.throws(()=>plan({...base,...fields}))
  assert.match(plan({...base,publicFocus:'visual arts'}).discovery[0],/visual arts/)
})
test('invalid or oversized input exits cleanly without echoing its contents',()=>{
  for (const item of [Array(129).fill(0),'x'.repeat(2049),Array(70).fill('界'.repeat(1500)),
    'line\nbreak',Array.from({length:12}).reduce(x=>[x],0)]) {
    const input=JSON.stringify({school:'UBC',target:'Artist',companies:['Cedar'],privateNote:'private-note',item})
    const result=spawnSync(process.execPath,['skills/footsteps/scripts/run.mjs','plan'],{input,encoding:'utf8'})
    assert.equal(result.status,1)
    assert.equal(result.stdout,'')
    assert.doesNotMatch(result.stderr,/private-note/)
  }
})
