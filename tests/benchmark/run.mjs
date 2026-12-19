import {readFileSync} from 'node:fs'
import {cases,exercise,promptFor,score} from './compare.mjs'

const command=process.argv[2]||'offline'
if(command==='prompts') {
  cases.forEach((goal,i)=>console.log(i+1,promptFor(goal)))
} else if(command==='score') {
  console.log(JSON.stringify(score(JSON.parse(readFileSync(0,'utf8'))),null,2))
} else if(command==='offline') {
  const queues=cases.map(exercise)
  const repeated=queues.filter(q=>new Set(q.map(t=>t.toLowerCase())).size<q.length)
  console.log({plans:queues.length,plansWithRepeatedQueries:repeated.length,
    maxQueries:Math.max(...queues.map(q=>q.length)),webSearches:0})
  if(repeated.length) process.exitCode=1
} else throw Error('Choose offline, prompts or score')
