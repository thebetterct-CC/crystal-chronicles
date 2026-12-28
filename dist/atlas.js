/* Full-region atlas coordinates. Original artwork uses a 384×216 virtual canvas. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.CrystalAtlas=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const reverse=[false,false,false,false,false,false,true,false,true,false,false,false,false];
 function biomeRoute(terrain,count){
  if(!Number.isInteger(count)||count<1||count>20)throw new RangeError('Invalid biome size');
  const rows=Math.min(4,Math.ceil(count/4)),mirror=reverse[terrain]?-1:1;
  const transform=(x,y)=>[mirror===1?x:384-x,y],route=[transform(20,200)];
  let remaining=count;
  for(let row=0;row<rows;row++){
   const n=Math.ceil(remaining/(rows-row)),y=rows===1?106:170-row*44,points=[];
   for(let col=0;col<n;col++){
    const x=n===1?192:49+col*286/(n-1);
    // Stable region-specific irregularities keep the trail organic, without overlapping nodes.
    const dx=((terrain*37+row*23+col*17)%19)-9,dy=((terrain*29+row*11+col*13)%15)-7;
    points.push(transform(Math.round(x+dx),Math.round(y+dy)));
   }
   if(row%2)points.reverse();route.push(...points);remaining-=n;
  }
  return route;
 }
 function markerState(state,id){return state.clears[id]?'cleared':id>state.unlocked?'locked':'open'}
 return {biomeRoute,markerState};
});
