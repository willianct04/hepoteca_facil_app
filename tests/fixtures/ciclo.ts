import {test} from './piloto';
import {chromium, type Page} from '@playwright/test';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';

// Playwright emula el foco en sus contextos normales. Aquí necesitamos visibilidad real.
export const ciclo=test.extend<{nativa:Page}>({
  nativa:async({},use)=>{
    const perfil=await mkdtemp(join(tmpdir(),'hf-ciclo-'));
    const args=['--user-data-dir='+perfil,'--remote-debugging-address=127.0.0.1',
      '--remote-debugging-port=0','--no-first-run','--no-default-browser-check',
      '--disable-background-networking','--disable-extensions'];
    if(process.env.GITHUB_ACTIONS==='true'&&process.platform==='linux')args.push('--no-sandbox');
    const proc=spawn(chromium.executablePath(),[...args,'about:blank'],{stdio:['ignore','ignore','pipe']});
    try{
      const endpoint=await new Promise<string>((resolve,reject)=>{
        const lineas=createInterface({input:proc.stderr});
        proc.once('error',reject);
        proc.once('exit',code=>reject(Error('Chromium finalizó con código '+code)));
        lineas.on('line',line=>{
          const url=line.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[-\w]+)/);
          if(url)resolve(url[1]);
        });
      });
      const browser=await chromium.connectOverCDP(endpoint,{noDefaults:true});
      try{
        const ctx=browser.contexts()[0];
        await use(ctx.pages()[0]??await ctx.newPage());
      }finally{await browser.close()}
    }finally{
      if(proc.exitCode===null&&proc.signalCode===null&&proc.pid){
        const closed=once(proc,'exit');proc.kill();await closed;
      }
      await rm(perfil,{recursive:true,force:true,maxRetries:3});
    }
  }
});
