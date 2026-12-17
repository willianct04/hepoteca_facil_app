const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const rows=JSON.parse(read('docs/trazabilidad.json'));
assert.equal(rows.length,5);
rows.forEach(({requisito,historia,criterios},index)=>{
 const id=String(index+1).padStart(2,'0');
 assert.equal(requisito,'RF-'+id);
 assert.equal(historia,'HU-'+id);
 assert.equal(criterios.length,[16,16,15,17,18][index]);
 criterios.forEach((ca,i)=>assert.equal(ca,'CA-'+id+'.'+String(i+1).padStart(2,'0')));
 console.log(requisito+' → '+historia+' · '+criterios.length+' criterios');
});
require('./build.cjs');
const html=read('.tmp/HipotecaFacil-App-v1.4.html');
assert(!html.includes('script src=')&&!html.includes('stylesheet'));
new vm.Script(html.split('<script>')[1].split('</script>')[0]);
console.log('Sintaxis de la edición portátil correcta.');
