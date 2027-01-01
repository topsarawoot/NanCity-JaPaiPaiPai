const assert=require('node:assert/strict');
const L=require('../js/game/levels.js'),data=require('../data/nan.json');
const G=L.graph(data),A=G.places[0];
assert.equal(G.places.length,11);
const safe=new Set(['unclassified','trunk','trunk_link','primary','secondary','tertiary','residential']);
const named=new Set();
for(const e of G.edges){
  assert(safe.has(e.r.type));
  const mid={e,s:e.len/2};
  assert(G.route(A.loc,mid)&&G.route(mid,A.loc),'Both ways required '+e.r.id);
  for(let i=0;i<=Math.ceil(e.len*5);i++){
    const p=L.mix(e.a,e.b,i/Math.ceil(e.len*5));
    for(const a of data.areas){
      if(a.kind==='park')continue;
      // Explicit boundary endpoint at the last road node is never used for entry.
      if(L.inside(p,a.ring)&&!a.ring.some(q=>L.dist(p,q)<.015))throw Error('Road '+e.r.id+' through '+a.id+' at '+p);
    }
  }
}
let trips=0;
for(const a of G.places){
  const m=L.motion(G,p=>named.add(p.id));
  m.warp(a.loc);assert(L.dist(L.xy(m.loc),a.p)<.01);
  for(const b of G.places){
    const r=G.route(a.loc,b.loc);
    assert(r);if(a===b){assert(r.total===0);continue}
    m.warp(a.loc);assert(m.go(b.loc));const start=m.meters;
    let last=a.p;
    for(const l of r.legs){
      assert(!l.e.r.one||l.dir===1);
      assert(L.dist(last,L.xy({e:l.e,s:l.from}))<.001);
      last=L.xy({e:l.e,s:l.to});
    }
    assert(L.dist(last,b.p)<.001);
    m.boost=true;
    for(let j=0;j<9999&&m.active;j++)m.tick(.17);
    assert(!m.active&&m.speed===0);
    assert(L.dist(L.xy(m.loc),b.p)<.01);
    assert(Math.abs(m.meters-start-r.total)<.01);
    trips++;
  }
}
assert.equal(named.size,G.places.length);
const f=L.motion(G);f.warp(A.loc);f.mode='walk';
f.go(G.places[1].loc);for(let i=0;i<180;i++)f.tick(1/60);
assert(f.speed<2&&f.speed>1);f.boost=true;
for(let i=0;i<100;i++)f.tick(1/60);assert(f.speed>3);
f.stop();const stopped=f.meters;f.tick(.9);assert.equal(f.meters,stopped);
const coverage=G.edges.reduce((s,e)=>s+e.len,0);
console.log(G.edges.length+' edges • '+coverage.toFixed(2)+' m • '+trips+' directed trips • '+named.size+' stops. OK');
for(const b of G.places)console.log(b.name,Math.round(G.route(A.loc,b.loc).total),Math.round(G.route(b.loc,A.loc).total));
