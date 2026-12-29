import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const answers=JSON.parse(read('answers.json'))
const cases=read('briefs.md').trim().split(/^## [A-C]\. /m).slice(1)
// Four product, three operations and three research prompts. Five left, five right.
const order=[1,0,1,0,1,0,0,1,0,1]
export function card(slot){
  if(!Number.isInteger(slot)||slot<1||slot>10)throw Error('Use a slot from 1 to 10')
  const i=(slot-1)%cases.length,first=order[slot-1]
  return {brief:cases[i].trim(),left:answers[i][first],right:answers[i][1-first]}
}
export function score(votes){
  const seen=new Set()
  let skill=0,direct=0,ties=0
  for(const vote of votes){
    if(!/^(10|[1-9])[ABT]$/.test(vote))throw Error('Use a slot followed by A, B or T')
    const slot=Number(vote.slice(0,-1)),choice=vote.at(-1)
    if(seen.has(slot))throw Error('Repeated slot')
    seen.add(slot)
    if(choice==='T')ties++
    else if((choice==='A')===Boolean(order[slot-1]))skill++
    else direct++
  }
  return seen.size<10?{remaining:10-seen.size}:{skill,direct,ties,continueTesting:skill>=7}
}

export function markdown(slot){
  const {brief,left,right}=card(slot)
  const [subject,...body]=brief.split('\n')
  return [
    '# '+subject+' · Exercise '+slot,
    'Imagine this is your career question. The people and employers are fictional. Read both answers before choosing.',
    body.join('\n').trim(),
    '<details>\n<summary>How the comparison was requested</summary>\n\n'+
      read('briefs.md').split('## A.')[0].split('\n').slice(2).join('\n').trim()+'\n\n</details>',
    '## Answer A',left,'## Answer B',right,
    '## Which answer would help you decide what to do next?',
    'Tell the person who gave you this exercise which you prefer and why. Use **'+slot+'A** for A, **'+slot+'B** for B or **'+slot+'T** for a tie. No personal details needed.'
  ].join('\n\n')+'\n'
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [cmd,...args]=process.argv.slice(2)
  if(cmd==='card')process.stdout.write(markdown(Number(args[0])))
  else if(cmd==='score')console.log(score(args))
  else{
    const {brief,left,right}=card(Number(cmd))
    console.log(['Fictional career exercise · '+cmd,brief,'ANSWER A',left,'ANSWER B',right,
      'Which answer would help you decide what to do next? Why? Record '+cmd+'A, '+cmd+'B or '+cmd+'T for a tie.'].join('\n\n'))
  }
}
