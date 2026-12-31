const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cc-ready-test-'));
 const src=path.resolve(__dirname,'../dist');
 for(const file of fs.readdirSync(src).filter(f=>f.endsWith('.js')))fs.copyFileSync(path.join(src,file),path.join(dir,file));
 const file=path.join(dir,'cosmetics.js'),original=fs.readFileSync(file,'utf8');
 assert.equal(original.split('ready=false').length,2);
 fs.writeFileSync(file,original.replace('ready=false','ready=true'));
 process.on('exit',()=>fs.rmSync(dir,{recursive:true,force:true}));
 return {E:require(path.join(dir,'engine.js')),S:require(path.join(dir,'saves.js')),EM:require(path.join(dir,'emporium-core.js'))};
};
