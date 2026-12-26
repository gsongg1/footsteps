'use strict'
// Fixed fictional examples only. Never read the URL or external profile data.
const rows = [
  ['Data Engineer','Product Manager','Partnerships Lead','Kai Lane',
    'You both moved from data engineering to product. A search for current PMs would miss Kai.',
    'What did you do differently as a PM because you’d worked as a data engineer?'],
  ['Data Analyst','AI Product Manager','Product Manager','Rowan Lee',
    'Rowan made both moves in order, then worked in implementation before returning to product.',
    'Which analysis did you start doing differently once you owned the roadmap?'],
  ['Sales Operations','AI Product Manager','Product Manager','Jules Silva',
    'Jules moves ahead of Rowan because you both started in sales operations before managing AI products.',
    'Which sales metric did you stop trusting when you became a PM?'],
  ['Design Researcher','AI Product Manager','Product Manager','Mira Shah',
    'Mira also went from design research into AI product management. That shared transition puts Mira first.',
    'How did research interviews change the way you evaluated an AI feature?']
]
const byId = id => document.getElementById(id)
function render() {
  const [first,second,last,name,why,ask] = rows[byId('choice').selectedIndex]
  const result = byId('result')
  result.classList.remove('changed')
  for (const [key,text] of Object.entries({first,second,last,name,why,ask:'“'+ask+'”'})) {
    byId(key).textContent = text
  }
  byId('card').textContent = ['Fictional career path',first+' → '+second+' → '+last,
    '“'+ask+'”','Try Footsteps at github.com/gsongg1/footsteps'].join('\n\n')
  byId('sharing').hidden = true
  byId('share').setAttribute('aria-expanded','false')
  byId('share').textContent = 'Preview a shareable card'
  requestAnimationFrame(()=>result.classList.add('changed'))
}
byId('choice').addEventListener('change',render)
byId('share').setAttribute('aria-controls','sharing')
byId('share').addEventListener('click',()=>{
  const panel = byId('sharing')
  panel.hidden = !panel.hidden
  byId('share').setAttribute('aria-expanded',String(!panel.hidden))
  byId('share').textContent = panel.hidden ? 'Preview a shareable card' : 'Close preview'
})
let clearNotice
for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click',async()=>{
    const key = button.dataset.copy
    const source = byId(key)
    const notice = byId('notice')
    try {
      await navigator.clipboard.writeText(source.textContent)
      notice.textContent = 'Copied to clipboard'
    } catch {
      if (key==='prompt') byId('instructions').open = true
      const range = document.createRange()
      range.selectNodeContents(source)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      source.scrollIntoView({block:'center'})
      notice.textContent = 'Text selected. Use your device’s Copy command.'
    }
    clearTimeout(clearNotice)
    clearNotice = setTimeout(()=>{notice.textContent=''},3200)
  })
}
render()
