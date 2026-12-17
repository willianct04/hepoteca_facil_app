'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),HF=require('../public/domain.js'),create=require('../server.cjs');
const dni='01234567',usr='asesor01',other='asesor02';
function pilot(options={}){
 const db=HF.seed(0);
 Object.assign(db.cfg,{clientMs:0,offerMs:0,motorMs:0},options);
 function run(a='sync',p={},t=0,user=usr){return HF.run(db,user,a,p,t)}
 run.db=db;run('find',{dni});
 run.choose=(product='CH-BT')=>run('select',{product,request:'S01'});
 return run;
}
test('Validación de datos y equivalencia',()=>{
 const a=HF.seed().people[dni];
 assert(HF.dniOK(' '+dni+' '));assert(!HF.dniOK('0123456a'));
 assert.deepEqual(HF.diff(a,{...a,income:'5000.0',name:' ana  maría o’connor '}),[]);
 for(const income of ['-1','0.333','1e2','100000000',''])assert(HF.validate({...a,income}).errors.income);
 assert.deepEqual(HF.validate({...a,phone:null,income:'0'}).errors,{});
});
test('Alta simultánea y bloqueo de duplicados',()=>{
 const r=pilot(),id='11111111',c={...r().person,dni:id};
 for(const user of [usr,other])assert(r('find',{dni:id},0,user).create);
 assert.equal(r('save',c).person.dni,id);
 assert(r('save',c,0,other).conflict);
});
test('El error de clientes no permite alta',()=>{
 const r=pilot({client:'503'});assert(r().clientFail);assert(!r().create);
 assert(!r('save',HF.seed().people[dni]).person);
});
test('720 horas exactas y vigencia exclusiva',()=>{
 const r=pilot();r.choose();const x=r('evaluate').r;
 assert.equal(x.end-x.start,720*3600000);
 assert.equal(r('config',{time:HF.iso(x.end-1)}).decision.rule,11);
 assert(r('next').passed);
 assert.equal(r('config',{time:HF.iso(x.end)}).decision.rule,9);
 assert(!r('next').passed);
});
test('Cambio no relevante y reversión de cambio relevante',()=>{
 const r=pilot();r.choose();let x=r('evaluate');
 x=r('save',{...x.person,phone:'',name:'Ana'});assert.equal(x.decision.rule,11);
 x=r('save',{...x.person,address:'A 2',income:'3000'});assert.equal(x.person.version,2);
 x=r('save',{...x.person,address:x.r.data.address,income:'5000'});assert.equal(x.decision.rule,8);
 assert(!r('next').passed);
});
test('Una campaña vencida exige evaluación regular explícita',()=>{
 const r=pilot();r.choose('CDH');const x=r('evaluate');
 assert.equal(x.until,HF.instant('2026-12-16T00:00:00-05:00'));
 assert.equal(r('config',{time:HF.iso(x.until)}).decision.rule,5);
 assert.equal(r().flow,'C15');assert(!r('next').passed);
 const y=r('regular');assert.equal(y.flow,'Regular');assert.notEqual(y.r.id,x.r.id);
});
test('Vencimiento crediticio anterior al comercial',()=>{
 const r=pilot();r.choose('PPGH');const x=r('evaluate');
 assert.equal(r('config',{time:HF.iso(x.r.end)}).decision.rule,9);
});
test('Oferta no verificable exige reintento manual',()=>{
 const r=pilot();r.choose('CDH');r('evaluate');
 assert.equal(r('config',{offer:'503'}).decision.rule,4);
 assert.equal(r('config',{offer:'ok'}).decision.rule,4);
 assert.equal(r('check').decision.rule,11);
 assert.equal(r('config',{flow:'C22'}).decision.rule,7);
});
test('Rechazo vigente, sin segundo intento',()=>{
 const r=pilot({motor:'no',duplicate:true});r.choose();const x=r('evaluate');
 assert.equal(x.decision.rule,10);assert.equal(r('evaluate').r.id,x.r.id);
 assert.equal(r.db.history.length,1);assert(!r('next').passed);
});
test('Motor a 9999 ms frente a 10000 ms y reintento',()=>{
 for(const motorMs of [9999,10000]){
 const r=pilot({motorMs});r.choose();const x=r('evaluate');
 assert.equal(x.attempt,r('evaluate').attempt);
 assert.equal(r('sync',{},10000).decision.rule,motorMs===9999?11:6);
 r('config',{motorMs:0},10001);assert.equal(r('evaluate',{},10002).decision.rule,11);
 }
});
test('Descartar una respuesta tardía tras edición en otra sesión',()=>{
 const r=pilot({motorMs:1000});r.choose();r('evaluate');const old=Object.values(r.db.active)[0];
 const c=r('find',{dni},10,other).person;
 r('save',{...c,income:'4000'},20,other);
 r('config',{motorMs:0},30);const current=r('evaluate',{},40).r;
 HF.finishMotor(r.db,old.key,old,1000);
 assert.equal(r('sync',{},1001).r.id,current.id);assert.equal(current.data.income,'4000,00');
});
test('Teléfono conserva el intento activo',()=>{
 const r=pilot({motorMs:600});r.choose();const x=r('evaluate');
 r('save',{...x.person,phone:''},1);assert.equal(r('sync',{},600).r.id,x.attempt);
});
test('Fechas incoherentes y campaña sin fin crediticio',()=>{
 for(const [product,cfg] of [['CDH',{expiry:''}],['CH-BT',{issued:'2026-12-01T10:00:00'}],['CH-BT',{regularEnd:'2026-12-11T00:00:00Z'}]]){
 const r=pilot(cfg);r.choose(product);assert.equal(r('evaluate').decision.rule,6);
 }
});
test('Servidor HTTP local en memoria y rutas privadas',async()=>{
 const server=create();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(url+'/.tmp/pilot.json')).status,404);
 const call=async(a,p)=>await (await fetch(url+'/api/'+a,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sid:usr,p})})).json();
 await call('config',{clientMs:0,offerMs:0,motorMs:0});assert.equal((await call('find',{dni})).person.dni,dni);
 await call('select',{product:'CH-BT',request:'S01'});await call('evaluate');assert((await call('next')).passed);
 }finally{server.close()}
});
