// Reproducible fictional case D. No personal profiles.
const roles=['Engineer','Analyst','Product Manager','Researcher','Designer','Founder']
const topics=['model evaluations','pricing','customer interviews','experimentation']
const companies=['Kite AI','Maple Labs']
let seed=28122026
function pick(xs){
  seed=seed*16807%2147483647
  return xs[seed%xs.length]
}
const people=[]
for(let i=1;i<=40;i++){
  const experience=[]
  let start=2011
  const count=pick([2,3,4,5])
  for(let j=0;j<count;j++){
    const end=start+pick([0,1,1,2])
    experience.push({title:pick(roles),startDate:String(start),endDate:String(end),topics:[...new Set([pick(topics),pick(topics)])]})
    start=end+1
  }
  const current={title:'Product Manager',company:pick(companies),startDate:'2025',endDate:null,topics:[pick(topics)]}
  if(i%9===0)current.title='Senior Product Manager'
  if(i%13===0)current.company='Pine'
  if(i%7===0)delete experience[0].startDate
  if(i%8===0)experience[0].endDate=experience[1].startDate
  if(i%11===0)current.startDate='2027'
  const p={id:'D'+String(i).padStart(2,'0'),experience:[current,...experience.reverse()]}
  if(i===3)p.self=true
  if(i===17)p.conflict=true
  people.push(p)
  if(i%6===0)people.push(p)
}
console.log(JSON.stringify({fictional:true,asOf:'2026-12',target:'Product Manager',companies,
  roles:['Analyst','Engineer','Product Manager'],topics,demonstrated:['pricing'],confirmedGaps:['model evaluations'],people}))
