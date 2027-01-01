const GameWorld=(()=>{
  const T=THREE,L=GameLevels,{height,offset}=CityScene;
  function load(canvas,G,m){
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.036,660);
    scene.add(camera);
    const air=GameNature.air(scene,renderer),city=CityScene.build(scene,G);
    const bike=NanBike.rig(scene,camera),lamp=new T.SpotLight(0xffe7b3,1.5,46,.54,.56);
    const fill=new T.PointLight(0xffcb76,1.35,22,1.8);
    scene.add(lamp,lamp.target,fill);
    const view={yaw:0,pan:0,pitch:0,first:false,cover:true,night:false,heading:0,lean:0};
    const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3();
    let px=Math.min(1.5,devicePixelRatio),lastCell=[],dirty=true,prev=0;
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      // CSS layout can be 360 px wide. Keep the backing buffer at least HD,
      // in either orientation and for all aspect ratios, even when adapting.
      const hd=Math.max(1280/Math.max(w,h),720/Math.min(w,h));
      const scale=Math.max(hd,Math.min(px,Math.sqrt(2200000/(w*h))));
      renderer.setPixelRatio(Math.ceil(scale*10000)/10000);
      renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;
    }
    const shadow=renderer.shadowMap;
    // Do not submit chunks behind the camera. Keep the near ring for shadows.
    const frustum=new T.Frustum(),clip=new T.Matrix4();
    shadow.autoUpdate=false;
    function time(sky){
      air.set(sky);view.night=sky==='night';
      lamp.visible=fill.visible=view.night;dirty=true;
    }
    function settle(place){
      view.yaw=L.yaw(m.loc);view.lean=0;view.pan=0;view.pitch=0;dirty=true;
      if(place&&['phumin','museum','chang','west','east','airport','nan','campus'].includes(place.id)){
        view.pan=L.angle(Math.atan2(place.look[0]-place.p[0],place.look[1]-place.p[1])-view.yaw);
        view.pitch=-.132;
      }
    }
    function tap(x,y){
      ray.setFromCamera(new T.Vector2(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2),camera);
      const p=L.xy(m.loc);plane.constant=-height(...p);
      for(let i=0;i<3;i++){
        if(!ray.ray.intersectPlane(plane,hit))return null;
        plane.constant=-height(hit.x,hit.z);
      }
      const q=[hit.x,hit.z];
      if(L.dist(p,q)>340)return null;
      const loc=G.snap(q);
      return loc.d<Math.max(15,L.dist(p,q)*.25)?loc:null;
    }
    function draw(dt,t){
      const loc=m.loc,p=L.xy(loc),h=height(...p),portrait=camera.aspect<.93;
      const delta=L.angle(L.yaw(loc)-view.yaw);
      view.yaw+=delta*(1-Math.exp(-dt*9));
      if(m.active&&!view.looking){
        view.pan*=Math.exp(-dt*3);view.pitch*=Math.exp(-dt*3);
      }
      view.lean+=(Math.min(.27,Math.max(-.27,-delta*.44))*Math.min(1,m.speed/3)-view.lean)*(1-Math.exp(-dt*7));
      const yaw=view.yaw,front=offset(p,yaw,0,1),grade=Math.atan(height(...front)-h);
      const root=bike.root;
      root.position.set(p[0],h+.045,p[1]);root.rotation.set(-grade,yaw,view.lean,'YXZ');
      const first=view.first&&!view.cover;
      const az=yaw+(view.cover?(portrait?-.16:-.24):view.pan);
      view.heading=az;
      camera.fov=(portrait?(first?78:69):(first?68:57))+Math.min(5,m.speed*.36);
      camera.updateProjectionMatrix();
      if(first){
        const eye=offset(p,yaw,0,.06);
        camera.position.set(eye[0],h+1.51+Math.sin(m.phase*2)*.009,eye[1]);
        camera.rotation.set(grade-.137-view.pitch,az+Math.PI,view.lean*.18,'YXZ');
      }else{
        const range=view.cover?(portrait?4.26:3.23):portrait?4.28:3.94;
        let back=range;
        for(let d=.65;d<range;d+=.26){
          if(city.solidAt(offset(p,az,0,-d),.24)){back=d-.2;break}
        }
        const b=offset(p,az,view.cover&&!portrait?1.24:0,-back);
        camera.position.set(b[0],Math.max(height(...b)+.95,h+(view.cover?1.56:2.06)+view.pitch*3-grade*back),b[1]);
        const dest=offset(p,az,view.cover&&!portrait?1.27:0,view.cover?1.62:3.5);
        camera.lookAt(dest[0],h+(view.cover?(portrait?1.04:1.06):.68)+grade*3.5,dest[1]);
        camera.rotateZ(view.lean*.072);
      }
      bike.animate(m,t,first,view.pan,view.lean);
      if(view.night){
        lamp.position.set(p[0],h+1.3,p[1]);
        const pt=offset(p,az,0,9);
        lamp.target.position.set(pt[0],height(...pt),pt[1]);
        fill.position.set(p[0],h+4.7,p[1]);
      }
      if(!lastCell.length||L.dist(lastCell,p)>10){city.focus(p);lastCell=p;dirty=true}
      if(view.wasFirst!==first){dirty=true;view.wasFirst=first}
      if(dirty||m.active&&t-prev>.048||Math.abs(delta)>.05){
        air.follow(camera);shadow.needsUpdate=true;prev=t;dirty=false;
      }
      camera.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      city.cull(frustum);
      renderer.render(scene,camera);
    }
    // Lower resolution only after sustained slow movement on constrained devices.
    let slow=0;
    function adapt(dt){
      if(!m.active){slow=0;return}
      slow=Math.max(0,slow+(dt>.05?1:-1));
      if(slow>22&&px>.8){
        const next=Math.max(.8,px*.8);
        if(next<renderer.getPixelRatio()&&px>=renderer.getPixelRatio()-.001){px=next;resize()}
        slow=0;
      }
    }
    const avatar=k=>{bike.change(k);dirty=true};
    resize();time('day');settle();
    window.addEventListener('resize',resize);
    return {view,draw,adapt,resize,settle,time,avatar,tap,solidAt:city.solidAt,renderer,city};
  }
  return {load};
})();
