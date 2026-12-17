import type {Page} from '@playwright/test';
export class ResultadoPage {
  constructor(private page:Page){}
  get ficha(){return this.page.locator('#root')}
  get reloj(){return this.page.locator('#clock')}
  get continuar(){return this.page.getByRole('button',{name:/Continuar/})}
  get reevaluar(){return this.page.getByRole('button',{name:'Reevaluar'})}
  async retomar(){await this.page.getByRole('button',{name:/Retomar/}).click()}
  async solicitudes(){await this.page.getByRole('button',{name:'Solicitudes'}).click();await this.retomar()}
  async evaluar(){await this.page.getByRole('button',{name:'Solicitar preevaluación'}).click()}
  async reintentar(){await this.page.getByRole('button',{name:'Reintentar calificación'}).click()}
  async regular(){await this.page.getByRole('button',{name:'Solicitar nueva evaluación regular'}).click()}
  async intentarAvance(){return this.continuar.evaluate((b:HTMLButtonElement)=>{const activo=!b.disabled;b.click();return activo})}
}
