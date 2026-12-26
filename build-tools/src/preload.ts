import {contextBridge,ipcRenderer} from 'electron'
contextBridge.exposeInMainWorld('models',(op:string,value:unknown)=>ipcRenderer.invoke('models',op,value))
contextBridge.exposeInMainWorld('desk',{read:()=>ipcRenderer.sendSync('desk'),save:(s:string)=>ipcRenderer.sendSync('desk',s),files:(op:string,id?:string)=>ipcRenderer.invoke('files',op,id)})
contextBridge.exposeInMainWorld('discovery',(op:string,v:unknown)=>ipcRenderer.invoke('discovery',op,v))
contextBridge.exposeInMainWorld('matrix',(op:string,v:unknown)=>ipcRenderer.invoke('matrix',op,v));contextBridge.exposeInMainWorld('matrixDue',(fn:()=>void)=>ipcRenderer.on('matrix-due',()=>fn()))
