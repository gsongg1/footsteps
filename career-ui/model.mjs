export function sample(){
  const target='Product Manager',companies=['Kite AI','Maple Labs']
  const topics=['Model evaluations','Customer interviews','Pricing research','Product analytics']
  const role=(title,startDate,endDate,which)=>({title,startDate,endDate,topics:which.map(i=>topics[i])})
  const profile=(i,title,first,which,end='2023')=>({id:'P'+i,experience:[
    {title:target,company:companies[i%2===1?0:1],startDate:'2024',endDate:null},
    role(title,'2021',end,which),...(first?[role(first,'2018','2020',[])]:[])
  ]})
  return {fictional:true,asOf:'2026-12',target,companies,roles:['Data Analyst','Product Analyst'],topics,
    demonstrated:[topics[1],topics[3]],confirmedGaps:[topics[0]],people:[
      profile(1,'Product Analyst','Data Analyst',[0,1,3]),
      profile(2,'Software Engineer','Developer',[0,3]),
      profile(3,'Product Analyst','Data Analyst',[0,1,2,3]),
      profile(4,'Product Designer','UX Designer',[1,2]),
      profile(5,'Software Engineer',null,[0,3]),
      profile(6,'Product Analyst','Business Analyst',[1,2,3]),
      profile(7,'Product Designer','UX Researcher',[0,1]),
      profile(8,'Researcher',null,[2],'2024')
    ]}
}

function words(text){
  return [...new Map(text.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean).map(v=>[key(v),v])).values()]
}
function newId(people){
  let i=1
  while(people.some(p=>p.id==='P'+i))i++
  return 'P'+i
}
function copyProfile(p){
  return {id:p.id,experience:p.experience.map(e=>({title:e.title,startDate:e.startDate,endDate:e.endDate,
    company:e.company,topics:e.topics??[]}))}
}

// Only import documents produced by this editor. Whitelist fields on re-entry.
export function restore(raw){
  const source=JSON.parse(raw)
  if(source.format!=='footsteps-career-1')throw Error('Choose a project exported by Footsteps.')
  const {fictional,target,roles,companies,topics,demonstrated,confirmedGaps,asOf,people}=source
  check(Array.isArray(people)&&people.length<=128&&Array.isArray(roles)&&roles.length>0)
  check(people.every(p=>Array.isArray(p.experience)&&p.experience.length<=32&&
    p.experience.every(e=>e.current===undefined&&(e.topics===undefined||Array.isArray(e.topics)))))
  const data={fictional:fictional===true,target,roles,companies,topics,demonstrated,confirmedGaps,asOf,
    people:people.map(copyProfile)}
  const r=analyze(data)
  if(r.coverage.unique!==people.length||!roles.length||!Array.isArray(demonstrated)||!Array.isArray(confirmedGaps)||
      !Array.isArray(topics)||people.some(p=>p.self||p.conflict||!p.experience[0]?.company||
      p.experience[0].endDate!==null||p.experience.slice(1).some(j=>j.endDate===null)))throw Error('Invalid timelines')
  const focus=source.focus??''
  const completed=source.completed??[]
  check(focus===''||r.evidence.some(t=>t.count&&t.topic===focus))
  check(Array.isArray(completed)&&completed.length<=3&&completed.every(i=>[0,1,2].includes(i)))
  check(!completed.length||r.paths.length>0)
  return {data,focus,completed}
}

function projectFile(data,focus,completed){
  return JSON.stringify({...data,format:'footsteps-career-1',focus,completed:[...completed]})
}

export function parseHistory(text){
  return text.split('\n').map(x=>x.trim()).filter(Boolean).map((line,i)=>{
    const [left,...rest]=line.split('|')
    const m=left.trim().match(/^(\d{4}(?:-\d\d)?)\s*(?:–|—|-|to)\s*(\d{4}(?:-\d\d)?)\s+(.+)$/i)
    if(!m)throw Error('Line '+(i+1)+' needs a date range and a job title. Try 2020–2022 Analyst.')
    const entry={title:m[3],startDate:m[1],endDate:m[2],topics:words(rest.join(','))}
    try{job(entry)}catch{throw Error('Check the dates and job title on line '+(i+1)+'.')}
    return entry
  })
}

export function advice(r,selected){
  if(!r.paths.length)return null
  const topic=r.evidence.find(e=>e.topic===selected&&e.count)||
    r.evidence.find(e=>e.count&&e.status==='confirmed gap')||r.evidence.find(e=>e.count&&e.status==='unknown')||
    r.evidence.find(e=>e.count)
  const path=r.paths.find(p=>r.closest.includes(p.id)&&(!topic||topic.ids.includes(p.id)))||
    r.paths.find(p=>!topic||topic.ids.includes(p.id))
  const role=path.roles.at(-1)
  if(!topic)return {title:'Explore the move from '+role,why:'The last recorded role for '+path.id+' was '+role+'.',
    steps:['List two tasks you have in common with a '+role+'.','Find a project where you made a similar decision.','Write down what changed and what you learned.'],
    question:'What part of your work as '+role+' helped you most when you moved into '+r.target+'?',id:path.id}
  const t=topic.topic
  const phrase=['Model evaluations','Customer interviews','Product analytics','Pricing research'].includes(t)?key(t):t
  let title,steps
  if(topic.status==='confirmed gap'){
    title='Practice '+phrase
    steps=['Choose a small project where you can practice '+t+'.','Ask someone who does this work to review your approach.','Save one example that shows what you decided and why.']
    if(key(t)==='model evaluations'){
      title='Run a model evaluation'
      steps=['Pick one AI feature and write ten realistic requests, including two edge cases.',
        'Define what a good answer looks like. Score two models against the same ten requests.',
        'Write a one-page launch recommendation. Include a failure that changed your decision.']
    }else if(key(t)==='customer interviews'){
      title='Interview two potential users'
      steps=['Choose a task people struggle with. Write three questions about the last time they tried it.',
        'Ask two volunteers to walk through what happened, where they got stuck and what they tried next.',
        'Compare their stories. Pick one change to test and explain what would change your mind.']
    }else if(key(t)==='pricing research'){
      title='Compare three pricing plans'
      steps=['Choose a customer and estimate their monthly usage.',
        'Calculate what they would pay under three published plans, then double their usage.',
        'Recommend a plan and identify the usage level where your choice changes.']
    }else if(key(t)==='product analytics'){
      title='Map a signup funnel'
      steps=['Define the steps from a first visit to a successful signup.',
        'Use sample data to calculate where the largest share of people drop out.',
        'Propose one change and define how you would measure its effect.']
    }
  }else if(topic.status==='unknown'){
    title='Check your experience with '+phrase
    const checks=new Map([
      ['pricing research','Have you ever compared what customers would pay for two versions of a product?'],
      ['product analytics','Have you used a funnel or retention report to decide where to improve a product?'],
      ['customer interviews','Have you asked someone to walk you through the last time they struggled with a task?'],
      ['model evaluations','Have you compared model answers against the same set of test cases and quality criteria?']
    ])
    steps=[checks.get(key(t))||'Look back at two projects where this could have mattered.',
      'Identify one decision you made and the evidence behind it.',
      'Update your experience if you found an example. Choose Not yet if you want a practice exercise.']
  }else{
    title='Show your work on '+phrase
    const examples=new Map([
      ['product analytics','Pick a metric that changed a product decision. What would you have shipped if you hadn’t seen it?'],
      ['customer interviews','Recall a customer interview that changed your priorities. What did you move up or drop?'],
      ['pricing research','Find a price or packaging decision you helped make. Which customer behaviour shaped your recommendation?'],
      ['model evaluations','Choose a test case that exposed a model failure. Did it change what you were willing to launch?']
    ])
    steps=[examples.get(key(t))||'Pick a project where your work changed a decision. What was the original plan?',
      'Write down the alternative you considered, what you chose and what happened next.',
      'Practice explaining that decision in a minute for a '+r.target+' interview.']
  }
  return {title,steps,topic:t,id:path.id,why:topic.total===1?'The only complete profile mentions '+phrase+' in an earlier role. Add more profiles to compare.':
    topic.count+' of '+topic.total+' complete profiles mention '+phrase+' in an earlier role.',
    question:'How, if at all, did your experience with '+phrase+' shape a decision you made as '+r.target+' at '+path.company+'?'}
}
