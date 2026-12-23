import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,relative} from 'node:path';

const root='dist';
async function files(dir){
  const entries=await readdir(dir,{withFileTypes:true});
  return (await Promise.all(entries.map(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]))).flat();
}
const assets=(await files(root)).filter(file=>file!==join(root,'sw.js')).sort();
const urls=assets.map(file=>'./'+relative(root,file).replaceAll('\\','/'));
const hash=createHash('sha256');
hash.update(await readFile(new URL(import.meta.url)));
for(const [i,file] of assets.entries()){
  hash.update(urls[i]);
  hash.update(await readFile(file));
}
const version=hash.digest('hex').slice(0,16);
await writeFile(join(root,'sw.js'),`const PREFIX='chess-forge:'+self.registration.scope+':';
const CACHE=PREFIX+'${version}';
const ASSETS=${JSON.stringify(urls)};
const URLS=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
const INDEX=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'}))))
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  if(event.request.mode==='navigate'){
    event.respondWith(caches.open(CACHE).then(cache=>cache.match(INDEX)).then(hit=>hit||fetch(event.request)));
    return;
  }
  if(URLS.has(url.href))event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request)).then(hit=>hit||fetch(event.request)));
});
`);
