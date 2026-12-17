// Modelo compartido por el servidor local y la edición portátil.
'use strict';
const HF = (() => {
  const DAY = 86400000, LIMIT = 10000;
  const products = {'CH-BT':'Crédito hipotecario tradicional',CDH:'Compra de deuda hipotecaria',PPGH:'Préstamo personal con garantía hipotecaria'};
  const jobs = ['Dependiente','Independiente','Pensionista','Sin empleo'];
  const labels = {name:'Nombres y apellidos',phone:'Teléfono',address:'Domicilio',job:'Situación laboral',income:'Ingreso mensual'};
  const fields = Object.keys(labels), important = ['income','job','address'];
  const clean = v => String(v??'').normalize('NFC').trim().replace(/ +/g,' ');
  const control = v => /\p{Cc}/u.test(v);
  const dniOK = v => !control(v) && /^[0-9]{8}$/.test(String(v).trim());
  const normalize = (k,v) => k==='income' ? Number(String(v).replace(',','.')).toFixed(2) : clean(v).toLocaleLowerCase('es');
  const diff = (a,b) => a&&b ? fields.filter(k=>normalize(k,a[k])!==normalize(k,b[k])) : [];
  function validate(input) {
    let data={},errors={};
    for(const k of fields) {
      const v=clean(input[k]);
      data[k]=v;
      if(control(input[k])) errors[k]='Quita los saltos de línea o caracteres de control.';
      else if(!v && k!=='phone') errors[k]='Completa este campo.';
      else if(k==='name' && (!/^[\p{L}\p{M} ’'\-]+$/u.test(v)||!/\p{L}/u.test(v))) errors[k]='Usa letras, espacios, guiones o apóstrofos.';
      else if(k==='phone' && v && !/^\d{9}$/.test(v)) errors[k]='Ingresa 9 dígitos sin espacios o deja el campo vacío.';
      else if(k==='address' && !/[\p{L}\p{N}]/u.test(v)) errors[k]='Incluye al menos una letra o número.';
      else if(k==='job' && !jobs.includes(v)) errors[k]='Selecciona una situación de la lista.';
      else if(k==='income') {
        if(!/^\d{1,8}([.,]\d{1,2})?$/.test(v)) errors[k]='De 0 a 99999999,99 sin miles y con máximo dos decimales.';
        else data[k]=normalize(k,v).replace('.',',');
      }
    }
    return {data,errors};
  }
  function dayOK(v) {
    if(!/^\d{4}-\d\d-\d\d$/.test(v))return false;
    let t=Date.parse(v+'T00:00:00Z');
    return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v;
  }
  function instant(v){
    if(typeof v!=='string'||!dayOK(v.slice(0,10))||!/T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,3})?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(v))return NaN;
    return Date.parse(v);
  }
  const cutoff = v=>dayOK(v)?Date.parse(v+'T00:00:00-05:00')+DAY:instant(v);
  const commercialEnd=(cfg,flow)=>cfg[flow+'At']?instant(cfg[flow+'At']):cutoff(cfg[flow]);
  const iso = t=>new Date(t).toISOString();
  const local = t=>new Date(t-18000000).toISOString().slice(0,-1);
  const defaults = () => ({
    client:'ok',offer:'ok',motor:'yes',clientMs:250,offerMs:250,motorMs:750,
    flow:'auto',C15At:'',C22At:'',C15:'2026-12-15',C22:'2026-12-22',expiry:'2026-12-20T16:00:00-05:00',
    issued:'',regularEnd:'',duplicate:false
  });
  function seed(t=Date.now()){
    let a={dni:'01234567',name:'Ana María O’Connor',income:'5000,00',job:jobs[0],address:'Av. Prueba 101',phone:'900000001',version:1,rev:1};
    let b={...a,dni:'87654321',name:'Rosa Gil',income:'4200,00',job:jobs[1],address:'Calle Prueba 102',phone:'900000002'};
    let d={people:{[a.dni]:a,[b.dni]:b},sessions:{},active:{},results:{},errors:{},history:[],events:[],ticket:0,
      cfg:defaults(),clock:instant('2026-12-10T10:00:00-05:00'),base:t,running:false};
    return d;
  }
  function clientSession(){return {dni:'',found:false,create:false,product:'',flow:'',request:'S01',verified:false,offerFail:'',clientFail:'',passed:false}}
  const now=(d,t)=>d.clock+(d.running?t-d.base:0);
  const key=s=>[s.dni,s.request,s.product,s.flow].join('/');
  const inPromo=s=>s.flow==='C15'||s.flow==='C22';
  const offerFor=(s,c)=>s.manual?'Regular':c.flow==='auto'?({'CH-BT':'Regular',CDH:'C15',PPGH:'C22'}[s.product]):c.flow;
  function log(d,t,kind,info,detail){
    d.events.unshift({at:local(now(d,t)),kind,info,detail});d.events.length=Math.min(120,d.events.length);
  }
  function checkOffer(d,s,t){
    if(!s.verified||s.offerFail)return false;
    return !inPromo(s)||now(d,t)<commercialEnd(d.cfg,s.flow);
  }
  function outcome(d,s,t){
    const c=d.people[s.dni],k=key(s),r=d.results[k],at=now(d,t);
    const expired=!!r&&at>=r.end,bad=!!r&&c?.version!==r.version;
    let rule,msg;
    if(s.clientTask) [rule,msg]=[3,'Buscando titular…'];
    else if(!s.found||!c) [rule,msg]=[1,s.clientFail||'Identifica al titular.'];
    else if(!s.product) [rule,msg]=[2,'Selecciona un producto.'];
    else if(s.offerTask) [rule,msg]=[3,'Verificando la oferta…'];
    else if(s.offerFail||!s.verified) [rule,msg]=[4,s.offerFail||'Verifica la oferta para continuar.'];
    else if(!checkOffer(d,s,t)) [rule,msg]=[5,'La campaña venció. Puedes solicitar una evaluación regular sin trasladar las condiciones anteriores.'];
    else if(d.active[k]) [rule,msg]=[3,'Consultando al motor de calificación…'];
    else if(d.errors[k]) [rule,msg]=[6,d.errors[k]];
    else if(!r) [rule,msg]=[7,'Este producto y oferta aún no tienen una evaluación.'];
    else if(bad) [rule,msg]=[8,'Los datos relevantes cambiaron. '+(expired?'La evaluación también venció. ':'')+'Solicita una nueva evaluación.'];
    else if(expired) [rule,msg]=[9,'El plazo de la preevaluación terminó. Solicita una nueva evaluación.'];
    else if(at<r.start) [rule,msg]=[6,'La emisión es posterior a la hora del servicio. Revisa el reloj y reintenta.'];
    else if(!r.yes) [rule,msg]=[10,r.reason];
    else [rule,msg]=[11,'La calificación y las vigencias permiten continuar.'];
    return {rule,msg,expired,bad};
  }
  function drop(d,k,t,why){
    const a=d.active[k];if(!a)return;
    delete d.active[k];
    log(d,t,'Descartado',a.id+' · '+why,{key:k});
  }
  function detach(d,s,t){
    const k=key(s);
    if(d.active[k]?.owner===s.sid)drop(d,k,t,'Cambio de contexto');
    delete s.offerTask;s.passed=false;
  }
  function attempt(d,kind,t,s){
    const cfg=d.cfg, delay=cfg[kind]==='timeout'?LIMIT:cfg[kind+'Ms'];
    const job={id:'A'+(++d.ticket),mode:cfg[kind],due:t+Math.min(delay,LIMIT),timeout:delay>=LIMIT,owner:s.sid,at:now(d,t)};
    const detail={dni:s.dni,solicitud:s.request,producto:s.product,flujo:s.flow,demora:delay};
    if(kind==='motor')Object.assign(detail,{datos:{...d.people[s.dni]},oferta:s.flow});
    log(d,t,{client:'Clientes',offer:'Ofertas',motor:'Calificación'}[kind],job.id+' · '+s.dni,detail);
    return job;
  }
  function verify(d,s,t,then=''){
    if(!s.found||!s.product||s.offerTask)return;
    s.passed=false;s.offerTask={...attempt(d,'offer',t,s),then,flow:offerFor(s,d.cfg)};
  }
  function issue(d,s,t,force=false){
    const k=key(s),c=d.people[s.dni];
    if(!c||d.active[k]||!checkOffer(d,s,t))return;
    const r=outcome(d,s,t);
    if(!force&&![6,7,8,9].includes(r.rule))return;
    if(force)delete d.results[k];
    delete d.errors[k];s.passed=false;
    d.active[k]={...attempt(d,'motor',t,s),data:{...c},cfg:{...d.cfg},key:k};
  }
  function finishOffer(d,s,t){
    let j=s.offerTask;delete s.offerTask;
    const payload={id:j.flow,fin:d.cfg[j.flow],instante:d.cfg[j.flow+'At']};
    if(j.mode==='missingId')delete payload.id;
    const k=key(s),flow=payload.id;
    s.verified=false;
    if(j.timeout||!flow||j.mode!=='ok'||(flow!=='Regular'&&!Number.isFinite(commercialEnd(d.cfg,flow)))){
      drop(d,k,t,'Oferta sin confirmar');
      s.offerFail='No se pudo verificar la oferta. '+(j.timeout?'Se agotaron los 10 segundos.':j.mode==='503'?'Servicio no disponible (503).':'Respuesta incompleta o fecha inválida.');
      log(d,t,'Error de oferta',j.id+' · '+s.offerFail,{payload});return;
    }
    if(flow!==s.flow)drop(d,k,t,'Otra oferta');
    s.flow=flow;s.checked=now(d,t);s.verified=true;s.offerFail='';
    log(d,t,'Oferta confirmada',j.id+' · '+flow,payload);
    if(!checkOffer(d,s,t))drop(d,key(s),t,'Campaña vencida');
    else if(s.newRegular&&flow==='Regular'){s.newRegular=false;issue(d,s,t,true)}
    else if(j.then==='next'&&j.context===key(s)&&outcome(d,s,t).rule===11)s.passed=true;
    else if(j.then==='evaluate'&&j.context===key(s))issue(d,s,t);
    else if(j.then==='manual'&&flow==='Regular')issue(d,s,t,true);
  }
  function motorResponse(job,time){
    const {mode,cfg}=job;
    if(job.timeout)return {status:null,body:null};
    if(mode==='500'||mode==='503')return {status:Number(mode),body:null};
    if(mode==='empty')return {status:200,body:null};
    const body={issued:cfg.issued||iso(time)};
    if(mode==='no'||mode==='missingReason'){
      body.yes=false;
      if(mode==='no')body.reason='M01 · Ingreso insuficiente según el motor simulado.';
    }else if(mode==='yes'||mode==='missingIssued'){
      body.yes=true;
      if(mode==='missingIssued')delete body.issued;
    }
    return {status:200,body};
  }
  function finishMotor(d,k,j,t){
    const s=d.sessions[j.owner],c=d.people[j.data.dni],n=now(d,t);
    if(d.active[k]?.id!==j.id||!s||key(s)!==k||c?.version!==j.data.version||!checkOffer(d,s,t)){
      if(d.active[k]?.id===j.id)drop(d,k,t,'Intento obsoleto');
      return;
    }
    delete d.active[k];
    const cfg=j.cfg;
    const response=motorResponse(j,n),body=response.body;
    const start=instant(body?.issued);
    let end=inPromo(s)?instant(cfg.expiry):start+30*DAY;
    let error='';
    if(j.timeout)error='El motor no respondió en 10 segundos.';
    else if(response.status!==200)error='El motor no está disponible ('+response.status+').';
    else if(typeof body?.yes!=='boolean'||(!body.yes&&!body.reason?.trim()))error='El motor envió una respuesta incompleta o desconocida.';
    else if(!Number.isFinite(start)||start>n||!Number.isFinite(end)||end<=start||
      (!inPromo(s)&&cfg.regularEnd&&instant(cfg.regularEnd)!==end))error='El motor devolvió fechas ausentes o incoherentes.';
    if(error){d.errors[k]=error;log(d,t,'Fallo técnico',j.id+' · '+error,response)}
    else{
      const r={manual:!!s.manual,id:j.id,key:k,dni:s.dni,request:s.request,product:s.product,flow:s.flow,version:c.version,data:j.data,
        yes:body.yes,reason:body.reason||'',start,end};
      d.results[k]=r;delete d.errors[k];d.history.unshift(r);
      log(d,t,'Respuesta',j.id+' · '+(r.yes?'Califica':'No califica'),{key:k,version:c.version,emision:iso(start),fin:iso(end)});
    }
    if(cfg.duplicate){
      finishMotor(d,k,j,t);
      log(d,t,'Descartado',j.id+' · Respuesta duplicada del simulador');
    }
  }
  // Los plazos se comparan con el tiempo de llegada programado, no con el intervalo de refresco.
  function settle(d,t){
    const pending=[];
    for(let s of Object.values(d.sessions)){
      for(const type of ['clientTask','offerTask'])if(s[type]&&s[type].due<=t)pending.push({s,type,j:s[type]});
    }
    for(const j of Object.values(d.active))if(j.due<=t)pending.push({type:'motor',j});
    pending.sort((a,b)=>a.j.due-b.j.due);
    for(let {s,type,j} of pending){
      if(type==='motor'){finishMotor(d,j.key,j,j.due);continue}
      if(s[type]!==j)continue;
      if(type==='offerTask'){finishOffer(d,s,j.due);continue}
      delete s.clientTask;
      if(j.timeout||j.mode!=='ok')s.clientFail=j.timeout?'No hubo respuesta en 10 segundos.':'Servicio de clientes no disponible (503).';
      else {s.found=!!d.people[s.dni];s.create=!s.found}
      log(d,j.due,'Búsqueda',j.id+' · '+(s.clientFail||(s.create?'Sin registro':'Titular encontrado')));
    }
    // Una oferta resuelta puede haber iniciado otro servicio ya vencido en este ciclo.
    for(const job of Object.values(d.active)){
      if(job.due<=t)finishMotor(d,job.key,job,job.due);
    }
    for(const s of Object.values(d.sessions)){
      if(s.verified&&inPromo(s)&&Number.isFinite(commercialEnd(d.cfg,s.flow))&&!checkOffer(d,s,t))drop(d,key(s),t,'Campaña vencida');
      if(s.passed&&outcome(d,s,t).rule!==11)s.passed=false;
    }
  }

  function run(d,sid,action,p={},t=Date.now()){
    if(Object.hasOwn(Object.prototype,sid)||!/^[A-Za-z0-9-]{8,80}$/.test(sid))throw Error('Sesión inválida');
    if(action==='reset'){Object.assign(d,seed(t))}
    settle(d,t);
    const s=d.sessions[sid]??={...clientSession(),sid};
    let feedback='',errors={},conflict=false;
    const reset=()=>{detach(d,s,t);delete s.clientTask;Object.assign(s,clientSession(),{manual:false,newRegular:false})};
    switch(action){
      case 'reset':case 'sync':case 'log':case 'list':break;
      case 'leave':reset();break;
      case 'find':
        if(s.clientTask&&s.dni===clean(p.dni))break;
        reset();
        if(!dniOK(p.dni)){errors.dni='Ingresa un DNI de 8 dígitos.';break}
        s.dni=clean(p.dni);s.clientTask=attempt(d,'client',t,s);break;
      case 'save':{
        const old=d.people[s.dni],v=validate(p);
        errors=v.errors;
        if(Object.keys(errors).length)break;
        if((!s.create&&!s.found)||p.dni!==s.dni||s.clientFail){feedback='Consulta el DNI antes de guardar.';break}
        if((s.create&&old)||(s.found&&(!old||p.rev!==old.rev))){
          conflict=true;feedback='Ya existe un registro o cambió en otra sesión. Vuelve a consultar el DNI.';break;
        }
        const changes=diff(old,v.data),relevant=changes.some(k=>important.includes(k));
        const c={...v.data,dni:s.dni,rev:(old?.rev||0)+1,version:old?old.version+Number(relevant):1};
        d.people[s.dni]=c;s.found=true;s.create=false;s.passed=false;
        if(relevant){
          for(const k in d.active)if(k.startsWith(c.dni+'/'))drop(d,k,t,'Cambio relevante');
          for(const k in d.errors)if(k.startsWith(c.dni+'/'))delete d.errors[k];
          for(const view of Object.values(d.sessions))if(view.dni===c.dni){
            view.passed=false;
            if(view.offerTask)view.offerTask.then='';
          }
        }
        feedback=!old?'Titular registrado.':relevant?'Datos actualizados. Las evaluaciones anteriores quedaron invalidadas.':'Datos guardados. Se conserva la vigencia original.';
        log(d,t,'Guardado',c.dni+' · versión '+c.version,{campos:changes,rev:c.rev});
        if(s.product&&!s.offerTask&&!s.offerFail)verify(d,s,t);
        break;
      }
      case 'select':{
        if(!s.found||!Object.hasOwn(products,p.product)||!/^S\d{2,5}$/.test(p.request))throw Error('Primero identifica al titular y la solicitud.');
        if(p.request!==s.request||p.product!==s.product){
          detach(d,s,t);s.manual=false;s.newRegular=false;s.flow='';s.verified=false;s.offerFail='';
        }
        s.product=p.product;s.request=p.request;verify(d,s,t);break;
      }
      case 'resume':{
        const r=d.history.find(x=>x.id===p.id);
        if(!r)throw Error('No se encontró la evaluación.');
        reset();Object.assign(s,{dni:r.dni,found:true,request:r.request,product:r.product,flow:r.flow,manual:r.flow==='Regular'&&!!r.manual});
        verify(d,s,t);break;
      }
      case 'check':case 'next':case 'evaluate':{
        const {rule}=outcome(d,s,t);
        if(action==='next'&&rule!==11)break;
        if(action==='evaluate'&&![6,7,8,9].includes(rule))break;
        if(s.product&&!s.offerTask){
          verify(d,s,t,action);if(s.offerTask)s.offerTask.context=key(s);
        }
        break;
      }
      case 'regular':
        if(outcome(d,s,t).rule!==5)break;
        detach(d,s,t);s.manual=true;s.flow='Regular';s.verified=false;s.newRegular=true;
        verify(d,s,t,'manual');break;
      case 'config':{
        const cfg={...d.cfg};
        for(const [k,val] of Object.entries(defaults())){
          if(!Object.hasOwn(p,k))continue;
          if(typeof val==='number'){
            if(!Number.isInteger(+p[k])||+p[k]<0||+p[k]>60000)throw Error('Demora entre 0 y 60000 ms.');
            cfg[k]=+p[k];
          } else if(typeof val==='boolean')cfg[k]=!!p[k];
          else cfg[k]=String(p[k]).slice(0,80).trim();
        }
        if(!['C15','C22','Regular','auto'].includes(cfg.flow))throw Error('Oferta inválida');
        const nextClock=p.time?instant(p.time):now(d,t);
        if(!Number.isFinite(nextClock))throw Error('Revisa la fecha del reloj de Lima.');
        const flowChange=cfg.flow!==d.cfg.flow;
        const verifyAll=flowChange||['C15','C22','C15At','C22At','offer','offerMs'].some(k=>cfg[k]!==d.cfg[k]);
        d.cfg=cfg;d.clock=nextClock;d.base=t;d.running=!!p.running;
        for(let view of Object.values(d.sessions)){
          view.passed=false;
          if(!view.product)continue;
          if(flowChange){view.offerFail='';detach(d,view,t);view.manual=false;view.newRegular=false;view.flow='';view.verified=false;}
          if(verifyAll&&!view.offerFail){delete view.offerTask;verify(d,view,t)}
        }
        log(d,t,'Simulación','Configuración actualizada');break;
      }
      default:throw Error('Operación desconocida');
    }
    settle(d,t);
    const k=key(s),c=s.found?d.people[s.dni]:null,r=d.results[k]||null;
    const ref=r||d.history.find(x=>x.dni===s.dni&&(!s.product||x.product===s.product&&x.request===s.request));
    const result={dni:s.dni,person:c,create:s.create,clientFail:s.clientFail,product:s.product,flow:s.flow,
      request:s.request,offerFail:s.offerFail,verified:s.verified,passed:s.passed,decision:outcome(d,s,t),r,
      changed:diff(c,ref?.data),reference:ref?.data,checked:s.checked,until:inPromo(s)?commercialEnd(d.cfg,s.flow):null,
      clientBusy:!!s.clientTask,offerBusy:!!s.offerTask,motorBusy:!!d.active[k],attempt:d.active[k]?.id,
      errors,feedback,conflict,time:now(d,t),running:d.running,cfg:d.cfg,
      recent:d.history.filter(x=>d.results[x.key]?.id===x.id).map(({data,...x})=>({...x,name:d.people[x.dni].name,invalid:d.people[x.dni].version!==x.version})),
      events:action==='log'?d.events:undefined};
    return result;
  }
  return {products,jobs,labels,important,fields,dniOK,validate,diff,instant,cutoff,defaults,seed,run,local,iso,outcome,settle,finishMotor};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=HF;
