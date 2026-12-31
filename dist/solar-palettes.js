/* COS-003A: authored material masks and color ramps for the original founding atlas.
 * Pure pixel transform; shared by the browser and offline QA. No gameplay state. */
(function(root){
'use strict';
const WIDTH=1774,HEIGHT=887;
const BOXES=Object.freeze([[0,0,475,418],[475,0,887,418],[887,0,1325,418],[1325,0,1774,418],
 [0,418,475,887],[475,418,887,887],[887,418,1325,887],[1325,418,1774,887]].map(Object.freeze));
const JOBS=Object.freeze(['sword','mage','ranger','healer']);
const IDS=Object.freeze({sword:'solar-vanguard',mage:'solar-arcanist',ranger:'solar-wayfarer',healer:'solar-luminary'});
// These absolute-coordinate masks protect original face/hair/hands and weapon blades.
// A material's hue is considered only outside its explicit protected areas.
const protectedPolys=[
 [[180,0,310,0,316,90,287,134,229,124,174,83],[150,246,191,252,286,330,274,359,145,275]],
 [[630,95,729,89,726,174,681,168,660,230,564,245,550,190,607,145],[584,242,635,242,635,289,583,289],[733,162,777,162,777,212,733,212]],
 [[1104,84,1156,69,1172,95,1160,128,1127,141,1110,121],[1160,195,1218,195,1228,258,1180,263],[972,76,1046,77,1049,139,970,146]],
 [[1496,47,1592,48,1596,151,1546,151,1512,207,1421,201,1439,149,1482,113],[1443,237,1495,241,1496,287,1445,287],[1597,159,1657,159,1657,214,1597,214]],
 [[182,467,312,472,319,559,284,617,223,603,174,554],[295,544,474,545,474,599,301,629]],
 [[621,548,726,539,724,621,678,665,591,686,520,652,531,601,606,595],[535,589,583,589,591,646,534,646],[777,540,852,540,858,621,778,625]],
 [[1082,558,1114,547,1134,566,1137,592,1102,608,1080,587],[1197,572,1258,572,1264,635,1217,636],[1085,565,1305,565,1305,599,1085,599]],
 [[1495,513,1596,500,1594,604,1558,631,1518,658,1430,633,1438,599,1480,554],[1358,628,1440,628,1440,690,1358,690],[1600,520,1659,520,1659,583,1600,583]]
];
function inside(x,y,p){let hit=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const a=p[i],b=p[i+1],c=p[j],d=p[j+1];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit}return hit}
const ramps={
 ivory:[[45,34,26],[134,105,67],[229,203,159],[255,248,230]],
 pearl:[[42,33,49],[112,91,114],[211,198,212],[255,251,243]],
 copper:[[47,21,21],[128,42,24],[230,105,31],[255,223,116]],
 gold:[[48,28,16],[128,72,25],[225,164,58],[255,236,157]],
 crimson:[[48,23,22],[115,42,36],[194,78,48],[255,167,92]],
 amber:[[46,25,20],[129,61,21],[232,135,36],[255,220,134]],
 sand:[[39,31,24],[103,78,43],[190,149,84],[248,228,179]]
};
// Lightness-dependent interpolation retains original fine shading, not flat tinting.
function ramp(name,l){const a=ramps[name],v=Math.max(0,Math.min(1,l/255))*3,i=Math.min(2,Math.floor(v)),t=v-i;return a[i].map((n,k)=>Math.round(n+(a[i+1][k]-n)*t))}
function material(job,r,g,b,x,y){
 const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
 if(max<42)return null; // dark ink/outline remains original
 let h=0;if(d){h=max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4;h*=60}
 const sat=d/max;
 if(job==='sword'){
  // Silver plate and gold cloak; keep brown leather and the face.
  if(sat<.25&&max>76)return 'ivory';
  if(h>=30&&h<=55&&sat>.48&&max>96)return 'crimson';
 }else if(job==='mage'){
  if(h>=225&&h<=350&&sat>.075)return 'ivory';
  if(h>=145&&h<=195&&sat>.22)return 'amber';
 }else if(job==='ranger'){
  if(h>=43&&h<=125&&sat>.12)return 'ivory';
  if(h>=32&&h<53&&sat>.32&&max>115)return 'sand';
 }else if(job==='healer'){
  if(max>114&&sat<.36&&h>=15&&h<=65)return 'pearl';
  if(h>=30&&h<=57&&sat>.42&&max>100)return 'copper';
 }
 return null;
}
function recolorAtlas(src,width,height){
 if(width!==WIDTH||height!==HEIGHT||src.length!==width*height*4)throw Error('Unexpected founding atlas geometry');
 const out=new Uint8ClampedArray(src);
 for(let n=0;n<BOXES.length;n++){
  const [x0,y0,x1,y1]=BOXES[n],job=JOBS[n%4],mask=protectedPolys[n];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const k=4*(y*width+x),r=src[k],g=src[k+1],b=src[k+2];
   if(src[k+3]<40)continue;
   const mat=material(job,r,g,b,x,y);if(!mat||mask.some(p=>inside(x,y,p)))continue;
   // Retain strong texture and contrast while giving dark fabric a readable cream/gold ramp.
   let l=.299*r+.587*g+.114*b;
   if(job==='mage'&&mat==='ivory')l=Math.min(255,l*1.65+26);
   if(job==='ranger'&&mat==='ivory')l=Math.min(255,l*1.50+18);
   const rgb=ramp(mat,l);
   const blend=Math.min(1,Math.max(0,(Math.max(r,g,b)-42)/38));
   for(let i=0;i<3;i++)out[k+i]=Math.round(src[k+i]+(rgb[i]-src[k+i])*blend);
  }
 }
 return out;
}
// Keep mastery knight visually sovereign; never mutate ownership or hero data.
function equippedFrame(base,solar,job,selection,knight=false){
 return !knight&&selection?.id===IDS[job]&&selection?.ready===true&&solar?solar:base;
}
const api=Object.freeze({WIDTH,HEIGHT,BOXES,JOBS,IDS,recolorAtlas,equippedFrame});
if(typeof module!=='undefined')module.exports=api;else root.CrystalSolarPalettes=api;
})(globalThis);
