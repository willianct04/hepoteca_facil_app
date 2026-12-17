import {test,expect} from '../fixtures/piloto';
for(const relevante of [true,false]){
  test(relevante?'TC-094 Cambio de ingreso':'TC-098 Cambio de teléfono',async({api,page,titular,resultado,producto})=>{
    await api.preparar();
    await page.goto(api.url);
    await resultado.solicitudes();
    await titular.editar();
    if(relevante)await titular.ingreso.fill('4000');
    else await titular.telefono.fill('900000002');
    const s=await titular.guardar();
    expect(s.person.version).toBe(relevante?2:1);
    await titular.avanzar.click();
    await producto.elegir('CH-BT');
    if(relevante){
      await expect(resultado.reevaluar).toBeVisible();
      await expect(resultado.continuar).toBeDisabled();
      await expect(resultado.ficha).toContainText('5000,00 → 4000,00');
    }else{
      await expect(resultado.continuar).toBeEnabled();
      await expect(resultado.ficha).toContainText('31/12/2026 · 16:00:00');
    }
    expect(await api.intentos()).toHaveLength(1);
  });
}
