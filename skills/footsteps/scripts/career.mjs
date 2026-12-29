// Local, descriptive analysis of supplied histories. No searches or profile storage.
const key=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase()
function check(ok){if(!ok)throw Error('Invalid career input')}
function label(s){
  check(typeof s==='string' && s.length<=100 && /[\p{L}\p{N}]/u.test(s) &&
    !/[\p{C}\p{Zl}\p{Zp}<>`{}\[\]@\\]|:\/\//u.test(s))
  return s.trim()
}
function list(a,max){
  check(Array.isArray(a)&&a.length<=max)
  return a.map(label)
}
function distinct(a,max){
  const values=list(a,max)
  check(new Set(values.map(key)).size===values.length)
  return values
}
function month(s,end=false){
  if(s==null)return null
  check(typeof s==='string' && /^(?:19|20)\d\d(?:-(?:0[1-9]|1[0-2]))?$/.test(s))
  return s.length===4?s+(end?'-12':'-01'):s
}
function job(e){
  check(e && typeof e==='object' && (e.current===undefined||typeof e.current==='boolean'))
  const start=month(e.startDate),end=month(e.endDate,true)
  const current=e.endDate===null && e.current!==false
  check(!(e.current===true && !current) && !(e.current===false && e.endDate===null))
  return {title:label(e.title),company:e.company==null?'':label(e.company),start,end,current,
    topics:distinct(e.topics??[],32).map(key).sort()}
}

// Preserve order even when titles repeat. One match consumes one job on each side.
function sharedRoles(mine,theirs){
  const rows=Array.from({length:mine.length+1},()=>Array.from({length:theirs.length+1},()=>[]))
  for(let i=1;i<=mine.length;i++)for(let j=1;j<=theirs.length;j++){
    const a=rows[i-1][j],b=rows[i][j-1]
    rows[i][j]=key(mine[i-1])===key(theirs[j-1])
      ? [...rows[i-1][j-1],mine[i-1]] : a.length>b.length?a:b
  }
  return rows.at(-1).at(-1)
}

function ordered(jobs,destination){
  if(!jobs.length)return 'no earlier jobs'
  if(!destination.start||jobs.some(e=>!e.start||!e.end))return 'missing dates'
  if(jobs.some(e=>e.start>e.end))return 'reversed dates'
  jobs.sort((a,b)=>a.start.localeCompare(b.start))
  if(jobs.some((e,i)=>e.end>=(jobs[i+1]??destination).start))return 'overlap or uncertain order'
}

function groups(paths,select){
  const map=new Map()
  for(const row of paths){
    const roles=select(row)
    const k=JSON.stringify(roles.map(key))
    if(!map.has(k))map.set(k,{roles,ids:[]})
    map.get(k).ids.push(row.id)
  }
  return [...map.values()].sort((a,b)=>b.ids.length-a.ids.length)
}

export function analyze(input){
  const {asOf=new Date().toISOString().slice(0,7),people}=input
  const target=label(input.target),companies=distinct(input.companies,12)
  const mine=list(input.roles??[],24),topics=distinct(input.topics??[],20)
  const shown=distinct(input.demonstrated??[],20).map(key)
  const absent=distinct(input.confirmedGaps??[],20).map(key)
  check(companies.length && month(asOf) && asOf.length===7 && Array.isArray(people)&&people.length<=128)
  check([...shown,...absent].every(s=>topics.map(key).includes(s)) && !shown.some(s=>absent.includes(s)))
  const byId=new Map()
  for(const p of people){
    check(typeof p?.id==='string' && /^[a-zA-Z0-9_-]{1,32}$/.test(p.id))
    check([p.self,p.conflict].every(x=>x===undefined||typeof x==='boolean'))
    if(!byId.has(p.id))byId.set(p.id,[])
    byId.get(p.id).push(p)
  }

  const excluded=[],matched=[],uncertain=[],paths=[]
  for(const id of [...byId.keys()].sort()){
    const records=byId.get(id)
    if(records.some(p=>p.self||p.conflict)){excluded.push({id,reason:'self or conflict'});continue}
    const versions=records.map(p=>{
      check(Array.isArray(p.experience)&&p.experience.length<=32)
      // A duplicate source can repeat a job. Collapse only identical evidence.
      return JSON.stringify([...new Set(p.experience.map(e=>JSON.stringify(job(e))))].sort())
    })
    if(new Set(versions).size!==1){excluded.push({id,reason:'conflicting copies'});continue}
    const jobs=JSON.parse(versions[0]).map(x=>JSON.parse(x))
    const destinations=jobs.filter(e=>e.current && (!e.start||e.start<=asOf) &&
      key(e.title)===key(target) && companies.some(c=>key(c)===key(e.company)))
    if(destinations.length!==1){
      excluded.push({id,reason:destinations.length?'multiple destinations':'no confirmed current match'})
      continue
    }
    matched.push(id)
    const destination=destinations[0],prior=jobs.filter(e=>e!==destination)
    const reason=ordered(prior,destination)
    if(reason){uncertain.push({id,reason});continue}
    const roles=prior.map(e=>e.title)
    paths.push({id,roles,company:destination.company,shared:sharedRoles(mine,roles),
      topics:topics.filter(t=>prior.some(e=>e.topics.includes(key(t))))})
  }

  const n=paths.length
  const evidence=topics.map(topic=>{
    const ids=paths.filter(p=>p.topics.includes(topic)).map(p=>p.id)
    const status=shown.includes(key(topic))?'demonstrated':absent.includes(key(topic))?'confirmed gap':'unknown'
    return {topic,status,ids,count:ids.length,total:n,
      // Descriptive sensitivity only. Not a population confidence interval.
      leaveOneOut:n<2?null:{min:Math.max(0,ids.length-1),max:Math.min(n-1,ids.length),total:n-1}}
  }).sort((a,b)=>b.count-a.count)
  const most=paths.reduce((best,p)=>Math.max(best,p.shared.length),0)
  return {fictional:input.fictional===true,asOf,target,companies,
    coverage:{records:people.length,unique:byId.size,matched,excluded,uncertain,ordered:n},
    paths,routes:groups(paths,p=>p.roles),lastRoles:groups(paths,p=>p.roles.slice(-1)),
    closest:paths.filter(p=>most>0&&p.shared.length===most).map(p=>p.id),evidence}
}

const refs=ids=>ids.join(', ')
export function render(report){
  const {coverage:c,paths,routes,lastRoles,closest,target,companies,evidence}=report
  const lines=[(report.fictional?'Fictional demo · ':'')+target+' at '+companies.join(' or '),
    c.matched.length+' of '+c.unique+' unique profiles match the current destination. '+paths.length+' have ordered prior jobs.']
  if(c.uncertain.length)lines.push('Unresolved histories — '+c.uncertain.map(x=>x.id+' ('+x.reason+')').join(', ')+'.')
  if(!paths.length){
    if(!c.matched.length){
      lines.push('No current destination confirmed. Supply an anonymized timeline with a current title and employer before comparing paths.')
      return lines.join('\n')
    }
    lines.push('No supported sequence or topic frequency. Ask for the missing job dates or another complete history.',
      'Question — Which job came before this role, and when did each start and end?')
    return lines.join('\n')
  }
  lines.push('Last recorded roles before '+target)
  for(const r of lastRoles)lines.push('- '+r.roles[0]+' · '+r.ids.length+'/'+paths.length+' ('+refs(r.ids)+')')
  const repeated=routes.filter(r=>r.ids.length>1)
  if(repeated.length){
    lines.push('Recurring paths')
    for(const r of repeated)lines.push('- '+r.roles.join(' → ')+' → '+target+' at a target employer · '+r.ids.length+'/'+paths.length+' ('+refs(r.ids)+')')
  }
  if(closest.length){
    lines.push('Longest shared sequences')
    const aligned=groups(paths.filter(p=>closest.includes(p.id)),p=>p.shared)
    for(const r of aligned)lines.push('- '+r.roles.join(' → ')+' ('+refs(r.ids)+')')
  }else lines.push('No exact shared role was documented in order.')
  if(evidence.length)lines.push('Earlier experience in the sample, compared with yours')
  const status={unknown:'your experience is unclear',demonstrated:'you have done this','confirmed gap':'you confirmed this is new to you'}
  for(const e of evidence){
    lines.push('- '+e.topic+' · '+e.count+'/'+e.total+(e.count?' ('+refs(e.ids)+')':'')+' · '+status[e.status])
  }
  const topic=evidence.find(e=>e.count&&e.status==='confirmed gap')??evidence.find(e=>e.count&&e.status==='unknown')??evidence.find(e=>e.count)
  if(topic){
    const p=paths.find(p=>topic.ids.includes(p.id)&&closest.includes(p.id))??paths.find(p=>topic.ids.includes(p.id))
    const advice={'unknown':'Check your past projects for an example of '+topic.topic+' before deciding to learn it.',
      'confirmed gap':key(topic.topic)==='model evaluations'
        ?'Choose one product workflow, write ten test cases and compare two models. Record which errors changed your launch decision.'
        :'Try a small project involving '+topic.topic+' and document a decision and its outcome.',
      'demonstrated':'Prepare a short example of '+topic.topic+' with a decision and its measurable outcome.'}
    const range=topic.leaveOneOut
    if(range)lines.push('Remove one profile and the count for '+topic.topic+' ranges from '+range.min+' to '+range.max+' out of '+range.total+'.')
    lines.push('Next step — '+advice[topic.status],
      'Question for '+p.id+' — How, if at all, did your experience with '+topic.topic+' affect a decision as '+target+' at '+p.company+'?')
  }else{
    const r=lastRoles[0]
    lines.push('Next step — Compare a past project against the responsibilities of '+r.roles[0]+'.',
      'Question for '+r.ids[0]+' — Which part of your work as '+r.roles[0]+' transferred to '+target+'?')
  }
  lines.push('These examples cannot establish hiring requirements or odds.')
  return lines.join('\n')
}
