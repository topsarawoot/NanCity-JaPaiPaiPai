// Exercise the construction functions with real OSM rings. No browser required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../vendor/three.min.js'),GameLevels=require('../js/game/levels.js');
const G=GameLevels.graph(require('../data/nan.json'));
const noop=()=>{};
const GameNature={canvas:()=>({fillRect:noop,strokeRect:noop,fillText:noop,
  createRadialGradient:()=>({addColorStop:noop})}),texture:()=>new THREE.Texture(),seeded:()=>()=>.5};
const load=(n,s)=>vm.runInNewContext(fs.readFileSync('js/game/'+n+'.js','utf8')+'\n'+s,{THREE,GameLevels,GameNature});
const {offset}=load('scenery','CityScene'),fronts=load('frontages','NanFrontages');
const tested=new Set();
let mode='',n=0;
function check(p,pad=0){
  assert(p.every(Number.isFinite),mode);
  const clearance=G.clearance(p);
  assert(clearance>=pad-1e-5,mode+' at '+p+' clearance '+clearance+' < '+pad);
  n++;tested.add(mode);
}
function box(p,y,w,h,d,c,a=0){
  assert([y,w,h,d,c,a].every(Number.isFinite));
  if(y+h/2<=0||y-h/2>3)return;
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5])check(offset(p,a,u*w,v*d));
}
function poly(k,c,...ps){
  for(const p of ps)if(Array.isArray(p)){assert(p.every(Number.isFinite));if(p[2]>0&&p[2]<3)check(p)}
}
const mat={},art=fronts.build({G,mat,offset,
  at:(e,s,x=0)=>[e.a[0]+e.dx*s+e.dy*x,e.a[1]+e.dy*s-e.dx*x],
  box,ball:(p,y,r)=>check(p,r),beam:(p,y,q,h,r)=>{check(p,r);check(q,r)},
  item:(g,k,c,p,y,w,h,d,a)=>{if(k.startsWith('shop'))box(p,y,w,h,.02,c,a)},
  shadow:noop,planeG:{},quad:poly,tri:poly,solidAt:()=>false});
const before=JSON.stringify(G.raw);
for(const a of G.raw.areas){
  mode=String(a.id);art.decorate(a,6.78);
}
for(const id of fronts.retail)assert(tested.has(String(id)),id);
mode='verge';
art.gardens({shadeTree:p=>check(p,.5),planter:p=>check(p,.35)});
mode='river';art.steps();
mode='bridge';
for(const e of G.edges)if(e.r.bridge&&e.len>80)art.bridge(e);
for(const key of ['verge','river','bridge'])assert(tested.has(key));
assert.equal(JSON.stringify(G.raw),before);
assert.equal(G.snap([398,-280],103762029).e.r.name,'ถนนสุมนเทวราช');
console.log(n+' frontage and bridge clearance samples OK');
