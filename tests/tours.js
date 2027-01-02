const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const GameLevels=require('../js/game/levels.js');
const G=GameLevels.graph(require('../data/nan.json'));
const Tours=vm.runInNewContext(fs.readFileSync('js/game/tours.js','utf8')+'\nNanTours',{GameLevels});
const trips=Tours.list(G);
assert.equal(trips.length,5);
assert.equal(G.places.length,11);
for(const trip of trips){
  let completed=false;
  const visits=new Set();
  const m=GameLevels.motion(G,s=>visits.add(s.id),done=>{completed=done});
  m.warp(trip.start);
  assert(m.go(trip.target));
  assert.equal(m.loc.dir,trip.start.dir);
  assert.equal(trip.points.length,m.legs.length+1);
  let previous=trip.total,turns=new Set();
  for(let n=0;n<5000&&m.active;n++){
    const next=Tours.next(m,G);
    if(next)turns.add(next.split('ใน')[0]);
    m.advance(1);
    assert(m.remaining<=previous);previous=m.remaining;
    assert(m.loc.s>=0&&m.loc.s<=m.loc.e.len);
    assert(!m.loc.e.r.one||m.loc.dir>0);
  }
  assert(completed&&visits.size>0);
  assert(GameLevels.dist(GameLevels.xy(m.loc),trip.points.at(-1))<.001);
  assert(Math.abs(m.meters-trip.total)<.001);
  assert.equal(Tours.next(m,G),'');
  if(trip.id==='north')assert(['campus','airport','nan'].every(k=>visits.has(k)));
  m.warp(trip.start);m.go(trip.target);m.advance(18);m.steer(1);
  assert(!m.goal&&m.active&&!m.legs.length);
  assert.equal(Tours.next(m,G),'');
  m.stop();assert(!m.active);
  console.log(trip.id,trip.total.toFixed(1),Tours.time(trip.total,'ride'),[...turns]);
}
assert.equal(Tours.time(420,'ride').trim(),'1 นาที');
