const {randomUUID:uuid}=require('node:crypto'),fs=require('node:fs'),path=require('node:path')
const portals={'抖音':'https://creator.douyin.com/','小红书':'https://creator.xiaohongshu.com/','西瓜视频':'https://studio.ixigua.com/','哔哩哔哩':'https://member.bilibili.com/','快手':'https://cp.kuaishou.com/','微信视频号':'https://channels.weixin.qq.com/','YouTube':'https://studio.youtube.com/','TikTok':'https://www.tiktok.com/tiktokstudio'}
const partition=id=>'persist:cf-account-'+id
function field(x,max,required=false){
 if(typeof x!=='string'||x.length>max||required&&!x.trim())throw Error('请检查必填项和字数限制')
 return x.trim()
}
function account(list,v){
 const old=list.find(a=>a.id===v.id)
 if(v.id&&!old||!Object.hasOwn(portals,v.platform))throw Error('无效账号')
 const platform=old?.platform||v.platform,uid=old?.uid||field(v.uid,100,true).normalize('NFKC').trim()
 if(!uid||list.some(a=>a.id!==v.id&&a.platform===platform&&a.uid.toLowerCase()===uid.toLowerCase()))throw Error('同平台已存在此账号 ID，请检查停用列表')
 return {platform,uid,id:old?.id||uuid(),name:field(v.name,60,true),group:field(v.group,40)||'未分组',style:field(v.style,500),disabled:old?.disabled||false}
}
function batch(accounts,rows,file,cover,due){
 if(!file||!Array.isArray(rows)||!rows.length||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('请选择视频与不重复的账号')
 if(due&&(!Number.isFinite(Date.parse(due))||Date.parse(due)<=Date.now()))throw Error('请选择将来的提醒时间')
 const batch=uuid()
 return rows.map(r=>{
 const a=accounts.find(a=>a.id===r.id&&!a.disabled)
 if(!a)throw Error('账号已停用或不存在')
 return {id:uuid(),batch,account:a,title:field(r.title,180,true),body:field(r.body,5000),tags:field(r.tags,500),file,cover,due:due||null,created:Date.now(),status:due?'待提醒':'待发布',note:''}
 })
}
function register(root,main){
 const {ipcMain,BrowserWindow,session,dialog,Notification,shell,clipboard}=require('electron')
 const db=new (require('node:sqlite').DatabaseSync)(path.join(root,'database','matrix.sqlite'))
 db.exec('CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,kind TEXT,json TEXT)')
 const all=kind=>db.prepare('SELECT json FROM records WHERE kind=? ORDER BY rowid DESC').all(kind).map(x=>JSON.parse(x.json))
 const put=(k,o)=>db.prepare('INSERT INTO records VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json').run(o.id,k,JSON.stringify(o))
 const wins=new Map(),files=new Map()
 function portal(a){
 if(!a||a.disabled)throw Error('请先启用目标账号')
 if(wins.has(a.id)){wins.get(a.id).show();return}
 const part=partition(a.id),ctx=session.fromPartition(part)
 ctx.setPermissionRequestHandler((_,__,cb)=>cb(false))
 ctx.setPermissionCheckHandler(()=>false)
 const title=a.platform+' · '+a.name+' / '+a.uid+' · 发布前核对实际登录身份'
 const w=new BrowserWindow({parent:main,width:1180,height:830,title,autoHideMenuBar:true,webPreferences:{partition:part,sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false}})
 wins.set(a.id,w);w.removeMenu()
 w.on('closed',()=>wins.delete(a.id))
 w.on('page-title-updated',e=>e.preventDefault())
 const allowed=url=>{try{const u=new URL(url),domain=({'微信视频号':'weixin.qq.com','西瓜视频':'ixigua.com'})[a.platform]||new URL(portals[a.platform]).hostname.split('.').slice(-2).join('.')
 return u.protocol==='https:'&&(u.hostname===domain||u.hostname.endsWith('.'+domain))}catch{return false}}
 for(const event of ['will-navigate','will-redirect'])w.webContents.on(event,(e,url)=>{if(!allowed(url))e.preventDefault()})
 w.webContents.setWindowOpenHandler(({url})=>{if(allowed(url))setImmediate(()=>{if(!w.isDestroyed())w.loadURL(url).catch(()=>{})});return {action:'deny'}})
 w.loadURL(portals[a.platform]).catch(()=>{if(!w.isDestroyed())dialog.showMessageBox(w,{message:'加载失败或平台要求跨域登录，请检查网络或使用官方浏览器。'})})
 }
 function tick(){
 const jobs=all('job').filter(j=>j.status==='待提醒'&&Date.parse(j.due)<=Date.now())
 for(const j of jobs){j.status='待发布';put('job',j)}
 if(jobs.length){if(Notification.isSupported())new Notification({title:'CreatorFlow · 发布提醒',body:jobs.length+' 个账号待手动发布'}).show()
 if(!main.isDestroyed())main.webContents.send('matrix-due')}
 }
 setInterval(tick,15000).unref();tick()
 ipcMain.handle('matrix',async(e,op,v={})=>{
 if(e.sender!==main.webContents||e.senderFrame!==main.webContents.mainFrame)return
 try{
 const accounts=all('account'),jobs=all('job'),a=accounts.find(x=>x.id===v.id),j=jobs.find(x=>x.id===v.id)
 if(op==='list')return {accounts,jobs,platforms:Object.keys(portals)}
 if(op==='save')put('account',account(accounts,v))
 else if(op==='portal')portal(a)
 else if(op==='toggle'||op==='logout'){
 if(!a||wins.has(a.id))throw Error('请先关闭该账号的创作者窗口')
 if(op==='toggle'){a.disabled=!a.disabled;put('account',a)}
 else{const s=session.fromPartition(partition(a.id));await s.clearStorageData();await s.clearCache()}
 }else if(op==='video'||op==='cover'){
 const ext=op==='video'?['mp4','mov','webm','mkv','avi']:['png','jpg','jpeg','webp']
 const result=await dialog.showOpenDialog(main,{properties:['openFile'],filters:[{name:op,extensions:ext}]})
 if(result.canceled)return null
 const file=result.filePaths[0]
 if(!ext.includes(path.extname(file).slice(1).toLowerCase()))throw Error('请选择支持的文件')
 const token=uuid();files.set(token,{file,op});return {token,name:path.basename(file)}
 }else if(op==='batch'){
 const video=files.get(v.file),cover=files.get(v.cover)
 if(!video||video.op!=='video'||!fs.existsSync(video.file)||v.cover&&(!cover||cover.op!=='cover'||!fs.existsSync(cover.file)))throw Error('请重新选择本地文件')
 const rows=batch(accounts,v.rows,video.file,cover?.file,v.due)
 db.exec('BEGIN IMMEDIATE')
 try{for(const x of rows)put('job',x);db.exec('COMMIT')}catch(err){db.exec('ROLLBACK');throw err}
 files.delete(v.file);files.delete(v.cover)
 }else if(op==='copy'&&j)clipboard.writeText([j.title,j.body,j.tags].filter(Boolean).join('\n\n'))
 else if(op==='locate'&&j){const file=v.cover?j.cover:j.file;if(!file||!fs.existsSync(file))throw Error('文件已移动或不存在');shell.showItemInFolder(file)}
 else if(op==='status'&&j&&['待发布','手动确认已发布','失败','取消'].includes(v.status)){
 j.status=v.status;j.note=field(v.note,500);j.updated=Date.now();put('job',j)
 }else if(op==='draft'){put('draft',{id:'draft',text:field(v.text,6500)})}
 else if(op==='read')return all('draft')[0]?.text||''
 else throw Error('无效操作')
 return true
 }catch(err){return {error:/^[\u4e00-\u9fff]/.test(err.message)?err.message:'本地操作失败，请检查文件或重试'}}
 })
}
module.exports={register,account,batch,partition}
