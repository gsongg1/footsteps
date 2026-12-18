// All people and employers are fictional.
function profile(id,name,school,company,title,steps) {
  return {id,name,education:[{school}],experience:[
    {title,company,startDate:'2025-06',endDate:null},
    ...steps.map((title,i)=>({title,startDate:String(2018+i*2),endDate:String(2019+i*2)}))
  ]}
}
const product=(id,name,steps,school='UBC')=>profile(id,name,school,'Cedar AI','Product Manager',steps)
const editor=(id,name,school,steps)=>profile(id,name,school,'North Pier Studios','Editor',steps)
export const examples=[
  {slug:'path-demo',intent:'path',school:'Harbour University',asOf:'2026-12',
   companies:['Cedar AI'],roles:['Data Engineer','Product Manager'],topics:['Biology'],
   people:[
    profile('a','Kai Lane','Harbour University','Cedar AI','Partnerships Lead',['Data Engineer','Product Manager']),
    {...profile('b','Reese Ray','Harbour University','Cedar AI','Research Scientist',['Research Assistant']),
     connections:[{topic:'Biology',detail:'Built a tool for biologists to inspect DNA sequencing errors'}]},
    profile('c','Sam Reed','Harbour University','Cedar AI','Designer',['Illustrator'])
   ]},
  {slug:'demo',school:'UBC',schoolAliases:['The University of British Columbia'],asOf:'2026-12',
   companies:['Cedar AI'],target:'Product Manager',roles:['Data Analyst','AI Product Manager'],
   options:['Data Analyst','Sales Operations','Design Researcher'],
   people:[
    product('a','Rowan Lee',['Data Analyst','AI Product Manager','Implementation Lead']),
    product('b','Jules Silva',['Sales Operations','AI Product Manager']),
    product('c','Mira Shah',['Design Researcher','AI Product Manager']),
    product('d','Dev Tran',['Data Analyst','AI Product Manager'],'Westlake College')
   ]},
  {slug:'design',school:'Harbour Arts College',asOf:'2026-12',companies:['North Pier Studios'],
   target:'Editor',roles:['Production Assistant','Assistant Editor'],
   options:['Production Assistant','Camera Operator','Sound Assistant'],
   people:[
    editor('e','Emery Chen','East Bay Film School',['Production Assistant','Assistant Editor']),
    editor('f','Remy Ford','Westlake College',['Camera Operator','Assistant Editor']),
    editor('g','Kai Diaz','Westlake College',['Sound Assistant','Assistant Editor']),
    editor('h','Ash Mason','',['Production Assistant','Assistant Editor']),
    {...editor('i','June Yu','',['Assistant Editor']),experience:[
      {company:'Harbour Arts College',title:'Tutor',startDate:'2022',endDate:'2023'},
      {company:'North Pier Studios',title:'Editor',startDate:'2025',endDate:null}]}
   ]}
]
