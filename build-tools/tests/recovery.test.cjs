const test=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path')
const register=require.resolve('electron')
let request
require.cache[register]={exports:{ipcMain:{handle:(k,fn)=>request=fn}}}
const init=require('../src/discovery/service.cjs')
test('corrupt state quarantined and concurrent updates serialized',async()=>{
const root=fs.mkdtempSync(path.join(require('os').tmpdir(),'creatorflow-')),dir=path.join(root,'analytics','discovery')
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/state.json','{oops')
init(root,()=>null)
a.match((await request(null,'list')).warning,/隔离/)
a.equal(fs.readFileSync(dir+'/'+fs.readdirSync(dir).find(x=>x.includes('.bad-')),'utf8'),'{oops')
await Promise.all(Array.from({length:10},(_,i)=>request(null,'predict',{script:'测试'+i,duration:30})))
a.equal(JSON.parse(fs.readFileSync(dir+'/state.json','utf8')).predictions.length,10)
})
