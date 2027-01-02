const GameWorld=(()=>{
  const T=THREE,L=GameLevels,{height,offset}=CityScene;
  function load(canvas,G,m,profileChoice){
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.03;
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
    // Reflect scenery and the rider, excluding asphalt, ground decals and cockpit.
    const mirrorCam=new T.PerspectiveCamera(),surface=city.surface,look=new T.Vector3();
    let lightAngle=0,target=null,lite=false,profile='auto',lastReflection=-1;
    mirrorCam.layers.set(1);
    view.rear=false;view.wet=false;view.zoom=1;view.photo=false;
    function reflect(h,t){
      surface.clock.value=t;
      surface.ripples.value=0;
      surface.wet.value=+view.wet;
      surface.skyLight.value.copy(scene.fog.color);
      const crossing=m.loc.e.r.bridge&&m.loc.e.len>80;
      if(!view.wet&&!crossing)return;
      // One horizontal plane works in the old town, but not on a mountain bend.
      if(lite||h>.001)return;
      if(!target){
        target=new T.WebGLRenderTarget(512,288,{depthBuffer:true});
        surface.reflection.value=target.texture;
      }
      if(view.wet)surface.wet.value=2;
      if(crossing)surface.ripples.value=1;
      if(m.active&&!view.photo&&!dirty&&t-lastReflection<.066)return;
      mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
      mirrorCam.position.copy(camera.position);
      mirrorCam.position.y=(view.wet?0:-1.36)-camera.position.y;
      camera.getWorldDirection(look);look.y*=-1;
      mirrorCam.up.set(0,1,0).applyQuaternion(camera.quaternion);
      mirrorCam.up.y*=-1;
      mirrorCam.lookAt(look.add(mirrorCam.position));mirrorCam.updateMatrixWorld(true);
      surface.mirror.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
      const update=shadow.needsUpdate;
      shadow.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,mirrorCam);
      renderer.setRenderTarget(null);shadow.needsUpdate=update;
      lastReflection=t;
    }
    function quality(choice){
      profile=choice;
      lite=choice==='lite'||(choice==='auto'&&matchMedia('(pointer:coarse)').matches);
      px=lite ? .85 : Math.min(1.5,devicePixelRatio);
      const max=Math.min(renderer.capabilities.maxTextureSize,lite?1024:2048);
      const map=air.sun.shadow;
      if(map.mapSize.x!==max){
        map.mapSize.set(max,max);
        if(map.map){map.map.dispose();map.map=null}
      }
      if(lite&&target){target.dispose();target=null;surface.reflection.value=null}
      lastCell=[];resize();
    }
    // Do not submit chunks behind the camera. Keep the near ring for shadows.
    const frustum=new T.Frustum(),clip=new T.Matrix4();
    shadow.autoUpdate=false;
    function time(sky){
      air.set(sky);city.time(sky);view.night=sky==='night';
      lamp.visible=fill.visible=view.night;dirty=true;
    }
    function settle(place){
      view.yaw=L.yaw(m.loc);view.lean=0;view.pan=0;view.pitch=0;dirty=true;
      if(place?.id==='square')view.pan=-.22;
      if(place?.id==='bridge'){view.pan=1.07;view.pitch=.042}
      if(place&&['phumin','museum','chang','west','east','airport','nan','campus'].includes(place.id)){
        view.pan=L.angle(Math.atan2(place.look[0]-place.p[0],place.look[1]-place.p[1])-view.yaw);
        view.pitch=place.id==='phumin'?-.315:place.id==='chang'?-.47:-.132;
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
      const loc=m.loc,centre=L.xy(loc),portrait=camera.aspect<.93;
      const delta=L.angle(L.yaw(loc)-view.yaw);
      view.yaw+=delta*(1-Math.exp(-dt*9));
      if(m.active&&!view.looking&&!view.photo&&!view.rear){
        view.pan*=Math.exp(-dt*3);view.pitch*=Math.exp(-dt*3);
      }
      view.lean+=(Math.min(.27,Math.max(-.27,-delta*.44))*Math.min(1,m.speed/3)-view.lean)*(1-Math.exp(-dt*7));
      // Keep left within the carriageway, with a margin even on narrow links.
      const yaw=view.yaw,lane=Math.min(1.76,loc.e.r.width*.215);
      const p=offset(centre,yaw,lane,0),h=height(...p);
      const front=offset(p,yaw,0,1),grade=Math.atan(height(...front)-h);
      const root=bike.root;
      root.position.set(p[0],h+.009,p[1]);root.rotation.set(-grade,yaw,view.lean,'YXZ');
      const first=view.first&&!view.cover;
      const pan=view.rear?Math.PI:view.pan,slope=grade*Math.cos(pan);
      const az=yaw+(view.cover?(portrait?-.16:-.24):pan);
      const pitch=view.rear?0:view.pitch;
      view.heading=az;
      camera.fov=(portrait?(first?78:69):(first?68:57))+Math.min(5,m.speed*.36);
      if(first){
        const eye=offset(p,yaw,0,.06);
        camera.position.set(eye[0],h+1.51+Math.sin(m.phase*2)*.009,eye[1]);
        camera.rotation.set(slope-.137-pitch,az+Math.PI,view.lean*.18,'YXZ');
      }else{
        const range=view.cover?(portrait?4.26:3.23):portrait?4.28:3.94;
        let back=range;
        const landmark=!m.active&&pitch<-.12;
        if(landmark)camera.fov+=(portrait?8:pitch<-.43?21:13)*Math.min(1,(-pitch-.12)*6);
        for(let d=.65;d<range;d+=.26){
          if(city.solidAt(offset(p,az,0,-d),.24)){back=d-.2;break}
        }
        const b=offset(p,az,view.cover&&!portrait?1.24:0,-back);
        camera.position.set(b[0],Math.max(height(...b)+.95,h+(view.cover?1.48:1.82)+pitch*3-slope*back),b[1]);
        const dest=offset(p,az,view.cover&&!portrait?1.27:0,view.cover?1.62:4.1);
        camera.lookAt(dest[0],h+(view.cover?(portrait?1.04:1.06):.72-Math.min(0,pitch)*.96)+slope*3.5,dest[1]);
        camera.rotateZ(view.lean*.072);
      }
      camera.zoom=view.zoom;camera.updateProjectionMatrix();
      camera.userData.photo=view.photo;
      bike.animate(m,t,first,pan,view.lean);
      if(view.night){
        lamp.position.set(p[0],h+1.3,p[1]);
        const pt=offset(p,yaw,0,9);
        lamp.target.position.set(pt[0],height(...pt),pt[1]);
        fill.position.set(p[0],h+4.7,p[1]);
      }
      if(!lastCell.length||L.dist(lastCell,p)>10){city.focus(p,lite);lastCell=p;dirty=true}
      if(view.wasFirst!==first){dirty=true;view.wasFirst=first}
      if(dirty||m.active&&t-prev>.048||Math.abs(delta)>.05||Math.abs(lightAngle-az)>.12){
        lightAngle=az;
        air.follow(camera);shadow.needsUpdate=true;prev=t;dirty=false;
      }
      camera.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      city.cull(frustum);
      reflect(h,t);
      renderer.render(scene,camera);
    }
    // Lower resolution only after sustained slow movement on constrained devices.
    let slow=0;
    function adapt(dt){
      if(!m.active||profile!=='auto'){slow=0;return}
      slow=Math.max(0,slow+(dt>.05?1:-1));
      if(slow>22&&!lite){quality("lite");profile="auto";slow=0;return}
      if(slow>22&&px>.8){
        const next=Math.max(.8,px*.8);
        if(next<renderer.getPixelRatio()&&px>=renderer.getPixelRatio()-.001){px=next;resize()}
        slow=0;
      }
    }
    const avatar=k=>{bike.change(k);dirty=true};
    quality(profileChoice||"auto");time("day");settle();
    window.addEventListener('resize',resize);
    return {view,draw,adapt,resize,settle,time,quality,avatar,tap,solidAt:city.solidAt,renderer,city};
  }
  return {load};
})();
