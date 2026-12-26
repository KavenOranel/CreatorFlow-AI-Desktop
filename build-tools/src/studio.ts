import {ref,computed,nextTick} from 'vue'
const desk=(window as any).desk
const sample={name:'白茶香氛护手霜礼盒',facts:'白茶香型 · 3 支装 · 每支 30 g'}
const request='做一条 30 秒的冬日通勤视频，拍出办公室用护手霜的真实体验。语气自然，别太像广告。'
const examples=[
 ['键盘前的护手时间','刚涂完护手霜，你会直接敲键盘吗？','我把这支白茶香的放在工位上。洗完手回来，挤一点在手背，慢慢推开，再试着敲几行字。','镜头拉近一点，看看按键上有没有留下痕迹。你最在意香味，还是上手的感觉？'],
 ['通勤包里有什么','每天出门，我包里总有这三样。','耳机、门禁卡，还有这支三十克的护手霜。地铁出来风一吹，手背就觉得干，我一般到公司再涂。','你的小包里，哪样东西一定不能少？'],
 ['白茶香的午后','午休五分钟，我喜欢把手机扣在桌上。','洗手，接杯水，把白茶香的护手霜在掌心揉开。今天不赶时间，指尖和指缝也慢慢带到。','你在办公室里，会怎么给自己留一点时间？'],
 ['一盒三支怎么分','一盒三支，我给它们各找了个位置。','一支放在工位，一支放在通勤包，最后一支留在床头。都是白茶香，每支三十克。','你最常在哪儿想起来要涂护手霜？']
]
function plan(product:any,brief:string,duration:number,profile:string,demo=false){
 const cuts=[0,Math.round(duration*.2),Math.round(duration*.75),duration]
 const variants=['场景切入','随身分享','细节实拍','选择建议'].map((title,i)=>{
 const n=product.name
 const hooks=['什么时候会用到'+n+'？','今天出门，为什么选了'+n+'？','把镜头拉近，看看'+n+'的细节。','选'+n+'之前，先想清楚自己的需求。']
 const lines=demo?examples[i]:[title,hooks[i],product.facts||'这里补充已核实的商品信息。',['你也有这样的使用场景吗？','你会带上它吗？','还有哪个细节你想近看？','你最看重哪一点？'][i]]
 const visuals=[['场景中景，人物入画','手部特写，记录实际使用过程','回到开场，展示真实结果'],['俯拍随身物品','跟拍取用过程','定格商品全貌'],['微距拍摄外观','侧光展示细节','切回全景'],['正面展示包装','逐项拍摄商品信息','人物出镜提问']][i]
 return {title:lines[0],shots:visuals.map((visual,j)=>({time:cuts[j]+'–'+cuts[j+1]+'s',visual,line:lines[j+1]}))}
 })
 return {product,brief,duration,profile,variants,source:demo?'示例方案':'本地模板',date:Date.now(),choice:0,links:[],tokens:0}
}
export function studio(api:any,state:any,select:any,f:any,busy:any){
 const origin=ref<any>(null);const raw=desk.read()
 const db=ref<any>({products:[],history:[],profile:'',tags:{},...JSON.parse(raw||'{}')})
 const demo=plan(sample,request,30,'生活方式 · 通勤人群 · 自然口播',true)
 const current=ref<any>(db.value.history[0]||demo),page=ref('创作工坊'),tab=ref(0),search=ref(''),filter=ref('全部'),keyword=ref(''),assets=ref<any[]>([]),notice=ref('')
 const product=ref<any>(current.value.product),brief=ref(''),duration=ref(current.value.duration),ai=ref(false),draft=ref({name:'',facts:''}),links=ref<number[]>([...current.value.links])
 const chosen=computed(()=>current.value?.variants[current.value.choice])
 const history=computed(()=>[...db.value.history,demo].filter(p=>(p.product.name+p.brief).includes(search.value)))
 const media=computed(()=>assets.value.filter(a=>(filter.value==='全部'||filter.value===a.type)&&(a.name+(db.value.tags[a.id]||'')).includes(keyword.value)))
 const linked=computed(()=>assets.value.filter(a=>current.value?.links.includes(a.id)))
 const script=computed(()=>chosen.value?.shots.map((s:any)=>s.line).join('\n')||'')
 const issues=computed(()=>[...new Set(script.value.match(/全网第一|百分百|100%|绝对|最强|永久|根治/g)||[])])
 let timer:any
 function toast(s:string){notice.value=s;clearTimeout(timer);timer=setTimeout(()=>notice.value='',4000)}
 function save(){if(!raw||!desk.save(JSON.stringify(db.value))){toast('本地保存失败，请检查磁盘');return false}return true}
 function go(p:string){page.value=p;nextTick(()=>document.querySelector('.page')?.scrollTo(0,0))}
 function open(p:any=null){
 origin.value=p?.origin||null;current.value=p;product.value=p?.product||db.value.products[0]||null;duration.value=p?.duration||30
 links.value=[...(p?.links||[])];brief.value='';tab.value=0;go('创作工坊')
 nextTick(()=>document.querySelector('.report')?.scrollTo(0,0))
 }
 function add(){if(!draft.value.name)return
 db.value.products.unshift({...draft.value});save();pick(db.value.products[0]);draft.value={name:'',facts:''}}
 function pick(p:any){open();product.value=p}
 function choose(i:number){current.value.choice=i;save();tab.value=1}
 async function generate(){
 if(!product.value)return go('商品库')
 if(!brief.value.trim())return toast('请先写下你的创作要求')
 if(ai.value&&!state.value.rows.find((r:any)=>r.kind==='文本'&&r.saved)){select('文本');go('模型中心');return toast('请先配置文本模型和密钥')}
 busy.value=true
 try{
 const previous=current.value
 const p:any=plan(product.value,brief.value.trim(),duration.value,db.value.profile)
 p.origin=origin.value;p.links=[...links.value]
 if(previous&&previous.product.name===p.product.name)p.previous=previous.brief
 if(ai.value){
 const prompt='你是短视频编导。只输出 JSON 数组，4 个不同创作方向，每个格式为 {"title":"标题","shots":[{"visual":"画面","line":"口播兼字幕"}]}，每个方向固定3镜，时长比例20%、55%、25%。严格依据商品事实，不编造效果或数据。'+JSON.stringify({商品:p.product,需求:p.brief,时长秒:p.duration,画像:p.profile,上轮需求:p.previous,上轮方案:p.previous?chosen.value:undefined})
 const r=await api('send',{kind:'文本',prompt})
 if(r.error)return toast(r.error)
 const v=JSON.parse(r.message.slice(r.message.indexOf('['),r.message.lastIndexOf(']')+1))
 if(!Array.isArray(v)||v.length!==4)throw Error()
 v.forEach((a:any,i:number)=>{
 if(typeof a.title!=='string'||!Array.isArray(a.shots)||a.shots.length!==3)throw Error()
 p.variants[i].title=a.title
 a.shots.forEach((s:any,j:number)=>{if(typeof s.line!=='string'||typeof s.visual!=='string')throw Error()
 Object.assign(p.variants[i].shots[j],{line:s.line,visual:s.visual})})})
 p.source=state.value.rows.find((r:any)=>r.kind==='文本').model;p.tokens=r.tokens||0
 }
 db.value.history.unshift(p);save();open(db.value.history[0])
 }catch{toast('模型返回格式不完整，请重试或切换本地模板')}finally{busy.value=false}
 }
 async function files(op:string,id?:any){
 try{const r=await desk.files(op,id);if(Array.isArray(r))assets.value=r;else if(r)toast(r)}catch{toast('文件操作失败，请检查文件或目录权限')}
 }
 files('list')
 function output(){
 const p=current.value
 return [p.product.name,p.product.facts,p.brief,chosen.value.title,...chosen.value.shots.map((s:any)=>[s.time,s.visual,s.line].join('  '))].join('\n')
 }
 function video(){if(/根治|保证治|包治|百分百有效|伪造|冒充|刷单|搬运原片|虚假功效/.test(output()))return toast('请先修改高风险用语');select('视频');f.value.prompt=output();go('模型中心');toast('分镜已填入视频提示词，尚未提交')}
 function edit(){const p=current.value;if(p.source==='示例方案'){const copy=JSON.parse(JSON.stringify(p));copy.source='本地草稿';copy.date=Date.now();db.value.history.unshift(copy);current.value=db.value.history[0]}save();tab.value=1}
 return {origin,db,current,page,tab,search,filter,keyword,assets,notice,product,brief,duration,ai,draft,links,chosen,history,media,linked,script,issues,toast,save,go,open,add,pick,choose,generate,files,output,video,edit,sample,demo}
}

