// node tools/convert.mjs south.osm north.osm [YYYY-MM-DD] > data/nan.json
// Only the vetted road segments below. A missing OSM ID must be reviewed.
import L from '../js/game/levels.js';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const extracts=process.argv.slice(2,4).map(p=>readFileSync(p,'utf8'));
const xml=extracts.join('\n');
const attrs=s=>Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(([,k,v])=>[k,v.replaceAll('&amp;','&')]));
const tags=s=>Object.fromEntries([...s.matchAll(/<tag ([^>]+)>/g)].map(([,r])=>{const a=attrs(r);return [a.k,a.v]}));
const point=new Map(), way=new Map(), named=new Map();
const origin=[100.7716,18.7754], rad=Math.PI/180, lat=origin[1]*rad;
const q=n=>Math.round(n*100)/100;
// Local tangent plane, WGS84, positive Y points south.
const e2=.00669437999014, den=1-e2*Math.sin(lat)**2;
const sx=6378137*rad*Math.cos(lat)/Math.sqrt(den), sy=6378137*rad*(1-e2)/den**1.5;
for(const [,header,body] of xml.matchAll(/<node\s+([^>]+?)(?:\/>|>([\s\S]*?)<\/node>)/g)){
  const {id,lon,lat}=attrs(header);
  point.set(+id,[q((lon-origin[0])*sx),q((origin[1]-lat)*sy)]);
  if(body) named.set(+id,tags(body));
}
for(const [,head,body] of xml.matchAll(/<way\s+([^>]+)>([\s\S]*?)<\/way>/g)){
  const id=+attrs(head).id;
  way.set(id,{id,refs:[...body.matchAll(/<nd\s+ref="(\d+)"/g)].map(m=>+m[1]),tags:tags(body)});
}
const name=t=>t['name:th']||t.name||'';
const widths={trunk:10,primary:10,secondary:9.2,tertiary:8,residential:6,unclassified:6.2,trunk_link:5};
const roads=[],points={};
function road(id,from,to){
  const {refs,tags:t}=way.get(id);
  assert(widths[t.highway]&&(!t.access||['yes','permissive','public'].includes(t.access))&&t.bicycle!=='no'&&t.foot!=='no','Check public access '+id);
  const a=from?refs.indexOf(from):0, b=to?refs.indexOf(to):refs.length-1;
  assert(a>=0&&b>a,'Review segment '+id);
  const path=refs.slice(a,b+1), one=t.oneway==='yes'||t.oneway==='-1'||t.junction==='roundabout';
  if(t.oneway==='-1') path.reverse();
  for(const n of path){assert(point.has(n));points[n]=point.get(n)}
  roads.push({id,path,name:name(t),ref:t.ref||'',type:t.highway,one,
    width:+t.width||(one?5.2:widths[t.highway]),bridge:t.bridge==='yes'});
}
// Central street loops and approaches, joined at shared OSM node IDs only.
for(const id of [40134370,85387672,776979611,1554383494,246667324,40134359,103762044,
  103762046,103762051,103762049,103948717,247042842,246657147,103762056,1554383496,
  246677197,1464963868,504504218,40134381,246657146,1083754759,1083754758,1083754760,
  114782929,103763034,209460742,259750893,259750889,455510191,259750838,103947894,271690993])road(id);
road(40134567,null,1197995735);
road(76352225);
road(95763189);
road(40134377);
road(103762029);
// Northern loop via external roads. Exclude the drive into the airport
// and the road along the southwest site boundary where OSM polygons overlap.
for(const id of [40134360,552939946,85387670,270297341,1554383505,1554383499,1554383498])road(id);
road(103765673,null,1198027795);
// Stop at the road outside the main drive, continue around the traffic island to return.
road(103947893,1199522128,1199522139);
road(114775438,null,1299310150);
road(114797418,1198046163);
// Last public approach before the boundary, no stairs and no interior road.
road(209460649,null,9976718591);
const poly=id=>way.get(id).refs.map(n=>point.get(n));
const areas=[];
function area(id,kind){
  const ring=poly(id);
  assert.deepEqual(ring[0],ring.at(-1));
  ring.pop();
  const a={id,kind,ring};
  if(['building','museum','terminal'].includes(kind)){
    const t=way.get(id).tags;
    // Keep a strict allow-list. Do not carry addresses, names or contact data.
    if(['roof','retail','hotel','school','university','office'].includes(t.building))a.use=t.building;
    const height=/^([0-9]+(?:\.[0-9]+)?)\s*m?$/.exec(t.height||'');
    if(height&&+height[1]>=2&&+height[1]<=150)a.height=+height[1];
    const count=t['building:levels'];
    if(/^\d+$/.test(count)&&+count>0&&+count<=40)a.levels=+count;
  }
  areas.push(a);
}
for(const id of [246657153,246657160,246814232,1089031375,545986811])area(id,'temple');
for(const id of [246657157,246667328,247186585])area(id,'park');
area(246657148,'square');
for(const id of [247767587,315323384,315329429])area(id,'boundary');
area(1046429269,'terminal');
for(const id of [1227438221,1227438222,1227438223])area(id,'building');
for(const id of [1489166430,1089032278,652907726,652907712])area(id,'chedi');
for(const id of [1089037554,652907727])area(id,'hall');
area(246667329,'museum');
const network=L.graph({roads,points,places:[]});
const exclusions=areas.filter(a=>a.kind==='boundary');

for(const w of way.values()){
  if(!w.tags.building||w.tags.amenity==='clinic'||w.tags.amenity==='hospital'||w.tags.amenity==='place_of_worship'||areas.some(a=>a.id===w.id))continue;
  if(w.refs.length<4||w.refs[0]!==w.refs.at(-1))continue;
  const r=poly(w.id);
  if(!r.every(Boolean)||exclusions.some(a=>r.some(p=>L.inside(p,a.ring))))continue;
  // Follow the actual edges, including long ways with sparse node spacing.
  const d=Math.min(...r.map(p=>network.snap(p).d));
  if(d<165&&d>2.5&&!r.some(p=>network.clearance(p)<.55))area(w.id,'building');
}
// Both banks, outer members of OSM relation 1154567. Ends outside the playable bridge.
const river=[76844578,283430901].flatMap(id=>poly(id).filter(p=>p[1]>-4200&&p[1]<860&&p[0]>180));
const center=id=>{
  const r=poly(id).slice(0,-1);
  return [0,1].map(i=>q(r.reduce((s,p)=>s+p[i],0)/r.length));
};
// A destination is a view from a road, independent of the named feature's geometry.
function view(id,source,road,anchor,dir,look=anchor){
  const t=way.has(source)?way.get(source).tags:named.get(source);
  assert(name(t)&&anchor&&look);
  return {id,source,name:name(t),road,anchor,dir,look};
}
const bridge=poly(40134381),mid=[0,1].map(i=>q((bridge[0][i]+bridge[1][i])/2));
const places=[
  view('square',246657148,1554383494,point.get(2536663305),-1,center(246657148)),
  view('phumin',246657153,1554383494,point.get(2539837106),-1,center(246657153)),
  view('street',6341629685,1554383494,point.get(6341629685),-1,point.get(6341629685)),
  view('chang',246814232,76352225,center(1489166430),1),
  view('museum',246667329,40134567,point.get(6934861361),1,center(246667329)),
  view('bridge',40134381,40134381,mid,-1),
  view('east',545986811,259750838,point.get(2652028037),1,center(652907726)),
  view('west',1089031375,209460649,point.get(9976718591),-1,center(1089032278)),
  view('airport',247767587,103765673,point.get(4914233300),1,center(1046429269)),
  view('campus',315329429,103765673,point.get(1198027795),-1,point.get(1198027891)),
  view('nan',315323384,1554383499,center(315323384),1)
];
const metadata={attribution:'© OpenStreetMap contributors',licence:'https://opendatacommons.org/licenses/odbl/1-0/',
  downloaded:process.argv[4]||new Date().toISOString().slice(0,10),
  bounds:extracts.map(x=>attrs(x.match(/<bounds ([^>]+)/)[1])),origin,units:'m'};
console.log(JSON.stringify({metadata,points,roads,places,areas,river}));
