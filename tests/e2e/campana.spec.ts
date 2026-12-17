import {test,expect} from '../fixtures/piloto';
test('TC-135 Alternativa regular solo a solicitud del asesor',async({api,page,resultado})=>{
  await api.preparar('C15');
  await api.config({issued:'',time:'2026-12-16T10:00:00-05:00',motorMs:1200});
  await page.goto(api.url);
  await resultado.solicitudes();
  await expect(resultado.ficha).toContainText('La campaña venció');
  expect(await api.intentos()).toHaveLength(1);
  await resultado.regular();
  await expect(resultado.ficha).toContainText('Consultando al motor');
  await expect(resultado.continuar).toBeDisabled();
  await expect(resultado.continuar).toBeEnabled();
  const jobs=await api.intentos();
  expect(jobs).toHaveLength(2);
  expect(jobs[0].detail).toMatchObject({producto:'CH-BT',dni:'01234567',flujo:'Regular',datos:{income:'5000,00'}});
});
