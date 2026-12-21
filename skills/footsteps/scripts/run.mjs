import {next} from './next.mjs'
import {search} from './search.mjs'
import {examples} from './examples.mjs'
import {plan} from './discovery.mjs'

async function readInput() {
  let data=''
  for await (const part of process.stdin.setEncoding('utf8')) {
    data+=part
    if (data.length>256000) throw Error()
  }
  return JSON.parse(data)
}

async function run(command,firstRole) {
  if (command==='next') return next(await readInput())
  if (command==='plan') return plan(await readInput())
  const request=command ? examples.find(x=>x.slug===command) : await readInput()
  if (command && firstRole) request.roles[0]=firstRole
  return {fictional:Boolean(command || request.fictional || request.slug),...search(request)}
}

try {
  const command=process.argv[2]
  const result=await run(command,process.argv[3])
  console.log(JSON.stringify(result,null,result.fictional?2:0))
} catch {
  console.error('Invalid input. Use demo, path-demo or design, or pass JSON on stdin for plan, next or ranking. See references/discovery.md and references/input.md.')
  process.exitCode=1
}
