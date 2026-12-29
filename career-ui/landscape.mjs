// A small landscape built at compile time. The trees follow the two foreground ridges.
export function landscape(){
  let seed=762
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function ridge(coords,color,trees,height){
    let result='<path fill="'+color+'" d="M'+coords.join(' L')+' V240 H0Z"/>'
    for(let i=0;i<trees;i++){
      const x=55+rand()*755
      const j=coords.findIndex(([a])=>a>x)
      const [l,a]=coords[j-1],[r,b]=coords[j]
      const y=a+(b-a)*(x-l)/(r-l)
      result+='<use href="#fir" fill="'+color+'" transform="translate('+x.toFixed(1)+' '+(y+2).toFixed(1)+') scale('+(height*(.18+.82*rand())).toFixed(2)+')"/>'
    }
    return result
  }
  return `<svg class="art" viewBox="0 0 800 240" preserveAspectRatio="none" aria-hidden="true">
<defs>
<linearGradient id="mist"><stop stop-color="white" stop-opacity="0"/><stop offset=".36" stop-color="white"/></linearGradient>
<mask id="fade"><rect width="800" height="240" fill="url(#mist)"/></mask>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#dceae4"/><stop offset=".65" stop-color="#fff4d9"/></linearGradient>
<filter id="paper"><feTurbulence baseFrequency=".67" numOctaves="3" stitchTiles="stitch"/></filter>
<path id="fir" d="M0 1h-1v-5l-7 1 5-7-4 1 5-7-3 1 4-7-2 1 3-10 3 10-2-1 4 7-3-1 5 7-4-1 5 7-7-1v5Z"/>
</defs>
<g mask="url(#fade)">
<rect width="800" height="240" fill="url(#sky)"/>
<circle cx="405" cy="97" r="46" fill="#f4bf70"/>
<g fill="#fffdf5" opacity=".74"><path d="M214 78q22-5 43-4 12-15 32-10 17-24 51-4 11-2 24 9l52 7Z"/><path d="M598 43q29-6 52-5 13-11 26-6 29-20 55 0 15-4 30 4l36 7Z"/></g>
<path fill="#cedbd0" d="M0 143l140-32 80 6 76-22 38 12 29-7 37 15 99-32 61 16 43-24 41-7 42-28 43 25 34-13 42-18v205H0Z"/>
<path fill="#a7c5b9" d="M0 202l170-53 78-28 32 6 39-17 21 11 25-1 77 23 170-45 70-5 46-30 42 15 40-12v175H0Z"/>
<path fill="#82afa2" d="M0 240v-61l190-24 44-14 65 4 61 21 52-26 38-10 43-20 26 3 45-36 23-10 21 11 13 19 29 8 22 14 44 9 84-25v137Z"/>
<path fill="#578c7c" d="M587 67l21 11 13 19 29 8 22 14 44 9 84-25v119l-152-52-43-55-10-12Z"/>
<path fill="#b5d0bb" d="M587 67l-23 10-45 36-26-3-43 20-38 10-52 26-53 23 115-29 47-22 46-9 22-17 20-19 18-11Z"/>
<path fill="#f6f4dc" d="M588 67l-25 10-20 18 25-10-8 13 24-23 8 12 2-9 15 6-1-6Z"/>
<path d="M587 67V30" stroke="#244438" stroke-width="2.2"/><path d="M588 30c12-4 17 7 33 1l-7 9 7 8c-15 6-20-5-33-1Z" fill="#d96a38"/>
<path d="M333 194C353 163 501 150 477 141S501 129 527 122 543 101 564 95 581 77 586 70" fill="none" stroke="#fff5ce" stroke-dasharray="4 6" stroke-linecap="round" stroke-width="2.6"/>
<g fill="none" stroke="#396c5c" stroke-width="1.8" stroke-linecap="round"><path d="M442 42q6-1 10 5 1-6 8-8M477 62q5-2 9 3 1-5 7-7M422 26q4 0 7 4 1-5 6-6"/></g>
${ridge([[0,183],[160,166],[231,146],[300,157],[398,188],[470,215],[605,230],[810,170]],'#88ad96',165,.42)}
${ridge([[0,225],[334,213],[415,201],[510,181],[589,163],[659,151],[710,134],[810,104]],'#467d6a',200,.69)}
${ridge([[0,213],[85,186],[194,176],[286,194],[364,220],[450,242],[810,243]],'#356954',125,1.1)}
${ridge([[0,260],[465,249],[550,214],[636,197],[707,163],[810,146]],'#205743',140,1.22)}
<g fill="#153e34"><use href="#fir" transform="translate(751 201) scale(3.5)"/><use href="#fir" transform="translate(707 221) scale(2.8)"/><use href="#fir" transform="translate(789 214) scale(4.8)"/><use href="#fir" transform="translate(650 231) scale(1.85)"/><path d="M538 240l154-39 108-24v63Z"/></g>
<rect width="800" height="240" opacity=".13" filter="url(#paper)"/>
</g></svg>`
}
