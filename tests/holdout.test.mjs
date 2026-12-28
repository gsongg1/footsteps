import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {goals,queries,plain} from './holdout/plan.mjs'
import {signals,tally} from './holdout/score.mjs'

test('50 public search tasks have paired query budgets and reproducible totals',()=>{
  const rows=JSON.parse(readFileSync(new URL('holdout/signals.json',import.meta.url),'utf8'))
  assert.equal(goals.length,50)
  assert.equal(rows.length,50)
  for(const [i,row] of rows.entries()){
    assert.equal(row.length,2)
    for(const [j,method] of [plain,queries].entries()){
      assert.equal(method(goals[i]).length,2)
      assert.equal(row[j].length,2)
      for(const batch of row[j]) for(const result of batch) assert.match(result,/^[01]{5}$/)
    }
  }
  assert.deepEqual(tally(rows).map(x=>[x.role,x.path,x.total]),[[16,12,28],[19,9,28]])
})
test('a snippet only qualifies with every required signal in one result',()=>{
  const record=([host,text])=>signals(['Utopia','Acme','Director','Analyst'],true,['uni.org','acme.com'],[host,text])
  const text='Utopia - Analyst at Acme 2010 to 2014'
  assert.equal(record(['jobs.acme.com',text]),'11111')
  assert.equal(record(['fakeacme.com',text]),'01111')
  assert.equal(record(['acme.com',text.slice(0,-4)]),'11110')
})
