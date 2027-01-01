// Adult rider. Mesh sections use metres, +Z forward, feet and palms follow the bike.
const RoadRider=(()=>{
  const T=THREE,V=T.Vector3,up=new V(0,1,0);
  // Cross-sections of a garment or a body part. U=.5 lies along the back seam.
  function loft(rows,n=20){
    const pos=[],uv=[],idx=[];
    rows.forEach(([y,x,z,d=0],j)=>{
      for(let i=0;i<=n;i++){
        const a=2*Math.PI*i/n,k=j*(n+1)+i;
        pos.push(x*Math.sin(a),y,d+z*Math.cos(a));
        uv.push(i/n,(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0]));
        if(i<n&&j)idx.push(k-n-1,k-n,k,k,k-n,k+1);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const a=g.attributes.normal;
    for(let i=0;i<a.count;i+=n+1){
      const v=new V().fromBufferAttribute(a,i).add(new V().fromBufferAttribute(a,i+n)).normalize();
      for(const k of [i,i+n])a.setXYZ(k,v.x,v.y,v.z);
    }
    return g;
  }
  function jersey(){
    const c=GameNature.canvas(768,512),rnd=GameNature.seeded(115);
    const fade=c.createLinearGradient(0,0,0,512);
    for(const [y,col] of [[0,'#af351d'],[.19,'#fb6231'],[.61,'#ee4c21'],[1,'#912718']])fade.addColorStop(y,col);
    c.fillStyle=fade;c.fillRect(0,0,768,512);
    for(let k=0;k<6;k++){
      c.fillStyle='rgba(48,17,16,.16)';c.beginPath();c.moveTo(0,510);
      for(let x=0;x<=780;x+=12)c.lineTo(x,258+31*k+Math.sin(x*.03+k)*30+25*rnd());
      c.lineTo(780,512);c.fill();
    }
    for(let i=0;i<510;i+=4){
      c.fillStyle='rgba(45,22,19,.14)';c.fillRect(0,i,768,1);
    }
    c.fillStyle='#fff2d3';c.textAlign='center';c.font='italic 900 86px Arial,sans-serif';
    c.fillText('NAN',384,220,196);
    c.font='700 17px Arial,sans-serif';c.fillText('C Y C L I N G    C L U B',384,249);
    c.beginPath();c.moveTo(344,128);c.lineTo(372,98);c.lineTo(380,106);c.lineTo(397,87);c.lineTo(427,128);
    c.lineTo(399,106);c.lineTo(378,128);c.lineTo(371,116);c.fill();
    for(const x of [0,766]){c.fillStyle='#842e25';c.fillRect(x,0,2,512)}
    const tex=GameNature.texture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;return tex;
  }
  function make(){
    const group=new T.Group(),sphere=new T.SphereGeometry(1,20,12),axis=new T.CylinderGeometry(1,1,1,8);
    const mat=(color,roughness=.76,extra={})=>new T.MeshStandardMaterial({color,roughness,...extra});
    const skin=mat(0xb77956,.64),hair=mat(0x211815),bib=mat(0x182029),trim=mat(0x383e43),red=mat(0xe95528),
      dark=mat(0x101418),cream=mat(0xefe9d8,.43),lens=mat(0x244247,.15),clay=mat(0x943729),
      shirt=mat(0xffffff,.85,{map:jersey()}),white=mat(0xfff9e9);
    const mesh=(parent,g,m,x=0,y=0,z=0)=>{
      const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);o.castShadow=o.receiveShadow=true;return o;
    };
    const egg=(p,m,x,y,z,w,h,d)=>{const o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o};
    const bar=(p,m,a,b,w)=>{
      const o=mesh(p,axis,m);
      const v=new V(...a),u=new V(...b);o.position.lerpVectors(v,u,.5);
      o.scale.set(w,u.distanceTo(v),w);o.quaternion.setFromUnitVectors(up,u.sub(v).normalize());return o;
    };
    const torso=new T.Group(),head=new T.Group(),seat=new T.Group();group.add(torso,head,seat);
    mesh(torso,loft([[-.018,.126,.098],[.046,.155,.128],[.115,.151,.117,-.012],[.184,.139,.108,-.016],
      [.211,.144,.109,-.018],[.232,.143,.108,-.022],[.246,.149,.111,-.023],[.302,.157,.117,-.024],
      [.38,.183,.123,-.021],[.426,.192,.117,-.016],[.482,.191,.098,-.006],[.507,.181,.084],[.536,.105,.069],[.547,.062,.062]],36),shirt);
    mesh(torso,loft([[.53,.082,.076],[.56,.076,.072],[.566,.071,.068]]),clay);
    mesh(torso,loft([[.012,.147,.122],[.049,.158,.13],[.06,.158,.13]]),bib);
    for(let j=-1;j<=1;j++){
      const pocket=new T.Group();torso.add(pocket);pocket.rotation.y=j*.578;
      mesh(pocket,loft([[.046,.025,.015],[.063,.043,.025],[.143,.044,.024],[.178,.044,.02],[.181,.041,.02]]),clay,0,0,-.128);
      bar(pocket,trim,[-.042,.18,-.137],[.042,.18,-.137],.005);
      bar(pocket,cream,[-.022,.084,-.15],[.022,.084,-.15],.0045);
    }
    egg(seat,bib,0,.011,-.02,.158,.126,.137);
    const neck=mesh(group,axis,skin);
    // Jaw, brow, ears, wraparound glasses, ventilated helmet and chin strap.
    mesh(head,loft([[-.115,.022,.033,.046],[-.098,.049,.064,.032],[-.054,.069,.086,.017],
      [-.018,.081,.099,.003],[.048,.078,.101],[.091,.065,.082],[.116,.022,.027]]),skin);
    egg(head,hair,0,.021,-.041,.084,.096,.076);
    egg(head,skin,0,-.034,.101,.014,.021,.009);
    egg(head,mat(0x82432e),0,-.067,.095,.024,.004,.005);
    egg(head,dark,0,.062,-.009,.101,.072,.136);
    egg(head,cream,0,.084,-.006,.106,.077,.15);
    for(const side of [-1,1]){
      egg(head,skin,.077*side,-.021,-.011,.014,.028,.016);
      egg(head,lens,side*.039,.001,.089,.052,.032,.024).rotation.y=side*.49;
      bar(head,dark,[side*.076,-.002,.056],[side*.085,.005,-.027],.006);
      for(const z of [.046,-.075])bar(head,dark,[side*.088,.026,z],[side*.041,-.101,.017],.005);
      for(let k=0;k<3;k++){
        const a=(k+.55)*.49;
        const vent=egg(head,dark,side*.101*Math.sin(a),.083+.074*Math.cos(a),-.019,.015,.013,.132-k*.012);
        vent.rotation.z=-side*a;
      }
      egg(head,red,side*.093,.059,-.045,.009,.008,.053);
    }
    bar(head,trim,[-.05,.024,-.105],[.05,.024,-.105],.011);
    egg(head,dark,0,.019,-.117,.022,.018,.012);
    const limbs=[];
    for(const side of [-1,1]){
      const part=(m,rows)=>mesh(group,loft(rows,16),m);
      const thigh=part(bib,[[-.14,.026,.034],[0,.082,.091],[.19,.091,.097],[.4,.085,.087],[.67,.072,.076],[.75,.069,.072]]);
      const cuff=part(trim,[[.74,.069,.072],[.8,.067,.069]]);
      const lower=part(skin,[[.79,.066,.068],[.95,.055,.056],[1.04,.044,.048]]);
      const knee=egg(group,skin,0,0,0,.054,.057,.055);
      const shin=part(skin,[[0,.051,.052],[.18,.056,.06],[.31,.057,.063],[.46,.05,.053],[.68,.034,.04],[.88,.029,.034],[1,.032,.036]]);
      const sock=part(white,[[.62,.043,.047],[.75,.038,.04],[.9,.033,.036],[1.05,.037,.04]]);
      const stripe=part(dark,[[.655,.044,.047],[.684,.042,.046]]);
      const shoe=new T.Group();group.add(shoe);
      egg(shoe,cream,0,-.025,.055,.051,.052,.139);
      egg(shoe,dark,0,-.06,.055,.052,.022,.14);
      for(const z of [.052,.084])bar(shoe,trim,[-.043,.013,z],[.043,.013,z],.007);
      const sleeve=part(red,[[-.21,.012,.013],[-.136,.055,.059],[.08,.07,.071],[.25,.063,.065],[.64,.055,.056]]);
      const band=part(bib,[[.625,.056,.057],[.73,.052,.053]]);
      const upper=part(skin,[[.718,.051,.052],[.84,.049,.049],[1.035,.038,.039]]);
      const elbow=egg(group,skin,0,0,0,.04,.042,.04);
      const fore=part(skin,[[0,.039,.038],[.18,.045,.046],[.35,.043,.043],[.72,.032,.034],[.9,.028,.031],[1,.027,.03]]);
      const glove=part(dark,[[.82,.032,.035],[.93,.032,.035],[1,.033,.034]]);
      const hand=egg(group,dark,0,0,0,.046,.04,.058);
      limbs.push({side,shoe,thigh:[thigh,cuff,lower],shin:[shin,sock,stripe],knee,
        arm:[sleeve,band,upper],elbow,fore:[fore,glove],hand});
    }
    function link(parts,a,b){
      const dir=b.clone().sub(a),len=dir.length();
      for(const item of parts){
        item.position.copy(a);item.scale.y=len;
        item.quaternion.setFromUnitVectors(up,dir.normalize());
      }
    }
    // Two rigid segments constrained to a pole vector. Both soles track crank angle.
    function bend(a,b,l,r,pole){
      const direction=b.clone().sub(a),d=direction.length();direction.normalize();
      const along=(l*l-r*r+d*d)/(2*d),side=Math.sqrt(Math.max(0,l*l-along*along));
      pole.addScaledVector(direction,-pole.dot(direction)).normalize();
      return a.clone().addScaledVector(direction,along).addScaledVector(pole,side);
    }
    function pose(ride,a,moving,boost){
      const swing=ride?Math.sin(a):moving?Math.sin(a):0;
      const lift=ride?0:moving?.034*Math.abs(swing):0;
      const hip=new V(swing*.013,ride?1.036:.876+lift,ride?-.198:0);
      seat.position.copy(hip);torso.position.copy(hip);torso.rotation.set(ride?(boost?.926:.793):.035,0,swing*.027);
      const shoulder=new V(0,.472,0).applyQuaternion(torso.quaternion).add(hip);
      const base=new V(0,.53,0).applyQuaternion(torso.quaternion).add(hip);
      head.position.copy(base).add(new V(0,ride?.132:.158,ride?.11:.018));
      head.rotation.set(ride?.153:0,swing*-.034,0);
      link([neck],base,head.position);neck.position.lerp(head.position,.5);neck.scale.x=neck.scale.z=.061;
      for(const b of limbs){
        const s=b.side;
        const thigh=hip.clone().add(new V(.09*s,0,0));
        const ankle=ride?new V(.145*s,.46-s*.16*Math.sin(a),-.128+s*.16*Math.cos(a)):
          new V(.084*s,.082+(moving?.11*Math.max(0,s*Math.cos(a)):0),s*.29*swing);
        const knee=bend(thigh,ankle,.404,.401,new V(.036*s,0,1));
        b.knee.position.copy(knee);link(b.thigh,thigh,knee);link(b.shin,knee,ankle);
        b.shoe.position.copy(ankle);
        const arm=shoulder.clone().add(new V(.188*s,0,0));
        const hand=ride?new V(.276*s,1.038,.455):arm.clone().add(new V(.044*s,-.594,.074-s*.196*swing));
        const elbow=bend(arm,hand,.302,.333,new V(s*.41,-.45,-1));
        b.hand.position.copy(hand);b.elbow.position.copy(elbow);
        link(b.arm,arm,elbow);link(b.fore,elbow,hand);
      }
    }
    return {group,pose,limbs};
  }
  return {make};
})();
