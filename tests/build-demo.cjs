const fs=require('node:fs'),crypto=require('node:crypto')
const read=f=>fs.readFileSync('docs/'+f,'utf8')
const hash=text=>"'sha256-"+crypto.createHash('sha256').update(text).digest('base64')+"'"
const css=read('font.css')+'\n'+read('style.css')
const js=read('demo.js')
// A cached script must never be paired with a new version of the form.
for (const page of ['index.html','find-alumni.html','informational-interview.html']) {
  const current=read(page)
  const next=current.replace(/(href|src)="(font\.css|style\.css|demo\.js)(?:\?v=[a-f0-9]+)?"/g,(_,attr,file)=>{
    const version=crypto.createHash('sha256').update(read(file)).digest('hex').slice(0,12)
    return attr+'="'+file+'?v='+version+'"'
  })
  if(current!==next)fs.writeFileSync('docs/'+page,next)
}
const html=read('index.html').replace(/<link rel="stylesheet" href="font.css\?v=[a-f0-9]+">[^]*?<script src="demo.js\?v=[a-f0-9]+" defer><\/script>/,()=>'<style>'+css+'</style>')
.replace('</body>',()=>'<script>'+js+'</script>\n</body>')
.replace("style-src 'self'; script-src 'self';","style-src "+hash(css)+"; script-src "+hash(js)+";")
.replace('<a href="OFL.txt">','<a href="https://github.com/gsongg1/footsteps/blob/main/docs/OFL.txt">')
.replace('</html>',()=>'</html>\n<!--\n'+read('OFL.txt').replaceAll('--','—')+'\n-->\n')
fs.writeFileSync('docs/Footsteps.html',html)
