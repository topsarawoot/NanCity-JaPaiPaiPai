// Run locally using Node.js 20+ without a test framework.
const {strict:assert}=require('node:assert');
const fs=require('node:fs'),vm=require('node:vm');
const root='https://example.org/NanCity-JaPaiPaiPai/',events={},stores=new Map();
const cacheKeys=['nan-city-free:https://example.org/elsewhere/:old','unrelated','nan-city-free:'+root+':stale'];
cacheKeys.forEach(k=>stores.set(k,new Map()));
const caches={
  keys:async()=>[...stores.keys()],
  delete:async k=>stores.delete(k),
  open:async k=>{
    if(!stores.has(k))stores.set(k,new Map());
    const m=stores.get(k);
    return {
      addAll:async reqs=>{for(const req of reqs){
        assert(req.url.startsWith(root));
        const path=req.url.slice(root.length);
        assert(fs.existsSync(path)&&fs.statSync(path).size>0,path);
        m.set(req.url,path);
      }},
      match:async url=>m.get(url)
    };
  }
};
const self={registration:{scope:root},addEventListener:(id,fn)=>events[id]=fn,clients:{claim(){}},skipWaiting(){}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,caches,URL,Request,fetch:()=>{throw Error('Unexpected fetch')}});
async function test(){
  let wait;
  for(const event of ['install','activate']){
    events[event]({waitUntil:p=>{wait=p}});await wait;
  }
  assert(stores.has(cacheKeys[0])&&stores.has(cacheKeys[1])&&!stores.has(cacheKeys[2]));
  function offline(path){
    let out;
    events.fetch({request:new Request(new URL(path,root)),respondWith:p=>{out=p}});
    return out;
  }
  assert.equal(await offline('?offline=1'),'index.html');
  assert.equal(offline('../elsewhere/'),undefined);
  const paths=['index.html'];
  for(const d of ['assets','icons','vendor','fonts','js','data']){
    for(const path of fs.readdirSync(d,{recursive:true}))if(fs.statSync(d+'/'+path).isFile())paths.push(d+'/'+path);
  }
  for(const f of paths)assert.equal(await offline(f),f);
  assert.equal(paths.filter(p=>p.endsWith('.glb')).length,18);
  assert.equal(paths.filter(p=>p.endsWith('.webp')).length,18);
  console.log(paths.length+' runtime files verified in a subdirectory. Cache isolation OK.');
}
test().catch(err=>{console.error(err);process.exitCode=1});
