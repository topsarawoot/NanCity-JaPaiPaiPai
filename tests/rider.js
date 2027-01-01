const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../vendor/three.min.js');
// Validate real mesh transforms in Node. Only the jersey's 2D drawing API is stubbed.
const noop=()=>{};
const canvas=()=>({createLinearGradient:()=>({addColorStop:noop}),fillRect:noop,beginPath:noop,
  moveTo:noop,lineTo:noop,fill:noop,fillText:noop});
const GameNature={canvas,seeded:()=>()=>.5,texture:()=>new THREE.Texture()};
const rider=vm.runInNewContext(fs.readFileSync('js/game/rider.js','utf8')+'\nRoadRider.make();',{THREE,GameNature});
const close=(v,expected)=>assert(Math.abs(v-expected)<1e-6,v+' vs '+expected);
let samples=0;
for(const ride of [true,false])for(const boost of [true,false])for(let i=0;i<120;i++){
  const phase=i*Math.PI/60;
  rider.pose(ride,phase,true,boost);
  rider.group.updateMatrixWorld(true);
  rider.group.traverse(obj=>assert(obj.matrixWorld.elements.every(Number.isFinite)));
  for(const limb of rider.limbs){
    if(!ride)continue;
    const s=limb.side;
    const pedal=new THREE.Vector3(.145*s,.36,-.06).add(new THREE.Vector3(0,0,s*.16).applyAxisAngle(new THREE.Vector3(1,0,0),phase));
    const foot=limb.shoe.position.clone().add(new THREE.Vector3(0,-.1,.068));
    close(pedal.distanceTo(foot),0);
    close(limb.hand.position.distanceTo(new THREE.Vector3(.276*s,1.038,.455)),0);
    close(limb.arm[0].scale.y,.302);
    close(limb.fore[0].scale.y,.333);
    close(limb.thigh[0].scale.y,.404);
    close(limb.shin[0].scale.y,.401);
  }
  samples++;
}
console.log(samples+' rider poses, crank contacts, segment lengths and grip positions OK.');
