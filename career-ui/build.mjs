import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {landscape} from './landscape.mjs'

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const hash=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'"
export function build(){
  const css=read('../docs/font.css')+'\n'+read('style.css')
  const js="'use strict';\n"+['../skills/footsteps/scripts/career.mjs','model.mjs','app.js']
    .map(f=>read(f).replace(/^export function /gm,'function ')).join('\n')
  return read('page.html').replace('STYLE_HASH',hash(css)).replace('SCRIPT_HASH',hash(js))
    .replace('/*STYLE*/',()=>css).replace('/*APP*/',()=>js)
    .replace('<!--ART-->',()=>landscape())+'\n<!--\n'+read('../docs/OFL.txt').replaceAll('--','—')+'\n-->\n'
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2])throw Error('Supply an output HTML path')
  writeFileSync(process.argv[2],build())
}
