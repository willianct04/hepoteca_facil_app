import {test,expect} from '../fixtures/piloto';
for(const [i,productoId] of ['CH-BT','CDH','PPGH'].entries()){
  for(const [j,flow] of ['Regular','C15'].entries()){
    test('TC-0'+(48+2*i+j)+' '+productoId+' '+flow,async({api,page,titular,producto,resultado})=>{
      await api.config({flow,expiry:'2026-12-12T10:00:00-05:00'});
      await page.goto(api.url);
      await titular.buscar('01234567');
      await titular.avanzar.click();
      await expect(producto.opciones).toHaveCount(3);
      await producto.elegir(productoId);
      await resultado.evaluar();
      await expect(resultado.continuar).toBeEnabled();
      await expect(resultado.ficha).toContainText('Califica');
      await expect(resultado.ficha).toContainText('Vigente');
      const jobs=await api.intentos();
      expect(jobs).toHaveLength(1);
      expect(jobs[0].detail).toMatchObject({dni:'01234567',producto:productoId,flujo:flow,datos:{income:'5000,00'}});
    });
  }
}
test('TC-068 Recuperar el motor tras un 503',async({api,page,titular,producto,resultado})=>{
  await api.config({motor:'503'});
  await page.goto(api.url);
  await titular.buscar('01234567');
  await titular.avanzar.click();
  await producto.elegir('CH-BT');
  await resultado.evaluar();
  await expect(resultado.ficha).toContainText('(503)');
  await expect(resultado.continuar).toBeDisabled();
  await api.config({motor:'yes'});
  await resultado.reintentar();
  await expect(resultado.continuar).toBeEnabled();
  const jobs=await api.intentos();
  expect(jobs).toHaveLength(2);
  expect(jobs[0].info).not.toBe(jobs[1].info);
});
