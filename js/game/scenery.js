// Geometry is batched into 100 m cells. The city database stays in memory, only
// nearby cells are submitted to WebGL. World X faces east, Z faces south.
const CityScene=(()=>{
  const T=THREE,N=GameNature,{inside,dist,mix,project}=GameLevels;
  const TAU=Math.PI*2;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  // Scenic relief only. The extract does not supply a measured height profile.
  const height=(x,z)=>33*smooth((-x-1730)/500)+11*smooth((z-800)/985)
    +12*smooth((x-1925)/163)*smooth((z-1670)/165);
  const offset=(p,a,x,z)=>[p[0]+Math.cos(a)*x+Math.sin(a)*z,p[1]-Math.sin(a)*x+Math.cos(a)*z];
  const middle=r=>[0,1].map(i=>r.reduce((v,p)=>v+p[i],0)/r.length);
  const boxG=new T.BoxGeometry(),planeG=new T.PlaneGeometry(),poleG=new T.CylinderGeometry(1,1,1,8);
  const roundG=new T.SphereGeometry(1,10,6),discG=new T.CircleGeometry(1,20).rotateX(-Math.PI/2);
  function build(scene,G){
    const rand=N.seeded(171025),cells=new Map(),solids=[],areas=G.raw.areas;
    // Reject most polygon queries with a bounding box before checking each edge.
    const bounds=new WeakMap();
    function nearby(p,ring,pad=0){
      let b=bounds.get(ring);
      if(!b){
        b=[Infinity,Infinity,-Infinity,-Infinity];
        for(const [x,z] of ring){
          b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],z);
          b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],z);
        }
        bounds.set(ring,b);
      }
      return p[0]>=b[0]-pad&&p[0]<=b[2]+pad&&p[1]>=b[1]-pad&&p[1]<=b[3]+pad;
    }
    const contains=(p,r)=>nearby(p,r)&&inside(p,r);
    const mesh=(map,options={})=>new T.MeshLambertMaterial({map,side:T.DoubleSide,...options});
    const mat={plain:mesh(null),gold:new T.MeshPhongMaterial({color:0xffcf55,specular:0xfff4b1,shininess:24,side:T.DoubleSide}),
      light:new T.MeshBasicMaterial({color:0xffefbd}),shade:new T.MeshBasicMaterial({color:0x000000,map:N.shadow(),transparent:true,depthWrite:false,side:T.DoubleSide}),
      marking:mesh(null,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})};
    const color=new T.Color(),temp=new T.Object3D(),up=new T.Vector3(0,1,0);
    for(const key of ['grass','slate','roof'])mat[key]=mesh(N.tile(key),{vertexColors:true});
    Object.assign(mat,NanSurfaces.paving());
    mat.stucco=NanSurfaces.finish('stucco');
    mat.wood=NanSurfaces.finish('wood');
    mat.river=NanSurfaces.river(mat.road.userData.surface);
    const leaves=[N.crown(358),N.crown(96),N.crown(555,true),N.tuft()];
    leaves.forEach((map,i)=>mat['leaf'+i]=mesh(map,{alphaTest:.43}));
    let market=false;
    const stalls=[];
    const cell=p=>{
      const x=Math.floor(p[0]/100),z=Math.floor(p[1]/100),id=x+'_'+z;
      if(!cells.has(id))cells.set(id,{p:[x*100+50,z*100+50],instances:new Map(),tris:new Map(),group:new T.Group()});
      return cells.get(id);
    };
    // One draw per geometry/material pair in a cell, including all trunks, lamps and foliage.
    function add(geom,m,c){
      const g=cell([temp.position.x,temp.position.z]),id=geom.id+'-'+m+(market?'-market':'');
      if(!g.instances.has(id))g.instances.set(id,{geom,m,market,list:[]});
      temp.updateMatrix();g.instances.get(id).list.push([temp.matrix.clone(),c]);
    }
    function item(geom,m,c,p,y,w,h,d,ang=0,tilt=0){
      temp.position.set(p[0],height(...p)+y,p[1]);temp.scale.set(w,h,d);
      temp.rotation.set(tilt,ang,0,'YXZ');add(geom,m,c);
    }
    function box(p,y,w,h,d,c,a=0,m='plain'){item(boxG,m,c,p,y,w,h,d,a)}
    function ball(p,y,w,h,d,c,m='plain'){item(roundG,m,c,p,y,w,h,d)}
    function beam(p,y,q,b,r,c,m='plain'){
      const A=new T.Vector3(p[0],height(...p)+y,p[1]),B=new T.Vector3(q[0],height(...q)+b,q[1]);
      temp.position.lerpVectors(A,B,.5);temp.scale.set(r,A.distanceTo(B),r);
      temp.quaternion.setFromUnitVectors(up,B.sub(A).normalize());add(poleG,m,c);
    }
    function shadow(p,w,d=w,a=0){
      item(planeG,'shade',0xffffff,p,.073,w,d,1,a,-Math.PI/2);
    }
    function tri(kind,c,A,B,C,scale=1,uv=null){
      const g=cell(A).tris;
      if(!g.has(kind))g.set(kind,{pos:[],uv:[],co:[],across:[]});
      const b=g.get(kind);color.set(c);
      let i=0;
      for(const [x,z,y,lateral=0] of [A,B,C]){
        if(kind==="road")b.across.push(lateral);
        b.pos.push(x,height(x,z)+y,z);b.co.push(color.r,color.g,color.b);
        b.uv.push(...(uv?uv[i++]:[x/scale,z/scale]));
      }
    }
    function quad(kind,c,A,B,C,D,scale=1){
      tri(kind,c,A,B,C,scale);tri(kind,c,A,C,D,scale);
    }
    function surface(r,y,c,m='slate',s=3){
      const pts=r.map(([x,z])=>new T.Vector2(x,z));
      for(const f of T.ShapeUtils.triangulateShape(pts,[])){
        const [A,B,C]=f.map(i=>[...r[i],y]);tri(m,c,A,B,C,s);
      }
    }
    // Local terrain follows the same height function as the road mesh.
    const terrain=new Set();
    for(const e of G.edges)for(let j=0;j<=Math.ceil(e.len/70);j++){
      const [x,z]=mix(e.a,e.b,j/Math.ceil(e.len/70));
      for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)terrain.add((Math.floor(x/100)+a)+','+(Math.floor(z/100)+b));
    }
    for(const id of terrain){
      const [x,z]=id.split(',').map(v=>+v*100);
      const step=x<=-1700||x>=1800?10:x>300&&x<1300&&z<500&&z>-300?10:25;
      for(let i=x;i<x+100;i+=step)for(let j=z;j<z+100;j+=step){
        const h=(u,v)=>contains([u,v],G.raw.river)?-3:-.22;
        quad('grass',0x73834b,[i,j,h(i,j)],[i+step,j,h(i+step,j)],[i+step,j+step,h(i+step,j+step)],[i,j+step,h(i,j+step)],6);
      }
    }
    surface(G.raw.river,-.68,0xadcacf,'river',9);
    // Low riverbank vegetation follows the two banks and leaves bridge decks clear.
    const riverSeed=N.seeded(842);
    for(let i=1;i<G.raw.river.length;i++){
      const a=G.raw.river[i-1],b=G.raw.river[i];
      if(dist(a,G.places[5].p)>330||dist(a,b)>260)continue;
      for(let j=0;j<dist(a,b);j+=5+riverSeed()*6){
        const p=mix(a,b,j/dist(a,b));
        if(G.clearance(p)<6)continue;
        const h=5+riverSeed()*8;
        const normal=Math.atan2(b[0]-a[0],b[1]-a[1]);
        const sign=contains(offset(p,normal,1,0),G.raw.river)?-1:1;
        const bank=offset(p,normal,sign*(5+riverSeed()*7),0);
        if(G.clearance(bank)<3||contains(bank,G.raw.river))continue;
        beam(bank,-2,bank,h*.48,.12,0x4c3e31);
        for(let k=0;k<2;k++)item(planeG,'leaf0',0x89ac76,bank,h*.56,h,h,1,k*Math.PI/2);
      }
    }
    function strip(e,s,t,x,w,h,c,m,repeat){
      const at=(o,l)=>[e.a[0]+e.dy*o+e.dx*l,e.a[1]-e.dx*o+e.dy*l,h,2*o/e.r.width];
      quad(m,c,at(x-w/2,s),at(x+w/2,s),at(x+w/2,t),at(x-w/2,t),repeat);
    }
    const at=(e,s,x=0)=>[e.a[0]+e.dx*s+e.dy*x,e.a[1]+e.dy*s-e.dx*x];
    const junction=n=>G.adj.get(n).length>2;
    const blocked=(p,r)=>G.clearance(p)<r||contains(p,G.raw.river)||
      areas.some(a=>a.kind!=='park'&&contains(p,a.ring));
    const streetArt=NanFrontages.build({G,box,ball,beam,item,shadow,planeG,mat,offset,at,tri,quad,solidAt});
    streetArt.steps();
    for(const e of G.edges){
      const {r,len}=e,w=r.width,a=Math.atan2(e.dx,e.dy),bridge=r.bridge&&len>80;
      const busy=r.type==='primary'||r.type==='secondary'||r.type==='trunk';
      for(let s=0;s<len;s+=5){
        const t=Math.min(len,s+5);
        if(!bridge)strip(e,s,t,0,w+2.9,-.04,0xc6b8a0,'slate',3);
        strip(e,s,t,0,w,0,bridge?0x878482:0x585a5d,'road',5.5);
        for(const side of [-1,1]){
          if(G.clearance(at(e,(s+t)*.5,side*(w/2-.33)),e)>.01||bridge)
            strip(e,s,t,side*(w/2-.28),.108,.007,0xece8dc,'paint');
        }
      }
      // Round joins use the same material and world UV as the carriageway.
      for(const p of [e.a,e.b]){
        const ring=Array.from({length:18},(_,i)=>offset(p,i*TAU/18,w*.5,0));
        surface(ring,-.008,0x585a5d,'road',5.5);
      }
      if(!r.one&&w>6){
        for(let s=junction(e.u)?7:1;s<len-(junction(e.v)?6:1);s+=7.8)
          strip(e,s,Math.min(s+3.6,len),0,.145,.009,0xe9982e,'paint');
      }
      if(busy&&len>28&&junction(e.u)&&!bridge){
        for(let x=-w*.39;x<w*.44;x+=.86)strip(e,6.9,9.45,x,.47,.012,0xf6f1db,'paint');
      }
      for(const side of [-1,1]){
        if(bridge){
          if(side===1)streetArt.bridge(e);
        }else if(e.a[0]>-850&&e.a[0]<800){
          // Break the kerb wherever another carriageway crosses the sample.
          for(let s=1;s<len-.8;s+=2){
            const p=at(e,s,side*(w/2+.08));
            if(G.clearance(p,e)>.6&&G.clearance(p)>-.12){
              box(p,.035,.18,.18,1.96,busy&&Math.floor(s/2)%2?0xa33d30:0xe8e3d3,a);
            }
          }
        }
        for(let s=11+rand()*16;s<len;s+=29+rand()*9){
          const p=at(e,s,side*(w/2+(bridge?.42:1.3)));
          if(!bridge&&(blocked(p,.42)||vista(p)))continue;
          const q=at(e,s,side*(w/2-1));
          beam(p,0,p,6.1,.072,0x454945);beam(p,5.6,q,6.4,.055,0x424544);
          box(q,6.34,.77,.12,.33,0x263337,a);
          box(q,6.26,.58,.06,.3,0xfff2bc,a,'light');
          if(!bridge){
            const b=offset(p,a,.48*side,0);
            beam(p,4.82,b,4.82,.035,0x483222);
            ball(b,4.31,.28,.42,.28,0xec5b2c);box(b,3.77,.15,.26,.15,0xf7bc3a,a);
          }
        }
      }
    }
    for(const [id,p] of Object.entries(G.raw.points)){
      if(G.adj.get(+id)?.length<3)continue;
      if(Math.abs(p[0])>680||Math.abs(p[1])>200)continue;
      const b=[p[0]-6.4,p[1]+6.6];
      if(blocked(b,.5))continue;
      beam(b,0,b,4.9,.07,0x353d3d);
      for(const yaw of [0,Math.PI/2]){
        box(b,4.1,.5,1.28,.49,0x242b31,yaw);
        for(let i=0;i<3;i++)ball(offset(b,yaw,0,-.265),4.48-i*.37,.13,.13,.12,i===2?0x52edb1:0x452828,i===2?'light':'plain');
      }
    }
    function curb(r){
      for(let i=0;i<r.length;i++){
        const p=r[i],q=r[(i+1)%r.length],a=Math.atan2(q[0]-p[0],q[1]-p[1]);
        const n=Math.ceil(dist(p,q)/2.45),w=dist(p,q)/n;
        for(let j=0;j<n;j++){
          const b=mix(p,q,(j+.5)/n);
          if(G.clearance(b)<w*.5+.33)continue;
          box(b,.48,.27,1.12,w+.03,0xfcf7df,a);box(b,1.08,.37,.14,w+.03,0xb25130,a);
          const v=mix(p,q,j/n);
          box(v,.68,.42,1.42,.42,0xfff6d9,a);box(v,1.4,.46,.1,.46,0xd59432,a);
        }
      }
    }
    function solidAt(p,pad=0){
      return solids.some(r=>nearby(p,r,pad)&&(inside(p,r)||pad&&r.some((v,i)=>{
        const b=r[(i+1)%r.length];return dist(p,mix(v,b,project(p,v,b)))<pad;
      })));
    }
    function building({ring:r,kind,id,use,levels,height:metres}){
      solids.push(r);
      const row=NanFrontages.retail.has(id);
      const museum=kind==='museum',shop=use==='retail'||row,isRoof=use==='roof';
      const floors=levels|| (metres?Math.max(1,Math.floor(metres/3)):isRoof?1:
        (museum||shop||kind==='terminal'||use==='university'||id%3===0?2:1));
      const h=metres||floors*3.15+.48,storey=(h-.48)/floors;
      const timber=!museum&&!isRoof&&kind==='building'&&(id%3===0||row);
      const glass=[0x203238,0x263535,0x272d30,0x223843][id%4];
      const wall=museum?0xffce69:[0xf1dbc0,0xeae1d0,0xc1956b,0xc1ded7,0xf4d39b][Math.floor(rand()*5)];
      const roof=museum?0x9b402a:rand()<.5?0x904228:0x565752;
      surface(r,h+.02,roof,'roof',4);
      for(let i=0;i<r.length;i++){
        const p=r[i],q=r[(i+1)%r.length],len=dist(p,q),a=Math.atan2(q[0]-p[0],q[1]-p[1]);
        if(len<.05)continue;
        const m=mix(p,q,.5);
        if(isRoof){
          box(p,h*.5,.19,h,.19,0x595650);
          box(m,h-.18,.23,.36,len+.12,roof,a);
          continue;
        }
        box(m,h/2-.1,.16,h+.2,len+.06,timber?0x895b3f:wall,a,timber?'wood':'stucco');
        box(m,.16,.28,.33,len,0x756c5e,a);
        box(p,h*.49,.29,h,.29,timber?0x442e22:0xe6d8c1,a);
        // Corbels, rain drip and deep shade give relief to the street elevation.
        box(m,h-.42,.79,.12,len+.3,0x433326,a);
        if(G.clearance(m)>1.3){
          box(m,h-.26,1.48,.12,len+.47,roof,a,'wood');
          if(shop&&!row)box(m,2.78,2.3,.23,len,[0x733c31,0x3a6058,0x9a7847][id%3],a);
        }
        box(m,h-.12,.56,.38,len+.21,roof,a);
        for(let f=0;f<floors;f++){
          box(m,f*storey+.3,.3,.19,len+.12,0x715440,a);
          if(len<2.35)continue;
          const n=Math.floor(len/(kind==='terminal'?5.6:2.35));
          for(let t=0;t<n;t++){
            const v=mix(p,q,(t+.5)/n);
            box(v,1.98+f*storey,.21,1.72,1.28,0x67402d,a);
            box(v,1.97+f*storey,.23,1.48,1.02,glass,a);
            box(v,2.49+f*storey,.234,.41,1.02,0x4b5c5d,a);
            box(v,2.27+f*storey,.254,.051,1.07,0xbfb398,a);
            box(v,1.12+f*storey,.41,.12,1.42,0x635146,a);
            if(shop||timber)for(const s of [-1,1]){
              const shutter=offset(v,a,0,.84*s);
              box(shutter,2+f*storey,.27,1.66,.422,0x664332,a,'wood');
              for(let k=0;k<4;k++)box(shutter,1.4+f*storey+k*.351,.29,.047,.44,0x412719,a);
            }
            box(v,2+f*storey,.24,1.68,.058,0xffdfaa,a);
            box(v,2.88+f*storey,.67,.14,1.54,0x8c4935,a);
          }
        }
      }
      streetArt.decorate({ring:r,id,kind},h);
    }
    // A simplified four-sided viharn. The silhouette is symbolic where OSM supplies
    // only a compound polygon. No visitor routes are generated from this mesh.
    function hall(p,ang,k,cross){
      const local=(x,z)=>offset(p,ang,x*k,z*k);
      const base=[local(-5,-9),local(5,-9),local(5,9),local(-5,9)];
      solids.push(base);
      for(let wing=0;wing<(cross?4:2);wing++){
        const a=ang+wing*(cross?Math.PI/2:Math.PI);
        const P=(x,z)=>offset(p,a,x*k,z*k);
        const B=(x,y,z,w,h,d,col,m)=>box(P(x,z),y*k,w*k,h*k,d*k,col,a,m);
        const line=(x,y,z,X,Y,Z,r,c)=>beam(P(x,z),y*k,P(X,Z),Y*k,r*k,c,'gold');
        B(0,.61,4.8,10.7,1.4,9.8,0xf5f0d9);B(0,1.05,4.8,10.9,.24,9.9,0xe2b877);
        B(0,4.3,4.6,9.5,6.35,9.4,0xfffae4,'stucco');B(0,7.3,4.6,10.7,.6,10.8,0x792f1b);
        B(0,3.55,9.36,3.75,4.8,.22,0xe3ae43);B(0,3.45,9.51,3.1,4.58,.18,0x542216);
        B(0,3.49,9.62,3.08,4.42,.065,0x633125,'wood');
        B(0,3.46,9.66,.04,4.48,.07,0x2a130f);
        for(let j=0;j<5;j++)B(0,6.12+j*.194,9.55,4.26-j*.54,.153,.38,
          j%2?0x742617:0xe3b353);
        for(let j=0;j<6;j++)B(0,.11+j*.22,12.65-j*.52,4.35,.25,.63,cross?0x904729:0xefe3c8);
        for(const side of [-1,1]){
          for(let i=0;i<10;i++){
            B(side*1.684,1.66+i*.421,9.66,.144,.17,.13,0xf7c45b,'gold');
            B(side*.78,1.66+i*.421,9.658,1.34,.028,.05,0x996028);
          }
          B(side*.24,3.49,9.72,.064,.37,.099,0xf5af3d,'gold');
          for(const z of [2.2,5.2,8.2]){
            B(side*4.92,2.28,z,.47,.19,1.69,0xcaaa67);
            B(side*4.91,6,z,.46,.29,1.71,0x693122);
            for(let i=-2;i<=2;i++)B(side*5.003,4.12,z+i*.176,.06,3.12,.05,0xae7749);
            B(4.78*side,4.12,z,.16,3.62,1.2,0xaf6029);B(4.92*side,4.12,z,.13,3.25,.91,0x46251e);
          }
          B(side*3.92,4.5,9.88,.62,6.4,.62,0xfffbf0);
          for(const y of [1.45,6.97,7.33])B(side*3.92,y,9.88,.73,.29,.73,0xffd360,'gold');
          // Swept gilded barge boards and layered red tile roofs.
          for(const [z0,z1,w,eave,ridge] of [[-.6,11.7,6.5,7.1,11.85],[-.9,8.3,5.9,9.5,14.1],[-1,5.9,5.3,11.6,15.75]]){
            for(let j=0;j<4;j++){
              const pt=(u,z)=>[...P(w*side*u,z),k*(ridge-(ridge-eave)*Math.pow(u,.79))];
              const A=pt(j/4,z0),D=pt(j/4,z1),C=pt((j+1)/4,z1),F=pt((j+1)/4,z0);
              quad('roof',cross?0xa9482c:j===0?0xbc4f24:0xbd4821,A,D,C,F,2.8);
              beam(D,D[2],C,C[2],.132*k,0xffee98,'gold');
            }
            line(w*side,eave,z0,w*side,eave,z1,.14,0xffe596);
            line(w*side,eave,z1,side*(w+.58),eave+1.14,z1+.21,.13,0xffefaa);
            line(0,ridge,z1,0,ridge+1.48,z1+.44,.13,0xffe898);
            line(0,ridge+1.48,z1+.44,0,ridge+2.02,z1+.94,.078,0xfff6b2);
            tri('roof',0x92331b,[...P(0,z1-.06),ridge*k],[...P(w*side,z1-.06),eave*k],[...P(0,z1-.06),eave*k],4);
            const span=ridge-eave;
            for(let j=1;j<=5;j++){
              const d=j*.13,extent=w*Math.pow(1-d,1.27);
              line(0,eave+d*span,z1,extent*side,eave+d*span,z1,.033,0xdb9b40);
              for(let l=.39;l<extent-.38;l+=.61){
                line(side*(l-.19),eave+d*span,z1,l*side,eave+d*span+.28,z1,.031,0xf2bc51);
                line(side*(l+.19),eave+d*span,z1,l*side,eave+d*span+.28,z1,.031,0xf2bc51);
              }
            }
            for(let u=0;u<7;u++){
              const x=u*w/7;
              B(side*x,eave-.11,z1,.119,.28,.24,0xe7a641,'gold');
            }
          }
          if(cross){
            // Dark sculpted balustrade, rising crest and gold scale ridges.
            const rail=(z,y,Z,Y,r,col)=>beam(P(side*2.42,z),y*k,P(side*2.42,Z),Y*k,r*k,col);
            rail(9.85,1.86,13.41,.78,.33,0x283b31);
            rail(13.41,.78,13.8,1.46,.36,0x284438);
            rail(13.8,1.46,13.64,2.17,.32,0x253a32);
            for(let j=0;j<14;j++)rail(10+j*.25,2.16-j*.077,10.18+j*.25,2.32-j*.077,.064,0xc9a054);
            for(let j=-2;j<=2;j++){
              const z=13.7+j*.17,y=2.96-.13*Math.abs(j);
              rail(13.71,2,z,y,.15,0x273b36);
              rail(z,y,z-.14,y+.27,.066,0xe6b758);
            }
            ball(P(side*2.42,13.96),2.13*k,.19,.16,.34,0x456247);
            B(side*2.39,.51,11.65,.54,.98,3.6,0xf2efe2);
          }else{
            line(side*2.36,1.66,9.97,side*2.4,.53,13.4,.19,0xf4bf44);
            line(side*2.4,.53,13.4,side*2.46,1.31,13.7,.16,0xf4bf44);
            for(let j=0;j<6;j++){
              const y=1.07+j*.113;
              line(side*2.46,y,13.69,side*2.46,y+.24,13.9+j*.04,.094-j*.009,0xffcf59);
            }
            B(side*2.39,.68,11.65,.48,1.06,3.56,0xe1d8bd);
          }
          for(let j=0;j<4;j++)B(0,.14+j*.234,5,10.9-.12*j,.118,9.8-.15*j,0xcfc3a2);
        }
      }
    }
    function pagoda(p,k){
      const ring=[ [0,7.2],[1.5,7.2],[1.7,6.7],[2.15,6.7],[2.45,5.8],[4,5.8],[4.5,5.35],
        [4.75,5.65],[5.2,5.65],[5.5,5],[6,5],[6.35,4.5],[6.8,4.9],[7.2,4.8],[8,4.2],[9.5,3.6],
        [11,3.3],[12.5,2.95],[14,2.15],[14.6,1.7],[14.95,2],[15.3,1.96],[15.6,1.55] ];
      for(let j=0;j<12;j++)ring.push([16+j*.52,1.5-j*.105],[16.25+j*.52,1.66-j*.105]);
      ring.push([22.6,.2],[24.2,.1],[24.5,.98],[24.65,.9],[25.8,.04]);
      const g=new T.LatheGeometry(ring.map(([y,r])=>new T.Vector2(r,y)),32);
      item(g,'gold',0xffdf81,p,0,k,k,k);
      for(let j=0;j<3;j++)box(p,(j+.5)*.74*k,(16-j)*k,.76*k,(16-j)*k,0xffdf89,0,'gold');
      for(const a of [-1,1])for(const b of [-1,1]){
        const v=offset(p,0,a*6.72*k,b*6.72*k);
        beam(v,1,v,5.2*k,.29*k,0xfff8ac,'gold');ball(v,5.2*k,.36*k,.55*k,.36*k,0xfff8ac,'gold');
      }
    }
    function boundary(area){
      const r=area.ring,post=area.id===247767587?0x697b7b:0xd4c6a3;
      const path=G.places.filter(s=>['airport','campus','nan'].includes(s.id));
      for(let i=0;i<r.length;i++){
        const u=r[i],v=r[(i+1)%r.length],len=dist(u,v),angle=Math.atan2(v[0]-u[0],v[1]-u[1]);
        const n=Math.ceil(len/3.8);
        for(let k=0;k<n;k++){
          const b=mix(u,v,(k+.5)/n);
          if(!path.some(s=>dist(s.p,b)<235)||G.clearance(b)<2.8)continue;
          const d=len/n;
          box(b,.22,.25,.62,d,post,angle);
          for(const y of [.65,1.19])box(b,y,.1,.071,d,0x475657,angle);
          box(mix(u,v,k/n),.77,.21,1.59,.21,post,angle);
          if(area.id!==247767587&&k%4!==0)box(b,.46,.75,.91,d,0x467536,angle);
        }
      }
    }
    for(const a of areas){
      const p=middle(a.ring);
      switch(a.kind){
        case 'boundary':boundary(a);break;
        case 'park':surface(a.ring,-.066,0x99bf65,'grass',4);break;
        case 'square':surface(a.ring,-.028,0xd1a078);break;
        case 'temple':
          surface(a.ring,-.07,0xe5d5b9);curb(a.ring);
          if(a.id===246657153)hall(p,-.045,1.16,true);
          // Long hall beside the chedi is a scenic element inside the compound.
          if(a.id===246814232)hall(offset(p,0,1,24),1.41,.97,false);
          if(a.id===246657160)hall(p,-.06,.92,false);
          break;
        case 'chedi':solids.push(a.ring);
          pagoda(p,a.id===652907726?1.82:a.id===1089032278?.67:a.id===1489166430?1.16:.8);break;
        case 'hall':hall(p,a.id===1089037554?-.22:Math.PI/2,.84,false);break;
        default:building(a);
      }
    }
    // Painted canopies and strings of lanterns at the OSM walking-street point.
    const street=G.places.find(p=>p.id==='street');
    market=true;
    const a=GameLevels.yaw(street.loc);
    for(const side of [-1,1])for(let i=-4;i<=4;i++){
      const l=(x,z)=>offset(street.p,a,side*11.6+x,i*4.55+z);
      const c=[0xbd3324,0x107368,0xf39430,0xad3e42,0x24657e][(i+4+(side===1?1:0))%5];
      if(G.clearance(l(0,0))<2.3||solidAt(l(0,0),2))continue;
      box(l(0,0),.61,2.44,1.2,3.88,0x9d633d,a);
      for(const x of [-1.27,1.27])for(const z of [-1.86,1.86])beam(l(x,z),0,l(x,z),2.8,.049,0x654529);
      for(const s of [-1,1])for(let j=-3;j<=3;j++)
        item(boxG,'plain',j%2?c:0xffefc8,l(.72*s,j*.61),2.72,1.92,.14,.619,a);
      box(l(0,0),2.9,2.07,.29,4.24,c,a);
      for(let j=-2;j<=2;j++){
        const p=l(-1.43*side,j*.76);
        item(roundG,'light',j%2?0xff4d22:0xffae27,p,2.36,.133,.212,.135);
        box(p,2.12,.047,.18,.047,0xfabe42,a);
        for(let k=0;k<4;k++)ball(l(-.94*side+rand()*.32,j*.67+rand()*.3),1.25+rand()*.1,.13,.12,.14,j%2?0xe8a928:0x81973b);
      }
    }
    market=false;
    const gardens=Phakong.plant({G,mat,at,item,box,beam,shadow,solidAt,planeG,offset,quad});
    streetArt.gardens(gardens);
    function tree(p,h,pink=false){
      const a=rand()*TAU;
      const r=.019*h;
      beam(p,-.2,offset(p,a,.32,0),h*.48,r,0x493729);
      const b=offset(p,a,.32,0);
      const k=pink?2:Math.floor(rand()*2);
      for(let j=0;j<3;j++){
        const gn=a+j*Math.PI/3;
        item(planeG,'leaf'+k,j===0?0xbed39b:0xffffff,b,h*.65,h*.89,h*.87,1,gn);
      }
      shadow(p,h*.77,h*.48,a);
    }
    function vista(p){
      for(const s of G.places){
        const d=dist(s.p,s.look);
        if(d<3)continue;
        if(dist(p,mix(s.p,s.look,project(p,s.p,s.look)))<Math.min(13,d*.31))return true;
      }
      return false;
    }
    const samples=[];
    for(const e of G.edges){
      if(e.r.bridge)continue;
      const rural=e.a[0]<-800||e.a[0]>850;
      for(const side of [-1,1]){
        for(let s=rand()*7;s<e.len;s+=rural?5+rand()*5:8+rand()*7){
          const p=at(e,s,side*(e.r.width/2+2.7+rand()*3.4));
          if(p[0]>1&&p[0]<52&&Math.abs(p[1])<172)continue;
          if(blocked(p,1.7)||solidAt(p,3.1)||vista(p))continue;
          if(samples.slice(-32).some(q=>dist(p,q)<4))continue;
          samples.push(p);tree(p,6.9+rand()*7.1,!rural&&rand()<.15);
        }
        for(let s=rand()*8;s<e.len;s+=9+rand()*10){
          const p=at(e,s,side*(14+rand()*26));
          if(!blocked(p,3)&&!solidAt(p,3.1)&&!vista(p))tree(p,9+rand()*9);
        }
        for(let s=rand()*6;s<e.len;s+=1.4+rand()*2.7){
          const p=at(e,s,side*(e.r.width/2+1.96+rand()*1.2));
          if(blocked(p,.7)||vista(p)||solidAt(p,2.7))continue;
          const h=.36+rand()*.58;
          item(planeG,'leaf3',0xa8bd70,p,h*.44,2.35,h,1,Math.atan2(e.dx,e.dy)+1.56+rand()*.44);
        }
      }
    }

    // Small roadside markers face the stopping point. They are game props,
    // never new points of interest or invented roads.
    for(const spot of G.places){
      if(!['east','west','airport','campus','nan','phumin','chang'].includes(spot.id))continue;
      const turn=Math.atan2(spot.look[0]-spot.p[0],spot.look[1]-spot.p[1]);
      const near=spot.id==='west',factor=near?1.5:1;
      let sign;
      for(const [x,z] of [[-4.8,8.7],[5,8.7],[-6,11],[7,12],[-9,7]]){
        const b=offset(spot.p,turn,x*factor,z*factor);
        if(G.clearance(b)>2.25&&!solidAt(b,2.3)){sign=b;break}
      }
      if(!sign)continue;
      const ctx=N.canvas(768,180),id='sign'+spot.id;
      ctx.fillStyle=spot.id==='campus'?'#372e2a':'#124e4a';ctx.fillRect(0,0,768,180);
      ctx.strokeStyle='#ffe59e';ctx.lineWidth=6;ctx.strokeRect(8,8,752,164);
      ctx.textAlign='center';ctx.fillStyle=spot.id==='campus'?'#f8cf69':'#fffbed';ctx.font='700 69px Mali';
      ctx.fillText(spot.id==='campus'?'มทร.ล้านนา น่าน':spot.name,384,115,696);
      const signMap=N.texture(ctx);signMap.encoding=T.sRGBEncoding;
      mat[id]=new T.MeshLambertMaterial({map:signMap});
      const a=turn+Math.PI;
      if(['campus','nan','airport'].includes(spot.id)){
        const color=spot.id==='campus'?0x4d4239:0xe1ddd5;
        box(sign,.98,4.12,2.15,.48,color,a,'stucco');
        box(sign,.27,4.28,.67,.65,0x62605a,a);
        box(sign,2.09,4.21,.13,.56,color,a);
        sign=offset(sign,a,0,.226);
      }else for(const side of [-1,1]){
        const v=offset(sign,a,side*1.45,0);
        beam(v,-.3,v,1.94,.065,0x4c3827);
      }
      box(sign,1.57,3.88,.96,.14,0x5d412b,a);
      item(planeG,id,0xffffff,offset(sign,a,0,.08),1.57,3.84,.9,1,a);
      shadow(sign,5,2,a);
    }
    // Ornamental verge trees are decorative only. Keep the road and POIs clear.
    const hedgeSeed=N.seeded(213);
    for(const s of G.places.filter(s=>['nan','campus','airport'].includes(s.id))){
      const a=Math.atan2(s.look[0]-s.p[0],s.look[1]-s.p[1]);
      for(let i=0;i<60;i++){
        const p=offset(s.p,a,hedgeSeed()*200-100,45+hedgeSeed()*85);
        if(G.clearance(p)<5||solidAt(p,3)||contains(p,G.raw.river)||vista(p))continue;
        const h=6+hedgeSeed()*14;
        beam(p,-.2,p,h*.5,.2,0x554231);
        for(let k=0;k<2;k++)item(planeG,'leaf1',0xaab78d,p,h*.64,h,h*.88,1,k*Math.PI/2);
      }
    }
    // Extra foliage frames distant monuments without covering the line of sight.
    for(const site of G.places.filter(s=>['east','west','airport','campus','nan','phumin'].includes(s.id))){
      const a=Math.atan2(site.look[0]-site.p[0],site.look[1]-site.p[1]);
      const span=Math.min(150,dist(site.p,site.look));
      for(let d=7;d<span+12;d+=7+rand()*5)for(const side of [-1,1]){
        const p=offset(site.p,a,side*(10+d*.16+rand()*7),d);
        if(G.clearance(p)>2&&!solidAt(p,2.5)&&!vista(p))tree(p,6+rand()*7,rand()<.23);
      }
    }
    for(const c of cells.values()){
      for(const {geom,m,list,market} of c.instances.values()){
        const o=new T.InstancedMesh(geom,mat[m],list.length);
        list.forEach(([matrix,col],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color.set(col))});
        if(market){o.userData.market=true;stalls.push(o)}
        o.frustumCulled=false;o.receiveShadow=true;
        if(!['shade','leaf3'].includes(m))o.layers.enable(1);
        o.castShadow=!['light','shade','leaf3'].includes(m);c.group.add(o);
      }
      for(const [key,b] of c.tris){
        const g=new T.BufferGeometry();
        for(const [tag,v,size] of [['position',b.pos,3],['uv',b.uv,2],['color',b.co,3]])g.setAttribute(tag,new T.Float32BufferAttribute(v,size));
        if(b.across.length)g.setAttribute("across",new T.Float32BufferAttribute(b.across,1));
        g.computeVertexNormals();g.computeBoundingSphere();
        const o=new T.Mesh(g,mat[key]);o.receiveShadow=true;o.castShadow=key==='roof';if(o.castShadow)o.layers.enable(1);if(key==='river')scene.add(o);else c.group.add(o);
      }
      c.instances.clear();c.tris.clear();
      c.group.visible=false;scene.add(c.group);
    }
    function focus(p,lite=false){
      for(const c of cells.values()){
        const d=dist(c.p,p);
        c.near=d<105;c.active=d<(lite?217:319);c.group.visible=c.active;
        if(!c.bounds)c.bounds=new T.Sphere(new T.Vector3(c.p[0],height(...c.p)+10,c.p[1]),83);
        if(c.group.visible)for(const obj of c.group.children){
          if(obj.isInstancedMesh&&!obj.userData.market)obj.visible=d<(lite?121:175)||obj.material===mat.gold||obj.material===mat.plain||obj.material===mat.stucco||obj.material===mat.wood||obj.material===mat.leaf0||obj.material===mat.leaf1;
        }
      }
    }
    function cull(frustum){
      for(const c of cells.values())c.group.visible=c.active&&(c.near||frustum.intersectsSphere(c.bounds));
    }
    function time(sky){for(const o of stalls)o.visible=sky==='eve'||sky==='night'}
    return {focus,solidAt,cull,time,surface:mat.road.userData.surface};
  }
  return {build,height,offset};
})();
