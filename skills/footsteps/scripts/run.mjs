import {analyze,render} from './career.mjs'
import careerDemo from './career-demo.mjs'
import {publicPlan} from './sources.mjs'
import {next} from './next.mjs'
import {search} from './search.mjs'
import {examples} from './examples.mjs'
import {plan} from './discovery.mjs'

async function readInput() {
  let data='',bytes=0
  for await (const part of process.stdin.setEncoding('utf8')) {
    bytes+=Buffer.byteLength(part)
    if (bytes>256000) throw Error()
    data+=part
  }
  const input=JSON.parse(data)
  // Bound work on untrusted JSON before sorting, merging or enumerating queries.
  function check(value,depth) {
    if (depth>10) throw Error()
    if (typeof value==='string' && (value.length>2048 || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value))) throw Error()
    if (value && typeof value==='object') {
      if (Array.isArray(value) && value.length>128) throw Error()
      for (const item of Object.values(value)) check(item,depth+1)
    }
  }
  check(input,0)
  return input
}

async function run(command,firstRole) {
  if(command==='career-demo')return render(analyze(careerDemo))
  if(command==='career-json')return analyze(await readInput())
  if(command==='career')return render(analyze(await readInput()))
  if (command==='web') {
    const {goal,people}=await readInput()
    if(!goal || typeof goal!=='object' || Array.isArray(goal) || 'people' in goal) throw Error()
    // Only records cross the reader boundary. No broader searches after ranking.
    return search({...goal,people,mode:'web',expanded:true})
  }
  if (command==='public') return publicPlan(await readInput())
  if (command==='next') return next(await readInput())
  if (command==='plan') return plan(await readInput())
  const request=command ? examples.find(x=>x.slug===command) : await readInput()
  if (command && firstRole) request.roles[0]=firstRole
  return {fictional:Boolean(command || request.fictional || request.slug),...search(request)}
}

try {
  const command=process.argv[2]
  const result=await run(command,process.argv[3])
  console.log(typeof result==='string'?result:JSON.stringify(result,null,result.fictional?2:0))
} catch {
  console.error('Invalid input. Use career-demo, demo, path-demo or design, or pass JSON on stdin for career, career-json, public, web, plan, next or ranking. See references/discovery.md and references/input.md.')
  process.exitCode=1
}
