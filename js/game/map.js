const NanMap=(()=>{
  const L=GameLevels;
  function create(G){
    const all=Object.values(G.raw.points);
    const bounds=[0,1].map(i=>[Math.min(...all.map(a=>a[i])),Math.max(...all.map(a=>a[i]))]);
    const center=bounds.map(([a,b])=>(a+b)/2);
    const span=bounds.map(([a,b])=>b-a);
    function paint(canvas,p,scale,options={}){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const ratio=Math.min(devicePixelRatio,2);
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      }
      const c=canvas.getContext('2d'),mini=options.mini;
      c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle=mini?'#143a3d':'#e2e9d7';c.fillRect(0,0,w,h);
      const screen=pt=>[(pt[0]-p[0])*scale+w/2,(pt[1]-p[1])*scale+h/2];
      const world=([x,y])=>[(x-w/2)/scale+p[0],(y-h/2)/scale+p[1]];
      const path=(pts,col,line=0)=>{
        c.beginPath();let i=0;
        for(const v of pts){const b=screen(v);i++?c.lineTo(...b):c.moveTo(...b)}
        if(line){c.lineWidth=line;c.strokeStyle=col;c.stroke()}
        else{c.closePath();c.fillStyle=col;c.fill()}
      };
      path(G.raw.river,mini?'#188e9c':'#76bfd0');
      if(!mini)for(const area of G.raw.areas)path(area.ring,({temple:'#efcda3',square:'#f4ba76',park:'#a5cd9e',boundary:'#b4cfb6'})[area.kind]||'#c5c9b9');
      c.lineJoin=c.lineCap='round';
      for(const outline of [true,false])for(const r of G.raw.roads){
        const pts=r.path.map(n=>G.raw.points[n]);
        const width=Math.max(mini?2.8:1.95,r.width*scale);
        path(pts,outline?(mini?'#102a2e':'#627e74'):(mini?'#afd5c8':'#fffdf4'),width+(outline?1.8:0));
      }
      if(options.route?.length){
        const points=[options.start,...options.route.map(l=>L.xy({e:l.e,s:l.to}))];
        path(points,mini?'#fed052':'#137968',mini?4:4.8);
      }
      function dot(pt,r,fill,border){
        c.beginPath();c.arc(...screen(pt),r,0,Math.PI*2);
        c.fillStyle=fill;c.fill();c.strokeStyle=border;c.lineWidth=mini?1.2:2.2;c.stroke();
      }
      if(!mini&&scale>.44){
        const labels=[];
        for(const road of G.raw.roads){
          if(!road.name||labels.includes(road.name))continue;
          const pts=road.path.map(i=>screen(G.raw.points[i])).filter(([x,y])=>x>-65&&y>-50&&x<w+65&&y<h+50);
          if(pts.length<2)continue;
          const a=pts[0],b=pts.at(-1);
          if(L.dist(a,b)<130)continue;
          let rot=Math.atan2(b[1]-a[1],b[0]-a[0]);if(Math.abs(rot)>Math.PI/2)rot+=Math.PI;
          c.save();c.translate(...L.mix(a,b,.5));c.rotate(rot);c.font='700 16px Mali,sans-serif';c.textAlign='center';
          c.lineWidth=4;c.strokeStyle='#fffdf4';c.strokeText(road.name,0,-7);c.fillStyle='#2b5049';c.fillText(road.name,0,-7);
          c.restore();labels.push(road.name);
        }
      }
      const pins=[];
      G.places.forEach((spot,i)=>{
        const [x,y]=screen(spot.p);
        if(x<-20||y<-20||x>w+20||y>h+20)return;
        if(!mini&&pins.some(b=>L.dist([x,y],b)<26)&&spot.id!==options.spot?.id)return;
        pins.push([x,y]);
        const seen=options.seen?.has(spot.id);
        dot(spot.p,mini?3:12,seen?'#03675e':'#973d23','#fffbea');
        if(!mini){
          c.fillStyle='#fff';c.font='700 16px Mali,sans-serif';c.textAlign='center';
          c.fillText(String(i+1),x,y+5.5);
        }
      });
      if(options.target){
        dot(options.target,17,'#ffce53','#1f413d');dot(options.target,6,'#1f413d','#1f413d');
      }
      if(options.start){
        const [x,y]=screen(options.start);
        c.save();c.translate(x,y);c.rotate(Math.PI-(options.yaw||0));c.fillStyle=mini?'#ffda58':'#00695c';c.strokeStyle='#fff';c.lineWidth=1.8;
        c.beginPath();c.moveTo(0,-12);c.lineTo(8,9);c.lineTo(0,5);c.lineTo(-8,9);c.closePath();c.fill();c.stroke();c.restore();
      }
      return {world,screen};
    }
    function interactive(canvas,initial,choose){
      const state={p:initial,scale:1.26,drag:null};
      const min=()=>Math.min((canvas.clientWidth-45)/span[0],(canvas.clientHeight-45)/span[1]);
      const refresh=()=>{state.transform=paint(canvas,state.p,state.scale,state.opt)};
      function zoom(factor){
        if(factor===0){state.p=center;state.scale=min()}
        else state.scale=Math.max(min(),Math.min(4,state.scale*factor));
        refresh();
      }
      const where=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);state.drag={start:where(e),p:state.p}};
      canvas.onpointermove=e=>{
        if(!state.drag)return;
        const a=state.drag,b=where(e);
        state.p=a.p.map((v,i)=>Math.min(bounds[i][1]+30,Math.max(bounds[i][0]-30,v-(b[i]-a.start[i])/state.scale)));refresh();
      };
      canvas.onpointercancel=()=>state.drag=null;
      canvas.onpointerup=e=>{
        const a=state.drag,b=where(e);state.drag=null;
        if(!a||L.dist(a.start,b)>8)return;
        const p=state.transform.world(b);
        const spot=G.places.reduce((best,s)=>L.dist(s.p,p)<L.dist(best.p,p)?s:best);
        const close=L.dist(spot.p,p)*state.scale<=24;
        if(state.scale<.22&&!close){state.p=p;zoom(5);return}
        choose(close?spot.loc:G.snap(p),close?spot:null);
      };
      canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?.72:1.38)};
      return Object.assign(state,{zoom,refresh});
    }
    return {paint,interactive};
  }
  return {create};
})();
