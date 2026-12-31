import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {examples} from '../skills/footsteps/scripts/examples.mjs'
import {search} from '../skills/footsteps/scripts/search.mjs'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const demo=read('docs/Footsteps.html')
const page=read('docs/index.html')
const script=read('docs/demo.js')
const style=read('docs/font.css')+'\n'+read('docs/style.css')
test('offline demo pins the same script, styles and prompt as the static site',()=>{
  for (const [tag,code] of [['style',style],['script',script]]) {
    const hash=createHash('sha256').update(code).digest('base64')
    assert.ok(demo.includes(tag+"-src 'sha256-"+hash+"'"))
    assert.ok(demo.includes('<'+tag+'>'+code+'</'+tag+'>'))
  }
  for (const html of [page,demo]) {
    assert.ok(html.includes("default-src 'none'"))
    assert.ok(html.includes("connect-src 'none'"))
    assert.ok(html.includes(read('skills/footsteps/references/prompt.txt').trim()))
    assert.doesNotMatch(html.replace('<link rel="canonical" href="https://gsongg1.github.io/footsteps/">',''),/<(?:script|link|iframe|img)\b[^>]*(?:src|href)=["']https?:/i)
  }
})

test('site navigation uses local files and standalone navigation stays in the document',()=>{
  const guides=['find-alumni.html','informational-interview.html']
  for(const file of guides){
    const guide=read('docs/'+file)
    assert.ok(page.includes('href="'+file+'"'))
    assert.ok(guide.includes('href="index.html#try"'))
    assert.ok(guide.includes('href="index.html"'))
    assert.doesNotMatch(guide,/<a [^>]*href="(?:https?:|\.\/)/)
  }
  assert.equal(page.match(/href="pilot\/index\.html" target="_blank" rel="noopener"/g)?.length,2)
  assert.ok(read('docs/pilot/index.html').includes('Career planner'))
  assert.doesNotMatch(page,/<a [^>]*href="https?:|npx skills/)
  assert.doesNotMatch(demo,/<a [^>]*href="(?!#)|npx skills/)
  assert.ok(demo.includes('SIL OPEN FONT LICENSE'))
})

test('selecting each demo history agrees with the ranker and previews a nameless card',async t=>{
  const elements=new Map()
  function getElementById(id) {
    if(!elements.has(id)) {
      assert.ok(page.includes('id="'+id+'"'))
      elements.set(id,{classList:{add(){},remove(){}},setAttribute(){},
        addEventListener(type,fn){this[type]=fn}})
    }
    return elements.get(id)
  }
  const originalDocument=globalThis.document, originalFrame=globalThis.requestAnimationFrame
  t.after(()=>{
    if(originalDocument===undefined) delete globalThis.document
    else globalThis.document=originalDocument
    if(originalFrame===undefined) delete globalThis.requestAnimationFrame
    else globalThis.requestAnimationFrame=originalFrame
  })
  globalThis.document={getElementById,querySelectorAll:()=>[]}
  globalThis.requestAnimationFrame=fn=>fn()
  const choice=getElementById('choice')
  choice.selectedIndex=0
  await import('../docs/demo.js')
  const [path,role]=examples
  const cases=[path,...role.options.map(job=>({...role,roles:[job,role.roles[1]]}))]
  for(const [i,request] of cases.entries()){
    choice.selectedIndex=i
    choice.change()
    const best=search(request).matches[0]
    assert.equal(getElementById('name').textContent,best.name)
    assert.equal(getElementById('first').textContent,request.roles[0])
    assert.equal(getElementById('last').textContent,best.title)
    assert.ok(getElementById('demoMode').textContent.startsWith(i===0?'Career path':'Current role'))
    assert.equal(getElementById('sharing').hidden,true)
    getElementById('share').click()
    assert.equal(getElementById('sharing').hidden,false)
    const text=getElementById('card').textContent
    assert.doesNotMatch(text,/github\.com/)
    assert.ok(text.includes(request.roles.join(' → ')))
    for(const forbidden of [best.name,best.school,best.company])assert.ok(!text.includes(forbidden))
  }
})
