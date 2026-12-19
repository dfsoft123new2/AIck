import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
const root=new URL('../dist/online-pages/',import.meta.url);
const port=Number(process.env.PORT || 4173);
const server=createServer(async(req,res)=>{
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  const path=req.url.split('?')[0];
  const page=path==='/' || path==='/index.html';
  if(!page && !/^\/(?:(?:art|compact|thumb|foil|stage|regalia)\/[\w.-]+\.webp|(?:client|game)-[a-f0-9]{20}\.js|fonts\/[\w.-]+\.woff2)$/.test(path)) return res.writeHead(404).end();
  try {
    const data=await readFile(new URL(page?'index.html':path.slice(1),root));
    res.writeHead(200,{'Content-Type':page?'text/html; charset=utf-8':path.endsWith('.js')?'text/javascript; charset=utf-8':path.endsWith('.woff2')?'font/woff2':'image/webp',
      'Content-Length':data.length,'Cache-Control':page?'no-store':'private, max-age=300'}).end(req.method==='HEAD'?undefined:data);
  } catch(error) {res.writeHead(error.code==='ENOENT'?404:500).end();}
});
server.on('error',err=>{console.error(err.message); process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>{
  const url=`http://localhost:${port}/`;
  console.log('Online test: '+url+'  (Ctrl+C to stop)');
  if (process.platform==='win32' && !process.argv.includes('--no-open')) execFile('explorer.exe',[url],()=>{});
});
