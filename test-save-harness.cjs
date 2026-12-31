'use strict';
const assert=require('node:assert/strict'),S=require('./dist/saves');
function memoryStorage(){
 const data=new Map(),writes=[],storage={getItem:k=>{if(storage.failRead?.(k))throw Error('read failure');return data.get(k)??null},setItem:(k,v)=>{if(storage.failWrite?.(k,v))throw Error('write failure');data.set(k,String(v));writes.push([k,String(v)]);if(storage.failAfterWrite?.(k,v))throw Error('uncertain write')},removeItem:k=>data.delete(k),key:i=>[...data.keys()][i]??null,get length(){return data.size}};
 return {storage,data,writes};
}
function lockManager(){
 const active=new Set();
 return {active,request(name,opts,cb){assert.equal(opts.mode,'exclusive');assert.equal(opts.ifAvailable,true);if(active.has(name))return Promise.resolve(cb(null));active.add(name);return Promise.resolve().then(()=>cb({name})).finally(()=>active.delete(name))}};
}
async function open(storage,slot,locks=lockManager()){const x=await S.openSession(storage,slot,locks);assert(x.ok,x.reason);return x.session}
async function activate(storage,slot,locks=lockManager()){const session=await open(storage,slot,locks),x=await S.activate(session);assert(x.ok,x.reason);return {session,state:x.state,credit:x.conversionCredit||0,locks}}
async function seedLegacy(storage,slot,state,locks=lockManager()){storage.setItem(S.slotKey(slot),JSON.stringify(state));return activate(storage,slot,locks)}
async function close(session){S.closeSession(session);await new Promise(r=>setImmediate(r))}
function native(s){const x=structuredClone(s);delete x.ascension;delete x.savedAt;x.version=1;return x}
module.exports={native,memoryStorage,lockManager,open,activate,seedLegacy,close};
