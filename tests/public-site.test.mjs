import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'

const base=new URL('../docs/',import.meta.url)
const read=url=>readFileSync(new URL(url,base),'utf8')

test('public navigation works from files and subpaths without the repository or a network',()=>{
  for(const path of ['index.html','find-alumni.html','informational-interview.html','Footsteps.html','pilot/index.html']){
    const file=new URL(path,base)
    const html=read(file)
    for(const [,href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)){
      const url=new URL(href,file)
      assert.ok(url.href.startsWith(base.href),path+' → '+href)
      assert.ok(existsSync(url),path+' → '+href)
      if(url.hash)assert.ok(read(url).includes('id="'+url.hash.slice(1)+'"'),path+' → '+href)
    }
    assert.match(html,/connect-src 'none'/)
    assert.doesNotMatch(html,/npx skills add|Test task|Write feedback|notesDraft/)
  }
  assert.match(read('index.html'),/href="pilot\/index.html" target="_blank" rel="noopener/)
  assert.doesNotMatch(read('Footsteps.html'),/<a\s[^>]*?href="(?!#)/)
})

test('public planner has runnable, hash-pinned local code and only explicit file exports',()=>{
  const html=read('pilot/index.html')
  for(const tag of ['script','style']){
    const code=html.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
    const hash=createHash('sha256').update(code).digest('base64')
    assert.ok(html.includes(tag+"-src 'sha256-"+hash+"'"))
    if(tag==='script'){
      new vm.Script(code)
      assert.doesNotMatch(code,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|WebSocket/)
      assert.match(code,/New analysis/)
    }
  }
})
