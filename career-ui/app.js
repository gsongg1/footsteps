const $=id=>document.getElementById(id)
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
  plus:'M12 5v14M5 12h14',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3Q12 12.5 12 14M12 17h.01',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',edit:'M15 5l4 4M4 20l4-1L21 6l-3-3L5 16z',
  close:'M6 6l12 12M18 6 6 18',right:'M4 12h16m-6-6 6 6-6 6',chevron:'M9 6l6 6-6 6',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6z',
  flag:'M5 21V4c5-5 9 5 15 0v10c-6 5-10-5-15 0',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  people:'M14 21v-2a6 5 0 0 0-12 0v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3q7 4 0 8m1 4q5 0 5 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  copy:'M8 8h12v13H8zM15 5V3H4v13h1'
}
const icon=name=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>'
for(const e of document.querySelectorAll('[data-icon]'))e.innerHTML=icon(e.dataset.icon)
$('help').setAttribute('aria-label','How it works')
const btn=(what,text,style='secondary',extra='')=>'<button class="'+style+'" data-do="'+what+'" '+extra+'>'+text+'</button>'
const opt=(v,text,current)=>'<option value="'+h(v)+'" '+(v===current?'selected':'')+'>'+h(text)+'</option>'
let data=sample(),report=analyze(data),tab='overview',filter='All',chosen='',draft=null,dirty=false,checked=new Set(),noticeTimer
const modal=$('modal')
function notify(text){
  clearTimeout(noticeTimer)
  $('notice').textContent=text
  noticeTimer=setTimeout(()=>$('notice').textContent='',3200)
}
function openBox(title,content){
  $('dialog-title').textContent=title
  $('body').innerHTML=content+'<div id="error" class="error" role="alert"></div>'
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  modal.querySelector('button').focus({preventScroll:true})
}
function fail(message,el){
  $('error').textContent=message
  if(el){
    el.setAttribute('aria-invalid','true')
    el.focus()
    el.closest('label,details')?.after($('error'))
  }
  $('error').scrollIntoView({block:'nearest'})
}
function summary(){
  const c=report.coverage
  return c.ordered+' of '+c.unique+' '+(c.unique===1?'profile has':'profiles have')+' a complete path.'
}
function refresh(){
  report=analyze(data)
  $('intro').innerHTML='<div class="example">'+(data.fictional?icon('book')+' Fictional example':icon('lock')+' Private analysis')+'</div>'+
    '<h1>Your path to <span>'+h(data.target)+'</span></h1><div class="row"><span>'+h(data.companies.join(' · '))+'</span>'+
    btn('edit',icon('edit')+' Edit goal','quiet')+'</div>'
  $('total').textContent=report.coverage.unique
  for(const b of document.querySelectorAll('nav button')){
    if(b.dataset.do===tab)b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
  $('view').innerHTML=tab==='overview'?overview():tab==='profiles'?profiles():planView()
  draw()
}
function go(view,initialFilter='All'){
  modal.close()
  tab=view
  filter=initialFilter
  refresh()
  $('view').focus({preventScroll:true})
  if(document.querySelector('.bar').getBoundingClientRect().top<0)document.querySelector('.bar').scrollIntoView()
}
function commit(next,view,focus='',completed=[]){
  analyze(next)
  data=next
  dirty=true
  draft=null
  checked=new Set(completed)
  chosen=focus
  go(view)
}
function empty(){
  const c=report.coverage
  if(c.unique===1){
    const id=data.people[0].id
    return '<section class="box empty"><h2>Check this profile</h2><p>'+h(repair(reason(id)))+'</p>'+
      btn('editPerson','Edit profile','primary','data-id="'+h(id)+'"')+' '+btn('add','Add another profile')+'</section>'
  }
  return '<section class="box empty"><h2>'+(!c.unique?'Add your first profile':!c.matched.length?'Check the target role':'We need a clearer timeline')+'</h2><p>'+
    (!c.unique?'Enter a timeline for someone in the job you want.':!c.matched.length?'None of the current titles and employers match your goal. Check the spelling in each profile or edit your goal.':'The profiles match the destination, but earlier jobs are missing dates, missing entirely or overlap. Check the dates before drawing conclusions.')+'</p>'+
    btn(c.unique?'profiles':'add',c.unique?'Review profiles':'Add profile','primary')+'</section>'
}
function repair(note){
  switch(note){
    case 'overlap or uncertain order':return 'Two jobs overlap. If you switched jobs in the same year, add the months. Leave genuine overlaps as they are.'
    case 'missing dates':return 'Add the current start date and the start and end dates for each earlier job, if known.'
    case 'no earlier jobs':return 'Add an earlier job with dates to see a path to this role.'
    case 'no confirmed current match':return 'Check that the current job has started and its title and employer match your goal.'
    default:return 'Check the order of the start and end dates.'
  }
}
function comparison(){
  const matches=report.paths.filter(p=>report.closest.includes(p.id))
  if(!matches.length)return '<p class="match">None of the earlier titles match yours. Compare the experience below or '+btn('edit','edit your titles','link')+'.</p>'
  const same=groups(matches,p=>p.shared)
  const description=same.length===1?
    'You share <b>'+h(same[0].roles.join(' → '))+'</b> with '+(matches.length>3?matches.length+' profiles':h(new Intl.ListFormat('en').format(report.closest)))+'.':
    matches.length+' profiles share '+matches[0].shared.length+' of your job titles in order.'
  return '<div class="match">'+description+' '+btn('closest','Compare paths','link')+'</div>'
}
function groupsShown(){
  const groups=report.lastRoles.slice(0,4)
  if(report.lastRoles.length>4)groups[3]={roles:['Other roles'],ids:report.lastRoles.slice(3).flatMap(r=>r.ids)}
  return groups
}
function overview(){
  if(!report.paths.length)return empty()
  const {paths,coverage:c}=report
  const a=advice(report,chosen)
  const list=groupsShown().map((g,i)=>btn('route',h(g.roles[0])+'<b>'+g.ids.length+'</b>','source c'+i,'data-index="'+i+'"')).join('')
  const rows=report.evidence.map((t,i)=>'<div class="topic">'+btn('evidence',h(t.topic)+icon('chevron'),'','data-index="'+i+'"')+
    '<div class="frequency"><div class="track"><div class="fill" data-fraction="'+(t.count/t.total)+'"></div></div>'+t.count+' of '+t.total+'</div>'+
    '<select aria-label="Your experience with '+h(t.topic)+'" data-topic="'+i+'">'+opt('unknown','Unsure',t.status)+opt('confirmed gap','Not yet',t.status)+opt('demonstrated','I’ve done this',t.status)+'</select></div>').join('')
  return '<div class="grid"><section class="box"><h2>How people got there</h2><p class="desc">Choose a previous role to see the paths behind it.</p>'+
    '<div class="map"><div class="sources">'+list+'</div><div class="links" id="links" aria-hidden="true"></div><div class="dest">'+icon('flag')+h(data.target)+'<small>'+paths.length+' '+(paths.length===1?'profile':'profiles')+'</small></div></div>'+
    '<div class="mapNote">'+icon('people')+'<span>'+summary()+'</span>'+btn('review',c.unique===paths.length?'Details':'Why?','link')+'</div>'+comparison()+'</section>'+
    '<aside class="box advice"><div class="row kicker"><span class="compass">'+icon('compass')+'</span>Suggested next step</div><h2>'+h(a.title)+'</h2><p>'+h(a.why)+'</p>'+btn('plan','View action plan '+icon('right'),'primary')+'</aside></div>'+
    '<section id="topics" class="box"><div class="top"><div><h2>Experience to compare</h2><p class="desc">Choose what you’ve done to update your suggested next step.</p></div><span>Your experience</span></div>'+
    (rows||'<p class="muted">Add skills or projects to earlier jobs in Profiles to compare experience.</p>')+'</section>'
}
function draw(){
  if(!$('links'))return
  const links=$('links'),rect=links.getBoundingClientRect()
  const w=rect.width,y=rect.height/2,band=Math.min(64,rect.height*.7)
  let acc=y-band/2
  const lines=[...document.querySelectorAll('.source')].map((el,i)=>{
    const pos=el.getBoundingClientRect(),sy=pos.top-rect.top+pos.height/2
    const size=groupsShown()[i].ids.length/report.paths.length*band,ey=acc+size/2
    acc+=size
    return '<path class="c'+i+'" stroke-width="'+Math.min(30,size*.86)+'" d="M0 '+sy+' C'+(w*.42)+' '+sy+' '+(w*.52)+' '+ey+' '+w+' '+ey+'"/>'
  })
  links.innerHTML='<svg>'+lines.join('')+'</svg>'
  for(const bar of document.querySelectorAll('.fill'))bar.style.width=(Number(bar.dataset.fraction)*100)+'%'
}
new ResizeObserver(draw).observe($('view'))
document.fonts.ready.then(draw)
function reason(id){
  return [...report.coverage.uncertain,...report.coverage.excluded].find(x=>x.id===id)?.reason
}
function profileRow(p){
  const path=report.paths.find(x=>x.id===p.id),d=p.experience[0]
  return '<div class="profile"><span class="pid">'+h(p.id)+'</span><div><b>'+h([...(path?.roles??[]),d.title].join(' → '))+'</b><p>'+h(d.company)+
    (path?(report.closest.includes(p.id)?' · Closest path':''):' · <span class="warn">'+h(reason(p.id))+'</span>')+'</p></div>'+
    btn('person','Review','quiet','data-id="'+h(p.id)+'" aria-label="Review '+h(p.id)+'"')+'</div>'
}
function profiles(){
  const names=['All','Closest paths','Needs review']
  const shown=data.people.filter(p=>filter==='All'||(filter==='Closest paths'?report.closest.includes(p.id):reason(p.id)))
  return '<section class="box"><div class="between break"><h2>Career histories</h2>'+btn('add',icon('plus')+' Add profile','primary')+'</div><p class="desc">'+summary()+' Review a profile to correct dates or add experience.</p>'+
    '<div class="filters">'+names.map(v=>btn('filter',v,'','data-name="'+v+'" aria-pressed="'+(filter===v)+'"')).join('')+'</div>'+
    (shown.map(profileRow).join('')||'<p class="note">'+(!data.people.length?'Add one person who holds the target role.':filter==='Closest paths'?'No shared job titles in order. Check the roles in your goal.':'No profiles need review.')+'</p>')+'</section>'
}
function planView(){
  const a=advice(report,chosen)
  if(!a)return empty()
  const choice=report.evidence.filter(e=>e.count)
  return '<div id="plan" class="grid"><section class="box">'+(choice.length?'<label class="field">Focus area<select id="focusTopic">'+choice.map(e=>opt(e.topic,e.topic,a.topic)).join('')+'</select></label>':'')+
    '<h2 class="sub">'+h(a.title)+'</h2><p class="muted">'+h(a.why)+'</p>'+a.steps.map((s,i)=>'<label class="check"><input type="checkbox" data-step="'+i+'" '+(checked.has(i)?'checked':'')+'>'+h(s)+'</label>').join('')+
    '<div class="between sep"><small id="progress">'+checked.size+' of 3 complete</small>'+btn('copyPlan',icon('copy')+' Copy plan')+'</div></section>'+
    '<aside class="box advice"><div class="kicker row">'+icon('people')+' A question for '+h(a.id)+'</div><h2>Start a conversation</h2><p>'+h(a.question)+'</p>'+
    btn('person','See their path '+icon('right'),'primary','data-id="'+h(a.id)+'"')+'</aside></div>'
}
function review(){
  openBox('Which profiles count?', '<p>'+report.coverage.matched.length+' of '+report.coverage.unique+' currently match the exact role and employer. '+report.paths.length+' have earlier jobs we can put in order.</p>'+
    '<p class="desc">We leave out histories with missing or overlapping dates, including jobs that change in the same year without months. A profile can count for the current role even when its earlier path is uncertain.</p>'+
    data.people.filter(p=>reason(p.id)).map(profileRow).join('')+'<div class="bottom">'+btn('profiles','All profiles','primary')+'</div>')
}
function details(what,i){
  const e=report.evidence[i],g=groupsShown()[i]
  const ids=what==='route'?g.ids:e.ids
  let intro=what==='route'?'Last recorded role for '+ids.length+' of '+report.paths.length+' complete paths.':
    ids.length+' of '+report.paths.length+' complete histories mention this experience before the target role. Each person counts once.'
  if(what==='evidence'&&e.leaveOneOut)intro+=' Remove one profile and the count ranges from '+e.leaveOneOut.min+' to '+e.leaveOneOut.max+' out of '+e.leaveOneOut.total+'.'
  openBox(what==='route'?g.roles[0]:e.topic,'<p>'+intro+'</p><p class="desc">These examples can’t tell you what an employer requires.</p><div class="sub">'+data.people.filter(p=>ids.includes(p.id)).map(profileRow).join('')+'</div>'+
    (what==='evidence'&&ids.length?'<div class="bottom">'+btn('focus','Plan for this topic','primary','data-index="'+i+'"')+'</div>':''))
}
const field=(id,name,value='',placeholder='',extra='')=>'<label class="field">'+name+'<input id="'+id+'" type="text" value="'+h(value)+'" placeholder="'+h(placeholder)+'" autocomplete="off" '+extra+'></label>'
function goal(fresh=false,values){
  const d=values??(fresh?{companies:[],roles:[]}:data)
  openBox(fresh?'New analysis':'Edit goal',
    '<div class="stack"><p class="muted">'+(fresh?'Start with your goal. Next, add a timeline for someone who already has this job.':'Use the exact job title and employers you want to count. Changing them can exclude existing profiles.')+'</p>'+
    field('target','Target job title',d.target,'Product Manager','maxlength="100"')+
    field('companies','Target employers',d.companies.join(', '),'One or more, separated by commas')+
    field('mine','Your job titles, earliest first',d.roles.join(', '),'Analyst, Product Manager')+
    '<small>Include your current role. Separate titles with commas.</small>'+
    (fresh?'<div class="row">'+btn('import','Open a saved project','link')+'<input type="file" id="file" accept="application/json,.json" hidden></div>':'')+
    (dirty&&fresh?'<p class="warn">A new project replaces this tab’s analysis. Export your work first to keep a copy.</p>':'')+
    '</div><div class="bottom">'+btn('close','Cancel','quiet')+btn(fresh?'start':'updateGoal',fresh?'Add first profile':'Update goal','primary')+'</div>')
}
function saveGoal(fresh){
  const next=fresh?{people:[],topics:[],demonstrated:[],confirmedGaps:[],asOf:new Date().toISOString().slice(0,7)}:{...data}
  next.target=$('target').value.trim()
  next.roles=$('mine').value.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean)
  next.companies=words($('companies').value)
  if(!next.target)return fail('Enter a target title.',$('target'))
  if(!next.companies.length||next.companies.length>12)return fail('Enter between 1 and 12 employers.',$('companies'))
  if(!next.roles.length||next.roles.length>24)return fail('Enter between 1 and 24 job titles.',$('mine'))
  try{analyze(next)}catch{return fail('Use short titles and company names without links or special formatting.')}
  if(!fresh)return commit(next,'overview')
  editor(null,next)
}
let jobSerial=0
function jobCard(e={}){
  const id='job'+(++jobSerial)
  return '<div class="job" data-job><div class="between"><b>Earlier job</b>'+btn('removeJob',icon('close'),'icon','aria-label="Remove earlier job"')+'</div>'+
    field(id+'title','Job title',e.title,'Data Analyst','data-title maxlength="100"')+
    '<div class="fields">'+field(id+'start','Start',e.startDate,'2020','data-start maxlength="7"')+
    field(id+'end','End',e.endDate,'2022','data-end maxlength="7"')+'</div>'+
    field(id+'topics','Skills or projects',e.topics?.join(', '),'Customer interviews, pricing','data-topics')+'</div>'
}
function editor(id,base){
  const d=base??data
  if(!id&&d.people.length>=128)return openBox('Profile limit','This analysis already contains 128 profiles.')
  const p=d.people.find(p=>p.id===id)
  const [now,...earlier]=p?.experience??[{title:d.target,company:d.companies[0]},{}]
  draft={id:id??newId(d.people),base,editing:!!p}
  openBox((p?'Edit ':'Add profile ')+draft.id+(d.fictional?' · Fictional example':''),
    '<div class="stack"><p class="muted">'+(d.fictional?'Use fictional information here. Choose New analysis for real histories.':'Use one person per profile. Leave out names and contact details.')+'</p>'+
    '<h3>Current job</h3>'+field('nowTitle','Title',now.title,'Product Manager','maxlength="100"')+
    '<div class="fields">'+field('nowCompany','Employer',now.company,'Company','list="employers" maxlength="100"')+
    field('nowStart','Start date',now.startDate,'2024-02','maxlength="7"')+'</div><datalist id="employers">'+d.companies.map(c=>'<option value="'+h(c)+'"></option>').join('')+'</datalist>'+
    '<small>Use YYYY or YYYY-MM. Leave unknown dates blank. Add months when jobs change in the same year.</small>'+
    '<details><summary>Paste earlier jobs</summary><p class="desc">One job per line. Add optional skills after the vertical bar.</p><textarea id="paste" aria-label="Earlier jobs" rows="4" placeholder="2018–2020 Data Analyst | SQL, pricing&#10;2021–2023 Product Analyst | Pricing"></textarea>'+btn('parse','Add these jobs')+'</details>'+
    '<div id="jobs" class="stack">'+earlier.map(jobCard).join('')+'</div>'+btn('job',icon('plus')+' Add earlier job')+
    '<small>Use the same wording for shared skills. Separate them with commas.'+(d.topics.length?' Current topics include '+h(d.topics.slice(0,4).join(', '))+'.':'')+'</small></div>'+
    '<div class="bottom">'+(p?btn('delete','Remove profile','danger'):base?btn('backGoal','Back','quiet'):'')+
    btn('close','Cancel','quiet')+btn('save',base?'See analysis':'Save profile','primary')+'</div>')
}
function validDate(el){
  const value=el.value.trim()
  try{month(value||null);return value||undefined}catch{fail('Use a year or a year and month, such as 2022-05.',el);throw Error('date')}
}
function saveProfile(){
  const {id,base}=draft
  const d=base??data
  const title=$('nowTitle').value.trim(),company=$('nowCompany').value.trim()
  if(!title||!company)return fail('A current job title and employer are required.',!title?$('nowTitle'):$('nowCompany'))
  if($('paste').value.trim()){
    $('paste').closest('details').open=true
    return fail('Add the pasted jobs or clear the paste box before saving.',$('paste'))
  }
  try{
    const startDate=validDate($('nowStart'))
    const experience=[{title,company,startDate,endDate:null}]
    for(const el of $('jobs').children){
      const f=s=>el.querySelector('[data-'+s+']')
      if(![...el.querySelectorAll('input')].some(i=>i.value.trim()))continue
      if(!f('title').value.trim())return fail('Add a job title or remove this earlier job.',f('title'))
      const j={title:f('title').value.trim(),startDate:validDate(f('start')),endDate:validDate(f('end')),topics:words(f('topics').value)}
      if(j.startDate&&j.endDate&&month(j.startDate)>month(j.endDate,true))return fail('End date is before the start date.',f('end'))
      experience.push(j)
    }
    const p={id,experience}
    const people=d.people.some(x=>x.id===id)?d.people.map(x=>x.id===id?p:x):[...d.people,p]
    if(experience.length>32)return fail('Use at most 31 earlier jobs per profile.')
    applyPeople(d,people,base?'overview':'profiles')
  }catch(err){if(err.message!=='date')fail('Check the job titles, dates and skills. Each label must be 100 characters or fewer.')}
}
function applyPeople(d,people,view){
  const topics=words(people.flatMap(p=>p.experience.slice(1).flatMap(e=>e.topics??[])).join(','))
  if(topics.length>20)return fail('Use up to 20 distinct topics across all profiles. Combine similar terms.')
  const keep=values=>values.filter(s=>topics.some(t=>key(t)===key(s)))
  commit({...d,people,topics,demonstrated:keep(d.demonstrated),confirmedGaps:keep(d.confirmedGaps)},view)
}
function showPerson(id){
  const p=data.people.find(p=>p.id===id)
  const note=reason(id)
  const shared=report.paths.find(x=>x.id===id)?.shared??[]
  openBox('Profile '+id,'<p class="note">'+(note?'Outside the path counts · '+h(note)+'</p><p>'+h(repair(note)):shared.length?'You share '+h(shared.join(' → '))+' in order.':'Included in the sample. No shared title before the destination.')+'</p>'+
    p.experience.slice().sort((a,b)=>String(b.startDate??'').localeCompare(String(a.startDate??''))).map(e=>
    '<div class="sep"><h3>'+h(e.title)+(e.company?' · '+h(e.company):'')+'</h3><p class="desc">'+h(e.startDate??'Unknown start')+' – '+(e.endDate===null?'Present':h(e.endDate??'Unknown end'))+'</p>'+
    (e.topics?.length?'<p>'+h(e.topics.join(' · '))+'</p>':'')+'</div>').join('')+
    '<div class="bottom">'+btn('profiles','All profiles','quiet')+btn('editPerson','Edit profile','primary','data-id="'+h(id)+'"')+'</div>')
}
function exportFile(filename,text){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:filename.endsWith('.json')?'application/json':'text/plain'}))
  a.download=filename
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  modal.close()
}
function planText(){
  const a=advice(report,chosen)
  if(!a)return ''
  return [a.title,a.why,...a.steps.map((s,i)=>(checked.has(i)?'[x] ':'[ ] ')+s),'Question for '+a.id+' — '+a.question].join('\n')
}
function rerender(selector){
  refresh()
  document.querySelector(selector)?.focus({preventScroll:true})
}
function pickTopic(topic){
  if(advice(report,chosen)?.topic!==topic)checked.clear()
  chosen=topic
}
document.addEventListener('change',async event=>{
  const el=event.target
  if(el.id==='file'){
    const file=el.files?.[0]
    if(!file)return
    try{
      if(file.size>32000000)throw Error()
      const next=restore(await file.text())
      if(el.isConnected&&modal.open)commit(next.data,'overview',next.focus,next.completed)
    }catch{el.value='';fail('Choose a valid Footsteps project JSON file under 32 MB.')}
  }else if(el.hasAttribute('data-topic')){
    const i=Number(el.dataset.topic),t=report.evidence[i].topic
    for(const k of ['demonstrated','confirmedGaps'])data[k]=data[k].filter(x=>key(x)!==key(t))
    if(el.value!=='unknown')data[el.value==='demonstrated'?'demonstrated':'confirmedGaps'].push(t)
    const previous=advice(report,chosen)
    const updated=advice(analyze(data))
    if(previous?.title!==updated?.title)checked.clear()
    chosen='';dirty=true
    rerender('[data-topic="'+i+'"]')
    notify(advice(report)?.title||'Updated')
  }else if(el.id==='focusTopic'){
    dirty=true
    pickTopic(el.value)
    rerender('#focusTopic')
  }else if(el.hasAttribute('data-step')){
    dirty=true
    const i=Number(el.dataset.step)
    if(el.checked)checked.add(i);else checked.delete(i)
    $('progress').textContent=checked.size+' of 3 complete'
  }
})
document.addEventListener('click',async event=>{
  const b=event.target.closest('button[data-do]')
  if(!b)return
  const {do:what,id,index,name}=b.dataset
  if($('error')){$('error').textContent='';$('body').append($('error'))}
  switch(what){
    case 'close':modal.close();break
    case 'overview':case 'plan':case 'profiles':go(what);break
    case 'new':goal(true);break
    case 'edit':goal(false);break
    case 'backGoal':goal(true,draft.base);break
    case 'start':case 'updateGoal':saveGoal(what==='start');break
    case 'closest':go('profiles','Closest paths');break
    case 'filter':filter=name;rerender('[data-name="'+name+'"]');break
    case 'person':showPerson(id);break
    case 'add':case 'editPerson':editor(id);break
    case 'save':saveProfile();break
    case 'delete':
      if(b.dataset.sure)applyPeople(data,data.people.filter(p=>p.id!==draft.id),'profiles')
      else {b.dataset.sure='1';b.textContent='Confirm removal'}
      break
    case 'job':
      $('jobs').insertAdjacentHTML('beforeend',jobCard())
      $('jobs').lastElementChild.querySelector('input').focus()
      break
    case 'removeJob':b.closest('.job').remove();document.querySelector('[data-do="job"]').focus();break
    case 'parse':
      try{
        const parsed=parseHistory($('paste').value)
        if(!parsed.length)return fail('Paste one or more earlier jobs.',$('paste'))
        if(parsed.length>31)return fail('Use at most 31 earlier jobs per profile.',$('paste'))
        const jobs=$('jobs')
        if(!Array.from(jobs.querySelectorAll('input')).some(i=>i.value.trim()))jobs.replaceChildren()
        jobs.insertAdjacentHTML('beforeend',parsed.map(jobCard).join(''))
        $('paste').value=''
        $('paste').closest('details').open=false
        jobs.lastElementChild.querySelector('input').focus()
      }catch(err){fail(err.message,$('paste'))}
      break
    case 'review':review();break
    case 'route':case 'evidence':details(what,Number(index));break
    case 'focus':dirty=true;pickTopic(report.evidence[Number(index)].topic);go('plan');break
    case 'copyPlan':
      try{await navigator.clipboard.writeText(planText());notify('Plan copied')}
      catch{openBox('Copy your plan','<textarea aria-label="Plan" id="copy" readonly rows="10">'+h(planText())+'</textarea>');$('copy').select()}
      break
    case 'import':$('file').click();break
    case 'export':
      openBox('Save your analysis','<div class="stack"><p>Download a private copy to this device. The project includes your inputs and all job timelines. Reopen it under New analysis.</p>'+
        btn('project',icon('download')+' Save project (.json)','primary')+
        '<p class="desc">The text report includes profile IDs and your selected action plan. Both files include your checklist progress.</p>'+
        btn('report',icon('download')+' Download report (.txt)')+'</div>')
      break
    case 'project':exportFile('Footsteps-project.json',projectFile(data,chosen,checked));break
    case 'report':exportFile('Footsteps-report.txt',render(report).split(/\n(?:Next step —|Remove one profile and the count)/)[0]+'\n\n'+planText()+'\nBased only on supplied examples. These are not hiring requirements.');break
    case 'help':
      openBox('How Footsteps works','<div class="stack"><p>Compare your experience with the jobs people held before reaching a role you want.</p>'+
       '<div><h3>Start with a few timelines</h3><p class="desc">Use New analysis to enter your target, your jobs and one or more anonymous profiles. You supply the dates and roles. Footsteps doesn’t look people up.</p></div>'+
       '<div><h3>Check the evidence</h3><p class="desc">The current title and employer must match exactly, ignoring case and spacing. We compare earlier jobs in order and exclude overlapping or incomplete histories. Each person counts once per topic. The closest paths share the most roles in order.</p></div>'+
       '<div><h3>Choose a next step</h3><p class="desc">Mark each topic on Overview. The plan prioritizes experience you haven’t tried, then unclear areas, then skills you can demonstrate. Selected examples can’t predict hiring outcomes.</p></div>'+
       '<p class="note">Your entries stay in this tab. No tracking, uploads or automatic saving. Export to keep them. Reloading clears your work and restores the fictional example.</p></div>')
      break
  }
})
refresh()
