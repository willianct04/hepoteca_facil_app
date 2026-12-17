'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),HF=require('./public/domain.js');
const files={'/':'index.html','/app.js':'app.js','/domain.js':'domain.js','/style.css':'style.css'};
function create(file){
 let saved=file&&fs.existsSync(file)?fs.readFileSync(file,'utf8'):'';
 let db=saved?JSON.parse(saved):HF.seed();
 return http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'");
  const host=req.headers.host;
  if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)||(req.headers.origin&&req.headers.origin!=='http://'+host)){res.writeHead(403).end();return}
  if(req.method==='GET'&&Object.hasOwn(files,req.url)){
   res.setHeader('Content-Type',({'/':'text/html','/style.css':'text/css'}[req.url]||'text/javascript')+'; charset=utf-8');
   return res.end(fs.readFileSync(path.join(__dirname,'public',files[req.url])));
  }
  if(req.method!=='POST'||!/^\/api\/[a-z]+$/.test(req.url)||req.headers['content-type']!=='application/json')return res.writeHead(404).end();
  res.setHeader('Content-Type','application/json');
  try{
   let raw='';req.setEncoding('utf8');
   for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw Error('Solicitud demasiado grande')}
   const {sid,p}=JSON.parse(raw);
   const state=HF.run(db,sid,req.url.slice(5),p);
   if(file){
    const next=JSON.stringify(db);
    if(next!==saved){
     fs.mkdirSync(path.dirname(file),{recursive:true});
     fs.writeFileSync(file+'.new',next,{mode:0o600});
     fs.renameSync(file+'.new',file);saved=next;
    }
   }
   res.end(JSON.stringify(state));
  }catch(e){res.writeHead(400).end(JSON.stringify({error:e.message}))}
 });
}
module.exports=create;
if(require.main===module){
 const server=create(path.join(__dirname,'.tmp','pilot.json'));
 server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('HipotecaFácil · http://127.0.0.1:'+server.address().port));
}
