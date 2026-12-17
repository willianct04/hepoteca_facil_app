import type {Page} from '@playwright/test';
export class TitularPage {
  constructor(private page:Page){}
  get ingreso(){return this.page.getByLabel(/Ingreso mensual/)}
  get telefono(){return this.page.getByLabel(/Teléfono/)}
  get avanzar(){return this.page.getByRole('button',{name:/Ir a preevaluación/})}
  get errores(){return this.page.locator('#person .error:not(:empty)')}
  async buscar(dni:string){
    await this.page.getByPlaceholder('Ingresa 8 dígitos').fill(dni);
    await this.page.getByRole('button',{name:'Buscar',exact:true}).click();
  }
  async editar(){await this.page.getByRole('button',{name:'Editar titular'}).click()}
  async guardar(){
    const saved=this.page.waitForResponse(r=>r.url().endsWith('/api/save'));
    await this.page.getByRole('button',{name:'Guardar datos'}).click();
    return (await saved).json();
  }
  async salir(descartar:boolean){
    this.page.once('dialog',d=>descartar?d.accept():d.dismiss());
    await this.page.getByRole('button',{name:'Solicitudes'}).click();
  }
}
