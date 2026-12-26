import {app,BrowserWindow,ipcMain,safeStorage,dialog} from 'electron'
import {DatabaseSync} from 'node:sqlite'
import {join} from 'node:path'
import {mkdirSync,existsSync} from 'node:fs'
const root=existsSync('D:\\')?'D:\\CreatorFlow\\data':join(app.getPath('appData'),'CreatorFlow','data')
mkdirSync(join(root,'database'),{recursive:true})
app.setPath('userData',root)
if(!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(async()=>{
 const db=new DatabaseSync(join(root,'database','models.sqlite'))
 db.exec('CREATE TABLE IF NOT EXISTS models(kind TEXT PRIMARY KEY,provider TEXT,endpoint TEXT,model TEXT,secret BLOB)')
 workspace(db)
 const get=(kind:string)=>db.prepare('SELECT * FROM models WHERE kind=?').get(kind) as any
 require('./discovery/service.cjs')(root,get)
 ipcMain.handle('models',async(_,op,v)=>{
  try{
   if(op==='list')return {root,secure:safeStorage.isEncryptionAvailable(),rows:db.prepare('SELECT kind,provider,endpoint,model,secret IS NOT NULL AS saved FROM models').all()}
   const {kind,provider,endpoint,model,key,clear}=v
   const old=get(kind)
   if(op==='save'){
    const url=new URL(endpoint)
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!model.trim()||!provider.trim())return {error:'请填写服务商、HTTPS 地址（无参数）和模型 ID'}
    let secret=clear?null:old?.secret??null
    if(secret&&!key&&(endpoint!==old.endpoint||provider!==old.provider))return {error:'更换服务地址或服务商时，请重新输入或清除密钥'}
    if(key&&!clear)secret=safeStorage.encryptString(key)
    db.prepare('INSERT OR REPLACE INTO models VALUES(?,?,?,?,?)').run(kind,provider,endpoint,model,secret)
    return {message:'配置已保存'}
   }
   if(!old?.secret)return {error:'请先保存 API Key'}
   const token=safeStorage.decryptString(Buffer.from(old.secret))
   const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
   const base=old.endpoint.replace(/\/+$/,'')
   const query=op==='query'
   let path='/chat/completions', body:any={model:old.model,messages:[{role:'user',content:v.prompt||'回复 OK'}]}
   if(kind==='视频'){
    path='/contents/generations/tasks'
    if(query){
     if(!/^[\w-]+$/.test(v.id))return {error:'请输入任务 ID'}
     path+='/'+v.id
    }else body={model:old.model,content:[{type:'text',text:v.prompt}]}
   }else if(kind!=='文本')return {error:'此类型仅支持配置'}
   const res=await fetch(base+path,{headers,method:query?'GET':'POST',body:query?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(45000)})
   if(!res.ok)return {error:'请求失败 HTTP '+res.status}
   const data:any=await res.json()
   const result=kind==='文本'?data.choices?.[0]?.message?.content:query?[data.status,data.content?.video_url].filter(Boolean).join(' '):data.id
   return result?{message:String(result),id:data.id,tokens:data.usage?.total_tokens}:{error:'返回格式不匹配'}
  }catch{return {error:op==='save'?'保存失败，请检查地址和系统加密服务':'请检查网络、已保存密钥和接口协议'}}
 })
 const win=new BrowserWindow({width:1540,height:950,minWidth:1000,minHeight:680,autoHideMenuBar:true,webPreferences:{preload:join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 require('./matrix.cjs').register(root,win)
 win.removeMenu()
 win.webContents.on('will-navigate',e=>e.preventDefault())
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 app.on('second-instance',()=>{win.restore();win.focus()})
 await win.loadFile(join(__dirname,'index.html'))
}).catch(e=>{dialog.showErrorBox('CreatorFlow',String(e));app.quit()})
app.on('window-all-closed',()=>app.quit())

import {workspace} from './workspace'


