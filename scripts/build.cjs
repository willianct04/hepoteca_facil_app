const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../public',f),'utf8');
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
.replace(/<script\s+src="domain\.js"><\/script>\s*<script\s+src="app\.js"><\/script>/,()=>'<script>window.HF_PORTABLE=true;\n'+read('domain.js')+'\n'+read('app.js')+'\n</script>');
if(/<script[^>]+src=|<link[^>]+stylesheet/.test(html)||!html.includes('window.HF_PORTABLE=true'))throw Error('Edición portátil incompleta');
const dir=path.resolve(process.argv[2]||'.tmp');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'HipotecaFacil-App-v1.4.html'),html);
console.log('Edición portátil generada en '+dir);
