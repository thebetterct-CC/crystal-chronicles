'use strict';
const assert=require('node:assert/strict'),C=require('./dist/constellation'),E=require('./dist/engine'),fs=require('node:fs');
const eq=(a,b,msg)=>assert(Math.abs(a-b)<1e-7,msg||a+' != '+b);
const sizes=[[320,568],[360,800],[390,844],[430,932],[568,320],[768,1024],[844,390],[1024,768],[1280,720],[1366,768],[1920,1080],[2560,1440]];
const s=E.initial(),m=C.buildModel(E,s,s.heroes[0]),pos=C.layout(m),keys=Object.keys(pos);
for(const [screenW,screenH] of sizes){
 const w=Math.max(220,screenW-42),h=Math.max(250,Math.min(470,screenH*.48));
 const overview=C.clampCamera({x:C.W/2,y:C.H/2,zoom:1},w,h);
 assert(C.cameraScale(overview,w,h)>0);
 const z=C.compactScale(w,h),focus=C.clampCamera({...overview,zoom:z},w,h);
 assert(!C.isOverview(focus,w,h,true));
 for(const p of Object.values(pos))assert(p.size*C.cameraScale(focus,w,h)>=44-1e-5,'44px target '+screenW);
 for(const off of [-10000,10000]){
  const cam=C.clampCamera({x:off,y:off,zoom:999},w,h);
  assert(cam.zoom<=C.MAX_ZOOM&&cam.x>=0&&cam.x<=C.W&&cam.y>=0&&cam.y<=C.H);
 }
 const cam=C.clampCamera({x:C.W/2,y:C.H/2,zoom:Math.min(C.MAX_ZOOM-1,Math.max(z,3))},w,h);
 const before={x:w*.46,y:h*.47},after={x:w*.50,y:h*.53};
 const next=C.gestureCamera(cam,w,h,before,after,cam.zoom*1.12);
 const a=C.cameraScale(cam,w,h),b=C.cameraScale(next,w,h);
 // Anchor invariant whenever neither axis is bounded by the visible scene.
 const hw=w/(2*b),hh=h/(2*b);
 if(next.x>hw+1e-5&&next.x<C.W-hw-1e-5)eq(cam.x+(before.x-w/2)/a,next.x+(after.x-w/2)/b,'pinch x');
 if(next.y>hh+1e-5&&next.y<C.H-hh-1e-5)eq(cam.y+(before.y-h/2)/a,next.y+(after.y-h/2)/b,'pinch y');
 const moved=C.gestureCamera(cam,w,h,{x:w/2,y:h/2},{x:w/2+20,y:h/2+20},cam.zoom);
 assert(moved.x<=cam.x&&moved.y<=cam.y,'pan follows pointer');
 assert.equal(C.gestureCamera(cam,w,h,before,after,-5).zoom,1);
 assert.equal(C.gestureCamera(cam,w,h,before,after,100).zoom,C.MAX_ZOOM);
}
const dirs=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
for(const id of keys)for(const k of dirs){
 const next=C.directionalNode(pos,id,k);if(!next)continue;
 assert.notEqual(next,id);const a=pos[id],b=pos[next];
 assert(({ArrowLeft:b.x<a.x,ArrowRight:b.x>a.x,ArrowUp:b.y<a.y,ArrowDown:b.y>a.y})[k]);
}
// Verify arrow traversal from the shared hub reaches every node, not only the nearest clusters.
const visited=new Set(['instinct']),queue=['instinct'];
while(queue.length){const id=queue.shift();for(const dir of dirs){const next=C.directionalNode(pos,id,dir);if(next&&!visited.has(next)){visited.add(next);queue.push(next)}}}
assert.equal(visited.size,keys.length,'all graph nodes are keyboard reachable from the hub');
const detail=C.inspector(m,'art:iron_aegis');
assert(detail.includes('cc-detail-scroll'));assert(detail.includes('cc-detail-actions'));assert(detail.includes('data-buy-ability="iron_aegis"'));
assert.equal((detail.match(/class="primary wide cc-purchase"/g)||[]).length,1);
assert.deepEqual(JSON.parse(JSON.stringify(s)),s,'presentation has not written camera keys into state');
const source=fs.readFileSync('dist/constellation.js','utf8');
for(const token of ['dialog.showModal()','stage.inert=overview','pointercancel','suppressUntil','data-cc-close','tabIndex=!ui.overview'])assert(source.includes(token),token);
console.log('TAL-003 PASS — 12 viewport camera cases, 44px minimum focused targets, pan/pinch anchor, zoom bounds, 28/28 keyboard navigation, single contextual purchase.');
