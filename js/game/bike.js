// Local +Z is forward. The chain, wheels, crank and limbs all use distance travelled.
const NanBike=(()=>{
  const T=THREE,V=T.Vector3,up=new V(0,1,0);
  const mat=new Map(),unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,10),shaft=new T.CylinderGeometry(1,1,1,12);
  const cream=0xede7db,navy=0x152030,black=0x171a20,teal=0x025d59,orange=0xff871d,gold=0xf2b13b,silver=0xc7d3d8;
  function shape(parent,g,c,x=0,y=0,z=0){
    if(!mat.has(c))mat.set(c,new T.MeshPhongMaterial({color:c,shininess:c===silver||c===gold?80:27,specular:c===black?0x19171e:0x5d5b55}));
    const o=new T.Mesh(g,mat.get(c));o.position.set(x,y,z);parent.add(o);o.castShadow=true;o.receiveShadow=true;return o;
  }
  function box(p,c,x,y,z,w,h,d){const o=shape(p,unit,c,x,y,z);o.scale.set(w,h,d);return o}
  function egg(p,c,x,y,z,w,h,d){const o=shape(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o}
  function rod(p,c,a,b,r){
    const A=new V(...a),B=new V(...b),o=shape(p,shaft,c);
    o.position.lerpVectors(A,B,.5);o.scale.set(r,A.distanceTo(B),r);
    o.quaternion.setFromUnitVectors(up,B.sub(A).normalize());return o;
  }
  function ring(p,c,x,y,z,r,b){
    const o=shape(p,new T.TorusGeometry(r,b,7,36),c,x,y,z);
    o.rotation.y=Math.PI/2;return o;
  }
  function rig(scene,camera){
    const root=new T.Group(),bike=new T.Group(),crank=new T.Group(),bars=new T.Group();
    scene.add(root);root.add(bike);bike.add(crank);camera.add(bars);crank.position.set(0,.36,-.06);
    const adult=new T.Group(),small=new T.Group(),rider=RoadRider.make();
    bike.add(adult,small);root.add(rider.group);
    const wheels=[],pedals=[],arms=[];
    for(const side of [-1,1]){
      const w=new T.Group();bike.add(w);w.position.set(0,.34,.535*side);wheels.push(w);
      ring(w,black,0,0,0,.318,.022);ring(w,0x91613d,0,0,0,.304,.012);ring(w,navy,0,0,0,.282,.018);
      ring(w,silver,0,0,0,.294,.002);ring(w,silver,.052,0,0,.086,.012);
      rod(w,black,[-.079,0,0],[.079,0,0],.032);
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10;
        rod(w,silver,[i%2?.036:-.036,.018*Math.cos(a),-.018*Math.sin(a)],[0,.267*Math.sin(a),.267*Math.cos(a)],.0015);
        if(i%10===0)box(w,cream,0,0,i?.281:-.281,.034,.024,.055);
      }
      const hub=[.066*side,.34,-.535];
      rod(bike,teal,hub,[0,.72,-.148],.018);
      rod(bike,navy,hub,[0,.36,-.06],.021);
      rod(bike,teal,[.066*side,.34,.535],[.045*side,.71,.382],.026);
      rod(bike,black,[.068*side,.34,.535],[.066*side,.44,.495],.029);
      arms.push(rod(crank,navy,[side*.097,0,0],[side*.128,0,side*.126],.017));
      const ped=box(crank,black,.164*side,0,.126*side,.11,.028,.097);pedals.push(ped);
      box(ped,orange,0,0,-.51,.85,.64,.05);
    }
    rod(bike,teal,[0,.36,-.06],[0,.7,.382],.041);
    rod(bike,teal,[0,.36,-.06],[0,.76,-.16],.031);
    rod(bike,0x16cbb2,[0,.72,-.14],[0,.76,.36],.029);
    rod(bike,black,[0,.37,-.061],[0,.805,-.185],.019);
    rod(small,black,[0,.71,.37],[0,1.06,.298],.026);
    rod(bike,gold,[0,.72,.365],[0,.84,.34],.034);
    rod(small,navy,[0,1.06,.298],[0,1.09,.225],.025);
    rod(small,black,[-.36,1.09,.225],[.36,1.09,.225],.018);
    for(const s of [-1,1])rod(small,0x6f4331,[s*.227,1.09,.225],[s*.37,1.09,.225],.026);
    egg(small,0x462d25,0,.792,-.182,.135,.038,.147);
    rod(adult,black,[0,.76,-.16],[0,.925,-.198],.017);
    egg(adult,black,0,.92,-.203,.089,.022,.138);
    rod(adult,black,[0,.72,.37],[0,1,.31],.019);
    rod(adult,black,[0,.99,.31],[0,1.035,.457],.018);
    rod(adult,black,[-.328,1.035,.457],[.328,1.035,.457],.013);
    for(const s of [-1,1]){
      rod(adult,navy,[.207*s,1.035,.457],[.332*s,1.035,.457],.018);
      rod(adult,silver,[.205*s,1.035,.457],[.287*s,1.009,.509],.007);
      const curve=new T.CatmullRomCurve3([new V(.21*s,1.03,.457),new V(.105*s,.985,.555),new V(.042*s,.812,.46),new V(.037*s,.7,.37)]);
      shape(adult,new T.TubeGeometry(curve,14,.003,5),navy);
    }
    box(adult,black,0,1.062,.46,.067,.021,.095);
    egg(adult,0xd63116,0,.858,-.228,.031,.013,.014);
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      rod(crank,black,[.075,0,0],[.075,Math.cos(a)*.095,Math.sin(a)*.095],.009);
    }
    box(small,0xea3726,0,.741,-.196,.089,.047,.048);
    rod(adult,black,[0,.858,-.17],[0,.858,-.224],.021);
    ring(bike,silver,.075,.36,-.06,.096,.014);ring(bike,navy,.066,.34,-.535,.064,.009);
    for(const s of [-1,1])rod(bike,black,[.07,.34+s*.064,-.535],[.07,.36+s*.096,-.06],.005);
    rod(bike,0x182526,[0,.46,.01],[0,.65,-.027],.037);
    rod(bike,0xe3ded1,[0,.508,.001],[0,.613,-.019],.038);
    rod(bike,0x171819,[0,.65,-.027],[0,.68,-.032],.024);
    rod(bike,orange,[0,.68,-.032],[0,.69,-.034],.011);
    const shade=new T.Mesh(new T.PlaneGeometry(1.85,2.7),new T.MeshBasicMaterial({
      color:0x000000,map:GameNature.shadow(),transparent:true,depthWrite:false,opacity:.87}));
    shade.rotation.x=-Math.PI/2;shade.position.y=.036;root.add(shade);
    for(const side of [-1,1]){
      const tyreShadow=shade.clone();tyreShadow.scale.set(.136,.26,1);tyreShadow.position.z=side*.535;
      bike.add(tyreShadow);
    }
    // The original walking rigs have one short leg segment. Cycling uses a
    // two-link leg with the shoe constrained to the actual revolving pedal.
    const limbs=[-1,1].map(side=>{
      const bone=(r,c)=>rod(small,c,[0,0,0],[0,1,0],r);
      const sole=egg(small,navy,0,0,0,.071,.035,.114);
      const shoe=egg(small,0xfff0d5,0,0,0,.069,.054,.105);
      const hand=egg(small,navy,side*.273,1.095,.225,.059,.054,.066);
      return {side,thigh:bone(.067,navy),shin:bone(.052,0x243c48),wrist:bone(.052,0x24484b),
        knee:egg(small,navy,0,0,0,.067,.068,.071),sole,shoe,hand};
    });
    const align=(obj,A,B)=>{
      obj.position.lerpVectors(A,B,.5);
      obj.scale.y=A.distanceTo(B);
      obj.quaternion.setFromUnitVectors(up,B.clone().sub(A).normalize());
    };
    function pedalPose(a){
      for(const {side:s,thigh,shin,knee,sole,shoe,wrist,hand} of limbs){
        const hip=new V(.146*s,.855,-.166);
        sole.position.set(.164*s,.392-s*.126*Math.sin(a),-.028+s*.126*Math.cos(a));
        shoe.position.copy(sole.position);shoe.position.y+=.04;
        const ankle=shoe.position.clone();ankle.z-=.04;
        const reach=ankle.clone().sub(hip),n=Math.hypot(reach.y,reach.z);
        const bend=Math.sqrt(Math.max(0,.302**2-n*n/4));
        knee.position.lerpVectors(hip,ankle,.5).addScaledVector(new V(.05*s,reach.z/n,-reach.y/n),bend);
        align(thigh,hip,knee.position);align(shin,knee.position,ankle);
        align(wrist,new V(.189*s,1.086,.044),hand.position);
      }
    }
    const glove=0x292d32,seam=0x50525a,accent=0xe55026;
    const fabric=GameNature.canvas(128),grain=GameNature.seeded(191);
    fabric.fillStyle='#e7e7e7';fabric.fillRect(0,0,128,128);
    for(let i=0;i<128;i+=4)for(let j=0;j<128;j+=4){
      const light=65+Math.floor(80*grain());fabric.fillStyle='rgb('+[light,light,light].join(',')+')';
      fabric.fillRect(i+j%8/4,j,1.7,2);
    }
    const weave=GameNature.texture(fabric,true);
    for(const c of [glove,seam,accent])mat.set(c,new T.MeshStandardMaterial({map:weave,color:c,roughness:.94}));
    // Handlebar camera with textured grips, brake lines, hands and a live cycle computer.
    for(const s of [-1,1]){
      rod(bars,black,[0,0,0],[s*.21,.014,0],.016);
      rod(bars,black,[s*.21,.014,0],[s*.39,.011,.037],.019);
      rod(bars,teal,[s*.237,.014,.004],[s*.39,.011,.037],.025);
      for(let i=0;i<11;i++)rod(bars,navy,[s*(.236+i*.014),.014,.005+i*.003],[s*(.24+i*.014),.014,.006+i*.003],.0261);
      rod(bars,silver,[s*.206,.018,0],[s*.26,.02,-.081],.01);
      rod(bars,black,[s*.26,.02,-.081],[s*.355,.018,-.068],.009);
      rod(bars,black,[s*.176,.012,0],[s*.209,.012,0],.026);
      const curve=new T.CatmullRomCurve3([new V(s*.187,.014,0),new V(s*.12,.02,-.126),new V(-s*.024,-.05,-.158),new V(-s*.046,-.33,.03)]);
      shape(bars,new T.TubeGeometry(curve,20,.0036,6),navy);
      const skin=0xc88a64;
      const wrist=t=>[s*(.318+.141*t),.013-.178*t,.029+.307*t];
      rod(bars,skin,wrist(.12),wrist(1.1),.046);
      rod(bars,glove,wrist(.052),wrist(.266),.05);
      rod(bars,accent,wrist(.22),wrist(.244),.052);
      rod(bars,black,wrist(.255),wrist(.292),.051);
      egg(bars,glove,s*.315,.021,.022,.057,.037,.068).rotation.x=.53;
      for(let k=0;k<4;k++){
        const x=s*(.274+k*.025),y=.041-.003*Math.abs(k-1),z=k*.006-.018;
        egg(bars,glove,x,y,z,.014,.021,.034).rotation.x=-.32;
        egg(bars,skin,x,y-.02,z-.025,.012,.025,.014).rotation.x=.38;
        rod(bars,seam,[x,y+.017,z],[x+.01*s,.05,.04],.0031);
      }
      egg(bars,glove,s*.269,.017,.04,.021,.022,.044).rotation.y=s*.42;
      egg(bars,skin,s*.251,.014,.014,.015,.021,.025).rotation.y=s*.28;
      for(let j=0;j<3;j++)rod(bars,j===1?cream:accent,[.31*s,.051,.05+j*.007],[.349*s,.046,.032+j*.007],.0025);
      for(const dir of [-1,1])egg(bars,silver,s*.039,.026+dir*.053,.024-dir*.03,.003,.003,.003);
    }
    rod(bars,black,[-.14,.018,.005],[-.14,.039,.005],.031);
    egg(bars,gold,-.14,.039,.005,.032,.022,.032);
    egg(bars,black,-.14,.061,.005,.006,.004,.006);
    box(bars,navy,0,-.066,.02,.061,.136,.063);
    box(bars,black,0,.021,.012,.104,.151,.023).rotation.x=-.52;
    const dash=GameNature.canvas(192,264),screen=GameNature.texture(dash);
    screen.encoding=T.sRGBEncoding;
    const panel=new T.Mesh(new T.PlaneGeometry(.09,.129),new T.MeshBasicMaterial({map:screen}));
    panel.rotation.x=-.52;panel.position.set(0,.036,.036);bars.add(panel);
    bars.traverse(o=>{o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false});
    let last='',P;
    function computer(m){
      const speed=Math.round(m.speed*3.6),trip=(m.meters/1000).toFixed(2),key=speed+'/'+trip;
      if(last===key)return;
      last=key;dash.fillStyle='#101e25';dash.fillRect(0,0,192,264);
      dash.textAlign='center';dash.fillStyle='#68eed0';dash.font='bold 24px sans-serif';dash.fillText('N A N',96,37);
      dash.fillStyle='#f9f6df';dash.font='bold 94px sans-serif';dash.fillText(speed,96,137);
      dash.font='bold 22px sans-serif';dash.fillText('KM/H',96,168);
      dash.fillStyle='#42696d';dash.fillRect(14,187,164,3);
      dash.fillStyle='#fbd063';dash.font='bold 26px sans-serif';dash.fillText(trip+' KM',96,232);screen.needsUpdate=true;
    }
    function change(k){
      if(P)root.remove(P.g);
      const full=k==='rider';
      P=full?null:Chibi.make(k);
      if(P)root.add(P.g);
      // Include the bicycle and rider in level-road reflections, but not shadow decals.
      root.traverse(o=>{if(o.isMesh&&o.castShadow)o.layers.enable(1)});
      rider.group.visible=adult.visible=full;small.visible=!full;
      for(const [i,s] of [-1,1].entries()){
        const x=full?.145:.164,z=full?.16:.126;
        pedals[i].position.set(s*x,0,s*z);
        const a=arms[i],d=new V(.031*s,0,z*s);
        a.position.set(.1125*s,0,z*s/2);a.scale.y=d.length();
        a.quaternion.setFromUnitVectors(up,d.normalize());
      }
    }
    function animate(m,t,first,camYaw,lean){
      const ride=m.mode==='ride',a=m.phase;
      root.visible=!first;bars.visible=first&&ride&&!camera.userData.photo&&Math.abs(camYaw)<1.2;
      if(bars.visible){
        const extent=Math.tan(camera.fov*Math.PI/360)*.64;
        const scale=Math.min(1.05,extent*camera.aspect/.388);
        bars.scale.setScalar(scale);
        bars.position.set(-Math.sin(camYaw)*.65,-extent*.66+Math.sin(a*2)*.002,-.64);
        bars.rotation.set(0,camYaw,lean*.28+Math.sin(a)*.007);
        computer(m);
      }
      bike.visible=ride;
      if(first)return;
      if(ride){
        wheels.forEach(w=>w.rotation.x=m.meters/.34);crank.rotation.x=a;
        pedals.forEach(p=>p.rotation.x=-a);
      }
      if(!P){rider.pose(ride,a,m.active,m.boost);return}
      Chibi.pose(P,!ride&&m.active?'walk':'idle',!ride&&m.active?a/11:t);
      P.g.position.set(0,ride?.641:0,ride?-.157:0);
      for(const leg of [P.legL,P.legR,P.backL,P.backR])if(leg)leg.visible=!ride;
      if(!ride)return;
      pedalPose(a);
      P.body.rotation.x=.2;P.body.rotation.z=Math.sin(a)*.037;
      P.head.rotation.x=-.152;
      if(P.prop)P.prop.visible=false;

      for(const s of [-1,1]){
        const arm=s<0?P.armL:P.armR;
        if(arm)arm.quaternion.setFromUnitVectors(new V(P.sort==='sit'?0:s*.68,-.74,.1).normalize(),new V(.13*s,-.045,.37).normalize());

      }
    }
    return {root,change,animate};
  }
  return {rig};
})();
