// Linear lighting for the city. Generated greyscale maps below are data, not sRGB art.
THREE.ColorManagement.legacyMode=false;
const NanSurfaces=(()=>{
  const T=THREE,N=GameNature;
  // A seamless, two-frequency aggregate with sealed cracks and worn paint masks.
  function aggregate(){
    const size=1024,r=N.seeded(613),c=N.canvas(size),noise=N.noise(r);
    const im=c.createImageData(size,size),data=im.data;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const k=4*(y*size+x),u=x/size,v=y/size;
      const broad=noise(u*8,v*8,8)*.58+noise(u*25,v*25,25)*.42;
      const stone=noise(u*224,v*224,224);
      const chips=(r()-.5)*96+95*(stone-.5);
      data[k]=159+chips+74*(broad-.5)+(r()<.044?56:0);
      data[k+1]=broad*255;
      data[k+2]=159+chips+72*(noise(u*78,v*78,78)-.5);
      data[k+3]=255;
    }
    c.putImageData(im,0,0);
    function split(x,y,angle,n,width){
      const path=new Path2D();
      path.moveTo(x,y);
      for(let j=0;j<n;j++){
        angle+=r()*.97-.485;
        x+=Math.cos(angle)*6+r()*5-2.5;
        y+=Math.sin(angle)*6+r()*5-2.5;path.lineTo(x,y);
        if(width>1.5&&r()<.07)split(x,y,angle+(r()<.5?-1:1),5+r()*12,.87);
      }
      for(const [w,style] of [[width*3,'rgba(84,81,88,.28)'],[width,'rgba(38,66,66,.85)']]){
        c.lineWidth=w;c.strokeStyle=style;c.stroke(path);
      }
    }
    for(let j=0;j<8;j++)split(170+r()*690,170+r()*690,r()*6.28,19+r()*39,1+r()*1.5);
    const buf=c.getImageData(0,0,size,size).data,norm=N.canvas(size),out=norm.createImageData(size,size);
    const h=(x,y)=>buf[((x&1023)+(y&1023)*size)*4];
    for(let i=0;i<buf.length;i+=4){
      const x=(i>>2)&1023,y=i>>12;
      out.data[i]=128+(h(x-1,y)-h(x+1,y))*.62;
      out.data[i+1]=128+(h(x,y+1)-h(x,y-1))*.62;
      out.data[i+2]=252;out.data[i+3]=255;
    }
    norm.putImageData(out,0,0);
    return {map:N.texture(c,true),normalMap:N.texture(norm,true)};
  }
  function paving(){
    const maps=aggregate();
    const wet={value:0},reflection={value:null},skyLight={value:new T.Color()},mirror={value:new T.Matrix4()};

    const road=new T.MeshStandardMaterial({...maps,vertexColors:true,roughness:.81,
      normalScale:new T.Vector2(.53,.53),side:T.DoubleSide});
    road.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{wet,reflection,mirror,skyLight});
      s.vertexShader='varying vec3 vStreet;\nattribute float across;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvStreet=vec3(position.xz,across);');
      s.fragmentShader='uniform float wet; uniform sampler2D reflection; uniform mat4 mirror; uniform vec3 skyLight; varying vec3 vStreet;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec3 stone=texture2D(map,vUv).rgb;
        float blotch=texture2D(map,vStreet.xy*.032).g;
        float lane=abs(vStreet.z)+.038*(blotch-.5);
        float tyre=1.-smoothstep(.021,.098,abs(abs(lane-.495)-.18));
        float gutter=smoothstep(.84,1.,lane);
        float pitted=texture2D(map,vUv*2.83).b;
        float pooled=smoothstep(.47,.74,blotch*.71+stone.g*.29+.094*tyre+.105*gutter);
        diffuseColor.rgb*=1.-step(.5,wet)*(.38+.22*pooled);
        diffuseColor.rgb*=mix(vec3(.86,.94,1.),vec3(1.06,.98,.91),blotch);
        diffuseColor.rgb*= (.23+.83*stone.r+.4*pitted)*(.65+.63*blotch)*(1.-.18*tyre-.44*gutter);
      `).replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.48+.4*stone.g-.12*tyre-step(.5,wet)*(.19+.243*pooled),.14,.97);')
      .replace('#include <output_fragment>',`
        if(wet>.5){
          vec3 viewDir=normalize(vViewPosition);
          float fresnel=pow(1.-clamp(abs(dot(normal,viewDir)),0.,1.),3.);
          vec3 reflected=skyLight*(.29+.38*blotch);
          if(wet>1.5){
            vec4 clip=mirror*vec4(vStreet.x,0.,vStreet.y,1.);
            vec2 coord=clip.xy/clip.w*.5+.5;
            coord+=vec2(stone.r-.61,pitted-.61)*mix(.117,.027,pooled);
            vec3 sampleLight=texture2D(reflection,clamp(coord,0.,1.)).rgb;
            vec2 delta=abs(coord-.5);
            reflected=mix(sampleLight,reflected,smoothstep(.44,.5,max(delta.x,delta.y)));
          }
          outgoingLight=mix(outgoingLight,reflected,(.086+fresnel*.49)*(.24+.73*pooled));
        }
        #include <output_fragment>
      `);
    };
    const paint=new T.MeshStandardMaterial({...maps,vertexColors:true,roughness:.76,normalScale:new T.Vector2(.35,.35),
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide});
    paint.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        vec3 fleck=texture2D(map,vUv*.37).rgb;
        float loss=texture2D(map,vUv*.086).g;
        diffuseColor.rgb=mix(vec3(.104),diffuseColor.rgb*(.58+.55*fleck.r),smoothstep(.29,.41,fleck.b+.25*loss));
      `);
    };
    road.userData.surface={wet,reflection,mirror,skyLight};
    return {road,paint};
  }
  // Reuse the one low-resolution mirror pass for water near the bridge.
  // Wind and flowing ripples use different world-space frequencies.
  function river(shared){
    const tex=N.tile('grass');
    const water=new T.MeshPhongMaterial({map:tex,color:0x526c59,side:T.DoubleSide,
      vertexColors:true,specular:0x314137,shininess:28});
    const clock={value:0},ripples={value:0};
    Object.assign(shared,{clock,ripples});
    water.onBeforeCompile=s=>{
      const {reflection,mirror,skyLight}=shared;
      Object.assign(s.uniforms,{clock,ripples,reflection,mirror,skyLight});
      s.vertexShader='varying vec3 riverPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nriverPoint=position;');
      s.fragmentShader='varying vec3 riverPoint;uniform float clock,ripples;uniform mat4 mirror;uniform vec3 skyLight;uniform sampler2D reflection;\n'+
        s.fragmentShader.replace('#include <output_fragment>',`
        vec2 bank=vec2(.81,-.59);
        vec2 st=vec2(dot(riverPoint.xz,bank),dot(riverPoint.xz,vec2(.59,.81)));
        vec2 wind=vec2(clock*.024,clock*.007);
        float x=texture2D(map,st*vec2(.106,.023)+wind).r-.715;
        float y=texture2D(map,st.yx*vec2(.038,.17)-wind).r-.715;
        vec2 waves=vec2(x+y,x-y);
        float edge=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        vec3 sky=skyLight*(.38+.19*x);
        if(ripples>.5) {
          vec4 clip=mirror*vec4(riverPoint,1.);
          vec2 coord=.5+.5*clip.xy/max(clip.w,.001)+waves*vec2(.042,.135);
          vec2 border=abs(coord-.5);
          vec3 bounced=texture2D(reflection,clamp(coord,0.,1.)).rgb;
          sky=mix(bounced,sky,smoothstep(.415,.5,max(border.x,border.y)));
        }
        outgoingLight=mix(outgoingLight,sky,.12+.55*pow(edge,3.));
        outgoingLight+=skyLight*.39*smoothstep(.15,.38,y-x)*edge;
        #include <output_fragment>
      `);
    };
    return water;
  }
  function finish(type){
    const c=N.canvas(384),r=N.seeded(302);
    c.fillStyle='#eeeeee';c.fillRect(0,0,384,384);
    for(let i=0;i<9000;i++){
      c.fillStyle='rgba(40,35,29,'+(r()*.23)+')';
      c.fillRect(r()*384,r()*384,r()*2,type==='wood'?r()*42:r()*3);
    }
    if(type==='wood'){
      for(let i=0;i<384;i+=32){
        c.fillStyle='#726257';c.fillRect(i,0,2,384);
        c.fillStyle='#fff7e2';c.fillRect(i+2,0,1,384);
      }
    }else{
      const fade=c.createLinearGradient(0,0,0,384);
      for(const [p,k] of [[0,.46],[.15,.058],[.58,0],[.94,.11],[1,.55]])fade.addColorStop(p,'rgba(36,30,24,'+k+')');
      c.fillStyle=fade;c.fillRect(0,0,384,384);
    }
    const map=N.texture(c,true);
    map.repeat.set(type==='wood'?2:3,1);
    return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.012,roughness:.91});
  }
  return {paving,finish,river};
})();
