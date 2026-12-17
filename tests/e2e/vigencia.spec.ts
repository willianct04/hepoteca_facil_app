import {test,expect} from '../fixtures/piloto';
import {ciclo} from '../fixtures/ciclo';
import {ResultadoPage} from '../pages/resultado.page';
ciclo('TC-091 Suspensión nativa al vencer la evaluación',async({api,nativa:page},info)=>{
  const resultado=new ResultadoPage(page);
  await api.preparar();
  await api.config({time:'2026-12-31T15:59:59-05:00'});
  await page.goto(api.url);
  await resultado.solicitudes();
  await expect(resultado.continuar).toBeEnabled();
  await expect(resultado.reloj).toContainText('15:59:59');

  const decisiones:Promise<any>[]=[];
  page.on('response',r=>{
    if(r.url().includes('/api/')) decisiones.push(r.json().then(s=>({time:s.time,rule:s.decision.rule,passed:s.passed})));
  });

  await page.evaluate(()=>{
    const eventos:string[]=[];
    (window as any).eventosQA=eventos;
    for(const tipo of ['freeze','resume','visibilitychange'])
      document.addEventListener(tipo,()=>eventos.push(tipo+':'+document.visibilityState));

  });
  await info.attach('antes',{body:await page.screenshot(),contentType:'image/png'});
  const cdp=await page.context().newCDPSession(page);
  const cambiar=(state:'frozen'|'active')=>cdp.send('Page.setWebLifecycleState',{state});
  await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
  const otra=await page.context().newPage();
  await otra.bringToFront();
  await expect.poll(()=>page.evaluate(()=>document.visibilityState)).toBe('hidden');
  await cambiar('frozen');
  const inicio=Date.now();
  try {
    // La pausa de dos segundos forma parte de la condición de prueba.
    await new Promise(resolve=>setTimeout(resolve,2010));
    await api.config({time:'2026-12-31T16:00:01-05:00'});
  } finally {await cambiar('active')}
  const duracion=Date.now()-inicio;
  await page.bringToFront();
  const habilitado=await resultado.intentarAvance();
  await expect(resultado.continuar).toBeDisabled();
  await expect(resultado.reevaluar).toBeVisible();
  await expect(resultado.reloj).toContainText('16:00:01');
  const eventos:string[]=await page.evaluate(()=>(window as any).eventosQA);
  const estados=eventos.map(x=>x.split(':')[0]).filter(x=>x!=='visibilitychange');
  const respuestas=await Promise.all(decisiones);
  const prueba={eventos,estados,duracion,habilitado,respuestas};
  console.log('EVIDENCIA-091',JSON.stringify(prueba));
  await info.attach('ciclo.json',{body:JSON.stringify(prueba),contentType:'application/json'});
  await info.attach('después',{body:await page.screenshot(),contentType:'image/png'});
  expect(estados).toEqual(['freeze','resume']);
  expect(duracion).toBeGreaterThanOrEqual(2000);
  expect(respuestas).toContainEqual({time:Date.parse('2026-12-31T16:00:01-05:00'),rule:9,passed:false});
  expect(respuestas.some(x=>x.passed)).toBe(false);
});
test('TC-093 Reloj del cliente adelantado',async({api,page,resultado})=>{
  const s=await api.preparar();
  await api.config({time:'2026-12-16T16:00:00-05:00'});
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00-05:00'));
  await page.goto(api.url);
  await resultado.solicitudes();
  await expect(resultado.continuar).toBeEnabled();
  await resultado.continuar.click();
  await expect(resultado.ficha).toContainText('Preevaluación completada');
  expect((await api.post('sync')).time-s.r.start).toBe(360*3600000);
  expect(await api.intentos()).toHaveLength(1);
});
