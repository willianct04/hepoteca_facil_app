import {test as base, type APIRequestContext} from '@playwright/test';
import type {AddressInfo} from 'node:net';
import type {Server} from 'node:http';
import {TitularPage} from '../pages/titular.page';
import {ProductoPage} from '../pages/producto.page';
import {ResultadoPage} from '../pages/resultado.page';
const create:()=>Server=require('../../server.cjs');
export class Piloto {
  constructor(private request:APIRequestContext, readonly url:string){}
  async post(action:string,p:object={}){
    const r=await this.request.post(this.url+'/api/'+action,{data:{sid:'dmcSesion',p}});
    if(!r.ok())throw Error(action+' HTTP '+r.status());
    return r.json();
  }
  config(p:object){return this.post('config',p)}
  async preparar(flow='Regular'){
    await this.config({flow,issued:'2026-12-01T16:00:00-05:00'});
    await this.post('find',{dni:'01234567'});
    await this.post('select',{product:'CH-BT',request:'S01'});
    return this.post('evaluate');
  }
  async intentos(){return (await this.post('log')).events.filter((e:{kind:string})=>e.kind==='Calificación')}
}
export const test=base.extend<{api:Piloto,titular:TitularPage,producto:ProductoPage,resultado:ResultadoPage}>({
  api:async({request},use)=>{
    const server=create();
    await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
    try{
      const api=new Piloto(request,'http://127.0.0.1:'+(server.address() as AddressInfo).port);
      await api.config({clientMs:0,offerMs:0,motorMs:0,flow:'Regular'});
      await use(api);
    }finally{server.closeAllConnections();server.close()}
  },
  titular:async({page},use)=>use(new TitularPage(page)),
  producto:async({page},use)=>use(new ProductoPage(page)),
  resultado:async({page},use)=>use(new ResultadoPage(page))
});
export {expect} from '@playwright/test';
