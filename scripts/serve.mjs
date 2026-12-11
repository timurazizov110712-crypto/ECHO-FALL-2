import http from 'node:http';
import {readFile} from 'node:fs/promises';
const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1';
const file=new URL('../dist/index.html',import.meta.url);
await readFile(file);
const server=http.createServer(async(req,res)=>{
  if(!['GET','HEAD'].includes(req.method)||!['/','/index.html'].includes(new URL(req.url,'http://localhost').pathname)){
    res.writeHead(404);res.end();return;
  }
  let data;try{data=await readFile(file);}catch{res.writeHead(503);res.end();return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':data.length,'Cache-Control':'no-cache'});
  res.end(req.method==='HEAD'?undefined:data);
});
server.listen(port,host,()=>console.log('ECHO FALL listening on '+host+' port '+port));
