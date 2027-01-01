// Package the same game as a single file for offline testing without a server.
// Run from the repository root. Never overwrite an existing download.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const out=process.argv[2]||'../Nan-Free-Style.html';
const read=path=>readFileSync(path,'utf8');
const uri=(path,mime)=>'data:'+mime+';base64,'+readFileSync(path).toString('base64');
const files={};
for(const [dir,mime] of [['assets/chibi-game','model/gltf-binary'],['icons/chibi','image/webp']]){
  for(const file of readdirSync(dir).sort()){
    if(!/\.(glb|webp)$/.test(file))continue;
    const path=dir+'/'+file;
    files[path]=uri(path,mime);
  }
}
assert.equal(Object.keys(files).length,36);
const css=read('js/game/game.css').replaceAll(/url\(\.\.\/\.\.\/(fonts\/[^)]+)\)/g,
  (_,f)=>'url('+uri(f,'font/woff2')+')');
const licences=['vendor/three.LICENSE.txt','fonts/mali-OFL.txt'].map(read).join('\n\n');
const safe=str=>str.replaceAll(/<\/script/gi,'<\\/script');
const data=JSON.stringify(JSON.parse(read('data/nan.json'))).replaceAll('<','\\u003c');
const preload='<script type="text/plain" id="licences">'+safe(licences)+'</script>\n'+
  '<script>const NanFiles='+JSON.stringify(files)+';\nconst NanData='+data+';</script>\n';
const html=read('index.html')
  .replace('icons/wheel.svg',()=>uri('icons/wheel.svg','image/svg+xml'))
  .replace('<link rel="stylesheet" href="js/game/game.css">',()=>'<style>'+css+'</style>')
  .replace('<body>',()=>'<body>\n'+preload)
  .replaceAll(/<script src="([^"]+)"><\/script>/g,(_,path)=>{
    let js=read(path);
    if(path.endsWith('/glb.js'))js=js.replace('fetch(url)','fetch(NanFiles[url])');
    if(path.endsWith('/chibi.js'))js=js.replace(/pic = k => ([^;]+);/,'pic = k => NanFiles[$1];');
    if(path.endsWith('/game.js'))js=js
      .replace(/^if\('serviceWorker' in navigator\).*$/m,'')
      .replace(/status\.textContent=!navigator\.serviceWorker[^;]*;/,
        "status.textContent='พร้อมเล่นออฟไลน์ • รวมไฟล์ทั้งหมดไว้แล้ว';")
      .replace("fetch('data/nan.json').then(r=>r.json())","Promise.resolve(NanData)");
    return '<script>\n'+safe(js)+'\n</script>';
  });
assert(!html.includes('serviceWorker.register')&&!html.includes('fetch(url)'));
assert(html.includes('pic = k => NanFiles[')&&html.includes('Promise.resolve(NanData)'));
writeFileSync(out,html,{flag:'wx'});
console.log(out);
