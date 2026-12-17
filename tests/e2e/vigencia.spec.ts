import {test,expect} from '../fixtures/piloto';
test('TC-091 Suspensión nativa al vencer la evaluación',async({api,page,resultado},info)=>{
  await api.preparar();
  await api.config({time:'2026-12-31T15:59:59-05:00'});
  await page.goto(api.url);
  await resultado.solicitudes();
  await expect(resultado.continuar).toBeEnabled();
  await expect(resultado.reloj).toContainText('15:59:59');
  const estados:string[]=[];
  const decisiones:Promise<any>[]=[];
  page.on('response',r=>{
    if(r.url().includes('/api/')) decisiones.push(r.json().then(s=>({time:s.time,rule:s.decision.rule,passed:s.passed})));
  });
  await page.exposeFunction('registrarEstado',(estado:string)=>estados.push(estado));
  await page.evaluate(()=>{
    for(const tipo of ['freeze','resume'])document.addEventListener(tipo,()=> (window as any).registrarEstado(tipo));
  });
  await info.attach('antes',{body:await page.screenshot(),contentType:'image/png'});
  const cdp=await page.context().newCDPSession(page);
  const cambiar=(state:'frozen'|'active')=>cdp.send('Page.setWebLifecycleState',{state});
  await cambiar('frozen');
  const inicio=Date.now();
  try {
    // La pausa de dos segundos forma parte de la condición de prueba.
    await new Promise(resolve=>setTimeout(resolve,2010));
    await api.config({time:'2026-12-31T16:00:01-05:00'});
  } finally {await cambiar('active')}
  const duracion=Date.now()-inicio;
  const habilitado=await resultado.intentarAvance();
  await expect(resultado.continuar).toBeDisabled();
  await expect(resultado.reevaluar).toBeVisible();
  await expect(resultado.reloj).toContainText('16:00:01');
  await expect.poll(()=>estados).toEqual(['freeze','resume']);
  const respuestas=await Promise.all(decisiones);
  const prueba={estados,duracion,habilitado,respuestas};
  console.log('EVIDENCIA-091',JSON.stringify(prueba));
  await info.attach('ciclo.json',{body:JSON.stringify(prueba),contentType:'application/json'});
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
