const Game=(()=>{
  const $=id=>document.getElementById(id),L=GameLevels;
  const iconPaths={
    water:'M12 2Q5 11 5 15a7 7 0 0 0 14 0Q19 11 12 2M8 15q0 3 3 3',
    bike:'M5.5 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 0a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5.5 15 10 8h6l-4 7H5.5M12 15 8.5 5H6m12.5 10L15 4h3',
    wheel:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 2v20M2 12h20M5 5l14 14M5 19 19 5',
    pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    down:'m6 9 6 6 6-6',forward:'m5 5 7 7-7 7m8-14 7 7-7 7',
    help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1-1 2M12 17v.1',
    menu:'M4 6h16M4 12h16M4 18h16',close:'m6 6 12 12M18 6 6 18',
    camera:'M2 8h5l2-3h6l2 3h5v12H2ZM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    day:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    morn:'M3 19h18M6 15a6 6 0 1 1 12 0M3 15h18M12 2v4m-2-2 2-2 2 2',eve:'M3 19h18M6 15a6 6 0 1 1 12 0M3 15h18M12 2v4m-2-2 2 2 2-2',
    night:'M20.5 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11.5 12ZM18 3v5m-2.5-2.5h5',
    warp:'M12 14s5-4 5-7a5 5 0 1 0-10 0c0 3 5 7 5 7ZM6 12c-7 2-4 8 6 8s13-6 6-8m-10 4q4 2 8 0',
    dice:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM7.5 7.5v.5m9-.5v.5M12 12v.5m-4.5 4v.5m9-.5v.5',
    left:'M19 20v-7q0-4-4-4H4m6-6L4 9l6 6',right:'M5 20v-7q0-4 4-4h11m-6-6 6 6-6 6',
    reverse:'M18 20V9a6 6 0 0 0-12 0v8m-4-4 4 4 4-4',stop:'M7 5v14M17 5v14',
    walk:'M10 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 14l2-4 4-1 4 4 3 1m-7-5-1 6 5 3 1 4m-6-7-2 5-4 2',
    expand:'M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6',check:'M4 12l5 5L20 6',sound:'M3 9h4l6-5v16l-6-5H3Zm13 0q3 3 0 6m3-9q6 6 0 12',
    home:'M2 12 12 3l10 9M5 9v12h14V9m-9 12v-7h4v7',person:'M7 7a5 5 0 1 0 10 0A5 5 0 0 0 7 7ZM3 22a9 9 0 0 1 18 0',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15', plus:'M5 12h14M12 5v14',minus:'M5 12h14'
  };
  const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconPaths[k]+'"/></svg>';
  for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=icon(i.dataset.icon);
  const key='nan-city.realistic.v1',load=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
  const prefs=load(),seen=new Set(Array.isArray(prefs.seen)?prefs.seen:[]);
  const profiles={auto:'อัตโนมัติ',high:'สูง',lite:'ประหยัด'};
  let quality=Object.hasOwn(profiles,prefs.quality)?prefs.quality:'auto';
  const lineup=[['rider','นักปั่น'],...Chibi.PLAYERS];
  const helmet='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><circle cx="36" cy="36" r="35" fill="#273134"/><path fill="#dd5426" d="M7 56q32-24 53 6A35 35 0 0 1 7 56"/><path fill="#bf815b" d="M18 29l7 21 19 7 8-4 1-7 5-2-6-18z"/><path fill="#1b2027" d="M20 29l16 23 3 1-5-20 3 9 20-3 1-10z"/><path fill="#fff3d7" d="M9 30C10 1 52 1 61 27l-31 6-6 10-9-3z"/><path stroke="#293330" stroke-width="4" stroke-linecap="round" d="M25 18l16-3M16 28l19-5"/></svg>');
  const portrait=k=>k==='rider'?helmet:Chibi.pic(k);
  const players=new Map(lineup),dialog=$('dialog'),content=$('content');
  let who=players.has(prefs.who)?prefs.who:'rider',sound=prefs.sound===true;
  let clips,redrawTrips,lookTimer=0,suppressCam=false;
  let G,M,W,map,start,cover=true,sky='day',pane='',toast=0,last=0,lastRadar=-1,forced=true;
  let pointer=null,lastTap=null,manual=false,submap=null;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify({who,sound,quality,wet:W.view.wet,seen:[...seen]}))}catch{}};
  function note(s){
    clearTimeout(toast);$('note').hidden=false;$('note').textContent=s;
    toast=setTimeout(()=>$('note').hidden=true,2300);
  }
  const length=d=>d<1000?Math.round(d)+' ม.':(d/1000).toFixed(2)+' กม.';
  const placeName=s=>({street:'ถนนคนเดิน',campus:'มทร.ล้านนา น่าน',airport:'สนามบินน่าน',nan:'รพ.น่าน',museum:'พิพิธภัณฑ์น่าน',chang:'พระธาตุช้างค้ำ',bridge:'สะพานพัฒนาภาคเหนือ'}[s.id]||s.name);
  const roadName=loc=>loc.e.r.name||(loc.e.r.ref?'ทาง '+loc.e.r.ref:'ถนนในเมืองน่าน');
  const nearest=p=>G.places.find(s=>L.dist(s.p,p)<=7);
  function music(){
    GameSound.set('sfx',sound);GameSound.set('bgm',sound);
    if(sound&&!cover){GameSound.ambient(sky);GameSound.bgm(sky==='night'?'night':'menu')}
    else GameSound.stop();
  }
  function visit(s){
    if(cover||seen.has(s.id))return;
    seen.add(s.id);save();note('ผ่าน '+placeName(s)+' แล้ว');if(sound)GameSound.play('ding');
  }
  function title(){
    $('hero').textContent=players.get(who);$('avatar').src=portrait(who);
    $('origin').textContent=start.spot?placeName(start.spot):roadName(start.loc);
  }
  function close(){
    content.querySelector('video')?.pause();redrawTrips=null;
    dialog.close();pane='';submap=null;forced=true;last=performance.now();if(sound&&!cover)GameSound.hush(false);
    document.activeElement?.blur();
  }
  function panel(id,heading,html){
    cancelRear();redrawTrips=null;
    if(clips.active)clips.stop();
    pane=id;submap=null;$('heading').textContent=heading;content.innerHTML=html;content.scrollTop=0;
    dialog.dataset.pane=id;if(!dialog.open)dialog.showModal();if(sound)GameSound.hush(true);
    const first=content.querySelector('button.selected')||content.querySelector('button');
    first?.focus({preventScroll:true});
  }
  function pick(){
    panel('who','เลือกตัวละคร','<div class="heroes">'+lineup.map(([k,n])=>
      '<button data-who="'+k+'" class="'+(who===k?'selected':'')+'" aria-pressed="'+(who===k)+'"><img alt="" src="'+portrait(k)+'"><span>'+n+'</span>'+(who===k?icon('check'):'')+'</button>').join('')+'</div>');
    content.querySelectorAll('[data-who]').forEach(b=>b.onclick=async()=>{
      const k=b.dataset.who;
      try{await Chibi.need([k]);if(pane!=='who')return;who=k;W.avatar(k);save();title();close()}
      catch{b.textContent='โหลดอีกครั้ง'}
    });
  }
  function help(){
    panel('help','วิธีเล่น',`<article>
      <h3>ปั่นอิสระบนถนน</h3>
      <p>แตะถนนหรือแผนที่เพื่อเลือกทาง เกมจะพาไปตามถนน แตะจุดเดิมซ้ำเพื่อเร่ง ลากภาพเพื่อมองรอบตัว</p>
      <p>กดปั่นเพื่อไปต่อ เลือกซ้ายหรือขวาก่อนถึงแยก กดอีกครั้งเพื่อสลับความเร็ว หยุดด้วยปุ่มพัก</p>
      <p>เปิดเมนูเพื่อเปลี่ยนเป็นเดิน ระบบนับจุดที่ผ่านบนถนนครั้งเดียวต่อแห่ง</p>
      <h3>ทริปชมเมือง</h3>
      <p>เปิดเมนูเลือกทริปเพื่อย้ายไปต้นทางและปั่นอัตโนมัติ หยุดหรือเลือกเลี้ยวเองได้ตลอด กดปุ่มกล้องค้างเพื่อมองหลัง ปล่อยเพื่อกลับมุมเดิม</p>
      <p>เลือกบันทึกคลิปเพื่อเก็บภาพในเกมได้สูงสุด 20 วินาที กดหยุดคลิปแล้วเปิดเมนูคลิปเพื่อดาวน์โหลด</p>
      <h3>คีย์บอร์ด</h3>
      <p>W ปั่นและเร่ง • A / D เลี้ยว • S หยุด • U กลับรถ • C กล้อง • กด V ค้างมองหลัง • M แผนที่ • T เวลา • R ถนนแห้งหรือหลังฝน • P ถ่ายภาพ • K เมนูคลิปหรือหยุดอัด • Esc เมนู</p>
      <h3>ถ่ายภาพวิว</h3>
      <p>เปิดจากเมนู ลากหรือใช้ก้านขวาจัดมุม กด + / − หรือ RB / LB เพื่อซูม กดถ่าย Enter หรือ A เพื่อบันทึก PNG กดปิด Esc หรือ B เพื่อปั่นต่อ ใช้กล้องบุคคลที่หนึ่งถ้าต้องการถ่ายวิวอย่างเดียว</p>
      <h3>จอยเกม</h3>
      <p>กดปุ่มบนจอยหนึ่งครั้ง ใช้ก้านซ้ายหรือปุ่มทิศเลือกเมนู กด A ยืนยัน B ย้อนกลับ</p>
      <p>A ปั่น • RT เร่ง • B หรือ LT หยุด • ก้านซ้ายเลี้ยว • ก้านขวามอง • X แผนที่ • Y กล้อง • กดก้านขวาค้างมองหลัง • LB กลับรถ • RB เวลา • Start เมนู</p>
      <p id="padState"></p><p id="offline"></p>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
      </article>`);
    offlineStatus();
    $('padState').textContent=gamepad()?'เชื่อมต่อจอยแล้ว':'ยังไม่พบจอย';
  }
  function offlineStatus(){
    const status=$('offline');
    if(!status)return;
    status.textContent=!navigator.serviceWorker?'การเล่นออฟไลน์ต้องใช้ HTTPS หรือ localhost':
      navigator.serviceWorker.controller?'พร้อมเล่นออฟไลน์':'รอเก็บไฟล์ออฟไลน์ให้ครบก่อนปิดเน็ต';
  }
  navigator.serviceWorker?.addEventListener('controllerchange',offlineStatus);
  function wet(){
    if(dialog.open)close();
    W.view.wet=!W.view.wet;forced=true;save();note(W.view.wet?'ถนนหลังฝน':'ถนนแห้ง');
  }
  function graphics(){
    const tips={auto:'ปรับตามอุปกรณ์และความลื่น',high:'เงาละเอียดและภาพสะท้อนบนทางราบ',lite:'ลดระยะมองเห็นและใช้สีท้องฟ้าแทนภาพสะท้อน'};
    panel('graphics','คุณภาพกราฟิก','<div class="options">'+Object.keys(profiles).map(k=>
      '<button data-quality="'+k+'" aria-pressed="'+(quality===k)+'" class="'+(quality===k?'selected':'')+'">'+
        icon(quality===k?'check':'expand')+'<span><strong>'+profiles[k]+'</strong><br>'+tips[k]+'</span></button>').join('')+'</div>');
    content.querySelectorAll('[data-quality]').forEach(b=>b.onclick=()=>{
      quality=b.dataset.quality;W.quality(quality);save();close();note('กราฟิก • '+profiles[quality]);
    });
  }
  function zoom(step){
    W.view.zoom=Math.min(3,Math.max(1,W.view.zoom+step*.25));
    $('zoomRead').textContent=W.view.zoom+'×';
    $('zoomOut').disabled=W.view.zoom===1;$('zoomIn').disabled=W.view.zoom===3;forced=true;
  }
  function photo(){
    cancelRear();if(clips.active)clips.stop();
    if(dialog.open)close();
    const active=W.view.photo=!W.view.photo;
    release();lastTap=null;hideTip();
    $('hud').hidden=active;$('photo').hidden=!active;$('note').hidden=true;
    W.view.zoom=1;zoom(0);last=performance.now();
    if(active)note('ลากเพื่อจัดมุม • ซูมด้วย + และ −');
  }
  function shoot(){
    // Render and read before WebGL discards the frame. HTML overlays stay out of the PNG.
    try{
      W.draw(0,performance.now()/1000);
      const a=document.createElement('a');
      a.href=$('street').toDataURL('image/png');
      if(a.href.length<100)throw Error('empty frame');
      a.download='Nan-City-'+Date.now()+'.png';a.click();
    }catch{note('บันทึกภาพไม่ได้ กรุณาลองอีกครั้ง')}
  }
  function trips(){
    const cards=NanTours.list(G);
    panel('trips','ทริปชมเมือง','<p>เลือกทริปเพื่อย้ายไปต้นทางและ'+(M.mode==='walk'?'เดิน':'ปั่น')+'อัตโนมัติ หยุดหรือเลี้ยวเองได้ทุกเมื่อ</p><div class="rides">'+
      cards.map(r=>'<button data-trip="'+r.id+'"><canvas aria-hidden="true"></canvas><span><strong>'+r.name+
        '</strong><span>'+r.label+'</span><b>'+length(r.total)+' · ราว '+NanTours.time(r.total,M.mode)+'</b></span></button>').join('')+
      '</div><a class="routeCredit" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>');
    const buttons=Array.from(content.querySelectorAll('[data-trip]'));
    redrawTrips=()=>buttons.forEach((b,i)=>NanTours.chart(b.querySelector('canvas'),G,cards[i].points));
    redrawTrips();
    buttons.forEach((b,i)=>b.onclick=()=>{
      const r=cards[i];
      close();hideTip();release();lastTap=null;M.warp(r.start);M.go(r.target);
      W.settle();forced=true;note(r.name+' • '+length(r.total));
    });
  }
  function clipPanel(){
    if(clips.active){clips.finish();return}
    if(!clips.supported){
      panel('clip','บันทึกคลิป','<p>เบราว์เซอร์นี้ไม่รองรับการอัดวิดีโอจากภาพเกม ใช้โหมดถ่ายภาพเพื่อบันทึก PNG แทนได้</p><button class="primary" id="still">ถ่ายภาพวิว</button>');
      $('still').onclick=photo;return;
    }
    panel('clip','คลิปปั่นเที่ยว',
      (clips.url?'<video playsinline controls muted aria-label="ตัวอย่างคลิป"></video><button id="saveClip" class="primary">ดาวน์โหลดคลิป</button>':'')+
      '<p>อัดเฉพาะภาพในเกม สูงสุด 20 วินาที ไม่มีเสียงและปุ่มบนจอ เปิดเมนูหรือสลับหน้าจอจะหยุดอัด</p>'+
      '<p>เก็บคลิปล่าสุดไว้ชั่วคราวจนกว่าจะอัดใหม่หรือปิดหน้าเกม</p>'+
      '<button id="startClip" class="'+(clips.url?'':'primary')+'">'+(clips.url?'อัดใหม่แทนคลิปล่าสุด':'เริ่มบันทึกคลิป')+'</button>');
    if(clips.url){
      content.querySelector('video').src=clips.url;$('saveClip').onclick=clips.save;
    }
    $('startClip').onclick=()=>{
      close();hideTip();
      if(!clips.start())note('เครื่องนี้อัดคลิปไม่ได้ ลองใช้โหมดถ่ายภาพ');
      else forced=true;
    };
  }
  function rear(value){
    if(W.view.rear===value)return;
    W.view.rear=value;forced=true;
    $('game').dataset.rear=String(value);
  }
  function cancelRear(){
    clearTimeout(lookTimer);rear(false);
  }
  function menu(){
    const items=[
      ['bike','ทริปชมเมือง',trips],['camera',clips.url?'ดูคลิป / อัดใหม่':'บันทึกคลิป',clipPanel],
      ['person','ตัวละคร • '+players.get(who),pick],['map','แผนที่และเส้นทาง',()=>mapDialog('ride')],
      [M.mode==='ride'?'walk':'bike',M.mode==='ride'?'เปลี่ยนเป็นเดิน':'เปลี่ยนเป็นปั่น',()=>{M.stop();M.mode=M.mode==='ride'?'walk':'ride';W.settle();close();note(M.mode==='ride'?'ปั่นจักรยาน':'เดินเล่น')}],
      ['camera','ถ่ายภาพวิว',photo],
      ['warp','ชมย่านเรือนไม้',()=>{
        // A viewpoint on the existing carriageway, not another visit target.
        close();
        const loc=G.snap([398,-280],103762029);
        if(!loc){note('ไม่พบจุดชมเรือนไม้บนถนน');return}
        hideTip();warp(loc);
        W.view.pan=L.angle(Math.atan2(18,-14)-L.yaw(loc));W.view.pitch=-.24;
      }],
      ['water',W.view.wet?'เปลี่ยนเป็นถนนแห้ง':'ลองถนนหลังฝน',wet],
      ['expand','กราฟิก • '+profiles[quality],graphics],
      ['sound',sound?'ปิดเสียง':'เปิดเสียง',()=>{sound=!sound;save();close();music()}],
      ['help','วิธีเล่นและจอยเกม',help],['home','กลับหน้าเริ่มเกม',()=>{close();home()}]];
    panel('menu','พักระหว่างทาง','<div class="options">'+items.map(([k,name])=>'<button>'+icon(k)+name+'</button>').join('')+'</div>');
    content.querySelectorAll('button').forEach((b,i)=>b.onclick=items[i][2]);
  }
  function warp(loc,spot){
    M.warp(loc);W.settle(spot);forced=true;
    if(sound)GameSound.play('whoosh');
    note((spot?'ริมถนน • '+placeName(spot):roadName(loc)));
  }
  function go(loc,spot){
    if(L.dist(L.xy(loc),L.xy(M.loc))<.1){note('อยู่ที่จุดนี้แล้ว');return}
    if(!M.go(loc)){note('ยังไม่มีเส้นทาง');return}
    W.view.pan=0;W.view.pitch=0;
    note((spot?placeName(spot):roadName(loc))+' • '+length(M.remaining));hideTip();
  }
  function mapDialog(action){
    const from=action==='start'?start.loc:M.loc;
    const titleMap={start:'เลือกจุดเริ่ม',ride:'เลือกปลายทาง',warp:'วาร์ปไปริมถนน'};
    panel('map',titleMap[action],`
      <div class="mapLayout">
        <div class="mapWrap">
          <canvas id="plan" aria-label="แตะเลือกถนน ลากเพื่อเลื่อนแผนที่"></canvas>
          <div class="zoom"><button aria-label="ขยาย">${icon('plus')}</button><button aria-label="ย่อ">${icon('minus')}</button><button aria-label="ดูทั้งเมือง">${icon('expand')}</button></div>
          <a class="mapCredit" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
        </div>
        <div class="places">${G.places.map((s,i)=>'<button data-place="'+i+'"><span class="number">'+(i+1)+'</span><span>'+placeName(s)+'</span>'+(seen.has(s.id)?'<span aria-label="เคยผ่านแล้ว">'+icon('check')+'</span>':'')+'</button>').join('')}</div>
      </div>
      <div class="confirm"><div id="caption" aria-live="polite"></div><button class="primary" id="confirm"></button></div>`);
    let choice=null;
    const list=Array.from(content.querySelectorAll('[data-place]'));
    function choose(loc,spot,center=false){
      choice={loc,spot};
      const p=L.xy(loc),route=G.route(from,loc);
      if(center){submap.p=p;submap.scale=1.26}
      submap.opt={target:p,spot,seen,start:action==='start'?null:L.xy(from),yaw:L.yaw(from),route:action==='ride'?route?.legs:null};
      submap.refresh();
      for(const [i,b] of list.entries()){
        const active=G.places[i]===spot;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));
      }
      $('caption').textContent=(spot?placeName(spot):roadName(loc))+(action==='ride'?' • '+length(route.total):'');
      $('confirm').disabled=action==='ride'&&route.total<.1;
      $('confirm').textContent=action==='start'?'ใช้จุดนี้':action==='warp'?'วาร์ป':'ไปที่นี่';
    }
    submap=map.interactive($('plan'),L.xy(from),choose);
    list.forEach((b,i)=>b.onclick=()=>{const s=G.places[i];choose(s.loc,s,true)});
    content.querySelectorAll('.zoom button').forEach((b,i)=>b.onclick=()=>submap.zoom([1.65,1/1.65,0][i]));
    const s=action==='start'?start.spot:nearest(L.xy(from));
    choose(from,s);
    $('confirm').onclick=()=>{
      close();const {loc,spot}=choice;
      if(action==='start'){start={loc,spot};M.warp(loc);W.settle();title()}
      else if(action==='warp')warp(loc,spot);
      else go(loc,spot);
    };
    (list.find(b=>b.classList.contains('selected'))||list[0]).focus();
  }
  function shuffle(){
    const options=G.places.filter(s=>L.dist(s.p,L.xy(M.loc))>7);
    const spot=options[Math.floor(Math.random()*options.length)];warp(spot.loc,spot);
  }
  function changeTime(){
    const order=['morn','day','eve','night'];sky=order[(order.indexOf(sky)+1)%4];
    W.time(sky);$('time').innerHTML=icon(sky);music();forced=true;
    note(GameNature.LOOK[sky][0]);$('time').setAttribute('aria-label','เปลี่ยนเวลา • '+GameNature.LOOK[sky][0]);
  }
  function camera(){
    W.view.first=!W.view.first;W.view.pan=0;W.view.pitch=0;forced=true;
    note(W.view.first?'มุมมองบุคคลที่หนึ่ง':'มุมมองบุคคลที่สาม');
  }
  function reverse(){
    if(M.loc.e.r.one){note('ช่วงนี้เดินรถทางเดียว');return}
    M.stop();M.loc.dir*=-1;W.settle();note('กลับรถแล้ว');
  }
  const hideTip=()=>$('tip').hidden=true;
  function pedal(){
    hideTip();if(M.active)M.boost=!M.boost;
    else{M.active=true;M.boost=false}
  }
  function steer(dir){hideTip();M.steer(dir);note(dir===1?'เลี้ยวซ้ายที่แยกถัดไป':'เลี้ยวขวาที่แยกถัดไป')}
  function stop(){hideTip();M.stop();forced=true}
  function home(){
    cover=true;M.stop();M.mode='ride';M.meters=0;M.phase=0;
    W.view.cover=true;W.view.first=false;W.time(sky='day');$('time').innerHTML=icon(sky);
    $('home').hidden=false;$('hud').hidden=true;$('note').hidden=true;$('game').dataset.page='home';
    M.warp(start.loc);W.settle();title();music();forced=true;
  }
  function play(){
    cover=false;W.view.cover=false;$('home').hidden=true;$('hud').hidden=false;
    $('game').dataset.page='play';$('note').hidden=true;$('tip').hidden=false;
    M.warp(start.loc);W.settle(start.spot);music();forced=true;
    setTimeout(hideTip,6500);
  }
  function streetTap(x,y){
    const now=performance.now();
    if(lastTap&&M.active&&now-lastTap.now<3500&&Math.hypot(lastTap.x-x,lastTap.y-y)<52){
      M.boost=true;note('เร่งความเร็ว');lastTap=null;return;
    }
    const loc=W.tap(x,y);lastTap={x,y,now};
    if(loc)go(loc);else mapDialog('ride');
  }
  function wire(){
    const clicks={photoExit:photo,zoomIn:()=>zoom(1),zoomOut:()=>zoom(-1),shoot,how:help,pick,pin:()=>mapDialog('start'),play,mini:()=>mapDialog('ride'),menu,cam:camera,time:changeTime,
      warp:()=>mapDialog('warp'),shuffle,left:()=>steer(1),right:()=>steer(-1),pedal,reverse,stop,close};
    for(const [key,f] of Object.entries(clicks))$(key).onclick=()=>{$(key).blur();f()};
    dialog.oncancel=e=>{e.preventDefault();close()};
    dialog.onclick=e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()};
    window.addEventListener('resize',()=>{forced=true;submap?.refresh();redrawTrips?.();clips.stop()});
    const cam=$('cam');
    cam.oncontextmenu=e=>e.preventDefault();
    cam.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      cancelRear();suppressCam=false;cam.setPointerCapture(e.pointerId);
      lookTimer=setTimeout(()=>{suppressCam=true;rear(true)},310);
    };
    cam.onpointerup=cam.onpointercancel=cam.onlostpointercapture=cancelRear;
    cam.onclick=e=>{
      cam.blur();
      if(e.detail&&suppressCam){suppressCam=false;return}
      camera();
    };
    const canvas=$('street');
    canvas.onpointerdown=e=>{
      if(cover||pointer||W.view.rear)return;
      canvas.setPointerCapture(e.pointerId);
      pointer={x:e.clientX,y:e.clientY,a:W.view.pan,b:W.view.pitch,id:e.pointerId};W.view.looking=true;
    };
    canvas.onpointermove=e=>{
      if(pointer?.id!==e.pointerId)return;
      W.view.pan=pointer.a+(e.clientX-pointer.x)*.008;
      W.view.pitch=Math.max(-.44,Math.min(.47,pointer.b+(pointer.y-e.clientY)*.004));forced=true;
    };
    canvas.onpointerup=e=>{
      if(pointer?.id!==e.pointerId)return;
      if(!W.view.photo&&Math.hypot(pointer.x-e.clientX,pointer.y-e.clientY)<9)streetTap(e.clientX,e.clientY);
      pointer=null;W.view.looking=false;
    };
    canvas.onpointercancel=()=>{W.view.looking=false;pointer=null};
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){release();cancelRear();clips.stop()}last=performance.now();forced=true;
      if(sound)GameSound.hush(document.hidden||dialog.open);
    });
    window.addEventListener('blur',()=>{release();cancelRear()});
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||dialog.open)return;
      if(cover){if(e.key==='Enter'&&document.activeElement===document.body)play();return}
      if(['Enter',' '].includes(e.key)&&document.activeElement.tagName==='BUTTON')return;
      const f=W.view.photo?{KeyP:photo,Escape:photo,Equal:clicks.zoomIn,NumpadAdd:clicks.zoomIn,
        Minus:clicks.zoomOut,NumpadSubtract:clicks.zoomOut,Enter:shoot,Space:shoot}[e.code]:
        {KeyP:photo,KeyK:clipPanel,KeyV:()=>rear(true),KeyR:wet,KeyW:hold,ArrowUp:hold,KeyA:clicks.left,ArrowLeft:clicks.left,KeyD:clicks.right,ArrowRight:clicks.right,
        KeyS:stop,Space:stop,ArrowDown:stop,KeyC:camera,KeyT:changeTime,KeyM:clicks.mini,KeyU:reverse,Escape:menu}[e.code];
      if(f){e.preventDefault();if(!e.repeat)f()}
    });
    window.addEventListener('keyup',e=>{if(e.code==='KeyV')rear(false);if(e.code==='KeyW'||e.code==='ArrowUp')release()});
  }
  function hold(){if(!M.active)pedal();M.boost=true;manual=true}
  function release(){if(manual){M.boost=false;manual=false}}
  // Standard Gamepad API with a fallback for simple USB joysticks.
  function gamepad(){
    try{return Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch{return null}
  }
  let previous={},padHeld=false,padLooking=false,connected=false;
  function poll(dt){
    const pad=gamepad();
    if(!pad){
      if(connected){if(previous.look)rear(false);previous={};connected=false;document.body.classList.remove('joy');padHeld=false;release();if(padLooking)W.view.looking=false;padLooking=false}
      return;
    }
    connected=true;document.body.classList.add('joy');
    const btn=n=>!!pad.buttons[n]?.pressed||pad.buttons[n]?.value>.4;
    const x=pad.axes[0]||0,y=pad.axes[1]||0;
    const now={look:btn(11),ok:btn(0),back:btn(1),map:btn(2),cam:btn(3),rev:btn(4),time:btn(5),stop:btn(6),go:btn(7)||y<-.66,
      start:btn(9),up:btn(12)||y<-.55,down:btn(13)||y>.55,left:btn(14)||x<-.55,right:btn(15)||x>.55};
    const hit=k=>now[k]&&!previous[k];
    if(previous.look&&!now.look)rear(false);
    if(!dialog.open&&!cover&&!W.view.photo&&hit('look'))rear(true);
    if(dialog.open||cover){
      const scope=dialog.open?dialog:$('home');
      const buttons=Array.from(scope.querySelectorAll('button:not(:disabled)')).filter(b=>b.getClientRects().length);
      let i=buttons.indexOf(document.activeElement);
      if(i<0)i=Math.max(0,buttons.indexOf($('play')));
      if(hit('left')||hit('up')||hit('right')||hit('down')){
        const grid=content.querySelector('.heroes,.options');
        const cols=grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:1;
        const inc=hit('up')?-cols:hit('down')?cols:hit('left')?-1:1;
        buttons[(i+inc+buttons.length)%buttons.length]?.focus();
      }else if(hit('ok'))buttons[i]?.click();
      else if(hit('back')&&dialog.open)close();
      else if(hit('start'))dialog.open?close():play();
    }else{
      if(W.view.photo){
        if(hit('back')||hit('start'))photo();
        else if(hit('time')||hit('rev'))zoom(hit('time')?1:-1);
        else if(hit('ok'))shoot();
      }else if(hit('start'))menu();
      else if(hit('map'))mapDialog('ride');
      else if(hit('back')||hit('stop')||hit('down'))stop();
      else if(hit('rev'))reverse();
      else if(hit('ok'))pedal();
      else if(hit('time'))changeTime();
      else if(hit('cam'))camera();
      else if(hit('left')||hit('right'))steer(hit('left')?1:-1);
      if(!W.view.photo&&!dialog.open&&(hit('go')||hit('up'))){padHeld=true;hold()}
      const pan=pad.axes[2]||0,tilt=pad.axes[3]||0;
      if(Math.abs(pan)>.19||Math.abs(tilt)>.19){
        W.view.looking=padLooking=true;W.view.pan-=pan*dt*2.4;
        W.view.pitch=Math.max(-.4,Math.min(.48,W.view.pitch+tilt*dt*.75));forced=true;
      }else if(padLooking){padLooking=false;W.view.looking=false}
    }
    if(padHeld&&!now.up&&!now.go){release();padHeld=false}
    previous=now;
  }
  function hud(t){
    if(cover||t-lastRadar<.105&&!forced)return;
    const p=L.xy(M.loc),spot=nearest(p);
    $('here').textContent=spot?placeName(spot):roadName(M.loc);
    $('status').textContent=(M.goal?length(M.remaining)+' • ':'')+'ผ่าน '+seen.size+'/'+G.places.length+' แห่ง';
    const cue=NanTours.next(M,G);
    $('nextTurn').hidden=!cue;$('nextTurn').textContent=cue;
    $('speed').textContent=Math.round(M.speed*3.6);$('trip').textContent=(M.meters/1000).toFixed(2)+' กม.';
    $('game').dataset.camera=W.view.first?'first':'third';
    const k=M.active?(M.boost?'ผ่อน':'เร่ง'):(M.mode==='walk'?'เดิน':'ปั่น');
    if($('pedal').dataset.label!==k){
      $('pedal').innerHTML=icon(M.active&&!M.boost?'forward':M.mode==='walk'?'walk':'bike')+'<span>'+k+'</span>';
      $('pedal').dataset.label=k;
    }
    map.paint($('radar'),p,.39,{mini:true,start:p,yaw:L.yaw(M.loc),seen,route:M.legs});
    lastRadar=t;
  }

  let lastClipFrame=0;
  function frame(ms){
    const dt=Math.max(0,Math.min(.2,(ms-last)/1000)),t=ms/1000;last=ms;
    poll(dt);
    if(!dialog.open&&!document.hidden){
      if(!W.view.photo){W.adapt(dt);M.tick(dt)}
      if(forced||pointer||clips.active&&t-lastClipFrame>.15||!W.view.photo&&(M.active||Math.abs(L.angle(L.yaw(M.loc)-W.view.yaw))>.01)){
        W.draw(W.view.photo?0:dt,t);
        if(clips.active){clips.frame(ms);lastClipFrame=t}
        if(!W.view.photo)hud(t);
        forced=false;
      }
    }
    requestAnimationFrame(frame);
  }
  async function open(raw){
    G=L.graph(raw);map=NanMap.create(G);const s=L.roam(G).start;
    for(const id of seen)if(!G.places.some(p=>p.id===id))seen.delete(id);
    start={loc:s.loc,spot:s};
    M=L.motion(G,visit,reached=>{forced=true;note(reached?'ถึงจุดหมายแล้ว':'สุดเส้นทาง • กดกลับรถ')});
    M.warp(s.loc);
    await Promise.all([Chibi.need([who]),document.fonts.load('700 22px Mali','เมืองน่าน')]);W=GameWorld.load($('street'),G,M,quality);
    W.view.wet=prefs.wet===true;
    clips=NanClips.create($('street'),$('recording'),ok=>{
      if(ok&&!dialog.open&&!cover&&!W.view.photo&&!document.hidden){clipPanel();return}
      if(!dialog.open)note(ok?'ดูคลิปได้ในเมนู':'อัดคลิปไม่สำเร็จ');
    });
    W.avatar(who);wire();home();W.draw(.016,0);
    forced=false;$('play').disabled=false;$('loading').hidden=true;last=performance.now();requestAnimationFrame(frame);
  }
  return {open};
})();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
fetch('data/nan.json').then(r=>r.json()).then(Game.open).catch(e=>{
  console.error(e);
  document.getElementById('loadingText').textContent='เปิดเกมไม่ได้ โปรดตรวจไฟล์เกมและการรองรับ WebGL แล้วลองอีกครั้ง';
});
