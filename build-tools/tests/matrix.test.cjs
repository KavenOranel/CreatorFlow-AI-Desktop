const {account,batch,partition}=require('../src/matrix.cjs'),test=require('node:test'),assert=require('node:assert/strict')
const base={name:'同名',uid:'A',platform:'抖音',style:'生活',group:'组A'}
const a=account([],base),b=account([a],{...base,uid:'B'}),c=account([a,b],{...base,platform:'小红书'})
test('matrix identity and sessions',()=>{
 assert.equal(new Set([a,b,c].map(x=>partition(x.id))).size,3)
 assert.throws(()=>account([a],{...base,uid:' a '}))
 assert.equal(account([a],{...a,name:'新名',uid:'changed'}).uid,'A')
})
test('jobs independent, disabled and duplicate targets rejected',()=>{
 const rows=[a,b,c].map(x=>({id:x.id,title:x.uid,tags:'',body:x.name}))
 const result=batch([a,b,c],rows,'test.mp4')
 assert.equal(new Set(result.map(j=>j.id)).size,3);assert.equal(new Set(result.map(j=>j.batch)).size,1)
 assert.throws(()=>batch([a,b,{...c,disabled:true}],rows,'test.mp4'))
 assert.throws(()=>batch([a,b,c],[...rows,rows[0]],'test.mp4'))
 assert.throws(()=>batch([a,b,c],rows,'test.mp4',null,'2020-01-01'))
})
