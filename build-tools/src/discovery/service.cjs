const {ipcMain,dialog,safeStorage,shell}=require('electron'),fs=require('fs'),path=require('path')
const {preview,link,unique,trend,id,now,risk,fresh}=require('./core.cjs')
const {workflow,check,recover,post,request,sources,endpoints}=require('./work.cjs')
module.exports=function(root,get){
 const dir=path.join(root,'analytics','discovery')
 fs.mkdirSync(dir,{recursive:true})
 const file=path.join(dir,'state.json'),secret=path.join(dir,'bocha.bin')
 let db={schemaVersion:1,imports:[],runs:[],cache:[],predictions:[],tests:{}},active,pending,warning=''
 if(fs.existsSync(file))try{
 const data=JSON.parse(fs.readFileSync(file,'utf8'))
 if(data.schemaVersion!==1||!['runs','imports','cache','predictions'].every(k=>Array.isArray(data[k]))||!data.runs.every(r=>r&&Array.isArray(r.es)&&Array.isArray(r.cards)))throw Error()
 db=data;recover(db)
 }catch{fs.renameSync(file,file+'.bad-'+Date.now());warning='发现数据异常，原文件已隔离，请检查备份'}
 function save(){db.cache=db.cache.filter(x=>Date.now()-x.time<7200000);fs.writeFileSync(file+'.tmp',JSON.stringify(db));fs.renameSync(file+'.tmp',file)}
 save()
 function key(p,read=true){
 try{
 if(p==='博查')return fs.existsSync(secret)?{token:read?safeStorage.decryptString(fs.readFileSync(secret)):''}:null
 const text=get('文本')
 if(!text?.secret||p==='百炼'&&new URL(text.endpoint).origin!=='https://dashscope.aliyuncs.com')return null
 const url=new URL(text.endpoint.replace(/\/+$/,'')+'/chat/completions')
 if(url.protocol!=='https:'||url.username||url.password||url.search)return null
 return {url:url.href,token:read?safeStorage.decryptString(Buffer.from(text.secret)):'',model:text.model}
 }catch{return null}}
 function start(q,prior){
 if(active)throw Error('已有任务运行中')
 check(q)
 const {queries,days,source,platform,goal,niche,audience,constraints,duration,local,ai,filter}=q
 const r={id:id(),queries,days,source,platform,goal,niche,audience,constraints,duration,local,ai,filter,started:now(),status:'CREATED',importIds:db.imports.map(e=>e.id),search:0,searchLimit:q.scheduled?Math.min(10,q.queries.length):10,calls:0,cached:[],errors:[],done:prior?.done.slice()||[],es:prior?.es.slice()||[],cards:[],retryOf:prior?.id}
 db.runs.unshift(r);const control=new AbortController();active={id:r.id,control}
 save()
 workflow(db,r,save,key,AbortSignal.any([control.signal,AbortSignal.timeout(120000)])).then(()=>{if(q.scheduled)notify(r)}).catch(()=>warning='保存失败，请检查磁盘').finally(()=>{active=null})
 return r.id
 }
 function daily(){
 const d=db.daily,t=new Date(),day=t.toLocaleDateString('sv-SE')
 if(!d||active||d.last===day||t.toTimeString().slice(0,5)<d.hour)return
 d.last=day
 try{start(d.form);save()}catch{warning='每日任务配置异常，已停止';db.daily=null}
 }
 setInterval(daily,60000).unref()
 function notify(r){
 const {Notification}=require('electron')
 if(r.cards.length&&Notification.isSupported())new Notification({title:'CreatorFlow · 扫描完成',body:r.niche+' · '+r.cards.length+' 个待审选题'}).show()
 }
 ipcMain.handle('discovery',async(_,op,v={})=>{
 try{
 if(!v||JSON.stringify(v).length>35000)throw Error('输入过长')
 const run=db.runs.find(r=>r.id===v.run),card=run?.cards.find(c=>c.id===v.id)
 if(op==='schedule'){
 if(v.on){
 check(v.form)
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.hour)||![1,2,3,4,5,6,7,8,9,10].includes(v.limit))throw Error('请填写时间和预算')
 db.daily={hour:v.hour,form:{...v.form,scheduled:true,queries:v.form.queries.slice(0,v.limit)},last:new Date().toLocaleDateString('sv-SE')}
 }else db.daily=null
 }
 if(op==='test'&&Object.hasOwn(endpoints,v.p)){
 const k=key(v.p)
 if(!k)throw Error('请先配置密钥')
 let calls=0,result
 try{const res=await post(endpoints[v.p],k.token,request(v.p,'生活好物',7),AbortSignal.timeout(31000),()=>calls++)
 result=sources(v.p,res,'测试').length?'正常':'无可用来源'}catch(e){result=/权限|密钥|额度|不可用|结构/.test(e.message)?e.message:'不可用或超时'}
 db.tests[v.p]={at:now(),result,calls}
 }
 if(op==='feedback'&&card){
 if(!['24h','7d'].includes(v.window)||typeof v.post!=='string'||!v.post.trim()||![v.views,v.likes].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('请填作品编号和非负整数')
 card.feedback??=[];card.feedback.push({at:now(),window:v.window,views:v.views,likes:v.likes,post:v.post.slice(0,200),assessment:db.predictions.find(x=>x.discoveryOpportunityId===card.id)?.id})
 }
 if(op==='list')return {daily:db.daily,warning,runs:db.runs.map(({es,...r})=>({...r,total:es.length,count:unique(es).length,missing:es.filter(e=>!fresh(e,r)).length})),active:active?.id,imports:db.imports.length,predictions:db.predictions,tests:db.tests,keys:['百炼','博查','文本'].filter(p=>key(p,false))}
 if(op==='get'){const es=run?.es||db.imports;return {es,trends:trend(es)}}
 if(op==='start')return start(v)
 if(op==='retry'&&run)return start(run,run)
 if(op==='cancel'&&active?.id===v.run&&active)active.control.abort('cancel')
 if(op==='key'){if(!safeStorage.isEncryptionAvailable())throw Error('请检查系统加密服务')
 if(typeof v.value!=='string'||!v.value.trim()||v.value.length>1024)throw Error('请填写密钥')
 fs.writeFileSync(secret,safeStorage.encryptString(v.value.trim()));db.tests.博查=null
 }
 if(op==='preview'){
 let file='手工',content=[v.data]
 if(!v.data){
 const result=await dialog.showOpenDialog({properties:['openFile'],filters:[{name:'CSV / JSON',extensions:['csv','json']}]})
 if(result.canceled)return null
 const p=result.filePaths[0];if(fs.statSync(p).size>4000000)throw Error('文件上限 4 MB')
 file=path.basename(p).toLowerCase();content=fs.readFileSync(p,'utf8')
 }
 pending=preview(content,file)
 pending.demo=/合成测试|synthetic_demo/i.test(file+JSON.stringify(content))
 const keys=new Set(db.imports.map(e=>e.key))
 pending.rows=pending.rows.filter(e=>{if(!keys.has(e.key))return true;pending.errors.push('行 '+e.line+' · 已存在');return false})
 return pending
 }
 if(op==='commit'&&pending){if(pending.demo)return {message:'合成测试仅预览，未写入真实库'}
 const n=pending.rows.length;db.imports.push(...pending.rows);pending=null;save();return {message:'成功导入 '+n+' 条'}}
 if(op==='forget'&&!active)db.imports=db.imports.filter(e=>e.id!==v.id)
 if(op==='delete'&&run&&active?.id!==run.id){if(run.cards.some(c=>c.star))throw Error('请先取消该任务下的收藏');db.runs=db.runs.filter(r=>r!==run)}
 if(op==='clear')db.cache=[]
 if(op==='link'){
 const e=(run?.es||db.imports).find(e=>e.id===v.id)
 if(e?.url)await shell.openExternal(link(e.url))}
 if(op==='update'&&card){
 for(const k of ['star','ignored','used'])if(typeof v[k]==='boolean')card[k]=v[k]
 for(const k of ['note','brief'])if(typeof v[k]==='string')card[k]=v[k].slice(0,4500)
 card.risk=risk(card.brief+' '+card.title)
 }
 if(op==='predict'){
 if(typeof v.script!=='string'||!v.script.trim()||v.script.length>12000)throw Error('请先填写完整脚本（最多12000字）')
 const s=v.script,checks=[['标题',v.title?.length>=4,'写清具体场景'],['开头',/[？?！!]/.test(s.slice(0,45)),'前两句提出问题'],['受众',!!v.audience,'明确目标人群'],['结构',s.split(/[。！？\n]/).filter(Boolean).length>=3,'分开场、演示和总结'],['节奏',s.length/v.duration>=2&&s.length/v.duration<=5,'按每秒2–5字试读'],['互动',/你|评论|分享|收藏/.test(s),'加入具体互动问题'],['证据',!!v.trendEvidence&&!!card,'补充可追溯来源'],['风险词',!risk(s),'删去高风险承诺']]
 db.predictions.unshift({...v,id:id(),at:now(),checks,score:checks.filter(c=>c[1]).length*12.5})}
 if(op==='export'&&run){
 const res=await dialog.showSaveDialog({defaultPath:'发现-'+run.id+'.json',filters:[{name:'JSON',extensions:['json']}]})
 if(res.filePath?.endsWith('.json'))fs.writeFileSync(res.filePath,JSON.stringify(run,null,2))}
 save();return true
 }catch(e){return {error:/^请|^已有|^文件|^输入/.test(e.message)?e.message:'操作失败，请检查文件、字段格式或磁盘权限'}}
 })
}

