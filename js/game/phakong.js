// Streetscape detail follows the surveyed centreline. Furniture, planting and
// surface wear are scenery only, never routable nodes or surveyed inventory.
const Phakong=(()=>{
  const T=THREE,N=GameNature,TAU=Math.PI*2;
  function foliage(seed){
    const c=N.canvas(512),r=N.seeded(seed);
    const leaf=(x,y,d,a,col)=>{
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,d,d*(.28+r()*.22),a,0,TAU);c.fill();
    };
    // Irregular overlapping sprays with translucent sunlit tips.
    const tips=[];
    for(let i=0;i<96;i++){
      const theta=r()*TAU,d=Math.sqrt(r())*(.78+.18*Math.sin(theta*5+.2));
      const x=256+189*Math.sin(theta)*d,y=260+177*Math.cos(theta)*d;
      tips.push([x,y,28+34*r(),r()]);
    }
    tips.sort((a,b)=>b[1]-a[1]);
    for(const [x,y,l,g] of tips){
      for(let i=0;i<136;i++){
        const a=r()*TAU,d=Math.sqrt(r()),u=x+Math.sin(a)*d*l,v=y+Math.cos(a)*d*l*.81;
        const value=21+g*14+(y-v)*.32+(320-y)*.046+r()*15;
        leaf(u,v,2.1+4.5*r(),a+r(),'hsl('+(69+r()*34)+',38%,'+value+'%)');
      }
    }
    const map=N.texture(c);map.encoding=T.sRGBEncoding;map.anisotropy=2;
    return new T.MeshLambertMaterial({map,alphaTest:.53,side:T.DoubleSide,emissive:0x0e1305});
  }
  function bark(){
    const c=N.canvas(256),r=N.seeded(262);c.fillStyle='#b4a99c';c.fillRect(0,0,256,256);
    for(let j=0;j<5500;j++){
      c.fillStyle=r()<.5?'rgba(49,44,42,.22)':'rgba(239,229,198,.18)';
      const x=256*r(),y=256*r();c.fillRect(x,y,.25+r()*2,1+r()*40);
    }
    const map=N.texture(c,true);map.repeat.set(2,3);
    return new T.MeshLambertMaterial({map});
  }
  function plant({G,mat,at,item,box,beam,shadow,solidAt,planeG,offset,quad}){
    const r=N.seeded(10871),branch=new T.CylinderGeometry(.63,1,1,9);
    const up=new T.Vector3(0,1,0),dir=new T.Vector3();
    mat.litter=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    mat.bark=bark();
    mat.canopy=foliage(942);mat.canopy2=foliage(15);
    const crown=(p,y,width,height,angle,col,tilt)=>item(planeG,r()<.42?'canopy':'canopy2',col,p,y,width,height,1,angle,tilt);
    function limb(a,y,b,h,w){
      dir.set(b[0]-a[0],h-y,b[1]-a[1]);
      const len=dir.length();dir.normalize();
      item(branch,'bark',0x8c8073,GameLevels.mix(a,b,.5),(y+h)/2,w,len,w,
        Math.atan2(dir.x,dir.z),Math.acos(dir.dot(up)));
    }
    function shadeTree(p,h){
      const a=r()*TAU,base=offset(p,a,.22,.09),w=.028*h;
      const fork=offset(p,a,.25,-.06);
      shadow(p,5,5);shadow(p,2.4,2.4);
      limb(p,-.33,base,.85,w*1.5);limb(base,.81,fork,3.36,w);
      for(let j=0;j<7;j++){
        const angle=a+j*2.4,elbow=offset(fork,angle,.1,h*(.067+r()*.1));
        const y=3.88+r()*1.9;
        limb(fork,3.03,elbow,y,w*(.38+r()*.21));
        for(const s of [-1,1]){
          const turn=angle+s*(.27+r()*.64);
          const tip=offset(elbow,turn,0,h*(.093+r()*.18)),top=y+1+r()*(h-6)*.72;
          limb(elbow,y,tip,top,w*.26);
          const u=offset(tip,turn,.3,.9);
          limb(tip,top,u,top+.94,w*.13);
          const size=h*(.394+r()*.233);
          const hue=[0xb1b785,0xefecba,0xdedebc,0xa1ae8c,0xf6f2ce][Math.floor(5*r())];
          crown(u,top+1.08,size,size*.93,turn,hue,-.41);
          crown(u,top+.94,size*1.07,size*.82,turn+1.6,hue,.48+r()*.51);
        }
      }
    }
    function planter(p,a){
      const scale=.72+r()*.44;
      shadow(p,1.72,1.1,a);
      for(let j=0;j<4;j++){
        const q=offset(p,a,(r()-.5)*.47,(r()-.5)*.61);
        crown(q,.33*scale,1.58*scale,1.41*scale,a+.89*j,0xebdf9f,-.33);
      }
    }
    const pilot=G.edges.filter(e=>[76352225,1554383494].includes(e.r.id)&&e.a[1]>-190&&e.b[1]<193);
    const trunks=[],safe=(p,d)=>G.clearance(p)>d&&!solidAt(p,d);
    const near=(p,s,d)=>Math.hypot(p[0]-s[0],p[1]-s[1])<d;
    for(const e of pilot){
      const w=e.r.width/2,a=Math.atan2(e.dx,e.dy);
      // Street edge drains and a narrow ribbon of dirt at the kerb.
      for(const side of [-1,1]){
        for(let i=5;i<e.len-2;i+=17+r()*6){
          const p=at(e,i,side*(w-.57));
          if(G.clearance(p,e)<.7)continue;
          box(p,.004,.39,.012,.71,0x302e2a,a);
          for(let j=-5;j<=5;j++)box(at(e,i+j*.061,side*(w-.57)),.012,.36,.012,.029,0x746d63,a);
        }
        for(let i=0;i<e.len;i+=.21+r()*.64){
          const x=(r()>.18?w-.07-Math.pow(r(),3)*1.27:r()*w)*side;
          const p=at(e,i,x),l=.033+r()*.062,t=r()*TAU;
          const v=(u,d,h)=>[...offset(p,t,u*l,d*l),h];
          quad('litter',[0xa68845,0x87683e,0xa39949,0xbd7139,0x786844][Math.floor(r()*5)],
            v(0,-.78,.005),v(.39,.21,.014),v(0,.93,.007),v(-.28,.15,.012));
        }
        for(let i=1.1;i<e.len;i+=1.24+r()*.6){
          const p=at(e,i,side*(w+2.31+.36*r()));
          if(!safe(p,.88)||G.places.some(s=>near(s.p,p,8))||r()<.3)continue;
          planter(p,a);
        }
        for(let i=5;i<e.len;i+=12.6+r()*4.6){
          const p=at(e,i,side*(w+2.86+r()*1.47));
          if(!safe(p,1.65)||trunks.some(q=>near(q,p,9)))continue;
          if(G.places.some(s=>near(s.p,p,15)&&near(s.look,p,GameLevels.dist(s.p,s.look))))continue;
          trunks.push(p);shadeTree(p,9.3+r()*3.55);
        }
      }
    }
    // Park furniture in the strips that are clear of both roads and monuments.
    for(const e of pilot){
      const a=Math.atan2(e.dx,e.dy),w=e.r.width/2;
      for(const side of [-1,1])for(let i=7;i<e.len-1;i+=23){
        const p=at(e,i,side*(w+1.83));
        if(!safe(p,1.2)||trunks.some(q=>near(q,p,1.88)))continue;
        shadow(p,1.45,2.52,a);
        const P=(x,z)=>offset(p,a,x*side,z);
        for(const s of [-1,1]){
          box(P(0,s*.65),.18,.39,.48,.15,0x878179,a);
          beam(P(.17,s*.65),.28,P(.26,s*.65),.93,.033,0x292d2a);
        }
        for(let j=0;j<4;j++){
          box(P(j*.125-.19,0),.461,.118,.063,1.9,0x835239,a,'wood');
          box(P(.202+.018*j,0),.61+j*.089,.052,.079,1.9,0x7b4627,a,'wood');
        }
      }
    }
    return {shadeTree,planter};
  }
  return {plant};
})();
