const {app,safeStorage}=require('electron'),fs=require('fs'),path=require('path'),assert=require('assert')
const out=path.join(__dirname,'../release'),tmp=fs.readFileSync(out+'/testdir.txt','utf8')
assert(tmp.startsWith(__dirname+'\\tempdb-'))
const log=x=>fs.appendFileSync(out+'/restart013.log',x+'\n')
const p=tmp+'/analytics/discovery/state.json'
app.on('browser-window-created',(_,w)=>w.webContents.once('did-finish-load',async()=>{
try{
 const run=s=>w.webContents.executeJavaScript(s)
 const data=await run("window.discovery('list')")
 assert(data.runs[0].cards[0].star&&data.predictions.length===1)
 assert((await run("window.desk.files('list')")).length===1)
 log('Fresh process: favorites, prediction, media PASS')
 const token=require('crypto').randomUUID()
 await run("window.discovery('key',{value:'"+token+"'})")
 const cipher=fs.readFileSync(tmp+'/analytics/discovery/bocha.bin')
 assert(!cipher.includes(token)&&safeStorage.decryptString(cipher)===token)
 assert(!JSON.stringify(await run("window.discovery('list')")).includes(token)&&!fs.readFileSync(p,'utf8').includes(token))
 log('Temporary secret encrypted; not returned to renderer or state PASS')
 app.exit(0)
}catch(e){log(e.stack);app.exit(1)}
}))
require('./smoke-app/main.js')
