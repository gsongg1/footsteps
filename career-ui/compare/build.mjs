import {build} from '../build.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

const hash=text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'"
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')

// Keep this study separate from the product. Reuse its data, controls and policy.
export function comparisonFile(){
  let file=build().replace('<title>Footsteps · Career paths','<title>Footsteps · Four ways to explore profiles')
    .replace('<body>','<body><aside id="switcher" aria-label="Profile designs"></aside><div id="board" hidden></div>')
  for(const [tag,name] of [['style','study.css'],['script','study.js']]){
    const before=file.split('<'+tag+'>')[1].split('</'+tag+'>')[0]
    const after=[before,tag==='style'?read('font.css'):'',read(name)].join('\n')
    file=file.replace(hash(before),hash(after)).replace(before,()=>after)
  }
  return file+'\n<!--\n'+read('OFL.txt').replaceAll('--','—')+'\n-->\n'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2])throw Error('Choose a destination HTML file')
  writeFileSync(process.argv[2],comparisonFile())
}
