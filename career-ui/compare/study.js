
// The comparison uses one live project. No changes to the standalone product.
const originalProfiles=profiles
Object.assign(icons,{
  board:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  tick:'M4 12l5 5L20 6'
})
const action=(what,label,value='',css='',extra='')=>`<button type="button" data-study="${what}" data-value="${h(value)}" class="${css}" ${extra}>${label}</button>`
const inspect=id=>btn('person',h(id),'idLink','data-id="'+h(id)+'" aria-label="Review '+h(id)+'"')
const pathBy=id=>report.paths.find(p=>p.id===id)
const record=id=>data.people.find(p=>p.id===id)
const asList=items=>new Intl.ListFormat('en').format(items)
const count=(n,noun)=>n+' '+noun+(n===1?'':'s')
const same=(s,t)=>key(s)===key(t)
const addButton=()=>btn('add',icon('plus')+' Add profile','secondary')
let mode=-1,selectedTopic='',differences=false,via='',org='',person='',subject='',memo=new Map(),pair=[]
function orderedProfiles(){
  return [...new Set([...report.closest,...report.paths.map(p=>p.id)])].map(pathBy)
}
function selectChoice(name,options,value,label){
  return `<select data-choice="${name}" aria-label="${h(label)}">${options.map(([v,t])=>opt(v,t,value)).join('')}</select>`
}
function head(title,subtitle){
  return `<div class="studyHead"><h2 class="ts-title">${h(title)}</h2>${subtitle?'<p>'+h(subtitle)+'</p>':''}</div>`
}
function archive(){
  const issues=data.people.filter(p=>reason(p.id))
  return `<div class="archive"><div>${summary()}</div>
    ${issues.length?action('issues',count(issues.length,'profile')+' to review','','caution'):''}
    ${mode===1?'':action('browse','View all '+count(data.people.length,'profile'),'','link')}${addButton()}</div>`
}
function browse(issuesOnly=false){
  const list=data.people.filter(p=>!issuesOnly||reason(p.id))
  openBox(issuesOnly?'Check the timelines':'All profiles',
    (issuesOnly?'<p class="desc">These profiles stay outside the counts until their histories are clear.</p>':'')+
    list.map(p=>profileRow(p)+(issuesOnly?`<div class="issue">${h(repair(reason(p.id)))} ${btn('editPerson','Edit '+h(p.id),'link','data-id="'+h(p.id)+'"')}</div>`:'')).join('')+
    '<div class="bottom">'+addButton()+'</div>')
}

function looseEnds(){
  return `<div class="box empty"><h2>${data.people.length?'Check the timelines':'Start with one profile'}</h2>
    <p>${data.people.length?'No paths have a confirmed destination and a complete sequence of earlier jobs.':'Use a timeline for someone in the role you want.'}</p>
    ${data.people.length?action('issues','Review profiles','','primary'):''} ${addButton()}</div>`
}

const topicName=t=>['Model evaluations','Customer interviews','Pricing research','Product analytics'].includes(t)?key(t):t
function comparePaths(){
  const all=orderedProfiles()
  const peers=pair.map(pathBy).filter(Boolean)
  for(const p of all)if(peers.length<2&&!peers.includes(p))peers.push(p)
  const [a,b]=peers
  const equalRoles=b&&JSON.stringify(a.roles.map(key))===JSON.stringify(b.roles.map(key))
  const different=t=>b&&t.ids.includes(a.id)!==t.ids.includes(b.id)
  const relevant=report.evidence.filter(t=>peers.some(p=>t.ids.includes(p.id)))
  const delta=relevant.filter(different)
  const shown=differences&&b?delta:relevant
  const active=shown.find(t=>t.topic===selectedTopic)||shown[0]
  const options=all.map(p=>[p.id,p.id+' · '+p.company])
  const path=p=>[...p.roles,data.target].map(r=>h(r)).join('<span aria-hidden="true"> → </span>')
  let finding=b?asList(peers.map(p=>p.id))+(equalRoles?' followed the same path.':' held different roles before becoming '+data.target+'.'):'Add another timeline to compare it with '+a.id+'.'
  if(delta.length===1){
    const t=delta[0],id=peers.find(p=>t.ids.includes(p.id)).id
    finding+=' Only '+id+' lists '+topicName(t.topic)+'.'
  }else if(b&&relevant.length)finding+=delta.length?' They differ on '+count(delta.length,'topic')+'.':' Both list the same experience.'
  const titles=head('Compare experience',finding)
  const track=equalRoles?`<p class="routeLine">${path(a)}</p>`:peers.map(p=>`<p class="routeLine"><b>${h(p.id)}</b> ${path(p)}</p>`).join('')
  const chooser=(p,i)=>`<th scope="col">
    <label class="pick"><span>${h(p.id)}${icon('chevron')}</span>${selectChoice('peer'+i,options,p.id,'Profile '+(i+1))}</label>
    ${btn('person',h(p.company),'viewPeer','data-id="'+h(p.id)+'" aria-label="Review '+h(p.id)+' at '+h(p.company)+'"')}</th>`
  const col=t=>`<tr class="${active===t?'picked':''}">
    <th scope="row">${action('skill',h(t.topic),t.topic,'skillName','aria-pressed="'+(active===t)+'"')}</th>
    <td><label class="pick personal"><span>${{'confirmed gap':'Not yet',unknown:'Unsure',demonstrated:'Done'}[t.status]}${icon('chevron')}</span>
    <select data-topic="${report.evidence.indexOf(t)}" aria-label="Your experience with ${h(t.topic)}">
    ${opt('unknown','Unsure',t.status)}${opt('confirmed gap','Not yet',t.status)}${opt('demonstrated','Done',t.status)}</select></label></td>
    ${peers.map(p=>t.ids.includes(p.id)?'<td class="yes">'+icon('tick')+'<span class="sr">Listed</span></td>':'<td class="missing"><span aria-hidden="true">—</span><span class="sr">Unlisted</span></td>').join('')}
    </tr>`
  const table=`<div class="matrix">
    <table><thead><tr><th scope="col" class="scope">Earlier work${b?action('toggle','Differences only','','switch','aria-pressed="'+differences+'"'):''}</th>
    <th scope="col">You</th>${peers.map(chooser).join('')}</tr></thead>
    <tbody>${shown.map(col).join('')||`<tr><td colspan="${2+peers.length}">${relevant.length?'Both profiles list the same topics.':'These profiles have no topics to compare.'}</td></tr>`}</tbody></table>
    <div class="tableFoot"><span>A dash means the profile didn’t mention that skill.</span>
    ${action('browse','View all '+count(data.people.length,'profile'),'','link')}</div>
    </div>`
  let detail=''
  if(active){
    const n=peers.filter(p=>active.ids.includes(p.id)).length
    const e=advice(report,active.topic)
    const evidence=n===2?'Both profiles mention this.':'Only '+peers.find(p=>active.ids.includes(p.id)).id+' mentions this.'
    const ticks=report.paths.length<=18?report.paths.map(p=>action('trace','<span></span>'+(report.paths.length<=8&&p.id.length<5?'<small>'+h(p.id)+'</small>':''),p.id,active.ids.includes(p.id)?'inSample':'','title="'+h(p.id)+(active.ids.includes(p.id)?' · Listed':' · Unlisted')+'" aria-label="Review '+h(p.id)+' · '+(active.ids.includes(p.id)?'Listed':'Unlisted')+'"')).join(''):''
    detail=`<section class="response" aria-live="polite"><div><h3>${h(e.title)}</h3><p>${h(e.steps[0])}</p>
      ${btn('focus','View action plan','primary ts-button','data-index="'+report.evidence.indexOf(active)+'"')}</div>
      <div class="coverage"><b>${active.count} of ${active.total} complete profiles</b>
      <div class="tally">${ticks}</div><p>${h(active.topic)} · ${b?h(evidence):h(a.id)+' mentions this.'}</p>${uncertainty(active)}</div>
    </section>`
  }
  return titles+`<div class="tracks">${track}</div>`+table+detail+archive()
}

let section=1
function scenarioData(){
  const current=data.roles.at(-1)
  const roles=report.lastRoles.map(g=>g.roles[0]).filter(r=>!same(r,current)&&!same(r,data.target))
  const stop=roles.includes(via)?via:roles[0]
  const edges=[[current,data.target]]
  if(stop)edges.push([current,stop],[stop,data.target])
  const legs=edges.map(([from,to],i)=>{
    const examples=report.paths.filter(p=>i===1?
      p.roles.some((r,k)=>same(r,from)&&p.roles[k+1]&&same(p.roles[k+1],to)):same(p.roles.at(-1),from))
    return {from,to,examples}
  })
  return {current,roles,stop,legs}
}
function routeLab(){
  const {current,roles,stop,legs}=scenarioData()
  const selected=legs[section]?section:0
  const {from,to,examples}=legs[selected]
  const employer=org&&data.companies.includes(org)?org:''
  const subset=examples.filter(p=>!employer||same(p.company,employer))
  const choices=['',...data.companies].map(c=>{
    const total=c?examples.filter(p=>same(p.company,c)).length:examples.length
    return action('org',h(c||'All')+' <b>'+total+'</b>',c,'company','aria-pressed="'+(employer===c)+'"')
  }).join('')
  const station=(label,klass)=>`<div class="station ${klass}"><i></i>${h(label)}</div>`
  const rail=i=>action('leg',`<span>${count(legs[i].examples.length,'profile')}</span>`,i,
    'rail rail'+i+(!legs[i].examples.length?' missing':''),'data-move="'+h(legs[i].from+' → '+legs[i].to)+'" aria-pressed="'+(selected===i)+'" aria-label="'+h(legs[i].from+' to '+legs[i].to+', '+count(legs[i].examples.length,'profile'))+'"')
  const direct=legs[0].examples.length
  const title=head('Compare routes',count(direct,'profile')+' '+(direct===1?'shows':'show')+' a direct move from '+current+' to '+data.target+'.')
  const map=`<div class="pane rails">
    <div class="controls"><span>Choose a connection to see its profiles.</span>
    ${stop?'<label>Via '+selectChoice('via',roles.map(r=>[r,r]),stop,'Intermediate role')+'</label>':''}</div>
    <div class="trackGrid">
      ${station(current,'origin')}${rail(0)}${station(data.target,'finish')}
      ${stop?`<div class="bend startBend"></div>${rail(1)}${station(stop,'stop')}${rail(2)}<div class="bend endBend"></div>`:''}
    </div>
    <div class="legend"><i class="dash"></i> Each count covers one move. A dashed line means no one in this sample recorded it.</div>
    </div>`
  const proof=`<div class="pane proof"><div class="proofTitle"><h3>${h(from)} → ${h(to)}</h3><div class="companies">${choices}</div></div>
    ${subset.length?`<div class="examples">${subset.map(p=>`<div>${inspect(p.id)}<div><b>${h(p.company)}</b><p>${h([...p.roles,data.target].join(' → '))}</p></div></div>`).join('')}</div>`:
    `<div class="noEvidence"><div><b>No recorded example${employer?' at '+h(employer):''}</b><p>Look for someone who moved from ${h(from)} to ${h(to)}${selected===1?' before reaching '+h(data.target):''}.</p></div>
      ${action('collect',icon('plus')+' Add '+h(employer||data.companies[0])+' profile',employer||data.companies[0],'secondary')}</div>`}</div>`
  return title+map+proof+archive()
}

function uncertainty(topic){
  const test=report.coverage.uncertain.find(x=>x.reason==='overlap or uncertain order'&&
    record(x.id).experience.slice(1).some(j=>j.topics?.some(t=>same(t,topic.topic))))
  if(!test)return ''
  const [current,earlier,...more]=record(test.id).experience
  if(more.length||current.startDate.length!==4||current.startDate!==earlier.endDate)return ''
  return `<details class="countNote"><summary>Why is ${h(test.id)} excluded?</summary>
    <p>${h(earlier.title)} ended in ${h(earlier.endDate)}, the year ${h(current.title)} began. If the months confirm the order, the count would become ${topic.count+1} of ${topic.total+1}.</p>
    ${inspect(test.id)}</details>`
}


let openQuestion=false
function conversation(){
  const all=orderedProfiles()
  const p=pathBy(person)||all[0]
  const [now,...jobs]=record(p.id).experience
  jobs.sort((a,b)=>a.startDate.localeCompare(b.startDate))
  const related=all.find(q=>q.id!==p.id&&JSON.stringify(q.roles.map(key))===JSON.stringify(p.roles.map(key))&&q.topics.some(t=>!p.topics.includes(t)))
  const extra=related?.topics.find(t=>!p.topics.includes(t))
  const topic=p.topics.includes(subject)?subject:p.topics[0]
  const jobWithTopic=jobs.find(j=>j.topics?.some(t=>topic&&same(t,topic)))||jobs.at(-1)
  const others=topic?all.filter(q=>q.id!==p.id&&q.topics.includes(topic)):[]
  const suggested={
    'model evaluations':'How did you decide which model failures were serious enough to flag?',
    'pricing research':'Which pricing assumption did you test, and what did you learn?',
    'customer interviews':'When did a customer interview change your mind about what to build?',
    'product analytics':'Which metric changed a product decision, and why did you trust it?'
  }
  const prompt=openQuestion||!topic?'What work mattered most in your move from '+p.roles.at(-1)+' to '+data.target+' that your job titles don’t capture?':
    'In your '+jobWithTopic.title+' role, '+(Object.hasOwn(suggested,key(topic))?suggested[key(topic)].replace(/^./,c=>c.toLowerCase()):'what decision did your work on '+topic+' help you make?')
  const memoKey=JSON.stringify([p.id,topic,openQuestion])
  const intro=head('Ask '+p.id+' about the move','')
  const picker=selectChoice('person',all.map(q=>[q.id,q.id+' · '+q.company]),p.id,'Choose profile')
  const timeline=`<div class="pane history"><div class="between">${picker}${btn('editPerson','Edit timeline','quiet','data-id="'+h(p.id)+'"')}</div>
    ${[...jobs,now].map(j=>`<div class="moment"><small>${h(j.startDate)} – ${h(j.endDate??'Present')}</small>
      <div><b>${h(j.title)}</b>${j!==now&&j.topics?.length?'<div class="tags">'+j.topics.map(t=>action('topic',h(t),t,'tag','aria-pressed="'+(!!topic&&same(t,topic)&&!openQuestion)+'"')).join('')+'</div>':''}</div></div>`).join('')}
    ${extra?`<div class="asideNote">Same route as ${h(related.id)}, who also lists <b>${h(extra)}</b>. ${action('extra','Ask '+h(related.id)+' '+icon('right'),related.id,'link','data-extra="'+h(extra)+'"')}</div>`:''}</div>`
  const draftBox=`<div class="pane letter"><div class="questionLabel">Draft question</div>
    <textarea aria-label="Question for ${h(p.id)}" data-memo="${h(memoKey)}" rows="5">${h(memo.get(memoKey)??prompt)}</textarea>
    <div class="between">${topic?action('open',openQuestion?'Use topic question':'Ask about unlisted work','','link'):''}
      ${action('copy','Copy question','','primary ts-button')}</div>
    ${!openQuestion&&others.length?`<div class="otherPeople">Others who listed ${h(topicName(topic))}<div>${others.map(q=>action('transfer',h(q.id),q.id,'transfer','data-extra="'+h(topic)+'"')).join('')}</div></div>`:''}</div>`
  return intro+`<div class="askBody">${timeline}${draftBox}</div>`+archive()
}

const entries=[
 ['Original','Career histories','Review the timeline for one person.'],
 ['Compare','Compare experience','See which skills each person listed.'],
 ['Routes','Compare routes','Check who made a particular move.'],
 ['Ask','Draft a question','Ask someone about their earlier work.']
]
const renderVariant=i=>i===0?originalProfiles():!report.paths.length?looseEnds():[null,comparePaths,routeLab,conversation][i]()
profiles=()=>renderVariant(mode<0?0:mode)
function notes(){
  openBox('About these designs',`<div class="stack">
    <p>In the original example, P1 and P3 look identical. They held the same jobs at the same times. Only P3 mentions pricing research.</p>
    <p>Ten independent drafts led to three alternatives. Each takes the same records and helps you make a different choice.</p>
    <div><h3>Compare</h3><p class="desc">Check Differences only to isolate pricing research. The table combines a shared timeline with a check on which examples count.</p></div>
    <div><h3>Routes</h3><p class="desc">Select the dashed line to find a missing example. The map connects job changes to employers and gives you a starting point for your next search.</p></div>
    <div><h3>Ask</h3><p class="desc">Follow a topic from one timeline to another or ask about work the profile leaves out.</p></div>
    <p>Use keys 1–4 to switch designs. Escape returns to all four. Changes stay in this tab until you reload. Export your project to keep it and copy any questions separately.</p></div>`)
}

// Small diagrams distinguish the four interactions without shrinking controls to illegible text.
function sketch(i){
  const shapes=[
    '<path d="M4 6h4m6 0h32M4 14h4m6 0h26M4 22h4m6 0h36M4 30h4m6 0h29"/>',
    '<path d="M4 6h17M4 14h13M4 22h20M4 30h10M29 6h4m5 0h4m5 0h4M29 14h4m5 0h4m5 0h4M38 22h4m5 0h4M29 30h4m14 0h4"/><path opacity=".16" stroke-width="7" d="M4 22h47"/>',
    '<path d="M8 9h40M6 13q0 14 13 14h6m6 0h6q13 0 13-14"/><circle cx="6" cy="9" r="3"/><circle cx="50" cy="9" r="3"/><circle cx="28" cy="27" r="3"/>',
    '<path d="M6 5v26m6-24h7m-7 10h5m-5 10h8M26 5h26v20H37l-8 6v-6h-3zM32 12h14m-14 6h9"/>'
  ]
  return `<svg aria-hidden="true" width="54" height="36" viewBox="0 0 56 36" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${shapes[i]}</svg>`
}
function navStrip(){
  $('switcher').innerHTML=`<div class="studyNav"><div class="wordmark">Footsteps</div>
    <div class="keys">${entries.map(([label],i)=>action('screen',sketch(i)+'<span>'+label+'</span>',i,'keyBtn','aria-pressed="'+(mode===i)+'" aria-keyshortcuts="'+(i+1)+'"')).join('')}</div>
    <div class="extras">${action('screen',icon('board')+'<span>All four</span>',-1,'gridKey','aria-label="All four" aria-pressed="'+(mode<0)+'"')}
    ${action('notes',icon('help')+'<span>Design notes</span>','','whyKey','aria-label="Design notes"')}</div></div>`
}
function scaleCards(){
  for(const el of document.querySelectorAll('.miniView')){
    const parent=el.parentElement
    el.style.transform='translate(-50%,-50%) scale('+Math.min(parent.clientWidth/el.offsetWidth,parent.clientHeight/el.offsetHeight)+')'
  }
}
new ResizeObserver(scaleCards).observe($('board'))
function gallery(){
  $('board').innerHTML=`<h1 class="ts-title">Four ways to explore profiles</h1>
    <p>${data.fictional?'Fictional example':'Private project'} · ${h(data.target)}</p>
    <div class="tiles">${entries.map((entry,i)=>`<section class="tile">
      <h2>${entry[0]}</h2><p>${entry[2]}</p>
      <div class="canvas" aria-hidden="true" inert><div class="miniView">${renderVariant(i).replaceAll('data-topic=','data-mini-topic=')}</div></div>
      ${action('screen','',i,'cover','aria-label="Try '+h(entry[1])+'"')}</section>`).join('')}</div>`
  scaleCards()
  document.fonts.ready.then(scaleCards)
}
let previousMode=1,originalFilter='Closest paths'
const positions=new Map()
function switchTo(n,focus=true){
  if(mode===0&&tab==='profiles')originalFilter=filter
  if(mode>=0)previousMode=mode
  if(focus&&(mode<0||tab==='profiles'))positions.set(mode,window.scrollY)
  mode=n
  document.body.dataset.mode=mode
  $('board').hidden=mode!==-1
  navStrip()
  if(mode<0){
    filter=report.closest.length?'Closest paths':'All'
    gallery()
  }else{
    $('board').replaceChildren()
    go('profiles',n===0&&(originalFilter!=='Closest paths'||report.closest.length)?originalFilter:'All')
  }
  window.scrollTo(0,positions.get(n)||0)
  if(focus){
    const key=mode<0?$('board').querySelectorAll('.cover')[previousMode]:$('switcher').querySelector('[aria-pressed=true]')
    key.focus({preventScroll:true})
  }
}
function repaintStudy(focusKey){
  const current=document.activeElement
  const previous=['study','value','choice','extra'].map(k=>current.dataset[k])
  refresh()
  const target=[...$('view').querySelectorAll('[data-study],[data-choice]')].find(b=>
    ['study','value','choice','extra'].every((k,i)=>b.dataset[k]===previous[i]))
  ;(target||document.querySelector(focusKey)||$('view')).focus({preventScroll:true})
}


const updateProduct=refresh
const workHeader=document.createElement('div')
workHeader.id='workHeader'
document.querySelector('main').prepend(workHeader)
refresh=function(){
  updateProduct()
  const showing=mode>0
  document.body.classList.toggle('studying',showing)
  if(!showing){workHeader.replaceChildren();return}
  document.body.dataset.tab=tab
  if(tab!=='profiles')$('view').insertAdjacentHTML('afterbegin',action('backToStudy','Back to '+entries[mode][0],'','link backToStudy'))
  workHeader.innerHTML=`<div class="workTitle">
    ${btn('edit',h(data.target)+icon('edit'),'goalEdit','aria-label="Edit goal"')}
    <span><span class="mobileWordmark">Footsteps · </span>${data.fictional?'Fictional example':'Private project'}</span></div>
    <div class="workActions">${btn('export',icon('download')+'<span>Export</span>','quiet','aria-label="Save or export"')}
    ${action('projectTools','Project '+icon('chevron'),'','quiet')}</div>`
}
function projectTools(){
  openBox('Project',`<div class="projectLinks">
    ${btn('overview','Overview')}${action('browse','All profiles ('+data.people.length+')')}
    ${btn('plan','Action plan')}${btn('edit','Edit goal')}${btn('new','New analysis')}
    ${btn('help','How it works')}${action('notes','Design notes')}</div>`)
}
// The product's overview selects a new recommendation after each edit.
// This study follows the specific skill the user just changed.
document.addEventListener('change',e=>{
  if(mode===1&&tab==='profiles'&&e.target.matches('#view [data-topic]')){
    selectedTopic=report.evidence[Number(e.target.dataset.topic)].topic
  }
},true)
document.addEventListener('change',e=>{
  if(mode===1&&tab==='profiles'&&e.target.hasAttribute('data-topic')){
    clearTimeout(noticeTimer)
    $('notice').textContent=''
  }
})
const productGo=go
go=function(view,...rest){
  if(tab==='profiles'&&view!=='profiles')positions.set(mode,window.scrollY)
  productGo(view,...rest)
  if(mode>0&&view!=='profiles')window.scrollTo(0,0)
}
const previousCommit=commit
commit=function(...args){
  // The editor replaces one record by ID. A new project has no shared records.
  const incoming=args[0].people
  const replaced=args[0].people!==data.people&&incoming.every(p=>!data.people.includes(p))
  if(replaced){memo.clear();positions.clear();originalFilter='Closest paths'}
  else for(const k of memo.keys())if(!incoming.some(p=>p.id===JSON.parse(k)[0]))memo.delete(k)
  pair=[]
  selectedTopic=via=org=person=subject=''
  openQuestion=differences=false
  section=1
  previousCommit(...args)
}
document.addEventListener('input',e=>{
  if(e.target.hasAttribute('data-memo'))memo.set(e.target.dataset.memo,e.target.value)
})
document.addEventListener('change',e=>{
  const name=e.target.dataset.choice
  if(!name)return
  if(name==='person'){person=e.target.value;subject='';openQuestion=false}
  else if(name==='via'){via=e.target.value;section=1;org=''}
  else{
    const originalPair=pair.length?pair:orderedProfiles().slice(0,2).map(p=>p.id)
    pair=Array.from(document.querySelectorAll('#view [data-choice^=peer]'),el=>el.value)
    if(pair[0]===pair[1])pair[1-Number(name.at(-1))]=originalPair[Number(name.at(-1))]
    differences=false
    selectedTopic=''
  }
  repaintStudy('[data-choice="'+name+'"]')
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||modal.open||e.target.matches('input,select,textarea,[contenteditable]'))return
  if(/^[1-4]$/.test(e.key))switchTo(Number(e.key)-1)
  if(e.key==='Escape'&&mode>=0)switchTo(-1)
})
document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-study]')
  if(!b)return
  const {study:s,value:v,extra}=b.dataset
  switch(s){
    case 'screen':return switchTo(Number(v))
    case 'backToStudy':
      go('profiles')
      window.scrollTo(0,positions.get(mode)||0)
      ;($('view').querySelector('[data-do="focus"]')||$('view')).focus({preventScroll:true})
      return
    case 'trace':return showPerson(v)
    case 'projectTools':return projectTools()
    case 'notes':return notes()
    case 'issues':return browse(true)
    case 'browse':return browse()
    case 'toggle':differences=!differences;break
    case 'skill':selectedTopic=v;break
    case 'leg':section=Number(v);org='';break
    case 'org':org=v;break
    case 'collect':{
      const {legs}=scenarioData()
      const {from,to}=legs[section]||legs[0]
      editor()
      if($('nowCompany')){
        $('nowCompany').value=v
        $('body').querySelector('p').insertAdjacentHTML('afterend',`<p class="note">Look for an example of ${h(from)} → ${h(to)}. Enter only roles you can verify.</p>`)
      }
      return
    }
    case 'transfer':case 'extra':person=v;subject=extra||'';openQuestion=false;break
    case 'topic':subject=v;openQuestion=false;break
    case 'open':openQuestion=!openQuestion;break
    case 'copy':{
      const box=$('view').querySelector('textarea')
      if(!box.value.trim()){box.focus();return notify('Write a question first')}
      try{await navigator.clipboard.writeText(box.value);notify('Question copied')}
      catch{box.focus();box.select();notify('Question selected. Copy it with your keyboard.')}
      return
    }
  }
  repaintStudy(['transfer','extra'].includes(s)?'[data-choice=person]':
    '[data-study="'+s+'"]'+(b.hasAttribute('aria-pressed')?'[aria-pressed=true]':''))
})
switchTo(1,false)

