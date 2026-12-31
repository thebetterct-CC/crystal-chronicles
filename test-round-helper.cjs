// Test-only adapter: advance one combat round, or one world second outside combat.
const E=require('./dist/engine');
exports.roundTick=(s,r)=>{let out=E.tick(s,r);while(out.waiting)out=E.tick(s,r);return out};
