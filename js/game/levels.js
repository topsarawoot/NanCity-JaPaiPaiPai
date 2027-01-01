// ถนนใช้หน่วยเมตร ตำแหน่งอิสระบนแต่ละช่วง ไม่เชื่อมจากเส้นที่อยู่ใกล้กัน
const GameLevels = (() => {
  const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function project(p,a,b){
    const x=b[0]-a[0],y=b[1]-a[1];
    return Math.min(1,Math.max(0,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));
  }
  const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  const xy=({e,s})=>mix(e.a,e.b,s/e.len);
  const yaw=({e,dir})=>Math.atan2(e.dx*dir,e.dy*dir);
  function inside([x,y],poly){
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [ax,ay]=poly[i],[bx,by]=poly[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
    }
    return hit;
  }
  const leg=(e,from,to)=>({e,from,to,dir:to>=from?1:-1,len:Math.abs(to-from)});
  function graph(raw){
    const edges=[],adj=new Map();
    for(const r of raw.roads){
      for(let i=1;i<r.path.length;i++){
        const u=r.path[i-1],v=r.path[i],a=raw.points[u],b=raw.points[v],len=dist(a,b);
        if(!len)throw Error('Road length '+r.id);
        const e={a,b,u,v,len,r,dx:(b[0]-a[0])/len,dy:(b[1]-a[1])/len,index:edges.length};
        edges.push(e);
        if(!adj.has(u))adj.set(u,[]);
        if(!adj.has(v))adj.set(v,[]);
        adj.get(u).push(leg(e,0,len));
        if(!r.one)adj.get(v).push(leg(e,len,0));
      }
    }
    function snap(p,road,dir=1){
      let best=Infinity,loc;
      for(const e of edges){
        if(road&&e.r.id!==road)continue;
        const k=project(p,e.a,e.b),d=dist(p,mix(e.a,e.b,k));
        if(d<best){best=d;loc={e,s:e.len*k,dir:e.r.one?1:dir,d}}
      }
      return loc;
    }
    const places=raw.places.map(p=>{
      const loc=snap(p.anchor,p.road,p.dir);
      return {...p,loc,p:xy(loc)};
    });
    function clearance(p,except){
      let d=Infinity;
      for(const e of edges){
        if(e===except)continue;
        if(Math.abs(p[0]-e.a[0])>e.len+20||Math.abs(p[1]-e.a[1])>e.len+20)continue;
        d=Math.min(d,dist(p,mix(e.a,e.b,project(p,e.a,e.b)))-e.r.width/2);
      }
      return d;
    }
    // Dijkstra with temporary source/target points on road interiors. Respect one-way roads.
    function route(a,b){
      let best=null,total=Infinity;
      const cost=new Map(),prev=new Map(),todo=new Set();
      function offer(id,d,from,l){
        if(d<(cost.get(id)??Infinity)){cost.set(id,d);prev.set(id,{from,l});todo.add(id)}
      }
      function finish(id,last,d){
        if(d>=total)return;
        total=d;best=[last];
        while(id!=null){const step=prev.get(id);best.push(step.l);id=step.from}
        best.reverse();
      }
      if(a.e===b.e&&(a.s<=b.s||!a.e.r.one))finish(null,leg(a.e,a.s,b.s),Math.abs(a.s-b.s));
      offer(a.e.v,a.e.len-a.s,null,leg(a.e,a.s,a.e.len));
      if(!a.e.r.one||a.s===0)offer(a.e.u,a.s,null,leg(a.e,a.s,0));
      while(todo.size){
        let id,d=Infinity;
        for(const k of todo)if(cost.get(k)<d){d=cost.get(k);id=k}
        if(d>=total)break;
        todo.delete(id);
        if(id===b.e.u)finish(id,leg(b.e,0,b.s),d+b.s);
        if(id===b.e.v&&(!b.e.r.one||b.s===b.e.len))finish(id,leg(b.e,b.e.len,b.s),d+b.e.len-b.s);
        for(const l of adj.get(id))offer(l.dir===1?l.e.v:l.e.u,d+l.len,id,l);
      }
      return best&&{legs:best.filter(l=>l.len>1e-7),total};
    }
    function choices(loc){
      const list=adj.get(loc.dir>0?loc.e.v:loc.e.u);
      return list.filter(l=>l.e!==loc.e).map(l=>({...l,turn:angle(yaw(l)-yaw(loc))}))
        .sort((a,b)=>Math.abs(a.turn)-Math.abs(b.turn));
    }
    return {raw,edges,adj,snap,places,clearance,route,choices};
  }
  const roam=G=>({tag:'Free Style',start:G.places[0],at:G.places,sky:'day'});
  // Cruise and point-to-point share this integrator. Consume even the shortest bends.
  function motion(G,onVisit=()=>{},onStop=()=>{}){
    const state={loc:null,active:false,speed:0,boost:false,mode:'ride',meters:0,phase:0,
      legs:[],goal:null,remaining:0,turn:0};
    const visit=()=>{
      const p=xy(state.loc);
      for(const spot of G.places)if(dist(p,spot.p)<6)onVisit(spot);
    };
    function stop(){
      Object.assign(state,{active:false,speed:0,boost:false,legs:[],remaining:0,goal:null,turn:0});
    }
    function warp(loc){stop();state.loc={...loc};visit()}
    function go(target){
      const r=G.route(state.loc,target);
      if(!r||!r.legs.length)return false;
      Object.assign(state,{goal:target,legs:r.legs,remaining:r.total,turn:0,active:true,boost:false});
      start(r.legs[0]);return true;
    }
    function start(l){state.loc={e:l.e,s:l.from,dir:l.dir}}
    function steer(turn){
      state.turn=turn;state.legs=[];state.goal=null;state.remaining=0;state.active=true;
    }
    function advance(m){
      while(m>1e-8&&state.active){
        const L=state.loc,l=state.legs[0],end=l?l.to:L.dir>0?L.e.len:0;
        const n=Math.min(m,Math.abs(end-L.s));
        L.s+=L.dir*n;
        state.meters+=n;state.phase+=n*(state.mode==='ride'?1.13:4.6);m-=n;
        if(l)state.remaining=Math.max(0,state.remaining-n);
        visit();
        if(Math.abs(L.s-end)>1e-7)break;
        L.s=end;
        if(l){
          state.legs.shift();
          if(!state.legs.length){stop();onStop(true);break}
          start(state.legs[0]);
        }else{
          const options=G.choices(L);
          if(!options.length){stop();onStop(false);break}
          let next=options[0];
          if(state.turn&&options.length>1){
            const delta=a=>Math.abs(a.turn-state.turn*Math.PI/2);
            next=options.sort((a,b)=>delta(a)-delta(b))[0];state.turn=0;
          }
          start(next);
        }
      }
    }
    function tick(dt){
      if(!state.active)return;
      const walking=state.mode==='walk',acc=walking?3:4.6;
      let cap=walking?(state.boost?3.8:1.65):(state.boost?14:7);
      if(state.goal)cap=Math.min(cap,Math.sqrt(2*acc*state.remaining)+.2);
      const v=state.speed;
      state.speed+=Math.max(-acc*dt,Math.min(acc*dt,cap-v));
      advance((state.speed+v)*dt/2);
    }
    return Object.assign(state,{warp,go,steer,stop,tick,advance,visit});
  }
  return {graph,roam,motion,dist,project,inside,xy,yaw,angle,mix};
})();
if(typeof module!=='undefined')module.exports=GameLevels;
