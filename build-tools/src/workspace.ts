import {ipcMain,dialog,nativeImage,shell} from 'electron'
import {DatabaseSync} from 'node:sqlite'
import {basename,extname} from 'node:path'
import {writeFile} from 'node:fs/promises'
export function workspace(db:DatabaseSync){
 db.exec('CREATE TABLE IF NOT EXISTS studio(id INTEGER PRIMARY KEY,data TEXT); CREATE TABLE IF NOT EXISTS media(id INTEGER PRIMARY KEY AUTOINCREMENT,path TEXT UNIQUE,name TEXT,type TEXT,thumb TEXT)')
 ipcMain.on('desk',(ev,data)=>{
 try{if(data===undefined)ev.returnValue=db.prepare('SELECT data FROM studio WHERE id=1').get()?.data??'{}'
 else{db.prepare('INSERT OR REPLACE INTO studio VALUES(1,?)').run(data);ev.returnValue=true}}catch{ev.returnValue=false}
 })
 const types:Record<string,string>={mp4:'视频',mov:'视频',mkv:'视频',webm:'视频',jpg:'图片',jpeg:'图片',png:'图片',webp:'图片',mp3:'音频',wav:'音频',m4a:'音频'}
 ipcMain.handle('files',async(_,op,id)=>{
 if(op==='export'){
 const r=await dialog.showSaveDialog({defaultPath:'创作方案.txt',filters:[{name:'文本',extensions:['txt']}]})
 if(r.filePath?.toLowerCase().endsWith('.txt')){await writeFile(r.filePath,id);return '已导出方案'}
 return '未导出'}
 if(op==='open'){
 const file=db.prepare('SELECT path FROM media WHERE id=?').get(id)?.path
 if(typeof file==='string'&&Object.hasOwn(types,extname(file).slice(1).toLowerCase()))return shell.openPath(file)}
 if(op==='remove')db.prepare('DELETE FROM media WHERE id=?').run(id)
 if(op==='import'){
 const r=await dialog.showOpenDialog({properties:['openFile','multiSelections'],filters:[{name:'素材',extensions:Object.keys(types)}]})
 for(const file of r.filePaths){
 const ext=extname(file).slice(1).toLowerCase()
 if(!Object.hasOwn(types,ext))continue
 let thumb=''
 try{thumb=(await nativeImage.createThumbnailFromPath(file,{width:280,height:400})).toDataURL()}catch{}
 db.prepare('INSERT OR IGNORE INTO media(path,name,type,thumb) VALUES(?,?,?,?)').run(file,basename(file),types[ext],thumb)
 }}
 return db.prepare('SELECT id,name,type,thumb FROM media ORDER BY rowid DESC').all()
 })
}
