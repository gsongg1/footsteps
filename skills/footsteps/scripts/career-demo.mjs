// Entirely fictional. The final two people illustrate incomplete histories.
const before=(title,startDate,endDate,...topics)=>({title,startDate,endDate,topics})
const person=(id,company,startDate,...earlier)=>({id,experience:[
  ...earlier,{title:'Product Manager',company,startDate,endDate:null}
]})
export default {
  fictional:true,asOf:'2026-12',target:'Product Manager',companies:['Kite AI','Maple Labs'],
  roles:['Analyst','Product Manager'],topics:['model evaluations','pricing','customer interviews'],
  demonstrated:['customer interviews'],confirmedGaps:['model evaluations'],
  people:[
    person('P1','Kite AI','2025',before('Analyst','2018','2020','pricing'),
      before('Product Manager','2021','2024','model evaluations','customer interviews')),
    person('P2','Maple Labs','2024',before('Software Engineer','2019','2021','model evaluations'),
      before('Product Manager','2022','2023','model evaluations')),
    person('P3','Kite AI','2025',before('Analyst','2020','2021'),
      before('Product Manager','2022','2024','pricing','customer interviews')),
    person('P4','Maple Labs','2025',before('Research Engineer','2020','2024','model evaluations')),
    person('P5','Kite AI','2023',before('Designer','2020','2023','pricing')),
    person('P6','Kite AI','2024')
  ]
}
