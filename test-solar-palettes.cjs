'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),P=require('./dist/solar-palettes'),M=require('./dist/motion'),{PNG}=require('pngjs'),{createCanvas}=require('@napi-rs/canvas');
global.document={createElement:()=>createCanvas(1,1)};
const original=PNG.sync.read(fs.readFileSync(require('node:path').join(__dirname,'dist/art/heroes.png'))),{width:w,height:h,data:src}=original;
const out=P.recolorAtlas(src,w,h);
assert.deepEqual(out,P.recolorAtlas(src,w,h));assert.throws(()=>P.recolorAtlas(src,w-1,h));
const counts=[];
for(let n=0;n<8;n++){
 const [x0,y0,x1,y1]=P.BOXES[n];let changed=0,opaque=0;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const k=(y*w+x)*4;assert.equal(out[k+3],src[k+3]);
  if(src[k+3]<40||Math.max(src[k],src[k+1],src[k+2])<42)assert.deepEqual(out.slice(k,k+3),new Uint8ClampedArray(src.slice(k,k+3)));
  if(src[k+3]>120){opaque++;if([0,1,2].some(i=>src[k+i]!==out[k+i]))changed++}
 }
 assert(changed>opaque*.10);counts.push(Math.round(changed/opaque*100));
}
for(const [x,y] of [[263,103],[671,132],[1135,108],[1556,105],[265,575],[674,587],[1104,580],[1556,575]]){
 const k=(y*w+x)*4;assert.deepEqual(out.slice(k,k+4),new Uint8ClampedArray(src.slice(k,k+4)));
}
console.log('PASS all 8 frames, exact alpha, dark outlines, checked facial pixels, deterministic transformation; changed opaque %',counts.join(','));
function atlas(bytes){const c=createCanvas(w,h),g=c.getContext('2d'),im=g.createImageData(w,h);im.data.set(bytes);g.putImageData(im,0,0);return c}
const base=atlas(src),solar=atlas(out);
function trimmed(im,n){
 const [x0,y0,x1,y1]=P.BOXES[n];let l=x1,t=y1,r=x0,b=y0;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(src[(y*w+x)*4+3]>120){l=Math.min(x,l);t=Math.min(y,t);r=Math.max(x,r);b=Math.max(y,b)}
 return {im,x:l,y:t,w:r-l+1,h:b-t+1};
}
const sheet=createCanvas(6*150,4*155),sheetCtx=sheet.getContext('2d');sheetCtx.fillStyle='#17243a';sheetCtx.fillRect(0,0,sheet.width,sheet.height);
for(let n=0;n<4;n++){
 const job=P.JOBS[n],a=trimmed(base,n),b=trimmed(solar,n),selection={id:P.IDS[job],ready:true};
 assert.equal(P.equippedFrame(a,b,job,selection),b);assert.equal(P.equippedFrame(a,b,job,selection,true),a);assert.equal(P.equippedFrame(a,b,job,null),a);assert.equal(P.equippedFrame(a,b,'grove',null),a);assert.equal(P.equippedFrame(a,b,job,{...selection,ready:false}),a);assert.equal(P.equippedFrame(a,null,job,selection),a);
 for(const [i,pose] of [M.pose(.1,1,1200,n,true,false,false),M.pose(.32,0,1500,n,true,true,false),M.pose(.6,0,1800,n,true,false,true)].entries()){
  for(const [variant,f] of [a,b].entries()){
   const cv=createCanvas(150,155),c=cv.getContext('2d');c.translate(75,135);M.render(c,f,job,100,pose,'#badeff',i===2);
   const px=c.getImageData(0,0,150,155).data;assert(px.some((v,k)=>k%4===3&&v>100));sheetCtx.drawImage(cv,(i*2+variant)*150,n*155);
  }
 }
}
if(process.argv[2])fs.writeFileSync(process.argv[2],sheet.toBuffer('image/png'));
console.log('PASS 24 original/solar articulated motion renders: walk, action, hit and mastery gold trim; resolver fallback/knight precedence');
