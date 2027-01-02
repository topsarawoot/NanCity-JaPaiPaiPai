// Deterministic controller checks. Actual capture and codecs need a browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let now=0,tick,rec,closed=0,frames=0,urls=0;
const results=[],revoked=[];
const canvas={width:1281,height:721,captureStream(){}};
const video={
  getContext:()=>({drawImage:(source,x,y,w,h)=>{
    assert.equal(source,canvas);
    assert.deepEqual([x,y,w,h],[0,0,1282,722]);
    frames++;
  }}),
  captureStream:fps=>{assert.equal(fps,30);return {getTracks:()=>[{stop:()=>closed++}]}}
};
class Recorder{
  constructor(stream,options){rec=this;this.mimeType=options.mimeType;this.state='inactive'}
  static isTypeSupported(type){return type==='video/mp4'}
  start(){this.state='recording'}
  stop(){this.state='inactive';this.onstop()}
  chunk(n){this.ondataavailable({data:new Blob([new Uint8Array(n)],{type:this.mimeType})})}
}
const clips=vm.runInNewContext(fs.readFileSync('js/game/clips.js','utf8')+'\nNanClips',{
  document:{createElement:type=>{assert.equal(type,'canvas');return video}},
  URL:{createObjectURL:b=>{assert.equal(b.type,'video/mp4');return 'blob:'+(++urls)},
    revokeObjectURL:url=>revoked.push(url)},
  Blob,MediaRecorder:Recorder,performance:{now:()=>now},window:{addEventListener(){}},
  setInterval:f=>{tick=f;return 1},clearInterval:()=>{tick=null}
});
const indicator={hidden:true,blur(){}};
assert(!clips.create({},indicator,()=>{}).supported);
const c=clips.create(canvas,indicator,ok=>results.push(ok));
assert(c.start()&&!c.start()&&!indicator.hidden);
c.frame(0);c.frame(10);c.frame(42);assert.equal(frames,2);
indicator.onclick();assert(c.active);
rec.onstart();rec.chunk(1);tick();assert(c.active);
rec.chunk(24000);tick();assert(!c.active&&indicator.hidden);
assert.equal(c.url,'blob:1');
assert(c.start());rec.onerror();
assert.equal(c.url,'blob:1');
assert(c.start());now=22000;tick();assert(c.active);
rec.onstart();rec.chunk(200);now+=19999;tick();assert(c.active);
now++;tick();assert(!c.active&&indicator.hidden);
assert.deepEqual(results,[true,false,true]);
assert.deepEqual(revoked,['blob:1']);
assert.equal(closed,3);
assert.equal(tick,null);
console.log('Clip timing, early stop, error recovery, replacement and track cleanup OK');
