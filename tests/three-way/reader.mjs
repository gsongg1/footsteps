// Shared selection for all three arms. Each search gets one preferred page.
// If the second has no new page, spend its slot on the best remaining hit.
export function selectPages(task, batches) {
  const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
  const school=norm(task.school)
  const alias={
    'massachusetts institute of technology':'mit','university of california berkeley':'uc berkeley',
    'university of british columbia':'ubc','new york university school of law':'nyu',
    'university of michigan law school':'michigan law','carnegie mellon university':'cmu'
  }[school]
  function score(hit) {
    const body=' '+norm(hit.title+' '+hit.excerpt)+' '
    const has=term=>term && body.includes(' '+term+' ')
    const path=hit.url.split('/').slice(3).join('/')
    const directory=/^(?:[a-z-]+\/)*(people|members|lawyers|attorneys|bios?|team|profiles?|person|authors?|faculty|staff|experts)\/.+/i.test(path) ||
      /^https:\/\/profiles\.stanford\.edu\/[a-z]+-[a-z]+/i.test(hit.url)
    return 6*Number(!!(has(school)||has(alias)))+4*Number(directory)+
      3*Number(has(norm(task.term)))+2*Number(has(norm(task.company)))+
      (task.intent==='path'?Math.min(3,new Set(body.match(/\b(?:19|20)\d{2}\b/g)).size):0)-hit.pos/10
  }
  const sorted=batches.map(group=>group.slice().sort((a,b)=>score(b)-score(a)))
  const chosen=new Set()
  for(const group of [...sorted,sorted.flat().sort((a,b)=>score(b)-score(a))]){
    for(const hit of group) {
      if(chosen.size===2) break
      if(chosen.has(hit.url)) continue
      chosen.add(hit.url)
      if(group===sorted[0]||group===sorted[1]) break
    }
  }
  return [...chosen]
}

// The search service may include subdomains of a requested domain.
export function permitted(hosts,url){
  if(!url.startsWith('https://')||!hosts.includes(url.split('/')[2]?.toLowerCase()))return false
  return !/[?#<>"\x60\[\](){}\\\s]|%(?:0[0-9a-f]|1[0-9a-f]|7f)/i.test(url) &&
    !/\.(pdf|docx?|pptx?|zip|csv|xls[x]?|mp[34]|xml|png|jpg)$|\/~|\/(uploads|download|user-content|search|jobs|login|accounts|blog|community)\//i.test(url)
}
