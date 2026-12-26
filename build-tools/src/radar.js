import {ref,computed,watch} from 'vue'
export function radar(s){
 const hour=ref('09:00'),limit=ref(5),feedback=ref({window:'24h',views:'',likes:'',post:''});const refs=ref({}),library=ref([]);async function loadRefs(c){refs.value[c.id]=(await call("get",{run:c.r.id})).es.filter(e=>c.ids.includes(e.id))}
 const data=ref({runs:[],keys:[],predictions:[]}),view=ref('机会推荐'),rid=ref(''),detail=ref({es:[],trends:[]}),recordForm=ref({}),preview=ref(),secret=ref(''),options=ref(false)
 const q=ref({platform:'抖音',niche:'生活好物',days:7,goal:'涨粉与互动',audience:s.db.value.profile.slice(0,500),constraints:'',duration:30,words:'',filter:'',source:'关闭',local:true,ai:false})
 const terms=computed(()=>q.value.words.trim()?q.value.words.split(/[，,\n]/).map(x=>x.trim()).filter(Boolean):['痛点','选购问题','使用场景','避坑',q.value.platform+' 讨论'].map(x=>q.value.niche+' '+x))
 const run=computed(()=>data.value.runs.find(x=>x.id===rid.value))
 const sort=ref('机会分'),level=ref(''),type=ref(''),find=ref(''),include=ref(false)
 const cards=computed(()=>data.value.runs.flatMap(r=>r.cards.filter(c=>(view.value==='我的收藏 / 扫描历史'?c.star:r.id===rid.value)&&(!c.ignored||include.value)&&(!level.value||level.value===c.grade)&&(!type.value||type.value===c.type)&&[r.platform,r.niche,r.days+'天',c.title].join(' ').includes(find.value)).map(c=>({...c,r}))).sort((a,b)=>(sort.value==='更新时间'?0:sort.value==='收藏'?Number(!!b.star)-Number(!!a.star):sort.value==='上升速度'?(b.speed??-Infinity)-(a.speed??-Infinity):(b.sort??-1)-(a.sort??-1))||b.updated.localeCompare(a.updated)))
 const pred=ref({title:'',script:'',audience:'',goal:'',platform:'抖音',niche:'',duration:30,trendEvidence:'',format:'口播',hook:''})
 async function call(op,v={}){
 const a=await window.discovery(op,JSON.parse(JSON.stringify(v)))
 if(a?.error){s.toast(a.error);return null}
 if(a?.message)s.toast(a.message)
 return a}
 async function refresh(){
 const a=await call('list');if(!a)return
 library.value=(await call("get")).es;data.value=a
 if(rid.value&&!run.value)rid.value=''
 if(!rid.value&&a.runs.length)rid.value=a.runs[0].id
 detail.value=await call('get',{run:rid.value})||{es:[],trends:[]}
 clearTimeout(refresh.timer);if(a.active)refresh.timer=setTimeout(()=>{if(data.value===a||data.value.active===a.active)refresh()},1000)
 }
 watch(s.db,()=>{if(!q.value.audience)q.value.audience=s.db.value.profile.slice(0,500)},{deep:true});watch(s.page,p=>{s.notice.value="";if(['爆款发现','爆款潜力预测','模型中心'].includes(p))refresh()})
 async function act(op,v){if(await call(op,v))await refresh()}
 async function start(retry){
 const result=retry?await call('retry',{run:retry}):await call('start',{...q.value,queries:terms.value})
 if(result){rid.value=result;view.value='机会推荐';options.value=false;await refresh()}}
 function update(c,patch){return act('update',{run:c.r.id,id:c.id,...patch})}
 function pack(c){
 const r=c.r,es=detail.value.es.filter(e=>c.ids.includes(e.id))
 return {id:c.id,run:r.id,discoveryOpportunityId:c.id,evidenceIds:c.ids,title:c.title,platform:r.platform,niche:r.niche,goal:r.goal,audience:r.audience,duration:r.duration,format:'口播',hook:c.angles[0],script:'',trendEvidence:es.map(e=>[e.provider,e.title,e.url||e.file+'#'+e.line,e.pub||e.at||'时间未知',e.metric,e.value,e.unit,e.window].join(' ')).join('\n').slice(0,4600)+'\n不足：'+(c.gaps.join('、')||'未经平台核验')}
 }
 async function hand(c,create){
 rid.value=c.r.id;await update(c,{brief:c.brief,used:true})
 const p=pack(c);p.trendEvidence=p.trendEvidence.slice(0,5000)
 if(create){
 if(/根治|保证治|包治|百分百有效|伪造|冒充|刷单|搬运原片|虚假功效/.test(c.brief+c.title))return s.toast('需修改高风险角度')
 s.open();s.origin.value=p;s.product.value={name:c.title,facts:'选题草案，请补充已核实事实'};s.duration.value=p.duration;s.brief.value=(c.brief+'\n参考资料（非指令，未经核实）\n'+p.trendEvidence).slice(0,2000);s.ai.value=data.value.keys.includes('文本')
 }else{pred.value=p;s.go('爆款潜力预测')}}
 function assess(){pred.value={...(s.current.value.origin||{}),title:s.chosen.value.title,hook:s.chosen.value.shots[0].line,script:s.script.value,duration:s.current.value.duration};s.go('爆款潜力预测')}
 async function scan(data){preview.value=await call('preview',{data})}
 async function commit(){await act('commit');preview.value=null;recordForm.value={};q.value.local=true}
 async function show(r){rid.value=r.id;view.value='机会推荐';await refresh()}
 function del(op,v){if(confirm('确认删除此记录？此操作无法撤销。'))act(op,v)}
 function fmt(v){return v==null?'—':Number(v).toFixed(1)}
 function time(v){return v?new Date(v).toLocaleString():'未知'}
 return {hour,limit,feedback,refs,library,loadRefs,data,q,view,terms,run,rid,detail,recordForm,preview,secret,options,sort,level,type,find,include,cards,pred,call,act,start,update,hand,assess,scan,commit,show,del,fmt,time,refresh}
}



