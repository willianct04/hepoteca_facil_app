import type {Page} from '@playwright/test';
export class ProductoPage {
  constructor(private page:Page){}
  get opciones(){return this.page.getByRole('button',{name:/CH-BT|CDH|PPGH/})}
  async elegir(codigo:string){await this.page.getByRole('button',{name:new RegExp(codigo)}).click()}
}
