'use strict';
(()=>{
const $=id=>document.getElementById(id),root=$('root'),panel=$('panel');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const date=t=>{if(!Number.isFinite(t))return '—';const [day,time]=HF.local(t).split('T');return day.split('-').reverse().join('/')+' · '+time.replace(/\.000$/,'')};
const sid='web-'+Date.now()+'-'+Math.random().toString(36).slice(2),key='hf.data.v13';
let memory,volatile=false,s,step=1,dirty=false,editing=false,draft,errors={},notice='',conflict=false,waiting=false,previous='',search='',req='',queue=Promise.resolve();
async function rpc(a,p){
 if(!window.HF_PORTABLE){
  const r=await fetch('/api/'+a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sid,p})});
  const data=await r.json();if(!r.ok)throw Error(data.error);return data;
 }
 const change=()=>{
  let raw;
  try{if(!volatile)raw=localStorage.getItem(key)}catch{volatile=true}
  let db=raw?JSON.parse(raw):memory||HF.seed();
  const data=HF.run(db,sid,a,p);memory=db;
  let next=JSON.stringify(db);
  try{if(!volatile&&raw!==next)localStorage.setItem(key,next)}catch{volatile=true}
  return structuredClone(data);
 };
 return navigator.locks?navigator.locks.request(key,change):change();
}
const btn=(a,text,cls='',value='',disabled=false)=>`<button type="button" data-a="${a}" data-v="${esc(value)}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
const option=(values,v)=>Object.entries(values).map(([id,name])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(name)}</option>`).join('');
const input=(name,v='',attrs='')=>`<input name="${name}" value="${esc(v)}" ${attrs}>`;
const hint=(msg,kind='')=>msg?`<div role="status" class="hint ${kind}">${esc(msg)}</div>`:'';
const pair=(title,v)=>`<div class="pair"><span>${title}</span><strong>${esc(v)}</strong></div>`;
const art=`<svg class="art" viewBox="0 0 400 212" role="img" aria-label="Casa entre las montañas">
<circle cx="306" cy="64" r="41" fill="#f8d27d"/><path d="M0 121 90 43l85 72 75-54 53 42 49-33 48 33v106H0" fill="#a6d7c9"/>
<path d="m0 136 64-44 79 46 46-32 76 30 81-43 54 36v83H0" fill="#68b39d"/>
<path d="M0 159q110-49 240 2t160-14v65H0" fill="#308876"/>
<path d="M0 178q143-42 400-2v36H0" fill="#a8cf80"/>
<g fill="#11564f"><path d="m46 169 19-80 17 80zm-29 12 15-60 13 60zm298-9 20-82 20 82zm35 10 15-56 16 56z"/></g>
<path d="M105 172v-64l59-55 61 54v65" fill="#fff9eb"/><path d="M225 108h76v64h-76" fill="#d4e6de"/>
<path d="m92 109 72-66h90l60 66h-94l-56-51-57 51" fill="#153e48"/>
<path d="m164 43 56 66h94l-60-66" fill="#275963"/>
<path d="M129 172v-57h33v57m14-45h28v27h-28m65-28h42v28h-42" fill="#185566"/>
<path d="M244 129h36v22h-36m-65-21h22v21h-22" fill="#ffce76"/>
<path d="M262 129v22m-72-21v21" stroke="#185566" stroke-width="3"/>
<path d="M129 172h33l63 40H102z" fill="#f8edce"/>
<path d="M7 208q51-43 109-25l-26 29H0m400-38q-128-6-212 38h212" fill="#50966c"/>
<path d="M111 31q8-3 13 4 4-7 13-5m-55-9q6-3 10 2 4-5 11-3" fill="none" stroke="#32675d" stroke-width="2"/></svg>`;
function aside(){
 const c=s.person;
 if(!c)return `<aside class="guide">${art}<section><small>ENTORNO DE PRUEBAS</small><h2>Antes de empezar</h2><p>Elige un perfil de prueba o ingresa un DNI ficticio. Usa solo datos sintéticos.</p><p>En el simulador puedes cambiar la fecha y las respuestas de los servicios.</p>${btn('sim','Configurar simulador →','link')}</section></aside>`;
 return `<aside class="card"><small>RESUMEN DE ATENCIÓN</small><h2>${esc(c.name)}</h2>
 ${pair('DNI',c.dni)+pair('Solicitud',s.request)+pair('Ingreso mensual','S/ '+c.income)+pair('Datos relevantes','Versión '+c.version)}
 ${s.product?pair('Producto',s.product)+pair('Oferta',s.offerBusy||s.offerFail?'Por verificar':s.flow):''}
 ${s.changed.length?'<h3>Cambios guardados</h3>'+s.changed.map(k=>pair(HF.labels[k],s.reference[k]+' → '+c[k])).join(''):''}
 <div class="actions">${step!==1?btn('edit','Editar titular','link'):''}${btn('leave','Cambiar DNI','link')}</div></aside>`;
}
function start(){
 let profiles=[['AM','Ana María O’Connor','01234567'],['RG','Rosa Gil','87654321'],['+','Probar alta de titular','02345678']];
 return `<h2>Buscar titular</h2><p>Consulta el DNI para verificar si el titular ya está registrado.</p>
 <form id="search"><label for="dni">DNI del titular</label><div class="row">${input('dni',search,'id="dni" inputmode="numeric" autocomplete="off" placeholder="Ingresa 8 dígitos"')}<button class="primary"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>Buscar</button></div></form>
 ${hint(errors.dni||s.clientFail,'bad')}${s.clientFail?btn('find','Reintentar búsqueda','link',s.dni):''}
 ${s.clientBusy?hint('Buscando titular…'):s.create?hint('DNI '+s.dni+' sin registro. Puedes dar de alta al titular.')+btn('create','Registrar titular','primary'):''}
 <div class="profiles"><h3>Perfiles de prueba</h3>${profiles.map(([i,name,id])=>btn('find',`<b>${i}</b><span>${name}<em>DNI ${id}</em></span><i>›</i>`,'profile',id)).join('')}</div>`;
}
function person(){
 const c=draft||s.person||{};
 return `<h2>${s.person?'Datos del titular':'Registrar titular'}</h2><p>DNI ${esc(s.dni)} · Todos los campos son obligatorios salvo el teléfono.</p>
 <form id="person" autocomplete="off"><div class="grid">${HF.fields.map(k=>`<label class="${['address','name'].includes(k)?'wide':''}">${HF.labels[k]}${k==='income'?' (S/)':k==='phone'?' (opcional)':''}${k==='job'?'<select name="job">'+option({'':'Selecciona',...Object.fromEntries(HF.jobs.map(x=>[x,x]))},c.job)+'</select>':input(k,c[k],k==='income'?'inputmode="decimal"':k==='phone'?'inputmode="tel"':'')}<em class="error">${esc(errors[k])}</em></label>`).join('')}</div>
 ${hint(conflict?notice:dirty?'Tienes cambios sin guardar. Guarda los datos para avanzar.':'',conflict?'bad':'warn')}
 <div class="actions">${conflict?btn('find','Volver a consultar','primary',s.dni):dirty||!s.person?'<button class="primary">Guardar datos</button>'+btn('discard','Cancelar'):btn('product','Ir a preevaluación →','primary')}</div></form>`;
}
function products(){
 return `<h2>Selecciona un producto</h2><p>Comprobaremos la oferta disponible para esta solicitud.</p>
 <label>Solicitud${input('request',req||s.request,'id="request" maxlength="6"')}</label><p>Usa S01, S02 u otro código con S y de 2 a 5 dígitos.</p>
 ${Object.entries(HF.products).map(([id,name])=>btn('select',`<span>${name}<em>${id}</em></span><i>›</i>`,'profile '+(s.product===id?'selected':''),id)).join('')}
 <div class="actions">${btn('edit','← Volver al titular','link')}</div>`;
}
function result(){
 const {decision:d,r,flow}=s,n=d.rule;
 const act={4:['check','Reintentar oferta'],5:['regular','Solicitar nueva evaluación regular'],6:['evaluate','Reintentar calificación'],7:['evaluate','Solicitar preevaluación'],8:['evaluate','Reevaluar'],9:['evaluate','Reevaluar']};
 return `<small>${esc(s.request)} · ${esc(s.product)}</small><h2>${HF.products[s.product]||'Solicitud'}</h2>
 ${pair('Flujo',s.offerBusy||n===4?'Sin confirmar':flow==='Regular'?flow:'Campaña '+flow)}
 ${s.until&&n!==4&&!s.offerBusy?pair('Vigencia comercial',s.time>=s.until?'Vencida':'Vigente')+pair('Fin comercial exclusivo',date(s.until)):''}
 ${r?'<h3>'+(n<7?'Último resultado registrado':'Resultado crediticio')+'</h3>'+pair('Calificación',r.yes?'Califica':'No califica')+pair('Vigencia crediticia',d.expired?'Vencida':s.time<r.start?'Emisión futura':'Vigente')+pair('Datos evaluados','v'+r.version+(d.bad?' · Invalidados':' · Actuales'))+pair('Emisión',date(r.start))+pair('Vencimiento',date(r.end))+(r.reason&&n!==10?pair('Motivo',r.reason):''):''}
 ${hint(s.passed?'Preevaluación completada. Aquí termina el piloto. La aprobación definitiva queda fuera de este flujo.':d.msg,[4,6].includes(n)?'bad':[5,8,9,10].includes(n)?'warn':'')}
 <div class="actions">${s.passed?btn('leave','Nueva atención','primary'):(act[n]?btn(...act[n],'primary'):'')+btn('next','Continuar →',n===11?'primary':'','',n!==11)}</div>
 ${btn('product','← Cambiar producto','link')}<p>Horas de Lima (UTC−5) · Regla ${n}${s.attempt?' · Intento '+s.attempt:''}</p>`;
}
function list(){
 return `<section class="card"><h2>Últimas evaluaciones por solicitud y oferta</h2><p>Al retomar se verifican los datos y la oferta actual.</p>
 ${s.recent.map(x=>btn('resume',`<span>${esc(x.name)} · ${x.dni}<em>${esc(x.request)} · ${esc(x.product)} · ${esc(x.flow)} · ${date(x.start)}</em><em>${x.yes?'Califica':'No califica'}${x.invalid?' · Invalidada':''}${x.end<=s.time?' · Vencida':''}</em></span><strong>Retomar ›</strong>`,'profile',x.id)).join('')||hint('Aún no hay evaluaciones guardadas.')}
 ${btn('leave','Nueva atención','primary')}</section>`;
}
function render(force=false){
 $('clock').textContent='◷  '+date(s.time)+' · Lima';
 $('mode').textContent=volatile?'Sin persistencia':window.HF_PORTABLE?'Modo portátil':'Servidor local';
 const signature=JSON.stringify({...s,listing:step===0?s.recent.map(x=>x.end<=s.time):null,time:null,events:null,feedback:null,errors:null,conflict:null});
 if(!force&&(signature===previous||dirty))return;
 previous=signature;
 const active=document.activeElement,field=active?.name,cursor=active?.selectionStart;
 $('title').textContent=step?'Preevaluación hipotecaria':'Solicitudes';
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.a===(step?'home':'list')));
 if(!s.person&&!s.create&&step)step=1;
 const steps=['Titular','Producto','Resultado'].map((x,i)=>btn(['edit','product','result'][i],`<b>${i+1<step?'✓':i+1}</b>${x}`,i+1<=step?'active':'','',i===0?!s.person:i===1?!s.person:!s.product)).join('<hr>');
 root.innerHTML=step?`<div class="steps">${steps}</div><div class="layout"><section class="card">${!conflict?hint(notice):''}${step===1?(s.person||s.create&&editing?person():start()):step===2?products():result()}</section>${aside()}</div>`:list();
 if(field&&!panel.open){
  const el=root.querySelector('[name="'+field+'"]');
  if(el){el.focus({preventScroll:true});if(cursor!=null&&el.setSelectionRange)el.setSelectionRange(cursor,cursor)}
 }
}
function sim(){
 const c=s.cfg;
 panel.innerHTML=`<div class="row"><h2>Simulador QA</h2>${btn('close','Cerrar')}</div>
 <p>Los cambios afectan a todas las sesiones de este entorno.</p><div id="problem" role="alert"></div>
 <form id="config"><label>Reloj de Lima${input('time',HF.local(s.time),'type="datetime-local" step="0.001" required')}</label>
 <div class="actions">${btn('add','+1 día','',1)}${btn('add','+30 días','',30)}${s.r?btn('end','Ir al vencimiento'):''}</div>
 <label><input type="checkbox" name="running" ${s.running?'checked':''}> Avanzar en tiempo real</label>
 <h3>Servicios simulados</h3><div class="grid services">
 ${Object.entries({client:'Clientes',offer:'Ofertas',motor:'Calificación'}).map(([k,name])=>`<label>${name}<select name="${k}">${option({...k==='motor'?{yes:'Califica',no:'No califica',500:'Error 500',503:'Error 503',missingReason:'Rechazo sin motivo',missingIssued:'Califica sin emisión',empty:'Cuerpo vacío'}:{ok:'Disponible',503:'Error 503',...k==='offer'?{missingId:'Sin identificador'}:{}},timeout:'Sin respuesta',invalid:'Respuesta incompleta'},c[k])}</select></label><label>Demora (ms)${input(k+'Ms',c[k+'Ms'],'type="number" min="0" max="60000" required')}</label>`).join('')}</div>
 <label><input type="checkbox" name="duplicate" ${c.duplicate?'checked':''}> Duplicar respuesta del motor</label>
 <label>Oferta<select name="flow">${option({auto:'Automática por producto',Regular:'Regular',C15:'Campaña C15',C22:'Campaña C22'},c.flow)}</select></label>
 <p>CH-BT regular · CDH con C15 · PPGH con C22</p>
 <details><summary>Fechas de oferta y calificación</summary><p>Usa fecha de calendario para el último día comercial o fecha y hora ISO con zona para un instante exacto. El cierre exacto prevalece sobre el día comercial.</p>
 ${Object.entries({C15:'Fin comercial C15',C15At:'Cierre exacto C15 (ISO con zona, opcional)',C22:'Fin comercial C22',C22At:'Cierre exacto C22 (ISO con zona, opcional)',expiry:'Fin crediticio de campaña (ISO)',issued:'Emisión (vacío usa el reloj)',regularEnd:'Fin regular adicional (opcional)'}).map(([k,v])=>'<label>'+v+input(k,c[k]??'')+'</label>').join('')}</details>
 <div class="actions"><button class="primary">Aplicar cambios</button>${btn('log','Ver bitácora')}</div>${btn('reset','Restablecer entorno y borrar pruebas','link error')}</form>`;
 if(!panel.open)panel.showModal();
}
function log(){
 panel.innerHTML=`<div class="row"><h2>Bitácora de servicios</h2>${btn('close','Cerrar')}</div>${btn('sim','← Simulador','link')}${s.events.map(e=>`<details><summary>${esc(e.kind)} · ${esc(e.info)}</summary><p>${esc(e.at)}</p><pre>${esc(JSON.stringify(e.detail||{},null,2))}</pre></details>`).join('')||hint('Sin eventos.') }`;
}
function clear(){errors={};notice='';conflict=dirty=editing=false;draft=null;req=''}
function discard(){return !dirty||confirm('¿Descartar los cambios sin guardar? Pulsa Cancelar para seguir editando.')}
function send(a,p={}){
 if(waiting&&a==='sync')return;
 waiting=true;
 queue=queue.then(async()=>{
  const state=await rpc(a,p);s=state;
  $('alert').textContent='';
  if(a==='sync'&&step===1&&s.clientBusy&&!search)search=s.dni;
  if(a==='save'){
   errors=s.errors;notice=s.feedback;conflict=s.conflict;
   if(!conflict&&!Object.keys(errors).length&&s.person){clear();notice=s.feedback}
  }
  if(a==='log'){log();return}
  if(a==='config'||a==='reset')panel.close();
  if(a==='find'||a==='leave'||a==='reset'){clear();step=1;search=a==='find'?(s.dni||p.dni):'';errors=s.errors}
  if(a==='select'||a==='resume'){clear();step=3;window.scrollTo(0,0)}
  if(a==='list'){clear();step=0}
  if(a==='sync'&&dirty&&(!s.dni||s.dni!==draft?.dni)){clear();step=1}
  render(a!=='sync');
 }).catch(e=>{const el=panel.open&&$('problem')||$('alert');el.textContent='No se pudo completar la acción. '+e.message}).finally(()=>{waiting=false});
}
document.addEventListener('input',e=>{
 const f=e.target.form;
 if(e.target.name==='dni')search=e.target.value;
 if(e.target.name==='request')req=e.target.value;
 if(f?.id!=='person')return;
 const first=!dirty;dirty=true;
 draft={...draft||s.person||{dni:s.dni},...Object.fromEntries(new FormData(f))};
 delete errors[e.target.name];notice=conflict?notice:'';
 if(first)render(true);else e.target.closest('label').querySelector('em').textContent='';
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,p=Object.fromEntries(new FormData(f));
 if(f.id==='search'){root.innerHTML=hint('Consultando…');send('find',p)}
 if(f.id==='person')send('save',{...p,dni:s.dni,rev:draft?.rev??s.person?.rev});
 if(f.id==='config')send('config',{...p,time:HF.iso(Date.parse(p.time+'-05:00')),duplicate:!!p.duplicate,running:!!p.running});
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');if(!b||!s||b.disabled)return;
 const {a,v}=b.dataset;
 if(a==='sim')return sim();
 if(a==='close')return panel.close();
 if(a==='log')return send('log');
 if(a==='add'||a==='end'){
  const el=$('config').elements.time;
  if(a==='add'&&!el.value){el.reportValidity();return}
  el.value=HF.local(a==='end'?s.r.end:Date.parse(el.value+'-05:00')+Number(v)*86400000);return;
 }
 if(a==='reset'&&!confirm('¿Eliminar todos los registros de prueba y restaurar el entorno inicial?'))return;
 if(!discard())return;
 if(a==='select'){
  const request=$('request').value.trim().toUpperCase();
  if(!/^S\d{2,5}$/.test(request)){$('alert').textContent='Usa un código como S01.';return}
  return send(a,{product:v,request});
 }
 clear();$('alert').textContent='';
 if(a==='create'){editing=true;search=s.dni;window.scrollTo(0,0)}
 else if(['edit','discard','home'].includes(a)){step=1;search=s.dni;window.scrollTo(0,0)}
 else if(a==='product'){step=2;req=s.request;window.scrollTo(0,0)}
 else if(a==='result'){step=3;return send('check')}
 else if(a==='find'){root.innerHTML=hint('Consultando…');return send(a,{dni:v})}
 else return send(a,a==='resume'?{id:v}:{});
 render(true);
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)send('sync')});
window.addEventListener('pageshow',e=>{if(e.persisted)send('sync')});
window.addEventListener('focus',()=>send('sync'));
async function poll(){
 send('sync');await queue;
 setTimeout(poll,s?.clientBusy||s?.motorBusy||s?.offerBusy?110:1000);
}
poll();
})();
