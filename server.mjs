import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync, existsSync, readFileSync, lstatSync} from 'node:fs'
import {join, dirname, extname, isAbsolute} from 'node:path'
import {randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {fresh, change, validate, validateBackup, Problem, check} from './state.mjs'
import {summary} from './web/model.js'

const home=dirname(fileURLToPath(import.meta.url))
const web=join(home,'web')
const resources=new Set(['index.html','manifest.webmanifest','mark.svg','lockup.svg','icon-192.png','icon-512.png',
  'app.js','art.js','view.js','forms.js','guide.js','model.js','catalogue.js','lookup.js','spooldb.js','style.css'])
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'}
const MAX=8*1024*1024
const current=data=>({inventory:data,format:'spool-holder',version:1,exportedAt:new Date().toISOString()})
function sizeCheck(data) {
  check(Buffer.byteLength(JSON.stringify(data))<=MAX-1024,'Inventory exceeds the 8 MiB limit. Your existing inventory is unchanged.',413)
}

// All actions operate on one compact, versioned inventory. BEGIN IMMEDIATE
// serialises version checks, history snapshots and the replacement itself.
function openDatabase(file) {
  const creating=file===':memory:' || !existsSync(file)
  if(file!==':memory:') mkdirSync(dirname(file),{recursive:true,mode:0o700})
  const db=new DatabaseSync(file,{timeout:5000})
  try {
    db.exec('PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;')
    if(creating) {
      db.exec(`BEGIN IMMEDIATE;
        CREATE TABLE inventory(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,body TEXT NOT NULL CHECK(json_valid(body)));
        CREATE TABLE recovery(id INTEGER PRIMARY KEY, saved TEXT NOT NULL, body TEXT NOT NULL CHECK(json_valid(body)));
        PRAGMA user_version=1;`)
      db.prepare('INSERT INTO inventory VALUES(1,0,?)').run(JSON.stringify(fresh()))
      db.exec('COMMIT')
    }
    if(db.prepare('PRAGMA user_version').get().user_version!==1) throw new Error('Unknown or incomplete database. Preserve it and check the restore guide.')
    if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok') throw new Error('SQLite integrity check failed. Preserve the database.')
    const read=db.prepare('SELECT revision,body FROM inventory WHERE id=1')
    const list=db.prepare('SELECT id,saved FROM recovery ORDER BY id DESC')
    const write=db.prepare('UPDATE inventory SET revision=revision+1,body=? WHERE id=1')
    const snapshot=db.prepare('INSERT INTO recovery(saved,body) VALUES(?,?)')
    const previous=db.prepare('SELECT body FROM recovery WHERE id=?')
    const get=()=>{
      const row=read.get()
      if(!row) throw new Error('Missing inventory. Check the configured storage directory.')
      return {revision:row.revision,inventory:validate(JSON.parse(row.body)),recovery:list.all()}
    }
    get()
    function save(revision,transform,backUp=false) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const old=get()
        check(revision===old.revision,'Inventory changed on another screen. Your changes have not been saved.',409)
        const inventory=validate(transform(old.inventory))
        sizeCheck(inventory)
        if(backUp) {
          snapshot.run(new Date().toISOString(),JSON.stringify(old.inventory))
          db.exec('DELETE FROM recovery WHERE id NOT IN (SELECT id FROM recovery ORDER BY id DESC LIMIT 5)')
        }
        write.run(JSON.stringify(inventory))
        const value=get()
        db.exec('COMMIT')
        return value
      } catch(e) {
        if(db.isTransaction) db.exec('ROLLBACK')
        throw e
      }
    }
    return {get,save,prior(id) {
      const row=previous.get(id)
      check(row,'That recovery copy is unavailable.',404)
      return validate(JSON.parse(row.body))
    },close:()=>db.close()}
  } catch(e) {
    db.close()
    throw e
  }
}

async function body(req) {
  check(/^application\/json(?:;|$)/i.test(req.headers['content-type']||''),'JSON required.',415)
  const chunks=[]
  let length=0
  for await(const chunk of req.iterator({destroyOnReturn:false})) {
    length+=chunk.length
    check(length<=MAX,'This file exceeds 8 MiB.',413)
    chunks.push(chunk)
  }
  let data
  try { data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))) }
  catch { throw new Problem('Invalid JSON. Choose a complete export file.',400) }
  check(data && typeof data==='object' && !Array.isArray(data),'Expected a JSON object.',400)
  return data
}
function send(res,data,status=200) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
  res.end(JSON.stringify(data))
}
function safeHeaders(res) {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-DNS-Prefetch-Control','off')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
}

// Restore replaces every record, including archived reels. Compare the
// visible codes even when two workshops use different internal UUIDs.
function reelChanges(before,after) {
  const current=new Set(before.reels.map(r=>r.code))
  const incoming=new Set(after.reels.map(r=>r.code))
  return {
    added:[...incoming].filter(code=>!current.has(code)),
    replaced:[...incoming].filter(code=>current.has(code)),
    removed:[...current].filter(code=>!incoming.has(code))
  }
}

function workshop(secret) {
  let db
  const tickets=new Map()
  const app=createServer({requestTimeout:30000,headersTimeout:10000},async(req,res)=>{
    safeHeaders(res)
    try {
      check(req.headers['x-spool-session']===secret,'This request requires the desktop app.',403)
      const local='http://127.0.0.1:'+app.address().port
      const allowed=new URL(local)
      check(req.headers.host===allowed.host && (!req.headers.origin || req.headers.origin===allowed.origin) &&
        ((req.method==='GET' && req.headers['sec-fetch-mode']==='navigate' && req.url==='/') || !req.headers['sec-fetch-site'] || ['same-origin','none'].includes(req.headers['sec-fetch-site'])),
        'This origin is not enabled for Spool Holder.',403)
      const path=req.url.split('?')[0]
      if(req.method==='GET') {
        if(path==='/api/state') {
          const state=db.get()
          const tag='"rev-'+state.revision+'"'
          res.setHeader('ETag',tag)
          if(req.headers['if-none-match']===tag) { res.writeHead(304); return res.end() }
          return send(res,state)
        }
        const match=path.match(/^\/api\/export(?:\/([1-9]\d*))?$/)
        if(match) {
          const data=match[1] ? db.prior(Number(match[1])) : db.get().inventory
          const backup=current(data)
          const label=match[1]?'recovery-'+match[1]:'backup'
          res.setHeader('Content-Disposition',`attachment; filename="spool-holder-${label}-${backup.exportedAt.slice(0,10)}.json"`)
          return send(res,backup)
        }
        const asset=path==='/' ? 'index.html' : path.slice(1)
        check(path.startsWith('/') && resources.has(asset),'Page unavailable.',404)
        res.setHeader('Content-Type',mime[extname(asset)])
        return res.end(readFileSync(join(web,asset)))
      }
      check(req.method==='POST','Method unavailable.',405)
      check(req.headers.origin===allowed.origin,'An exact same-origin request is required.',403)
      const data=await body(req)
      if(path==='/api/actions') return send(res,db.save(data.revision,s=>change(s,data.actions)))
      if(path==='/api/preview') {
        const state=db.get()
        check(state.revision===data.revision,'Inventory changed. Reload before previewing a restore.',409)
        const inventory=validateBackup(data.backup)
        sizeCheck(inventory)
        const ticket=randomUUID()
        if(tickets.size>=4) tickets.delete(tickets.keys().next().value)
        tickets.set(ticket,{inventory,revision:data.revision,expires:Date.now()+600000})
        return send(res,{ticket,before:summary(state.inventory),after:summary(inventory),date:data.backup.exportedAt,
          changes:reelChanges(state.inventory,inventory)})
      }
      if(path==='/api/restore') {
        const preview=tickets.get(data.ticket)
        check(data.confirm===true && preview && preview.expires>Date.now() && preview.revision===data.revision,
          'Preview this backup again before confirming the restore.')
        const result=db.save(data.revision,()=>preview.inventory,true)
        tickets.delete(data.ticket)
        return send(res,result)
      }
      throw new Problem('Unknown endpoint.',404)
    } catch(e) {
      if(e instanceof Problem) return send(res,{error:e.message},e.status)
      console.error('Request failed:',e.message)
      send(res,{error:'Could not complete this request. Check free space and Spool Holder. Your edits are still here.'},500)
    }
  })
  app.once("close",()=>db?.close())
  return {app,open:file=>{db=openDatabase(file)}}
}

function desktopFile() {
  const base=process.env.LOCALAPPDATA
  const invalid=()=>{throw new Error('LOCALAPPDATA must be your absolute local application data folder on a fixed drive.')}
  if(!base || !isAbsolute(base) || base.startsWith('//') || base.split(/[\\/]/).includes('..')) invalid()
  if(process.platform==='win32') {
    if(!/^[a-z]:\\/i.test(base) || /[<>:"|?*]/.test(base.slice(2))) invalid()
  }
  let file=base
  for(const part of ['SpoolHolder','Desktop','spools.sqlite']) {
    file=join(file,part)
    if(lstatSync(file,{throwIfNoEntry:false})?.isSymbolicLink()) invalid()
  }
  return file
}

// The parent holds this pipe open for the lifetime of the desktop window.
if(process.argv.length!==3 || process.argv[2]!=='--desktop' || process.stdin.isTTY)
  throw new Error('Start Spool Holder.exe.')
const control=createInterface({input:process.stdin,crlfDelay:Infinity})
let app
let closing=false
function shutdown(code=0) {
  if(closing) return
  closing=true
  if(!app) process.exit(code)
  app.close(()=>process.exit(code))
  setTimeout(()=>app.closeAllConnections(),2000).unref()
}
function fail(reason) {
  process.stdout.write('ERROR '+reason+'\n',()=>shutdown(1))
}
const deadline=setTimeout(()=>shutdown(1),10000)
control.once('line',secret=>{
  clearTimeout(deadline)
  if(!/^[a-f0-9]{64}$/.test(secret)) return fail('SESSION')
  const service=workshop(secret)
  app=service.app
  app.on('error',()=>fail('LISTEN'))
  app.listen(0,'127.0.0.1',()=>{
    try { service.open(desktopFile()) }
    catch { return fail('DATA') }
    process.stdout.write('READY '+app.address().port+'\n')
  })
})
control.on('close',()=>shutdown())
process.stdin.on('error',()=>shutdown(1))
process.stdout.on('error',()=>shutdown(1))
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>shutdown())
