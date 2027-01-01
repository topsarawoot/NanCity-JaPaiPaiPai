// Local +Z is forward. The chain, wheels, crank and limbs all use distance travelled.
const NanBike=(()=>{
  const T=THREE,V=T.Vector3,up=new V(0,1,0);
  const mat=new Map(),unit=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,10),shaft=new T.CylinderGeometry(1,1,1,12);
  const navy=0x152030,black=0x171a20,teal=0x008881,orange=0xff871d,gold=0xf2b13b,silver=0xc7d3d8;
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
    const wheels=[],pedals=[];
    for(const side of [-1,1]){
      const w=new T.Group();bike.add(w);w.position.set(0,.34,.535*side);wheels.push(w);
      ring(w,black,0,0,0,.307,.034);ring(w,0xcc9253,0,0,0,.29,.022);ring(w,navy,0,0,0,.269,.016);
      ring(w,silver,0,0,0,.282,.006);ring(w,silver,.052,0,0,.086,.012);
      rod(w,black,[-.079,0,0],[.079,0,0],.032);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        rod(w,silver,[.036,0,0],[0,.263*Math.sin(a),.263*Math.cos(a)],.0026);
        if(i%6===0)box(w,orange,0,0,i?.22:-.22,.021,.047,.025);
      }
      const hub=[.066*side,.34,-.535];
      rod(bike,teal,hub,[0,.72,-.148],.018);
      rod(bike,navy,hub,[0,.36,-.06],.021);
      rod(bike,teal,[.066*side,.34,.535],[.045*side,.71,.382],.026);
      rod(bike,black,[.068*side,.34,.535],[.066*side,.44,.495],.029);
      rod(crank,navy,[side*.097,0,0],[side*.128,0,side*.126],.021);
      const ped=box(crank,black,.164*side,0,.126*side,.11,.028,.097);pedals.push(ped);
      box(ped,orange,0,0,-.51,.85,.64,.05);
    }
    rod(bike,teal,[0,.36,-.06],[0,.7,.382],.041);
    rod(bike,teal,[0,.36,-.06],[0,.76,-.16],.031);
    rod(bike,0x16cbb2,[0,.72,-.14],[0,.76,.36],.029);
    rod(bike,black,[0,.37,-.061],[0,.805,-.185],.019);
    rod(bike,black,[0,.71,.37],[0,1.06,.298],.026);
    rod(bike,gold,[0,.72,.365],[0,.84,.34],.034);
    rod(bike,navy,[0,1.06,.298],[0,1.09,.225],.025);
    rod(bike,black,[-.36,1.09,.225],[.36,1.09,.225],.018);
    for(const s of [-1,1])rod(bike,0x6f4331,[s*.227,1.09,.225],[s*.37,1.09,.225],.026);
    egg(bike,0x462d25,0,.792,-.182,.135,.038,.147);
    box(bike,0xea3726,0,.741,-.255,.103,.048,.039);
    ring(bike,silver,.075,.36,-.06,.096,.014);ring(bike,navy,.066,.34,-.535,.064,.009);
    for(const s of [-1,1])rod(bike,black,[.07,.34+s*.064,-.535],[.07,.36+s*.096,-.06],.005);
    rod(bike,0xf4e7be,[0,.46,.01],[0,.65,-.027],.042);
    const shade=new T.Mesh(new T.PlaneGeometry(1.85,2.7),new T.MeshBasicMaterial({
      map:GameNature.shadow(),transparent:true,depthWrite:false,opacity:.87}));
    shade.rotation.x=-Math.PI/2;shade.position.y=.036;root.add(shade);
    // The original walking rigs have one short leg segment. Cycling uses a
    // two-link leg with the shoe constrained to the actual revolving pedal.
    const limbs=[-1,1].map(side=>{
      const bone=(r,c)=>rod(bike,c,[0,0,0],[0,1,0],r);
      const sole=egg(bike,navy,0,0,0,.071,.035,.114);
      const shoe=egg(bike,0xfff0d5,0,0,0,.069,.054,.105);
      const hand=egg(bike,navy,side*.273,1.095,.225,.059,.054,.066);
      return {side,thigh:bone(.067,navy),shin:bone(.052,0x243c48),wrist:bone(.052,0x24484b),
        knee:egg(bike,navy,0,0,0,.067,.068,.071),sole,shoe,hand};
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
      rod(bars,skin,[s*.328,-.018,.057],[s*.48,-.18,.32],.051);
      rod(bars,navy,[s*.34,-.024,.076],[s*.38,-.066,.149],.058);
      rod(bars,teal,[s*.357,-.041,.103],[s*.364,-.049,.115],.06);
      egg(bars,navy,s*.32,.022,.02,.066,.044,.071).rotation.z=s*.32;
      egg(bars,0x286362,s*.316,.05,.033,.052,.019,.048);
      for(let k=0;k<4;k++)egg(bars,skin,s*(.276+k*.024),.012,-.027,.014,.028,.023);
      egg(bars,navy,s*.266,.003,.035,.024,.022,.042).rotation.y=-s*.61;
    }
    egg(bars,gold,-.14,.034,.005,.033,.027,.033);
    egg(bars,black,-.14,.061,.005,.006,.004,.006);
    box(bars,navy,0,-.066,.02,.061,.136,.063);
    box(bars,black,0,.021,.012,.104,.151,.023).rotation.x=-.52;
    const dash=GameNature.canvas(192,264),screen=GameNature.texture(dash);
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
      P=Chibi.make(k);root.add(P.g);
    }
    function animate(m,t,first,camYaw,lean){
      const ride=m.mode==='ride',a=m.phase;
      root.visible=!first;bars.visible=first&&ride&&Math.abs(camYaw)<1.2;
      if(bars.visible){
        const extent=Math.tan(camera.fov*Math.PI/360)*.64;
        const scale=Math.min(1.05,extent*camera.aspect/.388);
        bars.scale.setScalar(scale);
        bars.position.set(-Math.sin(camYaw)*.65,-extent*.66+Math.sin(a*2)*.002,-.64);
        bars.rotation.set(0,camYaw,lean*.28+Math.sin(a)*.007);
        computer(m);
      }
      bike.visible=ride;
      if(!P||first)return;
      Chibi.pose(P,!ride&&m.active?'walk':'idle',!ride&&m.active?a/11:t);
      P.g.position.set(0,ride?.641:0,ride?-.157:0);
      for(const leg of [P.legL,P.legR,P.backL,P.backR])if(leg)leg.visible=!ride;
      if(!ride)return;
      pedalPose(a);
      wheels.forEach(w=>w.rotation.x=m.meters/.34);crank.rotation.x=a;
      pedals.forEach(p=>p.rotation.x=-a);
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
