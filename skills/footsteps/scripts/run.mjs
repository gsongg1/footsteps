import {search} from './search.mjs'
import {examples} from './examples.mjs'

try {
  const demo=process.argv[2]
  let data=''
  if (!demo) for await (const part of process.stdin.setEncoding('utf8')) {
    data+=part
    if (data.length>256000) throw Error()
  }
  const request=demo ? examples.find(x=>x.slug===demo) : JSON.parse(data)
  if (demo && process.argv[3]) request.roles[0]=process.argv[3]
  const result=search(request)
  console.log(JSON.stringify({fictional:Boolean(demo || request.fictional || request.slug),...result},null,2))
} catch {
  console.error('Invalid input. Use demo, design, or pass a search request as JSON on stdin. See references/input.md.')
  process.exitCode=1
}
