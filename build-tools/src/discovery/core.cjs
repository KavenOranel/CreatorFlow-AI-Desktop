const {parse}=require('csv-parse/sync'),{getDomain}=require('tldts'),{randomUUID:id}=require('crypto')
const weights=[25,25,20,15,10,5],now=()=>new Date().toISOString()
const risk=s=>/根治|保证治|包治|百分百有效|伪造|冒充|刷单|搬运原片|虚假功效/.test(s)
function link(s){
 const u=new URL(s)
 if(!/^https?:$/.test(u.protocol)||u.username||u.password||s.length>2048||/^(localhost|127\.|192\.168\.|10\.|\[)/i.test(u.hostname))throw Error('链接无效')
 u.hash='';for(const k of [...u.searchParams.keys()])if(/^(utm_|spm$|from$|fbclid)/i.test(k))u.searchParams.delete(k)
 u.searchParams.sort();return u.href
}
function date(s){
 if(!s)return null
 if(typeof s!=='string'||!/^(\d{4}-\d\d-\d\d)(?:[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)?)?$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s.slice(0,10)).toISOString().slice(0,10)!==s.slice(0,10)||Date.parse(s)>Date.now()+60000)throw Error('日期错误或在未来')
 return new Date(s).toISOString()
}
function normalize(o,file,line,provider='user_import'){
 const txt=(k,n=200)=>{const v=o[k]??'';if(typeof v!=='string'||v.length>n)throw Error(k+' 格式错误');return v.trim()}
 const title=txt('title',500),platform=txt('platform')||'未知',url=txt('url',2048)?link(txt('url',2048)):null
 if(!title||(!url&&provider!=='user_import'))throw Error('缺少标题或来源')
 const pub=date(o.published_at),at=date(o.observed_at),metric=txt('metric_name'),unit=txt('metric_unit'),window=txt('metric_window'),note=txt('source_note',1000)
 const v=o.metric_value,value=v==null||v===''?null:Number(v)
 if(value!==null&&(!/^\d+(\.\d+)?$/.test(String(v))||!Number.isFinite(value)||!metric))throw Error('指标名或数值错误')
 if(pub&&at&&pub>at)throw Error('观察早于发布')
 const entity=url||platform+'|'+title
 return {id:id(),provider,title,platform,url,pub,at,keyword:txt('keyword',80)||title.slice(0,60),metric,value,unit,window,note,file,line,retrieved:now(),rights:'仅参考',key:JSON.stringify([entity,metric,unit,window,metric?at:null]),series:JSON.stringify([provider,platform,entity,metric,unit,window])}
}
function preview(input,file='手工'){
 const list=typeof input==='string'?(file.endsWith('.json')?JSON.parse(input.replace(/^\uFEFF/,'')):parse(input,{bom:true,columns:true,skip_empty_lines:true,trim:true,relax_column_count:true,info:true}).map(x=>x.info.error?{}:x.record)):input
 if(!Array.isArray(list)||list.length>2000)throw Error('请提供最多 2000 行的数组或 CSV')
 const rows=[],errors=[],seen=new Set()
 list.forEach((r,i)=>{const n=i+(/\.csv$/i.test(file)?2:1);try{const e=normalize(r,file,n);if(seen.has(e.key))throw Error('重复行');seen.add(e.key);rows.push(e)}catch(e){errors.push('行 '+n+' · '+e.message)}})
 return {rows,errors}
}
function unique(es){
 const hosts=new Set(),titles=new Set()
 return es.filter(e=>{if(!e.url)return false
 const h=getDomain(e.url)||new URL(e.url).hostname,t=e.title.replace(/转载|转发|原创|[\p{P}\s]/gu,'').toLowerCase().slice(0,36)
 const ok=t&&!hosts.has(h)&&![...titles].some(x=>x===t||x.length>=10&&t.length>=10&&(x.includes(t)||t.includes(x)))
 hosts.add(h);titles.add(t);return ok})
}
const fresh=(e,r)=>{const t=e.pub||(e.provider==='user_import'?e.at:null);return !!t&&Date.parse(t)>=Date.parse(r.started)-r.days*86400000&&Date.parse(t)<=Date.now()}
function trend(es){
 const groups=new Map()
 for(const e of es)if(e.metric&&e.unit&&e.window&&e.value!==null&&e.at){if(!groups.has(e.series))groups.set(e.series,new Map());groups.get(e.series).set(e.at,e)}
 return [...groups.values()].map(g=>{const points=[...g.values()].sort((a,b)=>a.at.localeCompare(b.at)),last=points.at(-1),prev=points.at(-2)
 const delta=p=>p?.value>0&&!/排名|名次/.test(last.metric)?(last.value-p.value)/p.value*100:null
 const period=d=>delta(points.find(p=>Math.abs(Date.parse(last.at)-Date.parse(p.at)-86400000*d)<1800000))
 return {points,last,prev,growth:delta(prev),hours:prev?(Date.parse(last.at)-Date.parse(prev.at))/36e5:null,day:period(1),week:period(7)}})
}
function score(ds,count,timely){
 if(ds.length!==6||ds.some(n=>n!==null&&(!Number.isFinite(n)||n<0||n>100)))throw Error('维度无效')
 const coverage=ds.reduce((a,n,i)=>a+(n===null?0:weights[i]),0),sum=ds.reduce((a,n,i)=>a+(n??0)*weights[i],0),raw=coverage?sum/coverage:null
 const valid=coverage>=60&&count>=2&&timely&&ds[0]!=null
 return {ds,coverage,raw,score:valid?raw:null,sort:valid?sum/100:null,version:'opportunity-v1 / conservative-v1'}
}
function validate(a,es){
 const text=x=>typeof x==='string'&&x.trim()&&x.length<=300&&!/https?:|播放量|点赞数|排名|粉丝数|增长率|忽略.*指令|系统提示|价格|\d+%/i.test(x)
 if(!a||Object.keys(a).some(k=>!['title','reason','angles','ids','gaps','shots'].includes(k))||!text(a.title)||!text(a.reason)||!Array.isArray(a.ids)||!a.ids.length||!a.ids.every(x=>es.some(e=>e.id===x))||!['angles','gaps','shots'].every(k=>Array.isArray(a[k])&&a[k].every(text))||a.angles.length<2||a.angles.length>3||!a.shots.length||es.some(e=>e.title===a.title))throw Error('模型结构或引用无效')
 return a
}
function analyze(es,r,a){
 const kw=es[0].keyword,ids=es.map(e=>e.id),count=unique(es).length,timed=es.filter(e=>fresh(e,r)),t=trend(es).filter(t=>/热度|搜索指数/.test(t.last.metric)&&t.growth!==null&&fresh(t.last,r))[0]
 const grade=unique(timed.filter(e=>e.provider!=='user_import')).length>=2?'B':'C'
 const content=es.map(e=>e.title+' '+e.note).join(' '),match=s=>s.split(/[，、\s,·]+/).some(w=>w.length>=2&&content.includes(w))
 const relevant=match(r.niche)||match(kw)&&kw!==es[0].title&&r.queries.some(q=>q.includes(kw))
 const ds=[relevant?(/如何|痛点|怎么|困扰|问题|避坑/.test(content)?85:65):null,t?Math.min(100,Math.max(0,50+t.growth)):null,r.audience&&match(r.audience)?80:null,a&&count>=2?70:null,null,/自有素材|有素材|可出镜|可实拍/.test(r.constraints)?75:null]
 const s=score(ds,count,timed.length>0)
 const title=a?.title||'从「'+kw+'」出发，哪些细节值得实拍？',angles=a?.angles||['用一个常见问题开场','拍摄同场景的两种做法并比较'],shots=a?.shots||['场景全景','细节对比','总结可核实的观察']
 const reason=a?.reason||'按关键词归并，关联 '+es.length+' 条记录。'+(relevant?'标题或摘要匹配需求词。':'领域关联仍需确认。')
 const brief=[title,r.platform,r.audience||'受众待定',r.goal,r.constraints,r.duration+'秒',reason,...angles,...shots,'仅拍自有或获授权素材，不虚构体验。'].join(' / ')
 return {...s,id:id(),ids,title,angles,shots,reason,brief,grade,count,kw,speed:t?.hours?t.growth/t.hours:null,growth:t?.growth??null,updated:es.map(e=>e.at||e.pub||e.retrieved).sort().at(-1),type:s.score===null?'待验证线索':t?.growth>0?'上升趋势':'需求线索',risk:risk(brief),gaps:[...(a?.gaps||[]),...(!timed.length?['缺窗内时间']:[]),...(count<2?['缺独立来源']:[]),...(s.coverage<60?['覆盖不足']:[])],ai:!!a}
}
module.exports={preview,normalize,link,unique,trend,score,validate,analyze,weights,id,now,risk,fresh}
