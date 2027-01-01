// ภาพพื้นผิว ต้นไม้ และท้องฟ้าสร้างในเครื่อง ใช้ seed เดิมทุกครั้ง
const GameNature=(()=>{
  const T=THREE, seeded=s=>()=> (s=s*16807%2147483647)/2147483647;
  function canvas(w,h=w){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    // Static texture baking involves many tiny paths and CPU pixel reads.
    return c.getContext('2d',{willReadFrequently:true});
  }
  function texture(ctx,repeat=false){
    const t=new T.CanvasTexture(ctx.canvas);
    if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
    return t;
  }
  function noise(r){
    const grid=Float32Array.from({length:65536},r);
    return (x,y,n)=>{
      const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
      const s=u*u*(3-2*u),t=v*v*(3-2*v);
      const get=(i,j)=>grid[((a+i)%n)+256*((b+j)%n)];
      return (get(0,0)*(1-s)+get(1,0)*s)*(1-t)+(get(0,1)*(1-s)+get(1,1)*s)*t;
    };
  }
  function tile(type){
    const r=seeded(871),f=noise(r),size=type==='road'?768:384,c=canvas(size);
    const im=c.createImageData(size,size),data=im.data;
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=i/size,y=j/size,at=(i+j*size)*4;
      const n=f(x*4,y*4,4)*.48+f(x*16,y*16,16)*.3+f(x*64,y*64,64)*.22;
      const fine=f(x*128,y*128,128);
      let v=155+90*n+30*fine+36*(r()-.5);
      if(type==='road')v=135+90*n+24*fine+76*(r()-.5)+(r()<.026?40:0);
      if(type==='grass')v=82+160*n+45*fine+66*(r()-.5);
      if(type==='slate'&&(j%32<2||(i+(Math.floor(j/32)%2)*32)%64<2))v*=.68;
      if(type==='roof')v*=.8+.14*Math.sin(x*32*Math.PI)+(j%48<5?-.25:.06);
      data[at]=data[at+1]=data[at+2]=v;data[at+3]=255;
    }
    c.putImageData(im,0,0);
    if(type==='road'){
      c.lineWidth=1.2;
      for(let i=0;i<10;i++){
        let x=r()*size,y=r()*size,w=r()*7-3;
        c.beginPath();c.moveTo(x,y);
        for(let j=0;j<19;j++)c.lineTo(x+=w+r()*9-4,y+=r()*7-2);
        c.strokeStyle='rgba(38,37,32,.32)';c.stroke();
      }
    }
    return texture(c,true);
  }
  // Feathered leaves, branching silhouettes and sunlit upper surfaces on crossed planes.
  function crown(seed,pink=false){
    const c=canvas(640),r=seeded(seed);
    const leaf=(x,y,s,t,h)=>{
      c.save();c.translate(x,y);c.rotate(t);
      c.fillStyle=h;c.beginPath();c.ellipse(0,0,s,s*.44,0,0,Math.PI*2);c.fill();c.restore();
    };
    function cluster(x,y,v){
      for(let j=0;j<70;j++){
        const a=r()*6.28,d=Math.sqrt(r()),X=x+Math.cos(a)*d*v,Y=y+Math.sin(a)*d*v*.78;
        const k=Math.round(15+r()*18+(y-Y)/v*17+(500-y)/40);
        leaf(X,Y,2.6+r()*6,a+r(),pink&&r()<.65?'hsl(342,72%,'+(k+40)+'%)':'hsl('+(70+r()*32)+',46%,'+k+'%)');
      }
    }
    const tips=[];
    function limb(x,y,a,len,w,n){
      const X=x+Math.sin(a)*len,Y=y-Math.cos(a)*len;
      c.lineCap='round';c.lineWidth=w;c.strokeStyle='#473b2d';c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo((x+X)/2+w*.27,(y+Y)/2,X,Y);c.stroke();
      c.lineWidth=w*.34;c.strokeStyle='#827256';c.stroke();
      if(n){
        for(const d of [-1,1])limb(X,Y,a*.89+d*(.23+r()*.59),len*(.58+r()*.22),w*.64,n-1);
      }else tips.push([X,Y,28+r()*31]);
    }
    for(let i=0;i<5;i++)limb(320,514,(i-2)*.48,106+r()*40,14,5);
    for(let j=0;j<130;j++){
      const a=r()*6.28,d=Math.sqrt(r());
      tips.push([320+Math.cos(a)*219*d,266+Math.sin(a)*201*d,28+r()*45]);
    }
    tips.sort((a,b)=>b[1]-a[1]).forEach(([x,y,v])=>cluster(Math.max(60,Math.min(580,x)),Math.max(63,y),v));
    const map=texture(c);map.encoding=T.sRGBEncoding;return map;
  }
  function tuft(){
    const c=canvas(256,128),r=seeded(19);
    for(let j=0;j<230;j++){
      const x=r()*256,y=r()*85+9;
      c.fillStyle='hsl('+(65+r()*42)+',49%,'+(23+r()*34)+'%)';
      c.beginPath();c.moveTo(x,128);c.quadraticCurveTo(x,90,x+r()*60-30,y);c.lineTo(x+6,128);c.fill();
    }
    const map=texture(c);map.encoding=T.sRGBEncoding;return map;
  }
  function shadow(){
    const c=canvas(96),g=c.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'rgba(20,22,14,.78)');g.addColorStop(.53,'rgba(21,24,19,.32)');g.addColorStop(1,'rgba(24,30,18,0)');
    c.fillStyle=g;c.fillRect(0,0,96,96);return texture(c);
  }
  const LOOK={
    morn:['เช้า',0x63a7cb,0xffe2b8,0xffead0,0xc7b39e,.56,0xffce94,1.72,[.9,.49,-.4]],
    day:['กลางวัน',0x206eb0,0xd9e9ee,0xcbdfff,0xd3b799,.66,0xffebc6,1.84,[.91,1,.66]],
    eve:['เย็น',0x516aab,0xffbe82,0xffdec4,0xb999a0,.52,0xffae6c,2.15,[-.96,.37,.12]],
    night:['กลางคืน',0x06122c,0x345079,0xa9c2f1,0x887b90,.31,0x99bdff,.31,[.68,.84,.32]]
  };
  function air(scene,renderer){
    const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),target=new T.Object3D();
    sun.target=target;sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:180});
    sun.shadow.camera.updateProjectionMatrix();
    const size=Math.min(renderer.capabilities.maxTextureSize,innerWidth<700?1536:2048);
    sun.shadow.mapSize.set(size,size);sun.shadow.bias=-.000085;sun.shadow.normalBias=.021;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    const u={zen:{value:new T.Color()},edge:{value:new T.Color()},sunDir:{value:new T.Vector3()},night:{value:0}};
    const sky=new T.Mesh(new T.SphereGeometry(590,32,16),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:u,
      vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
        varying vec3 v;
        uniform vec3 zen,edge,sunDir;
        uniform float night;
        float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
        float n(vec2 p){
          vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
          return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);
        }
        float fb(vec2 p){return .5*n(p)+.27*n(p*2.2)+.14*n(p*4.7)+.065*n(p*9.8)+.025*n(p*22.);}
        void main(){
          vec3 d=normalize(v);float a=max(d.y,0.);
          float sun=max(dot(d,sunDir),0.);
          vec3 col=mix(edge,zen,1.-exp(-a*5.5));
          float cloud=fb(d.xz/(a+.048)*1.09+13.);
          float mask=smoothstep(.485,.695,cloud)*smoothstep(.01,.14,a);
          vec3 vapour=mix(vec3(.47,.57,.68),mix(edge,vec3(1.),.84),smoothstep(.5,.66,cloud));
          col=mix(col,vapour*(1.-.99*night),mask*.94);
          col+=vec3(.85,.72,.54)*(.21*pow(sun,4.)+.86*pow(sun,38.))*(1.-night);
          col+=vec3(1.,.89,.65)*(.21*pow(sun,12.)+.65*pow(sun,380.)+smoothstep(.99975,.99987,sun));
          if(night>.5) col+=step(.9985,h(floor(d.xz*330.)))*smoothstep(.12,.6,a)*.64;
          float hills=fb(d.xz*6.)*.216-.025;
          if(d.y<hills)col=mix(edge,vec3(.062,.166,.229)*(1.-.97*night),.31+max(0.,hills-d.y));
          if(d.y<hills*.57)col=mix(edge,vec3(.025,.073,.052)*(1.-.96*night),.51);
          gl_FragColor=vec4(col,1.);
          #include <encodings_fragment>
        }`
    }));
    sky.layers.enable(1);
    hemi.layers.enable(1);sun.layers.enable(1);
    sky.renderOrder=-10;sky.frustumCulled=false;
    scene.add(hemi,sun,target,sky);
    scene.fog=new T.FogExp2(0xe1f5fc,.0051);
    function set(k){
      const [,top,bottom,h,g,hi,s,si,vec]=LOOK[k];
      hemi.color.set(h);hemi.groundColor.set(g);hemi.intensity=hi;
      sun.color.set(s);sun.intensity=si;u.zen.value.set(top);u.edge.value.set(bottom);
      scene.fog.color.set(bottom);scene.fog.density=k==='night'?.0095:.0048;
      u.sunDir.value.set(...vec).normalize();u.night.value=+(k==='night');
    }
    function follow(camera){
      sky.position.copy(camera.position);
      camera.getWorldDirection(target.position);
      target.position.y=0;target.position.normalize().multiplyScalar(15).add(camera.position);target.position.y-=1;
      // Stabilise the shadow grid in light space as the rider moves.
      const step=68/sun.shadow.mapSize.x,forward=u.sunDir.value,right=new T.Vector3().crossVectors(sun.up,forward).normalize();
      const vertical=new T.Vector3().crossVectors(forward,right);
      for(const v of [right,vertical]){
        const s=target.position.dot(v);target.position.addScaledVector(v,Math.round(s/step)*step-s);
      }
      sun.position.copy(target.position).addScaledVector(u.sunDir.value,88);
    }
    set('day');return {set,follow,sun};
  }
  return {noise,LOOK,air,seeded,canvas,texture,tile,crown,tuft,shadow};
})();
