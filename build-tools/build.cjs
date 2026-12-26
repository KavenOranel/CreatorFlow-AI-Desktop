const fs=require('fs'),es=require('esbuild'),dest='payload/resources/app/'
const template=require('@vue/compiler-dom').compile(fs.readFileSync('src/template.html','utf8').replace('<!--matrix-->',fs.readFileSync('src/matrix.html','utf8')).replace('<!--radar-->',fs.readFileSync('src/radar.html','utf8')).replace('<!--settings-->',fs.readFileSync('src/settings.html','utf8')),{mode:'module'}).code
fs.writeFileSync('src/template.js',template)
require('child_process').execFileSync(process.execPath,['node_modules/typescript/bin/tsc','--noEmit','--allowJs','--strict','--skipLibCheck','--target','es2022','--module','commonjs','src/ui.ts','src/main.ts','src/preload.ts'],{stdio:'inherit'})
console.log('TypeScript PASS')
for(const name of ['main','preload','ui'])es.buildSync({entryPoints:['src/'+name+'.ts'],bundle:true,platform:name==='ui'?'browser':'node',external:['electron'],minify:true,define:{'process.env.NODE_ENV':'"production"',__VUE_OPTIONS_API__:'true',__VUE_PROD_DEVTOOLS__:'false',__VUE_PROD_HYDRATION_MISMATCH_DETAILS__:'false'},outfile:dest+name+'.js',logLevel:'info'})
for(const name of ['index.html','style.css'])fs.copyFileSync('src/'+name,dest+name)
fs.writeFileSync(dest+'package.json',JSON.stringify({name:'creatorflow',productName:'CreatorFlow AI Desktop',version:'0.1.4',main:'main.js'}))
const paths=fs.readdirSync('payload',{recursive:true}).reverse()
fs.writeFileSync('remove.nsh',paths.map(p=>(fs.statSync('payload/'+p).isDirectory()?'RMDir':'Delete')+' "$INSTDIR\\'+p+'"').join('\n'))



