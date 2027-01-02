// Original street elevations. The footprints, bank and bridge come from the
// existing database. The decorative modules never participate in routing.
const NanFrontages=(()=>{
  const {dist,mix,inside}=GameLevels,N=GameNature,T=THREE;
  const retail=new Set([384122639,384122641,246845822,552939196,552938373,246808690]);
  function build({G,box,ball,beam,item,shadow,planeG,mat,offset,at,tri,quad,solidAt}){
    const random=N.seeded(41277);
    const canvasMaterial=(key,c)=>{
      const map=N.texture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
      mat[key]=new T.MeshLambertMaterial({map});
    };
    // Repeating recessed shop interiors baked to a single atlas per style.
    const names=['กาแฟคั่ว','ผ้าทอ','ร้านข้าวซอย','ของฝาก','ชาเหนือ','จักรยาน'];
    const paint=['#245950','#834238','#34516a','#8c562d','#48583d','#543c34'];
    for(let j=0;j<names.length;j++){
      const c=N.canvas(512,384);
      const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
      rect(0,0,512,384,'#241e1b');
      const glow=c.createRadialGradient(265,180,32,250,180,230);
      glow.addColorStop(0,'#a26f42');glow.addColorStop(1,'#201712');
      rect(28,98,456,268,glow);
      for(let row=0;row<4;row++){
        for(let col=0;col<22;col++){
          const h=9+random()*25;
          rect(46+col*19,176+row*47-h,9+random()*7,h,'hsl('+random()*60+',37%,'+(21+random()*35)+'%)');
        }
        rect(29,176+row*47,454,7,'#402919');
      }
      for(const x of [18,169,334]){
        rect(x,88,150,267,'rgba(55,92,97,.31)');
        rect(x,88,9,287,'#281f19');
        rect(x+9,88,3,287,'#a67c55');
        rect(x+51,116,41,8,'#ffe19e');
      }
      rect(18,268,476,87,'#633e29');
      for(let x=24;x<496;x+=11)rect(x,269,3,87,'#4a301d');
      rect(10,263,492,9,'#b79060');
      rect(8,6,496,85,paint[j]);c.strokeStyle='#dcbf82';c.lineWidth=3;c.strokeRect(15,12,482,72);
      c.fillStyle='#ffedbe';c.font='bold 52px Mali';c.textAlign='center';c.fillText(names[j],256,66,397);
      canvasMaterial('shop'+j,c);
    }
    const pot=(p,a)=>{
      box(p,.24,.53,.56,.52,0x9d4d30,a);box(p,.47,.6,.1,.6,0xc97642,a);
      for(let j=0;j<3;j++)item(planeG,'canopy',0xd2e979,p,.89,1.22,1.46,1,a+j*1.06,-.25);
      shadow(p,1.6,1.3);
    };
    // A pitched roof whose ridge follows the selected building axis.
    function gable(p,a,w,d,y,rise,col,face){
      const v=(x,z,h)=>[...offset(p,a,x,z),y+h],l=d/2+.48;
      for(const s of [-1,1]){
        const x=s*(w/2+.66);
        quad('roof',col,v(x,-l,0),v(0,-l,rise),v(0,l,rise),v(x,l,0),3);
        box(offset(p,a,x,0),y-.12,.16,.29,2*l,0x51382b,a);
        tri('slate',face,v(-w/2,s*d/2,0),v(w/2,s*d/2,0),v(0,s*d/2,rise),4);
        for(const k of [-1,1])beam(v(0,s*l,rise),y+rise,v(x*k,s*l,0),y,.1,0xecd6ac);
      }
      box(p,y+rise,.34,.22,2*l+.28,0x673628,a);
    }
    // Front (+Z) is the outer normal of a measured polygon edge. Include
    // side elevations at street corners. Keep awnings outside the road.
    function decorate(area,h){
      const {ring:r,id,kind}=area;
      if(kind==='museum'){
        gable(mix(r[0],r[6],.5),0,18.6,46.5,h,5.4,0x933929,0xffdb8d);
        gable(mix(r[2],r[4],.5),Math.PI/2,16,20,h,4.8,0x943d25,0xffda8b);
      }
      if(!retail.has(id)&&kind!=='museum'&&kind!=='terminal')return;
      for(let i=0;i<r.length;i++){
        const u=r[i],v=r[(i+1)%r.length],len=dist(u,v),m=mix(u,v,.5);
        let a=Math.atan2(u[1]-v[1],v[0]-u[0]);
        if(inside(offset(m,a,0,.3),r))a+=Math.PI;
        const P=(x,z)=>offset(m,a,x,z);
        const B=(x,y,z,w,h,d,c,k)=>box(P(x,z),y,w,h,d,c,a,k);
        if(kind==='terminal'){
          if(P(0,1)[0]<=m[0]||len<70)continue;
          B(0,5,4,len,1,9.2,0xddddce);B(0,4.76,8.61,len,.46,.2,0x444a50);
          B(0,2.25,.46,len,4.48,.14,0x334553);
          B(0,.05,4,len,.26,9,0xcea28b);
          for(let x=1-len/2;x<len/2;x+=4){
            B(x,2.36,.58,.14,4.7,.16,0xc9c6bf);
            B(x,2.25,6.9,.55,4.6,.55,0xd7d3c4);
          }
          continue;
        }
        if(len<7||G.clearance(m)>19&&kind!=='museum')continue;
        const museum=kind==='museum',n=Math.max(2,Math.round(len/4.6)),w=len/n;
        const timber=museum?0xf4ecce:id%2?0x5f3826:0x895132;
        if(!museum&&len<30&&len>14){
          const depth=dist(r[(i+2)%r.length],v);
          if(len<depth)gable(P(0,-depth/2),a,len,depth,h,3.1,0x824532,timber);
        }
        for(let j=0;j<n;j++){
          const x=(j+.5)*w-len/2,style=(id+3*i+5*j+Math.floor(j/5)*3)%6;
          if([-1,0,1].some(s=>G.clearance(P(x+s*w/2,2.06))<.6))continue;
          B(x,.025,1.01,w,.26,2.17,0xb39f83);
          B(x,3.22,.9,w,.24,2.17,timber,'wood');
          B(x,3.08,1.93,w,.28,.15,timber);
          B(x,6.34,.86,w,.2,2.3,museum?0x9d4c32:0x4c3b32);
          for(const t of [-1,1]){
            const dx=x+t*(w/2-.07);
            B(dx,3.24,1.7,.17,6.46,.19,timber);
            B(dx,.38,1.7,.25,.73,.25,0x87796c);
            beam(P(dx,1.7),5.62,P(dx-t*.67,1.7),6.29,.057,timber);
          }
          for(const y of [3.53,4.29])B(x,y,1.72,w,.104,.12,timber);
          for(let k=1;k<16;k++)B(x-w/2+k*w/16,3.9,1.71,.054,.8,.061,timber);
          if(museum)continue;
          apron(P,x,w);
          if(j%5===1&&G.clearance(P(x,2.66))>1.25)parked(P(x,2.66),a+.12,style%2?0xd98220:0x215e5c);
          item(planeG,'shop'+style,0xffffff,P(x,.48),1.59,w-.24,2.89,1,a);
          for(const t of [-1,1]){
            B(x+t*(w/2-.26),1.59,.55,.35,2.87,.14,timber,'wood');
            B(x+t*.94,4.95,.21,.74,1.95,.16,0x493022,'wood');
          }
          if(style===2||style===4){
            // Closed folding timber shutters break up the shop rhythm.
            B(x,1.23,.67,w-.39,2.26,.18,style===2?0x76452c:0x527169,'wood');
            for(let k=-2;k<=2;k++)B(x+k*w/6,1.23,.79,.041,2.26,.044,0x352519);
            B(x,1.25,.83,.24,.07,.08,0xad9559);
          }
          if(style%3===0){
            for(let k=0;k<8;k++){
              const dx=x+w*((k+.5)/8-.5),c=k%2?(style?0xa14128:0x417765):0xeac897;
              item(planeG,'plain',c,P(dx,1.57),2.88,w/8,1.52,1,a,-1.22);
              B(dx,2.55,2.28,w/8,.18,.036,c);
            }
          }else{
            const lamp=P(x+.96,1.83);
            beam(lamp,3.1,lamp,2.7,.016,0x34281d);
            ball(lamp,2.52,.24,.3,.24,0xcb3b1f);
            B(x+.96,2.17,1.83,.09,.22,.09,0xf4ac49);
          }
          if(j%2===0)pot(P(x-w*.36,1.18),a);
          shadow(P(x,1.15),w*1.53,4.8,a);
        }
      }
    }
    function bridge(e){
      const a=Math.atan2(e.dx,e.dy),w=e.r.width/2;
      // The map has a second centreline across the west abutment. Keep
      // railings off that carriageway even without a shared OSM node.
      let end=e.len;
      while(end>0&&[-1,1].some(side=>G.clearance(at(e,end,side*(w+.88)),e)<1.1))end-=.5;
      for(let s=0;s<end;s+=10){
        const l=Math.min(10,end-s),q=s+l/2;
        box(at(e,q),-.3,2*w+3.45,.55,l,0x938a7e,a);
        for(const side of [-1,1]){
          const point=x=>at(e,q,side*(w+x));
          box(point(.88),.05,1.69,.24,l,0xd8cebb,a);
          box(point(.11),.16,.16,.16,l,0xf5ede0,a);
          for(const y of [.4,.84,1.22])box(point(1.6),y,.19,.15,l,0xe2ddca,a);
          for(let k=1;k<l;k+=2)box(at(e,s+k,side*(w+1.6)),.69,.28,1.22,.24,0xd5cdbd,a);
        }
      }
    }
    function steps(){
      const ring=G.raw.river,center=G.places.find(o=>o.id==='bridge').p;
      for(let i=1;i<ring.length;i++){
        const u=ring[i-1],v=ring[i],l=dist(u,v);
        if(dist(u,center)>320||l>230||l<2)continue;
        const a=Math.atan2(v[0]-u[0],v[1]-u[1]);
        const dir=inside(offset(mix(u,v,.5),a,.25,0),ring)?1:-1;
        const n=Math.ceil(l/5);
        for(let j=0;j<n;j++){
          const p=mix(u,v,(j+.5)/n);
          if(G.clearance(p)<11)continue;
          for(let k=0;k<6;k++){
            box(offset(p,a,dir*(2.55-k*.82),0),-.99+k*.26,.89,.87,l/n+.03,
              j%4===0?0x999482:0xb0a995,a);
          }
          box(offset(p,a,-dir*2.8,0),.53,2.03,.31,l/n+.02,0xc3b496,a);
        }
      }
    }
    // Only a short decorative verge, not an entrance or a claimed property line.
    function verge(s,planter){
      const a=Math.atan2(s.look[0]-s.p[0],s.look[1]-s.p[1]);
      const campus=s.id==='campus',airport=s.id==='airport';
      const P=(x,z)=>offset(s.p,a,x,z);
      const B=(x,y,z,w,h,d,c,m)=>box(P(x,z),y,w,h,d,c,a,m);
      const stone=campus?0x433a32:airport?0x959d99:0xefece3;
      for(const sign of [-1,1]){
        for(let j=0;j<9;j++){
          const x=sign*(6+j*3.2),z=campus?18:11.3;
          if(G.clearance(P(x,z))<3||solidAt(P(x,z),2))continue;
          B(x,.14,z,3.21,.56,.56,stone,'stucco');
          B(x,.44,z,3.22,.092,.65,0xc5bc9a);
          B(x+1.55,.98,z,.21,2.18,.31,stone);
          for(const h of [.58,1.62])B(x,h,z,3.22,.065,.07,0x434a46);
          for(let l=-6;l<=6;l++)B(x+l*.238,1.12,z,.045,1.33,.055,0x364043);
          if((j%3===0||j===8)&&!airport){
            B(x+1.55,1.12,z,.5,2.45,.61,stone,'stucco');
            B(x+1.55,2.38,z,.67,.12,.8,0xd0b994);
            ball(P(x+1.55,z),2.62,.195,.21,.195,0xf5e5c0);
          }
          if(!airport)for(let u=-1;u<=1;u++)planter(P(x+u,z-.81),a);
        }
        if(airport)for(const x of [8,18,27]){
          const p=P(sign*x,16);
          if(G.clearance(p)<3.7||solidAt(p,3))continue;
          const h=6.4+random()*2;
          beam(p,-.2,p,h,.17,0x87684b,'bark');shadow(p,4.8,4);
          for(let j=0;j<18;j++){
            const angle=j*2.4,len=2.15+random()*1.5;
            const point=(k,t)=>[...offset(p,angle,t*Math.sin(Math.PI*k),len*k),
              h+Math.sin(k*2.85)*1.13+k*(j/7-1.82)];
            for(let l=0;l<5;l++){
              const u=l/5,v=u+.2;
              for(const side of [-1,1])quad('grass',j%2?0x527031:0x74993c,
                point(u,0),point(v,0),point(v,side*.34),point(u,side*.34),1.4);
            }
          }
        }
      }
    }
    // Paving between the shop threshold and the public sidewalk. Sample at
    // each joint to trim the apron at bends. No routing geometry is added.
    function apron(P,x,w){
      const edge=u=>{
        let d=2;
        while(d<10&&G.clearance(P(u,d+.25))>.45)d+=.25;
        return [...P(u,d),-.083];
      };
      const l=x-w/2,r=x+w/2;
      quad('slate',0xc6b299,[...P(l,.33),-.083],[...P(r,.33),-.083],edge(r),edge(l),3.5);
    }
    function parked(p,a,c){
      const Q=(x,z=0)=>offset(p,a,x,z);
      for(const side of [-1,1]){
        let old=Q(side*.53),y=.68;
        for(let i=1;i<=16;i++){
          const t=i*Math.PI/8,q=Q(side*.53+.32*Math.sin(t)),h=.36+.32*Math.cos(t);
          beam(old,y,q,h,.024,0x272622);old=q;y=h;
          if(i%4===0)beam(q,h,Q(side*.53),.36,.006,0x989788);
        }
      }
      for(const [x,y,z,h]of [[-.53,.36,-.16,.81],[-.53,.36,0,.32],[0,.32,-.18,.91],
        [.39,.76,-.16,.81],[0,.32,.39,.76],[.53,.36,.33,.96]])beam(Q(x),y,Q(z),h,.024,c);
      beam(Q(.33,-.21),.96,Q(.33,.21),.96,.022,0x262627);
      box(Q(-.18),.92,.23,.073,.14,0x33261d,a);
      shadow(p,2.6,.75,a);
    }
    function gardens({shadeTree,planter}){
      // Keep the centre of the square open. A contrasting double border
      // follows the OSM plaza and low seats stay well behind the kerb.
      const area=id=>G.raw.areas.find(a=>a.id===id).ring;
      const square=area(246657148);
      const strip=(u,v,y,h,width,col)=>{
        const a=Math.atan2(v[0]-u[0],v[1]-u[1]);
        box(mix(u,v,.5),y,width,h,dist(u,v),col,a);
      };
      for(let i=0;i<square.length;i++){
        const inner=(j,k)=>mix(square[j%square.length],[1,23],k);
        for(const k of [.065,.099])strip(inner(i,k),inner(i+1,k),-.026,.014,.33,0x9b583c);
      }
      // Low plaster wall, split at sight lines. Use a shallow cap and
      // contrasting plinth with reveals between the pillars.
      function wall(p,a,n){
        const Q=(x,z=0)=>offset(p,a,x,z);
        for(let i=-n;i<n;i++){
          const x=i*2.55;
          if(Math.abs(x+1.275)<3||G.clearance(Q(x+1.275))<2.2)continue;
          const b=Q(x+1.275);
          box(b,.41,2.56,.94,.24,0xeedfc6,a,'stucco');
          box(b,.12,2.56,.29,.32,0x95745a,a);
          box(b,.94,2.56,.13,.37,0xfff1dc,a);
          box(b,.58,2.17,.34,.255,0xc9b69c,a);
          for(const y of [.39,.78])box(b,y,2.31,.05,.32,0xffffe8,a);
          const pillar=t=>{
            box(Q(t),.59,.42,1.4,.42,0xf6e8cd,a);
            box(Q(t),1.29,.54,.13,.54,0xffefd9,a);
            ball(Q(t),1.49,.16,.2,.16,0xe2d4b6);
          };
          pillar(x);if(i===n-1||i===-2)pillar(x+2.55);
        }
      }
      wall([29.5,-107],1.7,11);
      wall([21.6,93],1.63,12);
      wall([1955,1830],1.96,8);
      for(const [x,z,h] of [[-13,5,10],[-12,38,11],[16,44,8],[46,12,10],[50,29,11],
        [8,71,9],[13,112,10],[40,-80,9],[36,-128,11],[48,-145,13],
        [-113,-121,14],[-80,-127,13],[-63,-106,11],[-87,-57,10],
        [-2223,630,11],[-2205,665,12],[-2231,643,10],[1948,1808,10],[1949,1849,12]]){
        if(G.clearance([x,z])>3&&!solidAt([x,z],2))shadeTree([x,z],h);
      }
      for(const [x,z,a,n] of [[19,92,1.63,12],[31,-107,1.7,12],[-98,-129,0,9]]){
        for(let j=-n;j<=n;j++){
          if(Math.abs(j)<3)continue;
          const p=offset([x,z],a,j*1.69,0);
          if(G.clearance(p)>1.8&&!solidAt(p,1))planter(p,a);
        }
      }
      for(const s of [-1,1])for(let j=0;j<4;j++)pot([17.4-j*1.62,93+s*5.6],0);
      // A brickwork name board and overhanging tiled cap at the museum.
      const m=[-91,-141],a=Math.PI;
      box(m,1.21,7.2,2.68,.44,0x964d2c,a);
      for(let j=0;j<17;j++)for(let k=0;k<16;k++){
        const p=offset(m,a,(k-7.5)*.416+(j%2)*.19,.238);
        box(p,.09+j*.145,.406,.133,.05,[0xb7643f,0xc87b4a,0xa75832][(j+2*k)%3],a);
      }
      for(const s of [-1,1]){
        const q=offset(m,a,3.52*s,0);
        box(q,1.31,.48,2.86,.6,0xeee3c8);
        box(q,2.66,.63,.25,.79,0xffefdd);
        quad('roof',0x8d472f,[m[0]-4,m[1],3.41],[m[0]+4,m[1],3.41],
          [m[0]+4,m[1]+s,2.75],[m[0]-4,m[1]+s,2.75],2);
      }
      const c=N.canvas(1024,244);
      c.fillStyle='#1f2021';c.textAlign='center';c.font='700 64px Mali';
      c.fillText(G.places.find(p=>p.id==='museum').name,512,105,980);
      c.font='bold 40px sans-serif';c.fillText('NAN NATIONAL MUSEUM',512,178);
      canvasMaterial('museumName',c);mat.museumName.alphaTest=.45;
      item(planeG,'museumName',0xffffff,offset(m,a,0,.285),1.36,6.38,1.52,1,a);
      // Model only external fencing and foliage at the northern stops.
      for(const s of G.places.filter(o=>['airport','campus','nan'].includes(o.id))){
        verge(s,planter);
        const yaw=GameLevels.yaw(s.loc);
        const side=dist(offset(s.p,yaw,5,0),s.look)<dist(offset(s.p,yaw,-5,0),s.look)?1:-1;
        for(let j=-4;j<=4;j++){
          if(!j)continue;
          const p=offset(s.p,yaw,side*14,11*j);
          if(G.clearance(p)>3&&!solidAt(p,2))shadeTree(p,9+random()*4);
        }
      }
    }
    return {decorate,bridge,steps,gardens};
  }
  return {build,retail};
})();
