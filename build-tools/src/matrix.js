import {ref,computed} from 'vue'
export function matrix(s,api,row){
 const m=ref({accounts:[],jobs:[],platforms:[]}),form=ref(null),filter=ref(''),group=ref(''),platform=ref(''),selected=ref([]),texts=ref({}),video=ref(null),cover=ref(null),due=ref(''),mode=ref('准备发布'),status=ref(''),lock=ref(false),title=ref(''),body=ref(''),tags=ref(''),search=ref('')
 const groups=computed(()=>Array.from(new Set(m.value.accounts.map(a=>a.group))))
 const matches=computed(()=>m.value.accounts.filter(a=>(!platform.value||a.platform===platform.value)&&(!group.value||a.group===group.value)&&[a.name,a.uid,a.style].join(' ').includes(filter.value)))
 const targets=computed(()=>m.value.accounts.filter(a=>!a.disabled&&selected.value.includes(a.id)))
 const jobs=computed(()=>m.value.jobs.filter(j=>(!status.value||j.status===status.value)&&[j.account.platform,j.account.name,j.account.group,j.account.uid,j.title].join(' ').includes(search.value)))
 async function call(op,v={}){
 const r=await window.matrix(op,JSON.parse(JSON.stringify(v)))
 if(r?.error){s.toast(r.error);return null}return r}
 async function reload(){m.value=await call('list');selected.value=targets.value.map(a=>a.id)}
 reload();window.matrixDue(reload)
 function edit(a){form.value=a?{...a}:{platform:platform.value||'抖音',group:group.value,name:'',uid:'',style:''}}
 async function save(){if(await call('save',form.value)){form.value=null;await reload();s.toast('已保存账号档案，请在独立窗口核对登录身份')}}
 async function toggle(a){if(await call('toggle',a))await reload()}
 async function logout(a){if(confirm('仅清除此账号的本机网站登录数据？')&&await call('logout',a))s.toast('已清除此账号的本地会话')}
 function choose(a){if(!texts.value[a.id])texts.value[a.id]={id:a.id,title:title.value,body:body.value,tags:tags.value}
 if(!selected.value.includes(a.id))selected.value.push(a.id)}
 function addAll(){matches.value.filter(a=>!a.disabled).forEach(choose)}
 function compose(){mode.value='准备发布';s.go('发布中心')}
 function apply(){
 for(const a of targets.value)texts.value[a.id]={id:a.id,title:title.value,body:body.value,tags:tags.value}
 }
 function fromStudio(){title.value=s.chosen.value.title;body.value=s.script.value;compose()}
 async function pick(k){const r=await call(k);if(r)(k==='video'?video:cover).value=r}
 async function adapt(){
 if(!row('文本')?.saved)return s.toast('请先配置文本模型')
 if(!targets.value.length||!title.value.trim()||targets.value.length>20)return s.toast('请填写标题并选择 1–20 个账号')
 if(!confirm('将通用文案、目标平台和账号定位发送给文本模型，可能收费。返回后将更新逐号文案，继续吗？'))return
 lock.value=true
 try{
 const list=targets.value.slice()
 const res=await api('send',{kind:'文本',prompt:'按每个账号的定位和平台分别改写发布文案，不能虚构体验、效果或指标。只返回与输入顺序一致的 JSON 数组，每项含 index、title、body、tags，后三项均为字符串。'+JSON.stringify({title:title.value,body:body.value,tags:tags.value,targets:list.map((a,index)=>({index,platform:a.platform,style:a.style}))})})
 if(res.error)return s.toast(res.error)
 const arr=JSON.parse(res.message.slice(res.message.indexOf('['),res.message.lastIndexOf(']')+1))
 if(arr.length!==list.length||arr.some((x,i)=>x.index!==i||!['title','body','tags'].every(k=>typeof x[k]==='string')||!x.title.trim()))throw Error()
 list.forEach((a,i)=>{texts.value[a.id]={...arr[i],id:a.id}});s.toast('文案已适配，请逐号检查')
 }catch{s.toast('模型返回格式不完整，已保留原文案')}finally{lock.value=false}}
 async function queue(){
 if(lock.value)return
 const rows=targets.value.map(a=>texts.value[a.id])
 if(!video.value||!rows.length||rows.some(r=>!r.title.trim()))return s.toast('请选择视频和账号，并填写每个账号的标题')
 lock.value=true
 try{if(await call('batch',{file:video.value.token,cover:cover.value?.token,due:due.value?new Date(due.value).toISOString():null,rows})){
 selected.value=[];texts.value={};video.value=cover.value=null;due.value='';search.value=status.value='';mode.value='任务记录';await reload();s.toast('已创建 '+rows.length+' 个独立任务，等待手动发布')
 }}finally{lock.value=false}}
 async function mark(j,next){
 if(next==='手动确认已发布'&&!confirm('确认已经在 '+j.account.platform+' 的 '+j.account.name+'（'+j.account.uid+'）完成发布？'))return
 if(await call('status',{id:j.id,status:next,note:j.note}))await reload()}
 return {m,form,filter,group,platform,selected,texts,video,cover,due,mode,status,lock,title,body,tags,search,groups,matches,targets,jobs,call,edit,save,toggle,logout,choose,addAll,compose,apply,fromStudio,pick,adapt,queue,mark}
}
