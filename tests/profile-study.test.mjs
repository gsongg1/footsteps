import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {comparisonFile} from '../career-ui/compare/build.mjs'
import {build} from '../career-ui/build.mjs'

const file=comparisonFile()
const src=file.split('<script>')[1].split('</script>')[0]
function render(expression){
  // Test the actual view functions with just the DOM startup and listeners omitted.
  const code=src.slice(0,src.indexOf('document.addEventListener'))+
    src.slice(src.indexOf('const originalProfiles='),src.indexOf('function navStrip()'))
  const document={getElementById:()=>({setAttribute(){}}),querySelectorAll:()=>[],fonts:{ready:{then(){}}}}
  return vm.runInNewContext(code+'\n'+expression,{document,ResizeObserver:class{observe(){}}})
}
test('profile gallery ships as a separate offline build with matching CSP',()=>{
  assert.ok(!build().includes('data-study='))
  assert.ok(readFileSync(new URL('../career-ui/Footsteps-Profiles.html',import.meta.url),'utf8')===file,
    'Refresh the downloadable preview with node career-ui/compare/build.mjs career-ui/Footsteps-Profiles.html')
  new vm.Script(src)
  for(const tag of ['script','style']){
    const source=file.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
    assert.ok(file.includes(tag+"-src 'sha256-"+createHash('sha256').update(source).digest('base64')+"'"))
  }
  assert.match(file,/connect-src 'none'/)
})
test('the four views share a project and preserve the original comparison',()=>{
  assert.ok(render("filter='Closest paths'; renderVariant(0)===originalProfiles()"))
  const html=render('differences=true; renderVariant(1)')
  assert.match(html,/Only P3 mentions this/)
  assert.match(html,/4 of 8/)
  assert.doesNotMatch(html,/data-value="Model evaluations"/)
  assert.equal(render("scenarioData().legs.map(l=>l.examples.length).join()"),'3,0,2')
  assert.match(render("org='Maple Labs'; renderVariant(2)"),/Add Maple Labs profile/)
  assert.match(render("person='P3'; subject='Pricing research'; renderVariant(3)"),/which pricing assumption/)
})
test('no, one and many profiles can be rendered without reusing the sample',()=>{
  for(const n of [0,1,5]){
    const html=render('data.people.length='+n+';report=analyze(data);[0,1,2,3].map(renderVariant).join("")')
    assert.doesNotMatch(html,/undefined|NaN/)
    assert.match(html,n?/Compare experience/:/Start with one profile/)
  }
})

test('comparisons show the single difference and expose the evidence behind it',()=>{
  const html=render('selectedTopic="Pricing research";comparePaths()')
  assert.match(html,/Only P3 lists pricing research/)
  assert.match(html,/3 of 7 complete profiles/)
  assert.equal((html.match(/data-study="trace"/g)||[]).length,7)
  assert.match(html,/Your experience with Pricing research/)
  assert.match(html,/Why is P8 excluded/)
})
test('the comparison still gives a way back when the difference filter is empty',()=>{
  const html=render('pair=["P2","P5"];differences=true;comparePaths()')
  assert.match(html,/Both profiles list the same topics/)
  assert.match(html,/Differences only/)
  assert.doesNotMatch(html,/View action plan/)
})
test('a goal with no intermediate role leaves the direct connection usable',()=>{
  const html=render('data.people=data.people.slice(0,1);report=analyze(data);routeLab()')
  assert.match(html,/Product Analyst to Product Manager, 1 profile/)
  assert.doesNotMatch(html,/Intermediate role|undefined/)
})
test('the sample gives distinct questions for demonstrated and uncertain experience',()=>{
  const question=render("advice(report,'Product analytics').steps[0]")
  assert.match(question,/metric that changed a product decision/)
  assert.match(render("advice(report,'Pricing research').steps[0]"),/customers would pay/)
})
