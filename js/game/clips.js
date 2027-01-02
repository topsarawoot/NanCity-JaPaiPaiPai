// Record only the rendered game canvas. Never request camera, microphone,
// screen capture or networking. Hold at most one finished clip in memory.
const NanClips=(()=>{
  function create(canvas,indicator,ready){
    let current=null,url=null,ext='',timer=0,started=0;
    const supported=typeof canvas.captureStream==='function'&&typeof MediaRecorder==='function';
    const dispose=()=>{if(url)URL.revokeObjectURL(url);url=null};
    function stop(){
      if(!current||current.rec.state==='inactive')return;
      current.rec.stop();
    }
    // Encoders on slow GPUs may still be waiting for their first frame.
    // Defer an early user stop until the encoder has started writing.
    function finish(){
      if(!current||current.rec.state==='inactive')return;
      if(current.hasData||performance.now()-current.encodingSince>=1250){stop();return}
      current.finishing=true;
      indicator.textContent='กำลังบันทึกไฟล์…';
    }
    // Copy immediately after WebGL draws, before the browser discards its
    // drawing buffer. Use a stable even-sized video surface only while recording.
    function frame(ms){
      if(!current||current.rec.state!=='recording'||ms-current.last<1000/30)return;
      const {ctx,video}=current;
      try{
        ctx.drawImage(canvas,0,0,video.width,video.height);
        current.last=ms;
      }catch{current.failed=true;stop()}
    }
    function start(){
      if(!supported||current)return false;
      let stream;
      try{
        const mimeType=['video/webm;codecs=vp8','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported?.(t));
        const video=document.createElement('canvas');
        video.width=2*Math.ceil(canvas.width/2);
        video.height=2*Math.ceil(canvas.height/2);
        const ctx=video.getContext('2d',{alpha:false});
        if(!ctx)return false;
        stream=video.captureStream(30);
        const options={videoBitsPerSecond:4600000};
        if(mimeType)options.mimeType=mimeType;
        const rec=new MediaRecorder(stream,options);
        const session={rec,video,ctx,last:-Infinity,chunks:[],failed:false,
          encodingSince:Infinity,hasData:false,finishing:false};
        rec.onstart=()=>{session.encodingSince=performance.now()};
        rec.ondataavailable=e=>{
          if(e.data.size)session.chunks.push(e.data);
          if(e.data.size>1)session.hasData=true;
        };
        rec.onerror=()=>{session.failed=true;stop()};
        rec.onstop=()=>{
          stream.getTracks().forEach(track=>track.stop());
          if(current!==session)return;
          clearInterval(timer);indicator.hidden=true;current=null;
          if(!session.failed&&session.hasData){
            const type=session.chunks[0].type||rec.mimeType||mimeType;
            const blob=new Blob(session.chunks,{type});
            dispose();url=URL.createObjectURL(blob);ext=type?.includes('mp4')?'mp4':'webm';
          }
          ready(!session.failed&&session.hasData);
        };
        rec.start(1000);current=session;started=performance.now();
        indicator.hidden=false;
        const tick=()=>{
          // Starting MediaRecorder can precede the first encoded frame by
          // several seconds on software WebGL. Bound startup independently.
          const now=performance.now(),elapsed=Math.floor((now-session.encodingSince)/1000);
          if(elapsed>=20||(!Number.isFinite(elapsed)&&now-started>=45000))stop();
          else if(session.finishing)finish();
          else indicator.textContent=Number.isFinite(elapsed)?'■ หยุดคลิป '+elapsed+' วิ':'■ กำลังเตรียมคลิป';
        };
        timer=setInterval(tick,250);tick();return true;
      }catch{
        stream?.getTracks().forEach(track=>track.stop());return false;
      }
    }
    function save(){
      if(!url)return;
      const a=document.createElement('a');a.href=url;
      a.download='Nan-Ride-'+Date.now()+'.'+ext;
      document.body.append(a);a.click();a.remove();
    }
    indicator.onclick=()=>{indicator.blur();finish()};
    window.addEventListener('pagehide',event=>{stop();if(!event.persisted)dispose()});
    return {supported,start,stop,finish,save,frame,get active(){return !!current},get url(){return url}};
  }
  return {create};
})();
