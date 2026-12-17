import {test,expect} from '../fixtures/piloto';
for(const descartar of [true,false]){
  test(descartar?'TC-043 Descartar':'TC-044 Conservar borrador',async({page,api,titular,resultado})=>{
    const inicial=await api.preparar();
    await page.goto(api.url);
    await resultado.solicitudes();
    await titular.editar();
    await titular.ingreso.fill('4000');
    await titular.salir(descartar);
    if(descartar){
      await resultado.retomar();
      await expect(resultado.continuar).toBeEnabled();
      await expect(resultado.ficha).toContainText('31/12/2026 · 16:00:00');
    }else{
      await expect(titular.ingreso).toHaveValue('4000');
      await expect(titular.avanzar).toHaveCount(0);
    }
    const actual=await api.post('sync');
    expect(actual.person.income).toBe('5000,00');
    expect(actual.r.end).toBe(inicial.r.end);
    expect(await api.intentos()).toHaveLength(1);
  });
}
test('TC-046 Corregir dos errores y guardar',async({page,api,titular})=>{
  await page.goto(api.url);
  await titular.buscar('01234567');
  await titular.ingreso.fill('5000,001');
  await titular.telefono.fill('900');
  const a=await titular.guardar();
  await expect(titular.errores).toHaveCount(2);
  await expect(titular.ingreso).toHaveValue('5000,001');
  await expect(titular.telefono).toHaveValue('900');
  expect(a.person).toMatchObject({income:'5000,00',phone:'900000001'});
  await titular.ingreso.fill('4500');
  await titular.telefono.fill('900000003');
  await titular.guardar();
  await expect(titular.avanzar).toBeVisible();
  const s=await api.post('find',{dni:'01234567'});
  expect(s.person).toMatchObject({income:'4500,00',phone:'900000003'});
});
