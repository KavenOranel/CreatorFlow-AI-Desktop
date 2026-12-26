import {createApp,ref,computed,reactive} from 'vue'
import {radar} from './radar.js'
import {matrix} from './matrix.js'
import {studio} from './studio'
import {render} from './template.js'
createApp({render,setup(){
 const kinds=['文本','视觉','图片','视频','语音识别','语音合成']
 const presets:Record<string,string>={'DeepSeek':'https://api.deepseek.com','阿里云百炼':'https://dashscope.aliyuncs.com/compatible-mode/v1','智谱':'https://open.bigmodel.cn/api/paas/v4','火山方舟':'https://ark.cn-beijing.volces.com/api/v3','Seedance':'https://ark.cn-beijing.volces.com/api/v3','Muse':'','阿里万相':'','自定义':''}
 const state=ref<any>({rows:[]}), f=ref<any>({}), msg=ref(''),busy=ref(false),err=ref(false)
 const row=(k:string)=>state.value.rows.find((r:any)=>r.kind===k)
 function preset(){f.value.endpoint=presets[f.value.provider];f.value.model='';f.value.key=''}
 function select(kind:string){
 const provider=['DeepSeek','阿里云百炼','阿里万相','Seedance','阿里云百炼','阿里云百炼'][kinds.indexOf(kind)]
 f.value={kind,provider,endpoint:presets[provider],model:'',key:'',clear:false,prompt:'',id:'',...row(kind)}
 msg.value=''
 }
 const dirty=computed(()=>!!f.value.key||f.value.clear||['model','endpoint','provider'].some(x=>f.value[x]!==row(f.value.kind)?.[x]))
 const api=(window as any).models
 async function run(op:string){
 busy.value=true;msg.value=''
 try{
 const r=await api(op,{...f.value})
 if(op==='save'&&!r.error){const {prompt,id}=f.value;state.value=await api('list');select(f.value.kind);Object.assign(f.value,{prompt,id})}
 if(r.id)f.value.id=r.id
 err.value=!!r.error;msg.value=r.error||r.message
 }catch{err.value=true;msg.value='本地操作失败'}finally{busy.value=false}
 }
 api('list').then((s:any)=>{state.value=s;select('文本')})
 const s=studio(api,state,select,f,busy);return {mx:reactive(matrix(s,api,row)),...s,...radar(s),state,kinds,f,row,select,presets,preset,modelRun:run,busy,msg,err,dirty}
}}).mount('#app')





