// Offline assembly from committed blobs. Never walk the project or user folders.
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve,dirname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {deflateRawSync,crc32} from 'node:zlib'

const [to,runtime,sdk,commit]=process.argv.slice(2)
if(!to || !runtime || !sdk || !/^[a-f0-9]{40}$/.test(commit))
  throw Error('Usage: node tools/package.mjs NEW_DIRECTORY NODE_RUNTIME_DIRECTORY WEBVIEW2_SDK_DIRECTORY FULL_PACKAGING_SHA')
const cwd=fileURLToPath(new URL('../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd})
if(git('rev-parse','HEAD').toString().trim()!==commit || git('status','--porcelain').length)
  throw Error('Supply the exact clean checkout at HEAD.')
const dest=resolve(to)
const sha=data=>createHash('sha256').update(data).digest('hex')
const files=new Map()
const names=[
  'server.mjs','state.mjs','package.json','README.md','docs/CATALOGUE.md',
  'web/index.html','web/manifest.webmanifest','web/app.js','web/art.js','web/view.js','web/forms.js',
  'web/guide.js','web/model.js','web/catalogue.js','web/lookup.js','web/spooldb.js','web/style.css',
  'web/icon-192.png','web/icon-512.png','web/lockup.svg','web/mark.svg'
]
const blob=name=>git('cat-file','blob',commit+':'+name)
const version=JSON.parse(blob('package.json')).version
const zip=join(dirname(dest),'SpoolHolder-Desktop-'+version+'-win-x64.zip')
if([dest,zip,zip+'.sha256'].some(p=>existsSync(p))) throw Error('Choose a new output location.')
for(const name of names) files.set('Build/'+name,blob(name))
for(const [name,pin] of Object.entries({
  'node.exe':'48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e',
  LICENSE:'64baf6633cdbe45fcb8c0cabcb9c278b325b1ff1f828b51481d4e4e2b4c8c7c6'
})) {
  const data=readFileSync(join(runtime,name))
  if(sha(data)!==pin) throw Error('Unexpected '+name+' for Node v24.24.0 Windows x64')
  files.set('Build/runtime/'+name,data)
}
const sdkFiles=[
  ['lib/net462/Microsoft.Web.WebView2.Core.dll','93698a7f03ad4eb61e011223bb705e3c1a2a8b8d0585208b0db3fb09c6367816'],
  ['lib/net462/Microsoft.Web.WebView2.WinForms.dll','ef557532dbb4c668cb3a0d56b8aae45266ec7a2e175da6c20180abf9a97787e0'],
  ['runtimes/win-x64/native/WebView2Loader.dll','dd047a017443d2464760e48a135908e95a87d4b2a08e12e2b60ce54d94596044'],
  ['LICENSE.txt','0af8f1b807512aae39c2ac1aa4d0cae65cabecb6fd554b8439a5162a0d6eca55'],
  ['NOTICE.txt','106423785c5b7eba0a8e61d1837f2132e9c828e20ad530f565d981c1df60dd90']
]
for(const [path,pin] of sdkFiles) {
  const bytes=readFileSync(join(sdk,path))
  if(sha(bytes)!==pin) throw Error('Unexpected WebView2 SDK file '+path)
  files.set(path.endsWith('.dll')?basename(path):'Build/WebView2/'+path,bytes)
}

// Wrap the existing 192px PNG in an ICO directory without modifying the image.
const png=files.get('Build/web/icon-192.png')
const icon=Buffer.concat([numbers([2,0],[2,1],[2,1],[1,192],[1,192],[2,0],[2,1],[2,32],
  [4,png.length],[4,22]),png])
const source=blob('desktop/Program.cs')
const manifestXml=blob('desktop/app.manifest')
if(!source.includes('AssemblyVersion("'+version+'.0")') || !manifestXml.includes('version="'+version+'.0"'))
  throw Error('Desktop version mismatch.')
if(process.platform!=='win32') throw Error('Input checks passed. Build the executable on Windows x64.')
const compiler=join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
const temp=mkdtempSync(join(tmpdir(),'SpoolHolder-'))
try {
  writeFileSync(join(temp,'Program.cs'),source)
  writeFileSync(join(temp,'app.manifest'),manifestXml)
  writeFileSync(join(temp,'app.ico'),icon)
  const refs=['Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll']
  for(const name of refs) writeFileSync(join(temp,name),files.get(name))
  execFileSync(compiler,['/nologo','/target:winexe','/platform:x64','/optimize+','/win32icon:app.ico',
    '/win32manifest:app.manifest','/out:Spool Holder.exe','/reference:System.Windows.Forms.dll',
    '/reference:System.Drawing.dll',...refs.map(name=>'/reference:'+name),'Program.cs'],
    {cwd:temp,stdio:'inherit'})
  files.set('Spool Holder.exe',readFileSync(join(temp,'Spool Holder.exe')))
} finally {
  rmSync(temp,{recursive:true,force:true})
}
files.set('Build/BUILD.txt',Buffer.from(`Spool Holder Desktop ${version} | Windows x64
Source ${commit}
Microsoft.Web.WebView2 SDK 1.0.4443.33 | WebView2/LICENSE.txt and NOTICE.txt
Windows Forms | .NET Framework 4.8 | Evergreen WebView2 Runtime required
Node.js 24.24.0 | OpenJS Foundation | runtime/LICENSE
node-v24.24.0-win-x64.zip SHA256 97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc
`))
const manifest=[...files.keys()].sort().map(n=>sha(files.get(n))+'  '+n+'\n').join('')
files.set('Build/SHA256SUMS.txt',Buffer.from(manifest))
mkdirSync(dest)
for(const [name,data] of files) {
  const path=join(dest,name)
  mkdirSync(dirname(path),{recursive:true})
  writeFileSync(path,data,{flag:'wx'})
}

// Classic ZIP, fixed 1980-01-01 timestamps, ASCII names and stable file order.
function numbers(...fields) {
  return Buffer.concat(fields.map(([width,value])=>{
    const data=Buffer.alloc(width)
    data.writeUIntLE(value,0,width)
    return data
  }))
}
const body=[],directory=[]
let offset=0
for(const [name,data] of files) {
  const path=Buffer.from(name)
  const packed=deflateRawSync(data,{level:6})
  const header=numbers([2,20],[2,0],[2,8],[2,0],[2,33],[4,crc32(data)],
    [4,packed.length],[4,data.length],[2,path.length],[2,0])
  body.push(numbers([4,0x04034b50]),header,path,packed)
  directory.push(numbers([4,0x02014b50],[2,20]),header,numbers([2,0],[2,0],[2,0],[4,0],[4,offset]),path)
  offset+=4+header.length+path.length+packed.length
}
const index=Buffer.concat(directory)
const end=numbers([4,0x06054b50],[2,0],[2,0],[2,files.size],[2,files.size],[4,index.length],[4,offset],[2,0])
const bytes=Buffer.concat([...body,index,end])
writeFileSync(zip,bytes,{flag:'wx'})
writeFileSync(zip+'.sha256',sha(bytes)+'  '+basename(zip)+'\n',{flag:'wx'})
console.log({commit,zip,files:files.size,sha256:sha(bytes),manifest:sha(manifest)})
