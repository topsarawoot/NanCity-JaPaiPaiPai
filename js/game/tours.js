// Curated Free Style rides use exactly the same directed graph as a tap.
const NanTours=(()=>{
  const L=GameLevels;
  function list(G){
    const stops=new Map(G.places.map(p=>[p.id,p.loc]));
    const timber=G.snap([455,-383],103762029,-1);
    if(timber&&timber.d<3)stops.set('timber',timber);
    const cards=[];
    for(const [id,name,from,to,label] of [
      ['old','เลาะข่วงเมือง','museum','phumin','พิพิธภัณฑ์ → วัดภูมินทร์'],
      ['shops','เรือนไม้สู่ริมน้ำ','timber','bridge','ถนนสุมนเทวราช → สะพาน'],
      ['north','ชมเมืองฝั่งเหนือ','campus','nan','มทร. → สนามบิน → รพ.น่าน'],
      ['east','ข้ามน้ำน่าน','bridge','east','สะพาน → พระธาตุแช่แห้ง'],
      ['west','ขึ้นเขาน้อย','square','west','ข่วงเมือง → พระธาตุเขาน้อย']
    ]){
      const origin=stops.get(from),target=stops.get(to);
      if(!origin||!target)continue;
      const path=G.route(origin,target);
      if(!path?.legs.length)continue;
      const start={...origin,dir:path.legs[0].dir};
      const points=[L.xy(start),...path.legs.map(l=>L.xy({e:l.e,s:l.to}))];
      cards.push({id,name,label,start,target,points,total:path.total});
    }
    return cards;
  }
  function time(d,mode){
    const seconds=Math.round(d/(mode==='walk'?1.65:7));
    return (seconds>=60?Math.floor(seconds/60)+' นาที ':'')+(seconds%60?seconds%60+' วิ':'');
  }
  // Distances are measured along upcoming legs, including partial edges.
  function next(m,G){
    if(!m.goal||!m.legs.length)return '';
    let d=Math.abs(m.legs[0].to-m.loc.s);
    for(let i=1;i<m.legs.length&&d<=85;i++){
      const a=m.legs[i-1],b=m.legs[i],delta=L.angle(L.yaw(b)-L.yaw(a));
      if(Math.abs(delta)>.55&&G.choices(a).length>1){
        const label=Math.abs(delta)>2.65?'กลับรถ':delta>0?'ซ้าย':'ขวา';
        return label+'ใน '+Math.max(1,Math.round(d))+' ม.';
      }
      d+=b.len;
    }
    return m.remaining<40?'ใกล้ถึงแล้ว':'';
  }
  // Small north-up diagrams. Geometry comes from the road graph, not photos.
  function chart(canvas,G,points){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    canvas.width=w*2;canvas.height=h*2;
    const c=canvas.getContext('2d');c.scale(2,2);
    const limits=[0,1].map(i=>{
      const v=points.map(p=>p[i]);return [Math.min(...v),Math.max(...v)];
    });
    const center=limits.map(([a,b])=>(a+b)/2);
    const scale=Math.min(...limits.map(([a,b],i)=>((i?h:w)-24)/Math.max(1,b-a)));
    const xy=p=>[(p[0]-center[0])*scale+w/2,(p[1]-center[1])*scale+h/2];
    c.fillStyle='#123e40';c.fillRect(0,0,w,h);
    c.lineJoin=c.lineCap='round';
    function path(pts,col,width){
      c.beginPath();pts.forEach((pt,i)=>i?c.lineTo(...xy(pt)):c.moveTo(...xy(pt)));
      if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
      else{c.fillStyle=col;c.fill()}
    }
    path(G.raw.river,'#197a83');
    for(const r of G.raw.roads)path(r.path.map(id=>G.raw.points[id]),'#537575',1.6);
    path(points,'#092624',7);path(points,'#ffda59',4);
    for(const i of [0,points.length-1]){
      c.fillStyle=i?'#ffda59':'white';c.beginPath();c.arc(...xy(points[i]),5,0,Math.PI*2);c.fill();
      c.strokeStyle='#0d2a2b';c.lineWidth=1.8;c.stroke();
    }
  }
  return {list,time,next,chart};
})();
if(typeof module!=='undefined')module.exports=NanTours;
