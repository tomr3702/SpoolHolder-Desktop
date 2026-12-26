import {randomUUID} from 'node:crypto'
import {identity, installed, exactProfile, fits, aceLabels, guidance, accepted, restrictions} from './web/guide.js'
import {parked,kit, finishes, tips, life, at, byId, boxAt, locations, unitOf, profile, validCode, validHex} from './web/model.js'

export class Problem extends Error {
  constructor(message,status=422) { super(message); this.status=status }
}
export function check(ok,message='The record is incomplete or invalid.',status) {
  if(!ok) throw new Problem(message,status)
}
const object=o=>o!==null && typeof o==='object' && !Array.isArray(o)
function shape(o,fields) {
  const names=fields.split(' ')
  check(object(o) && Object.keys(o).length===names.length && names.every(k=>Object.hasOwn(o,k)),
    'Missing or unexpected fields. Check the backup or reload the app.')
}
function str(s,max=80,required=false) {
  check(typeof s==='string' && s.length<=max && (!required || s.trim().length>0) &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s), 'Check required fields and text lengths.')
}
function array(a,max=100000) { check(Array.isArray(a) && a.length<=max,'Invalid list or too many records.') }
function int(x,min,max) { return Number.isInteger(x) && x>=min && x<=max }
function choice(x,options) { check(typeof x==='string' && Object.hasOwn(options,x),'Choose a listed option.') }
function unique(set,value,label) {
  check(!set.has(value),label)
  set.add(value)
}
const diameter=x=>Number.isFinite(x) && x>0
const uuid=id=>typeof id==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
export const fresh=()=>({version:1,configured:false,aces:2,mode:'ace',box:[],nozzles:[],profiles:[],reels:[]})

function validateRecord(r,nozzles) {
  shape(r,'kind at printer assembly diameter tip identity origin plate values')
  check(['accepted','trial'].includes(r.kind) && r.printer==='Kobra S1' && nozzles.has(r.assembly) &&
    diameter(r.diameter),'Invalid settings context.')
  choice(r.tip,tips)
  check(typeof r.at==='string' && Number.isFinite(Date.parse(r.at)) && new Date(r.at).toISOString()===r.at,
    'Invalid settings date.')
  str(r.identity,4000,true)
  str(r.origin,800,true)
  str(r.plate,100)
  shape(r.values,'nozzle bed first firstBed')
  const {nozzle,bed,first,firstBed}=r.values
  check(int(nozzle,1,500) && (bed===null || int(bed,0,250)) &&
    (first===null || int(first,1,500)) && (firstBed===null || int(firstBed,0,250)),
    'Enter a nozzle temperature and check each °C value. Use whole numbers or leave optional fields blank.')
}

// Used for every save, on startup and for both phases of a restore.
// Position is represented only once, on each physical object.
export function validate(s) {
  shape(s,'version configured aces mode box nozzles profiles reels')
  check(s.version===1 && typeof s.configured==='boolean','Unsupported inventory version.')
  check(int(s.aces,0,2) && (s.mode==='external' || (s.mode==='ace' && s.aces>0)),'Check ACE count and feed mode.')
  for(const list of [s.box,s.nozzles,s.profiles,s.reels]) array(list)
  check(s.configured || ![s.box,s.nozzles,s.profiles,s.reels].some(a=>a.length),'Incomplete printer setup.')
  const ids=new Set(),slots=new Set(),nozzles=new Set(),occupied=new Set(),profiles=new Map(),keys=new Set(),codes=new Set()
  function id(value) {
    check(uuid(value),'Invalid internal identifier.')
    unique(ids,value,'Duplicate internal identifier.')
  }
  for(const b of s.box) {
    shape(b,'id label')
    id(b.id)
    slots.add(b.id)
    str(b.label,24,true)
  }
  for(const n of s.nozzles) {
    shape(n,'id diameter tip name note place home')
    id(n.id)
    nozzles.add(n.id)
    check(diameter(n.diameter),'Diameter must be a positive number.')
    choice(n.tip,tips)
    str(n.name,80)
    str(n.note,2000)
    check(n.home===null || slots.has(n.home),'The assembly home must be a real box position.')
    if(!['storage','archive'].includes(n.place)) {
      check(slots.has(n.place) || n.place==='printer','Unknown nozzle position.')
      unique(occupied,n.place,'This nozzle position is occupied. Choose an empty position.')
    }
  }
  for(const p of s.profiles) {
    shape(p,'id brand material variant colour hex finish bands printerHex ace notes history')
    id(p.id)
    str(p.brand,80,true); str(p.material,48,true); str(p.variant,100)
    str(p.colour,80,true); str(p.notes,6000)
    choice(p.finish,finishes)
    array(p.bands,7)
    check([p.hex,p.printerHex,...p.bands].every(validHex),'Use six hexadecimal digits, for example #F5CB35.')
    if(['solid','silk'].includes(p.finish)) check(p.hex===p.printerHex,'The printer hex must match this colour.')
    if(!['multi','rainbow'].includes(p.finish)) check(!p.bands.length,'Only multicolour and rainbow finishes have additional bands.')
    choice(p.ace,aceLabels)
    unique(keys,identity(p),'An identical profile already exists. Use that profile to keep its settings.')
    array(p.history)
    for(const record of p.history) validateRecord(record,nozzles)
    profiles.set(p.id,p)
  }
  for(const r of s.reels) {
    shape(r,'id code profile left life location note override')
    id(r.id)
    check(validCode(r.code),'Use 1–3 letters or numbers for the reel ID.')
    unique(codes,r.code,'Reel ID already in use, including archived reels. Choose another.')
    check(profiles.has(r.profile),'A reel refers to a missing profile.')
    check(int(r.left,0,100),'Remaining amount must be 0–100%.')
    choice(r.life,life)
    str(r.note,2000)
    if(r.override!==null) choice(r.override,aceLabels)
    check((r.left===0)===(r.life==='empty'),'Use Mark empty to archive a reel, or restore it with a positive amount.')
    check(r.life!=='new' || r.left===100,'Part-used reels must be marked in use.')
    if(r.location!=='storage') {
      check(r.location==='external' || (typeof r.location==='string' && unitOf(r.location)>0),'Unknown reel location.')
      check(r.life==='open' || (parked(s,r.location) && r.life==='new'),'Only in-use reels can be loaded.')
      unique(occupied,r.location,'Only one reel can occupy a slot.')
      check(!unitOf(r.location) || fits(r,profiles.get(r.profile))!=='external','External only. Move affected reels out of ACE first.')
    }
  }
  return s
}

export function validateBackup(data) {
  shape(data,'format version exportedAt inventory')
  check(data.format==='spool-holder' && data.version===1 && typeof data.exportedAt==='string' &&
    Number.isFinite(Date.parse(data.exportedAt)),'Choose a valid Spool Holder v1 export.')
  return validate(data.inventory)
}

function existing(a,id) {
  const x=byId(a,id)
  check(x,'This item no longer exists. Reload to see current inventory.')
  return x
}
function code(value) {
  check(typeof value==='string' && /^[a-zA-Z0-9]{1,3}$/.test(value.trim()),'Use 1–3 letters or numbers for the reel ID.')
  return value.trim().toUpperCase()
}
function fields(data) {
  shape(data,'brand material variant colour hex finish bands printerHex ace notes')
  for(const key of ['brand','variant','material','colour']) {
    str(data[key],100)
    data[key]=data[key].trim()
  }
  array(data.bands,7)
  check([data.hex,data.printerHex,...data.bands].every(validHex),'Check the colour hex values.')
  return data
}
function chooseProfile(s,a) {
  if(a.profileId) return existing(s.profiles,a.profileId)
  const details=fields(a.details)
  const match=exactProfile(s,details)
  if(match) return match
  const item={...details,id:randomUUID(),history:[]}
  s.profiles.push(item)
  // Snapshot only a suggestion. The original accepted values stay on their own colour.
  if(a.type==='add' && a.fromProfile) {
    const source=existing(s.profiles,a.fromProfile)
    check(['brand','variant','material'].every(k=>source[k]===item[k]),'Choose the original product before copying settings.')
    const guide=guidance(s,item,source.id)
    if(guide.sourceId===source.id) settings(s,{id:item.id,kind:'trial',assembly:installed(s).id,
      plate:guide.plate,values:{...guide.values}},source.id)
  }
  return item
}
function canLoad(s,r,dest,ack) {
  if(!unitOf(dest)) return
  const p=profile(s,r)
  const fit=fits(r,p)
  check(fit!=='external','This reel is external only. Use the external holder.')
  check((fit==='compatible' && restrictions(p,installed(s)).ace!=='external') || ack===true,
    'Check ACE compatibility and reel fit before recording this move.')
}
function assign(s,r,a) {
  const dest=a.location
  check(r.life!=='empty','Restore the archived reel first.')
  if(dest===r.location) return
  check(locations(s).includes(dest),'That location is no longer configured.')
  if(dest!=='storage') {
    canLoad(s,r,dest,a.ack)
    const previous=at(s,dest)
    if(previous) {
      check(previous.id===a.displace,'An occupied slot needs an explicit swap.')
      if(a.exchange) {
        check(r.location!=='storage' && locations(s).includes(r.location),'Choose two configured locations to exchange.')
        canLoad(s,previous,r.location,a.ack)
        previous.location=r.location
        if(!parked(s,r.location)) previous.life='open'
      } else previous.location='storage'
    }
    if(!parked(s,dest)) r.life='open'
  }
  r.location=dest
}

function configure(s,a) {
  if(!s.configured) {
    check(a.type==='setup' && typeof a.kit==='boolean','Finish printer setup first.')
    if(a.kit) {
      check(a.installed===null || kit.includes(a.installed),'Choose an installed nozzle.')
      for(const size of kit) {
        const slot={id:randomUUID(),label:String(size)}
        s.box.push(slot)
        s.nozzles.push({id:randomUUID(),diameter:size,tip:'unknown',name:'',note:'',home:slot.id,
          place:size===a.installed?'printer':slot.id})
      }
    }
    s.configured=true
  } else {
    check(a.type==='configure','Printer is already configured.')
    if(a.aces<s.aces && s.reels.some(r=>unitOf(r.location)>a.aces)) {
      check(['keep','store'].includes(a.removed),'Choose how to handle reels in the removed unit.')
      if(a.removed==='store') for(const r of s.reels) if(unitOf(r.location)>a.aces) r.location='storage'
    }
  }
  s.aces=a.aces
  s.mode=a.aces?'ace':'external'
  const holder=at(s,'external')
  if(!a.aces && holder) holder.life='open'
}

function nozzleAction(s,a) {
  const n=a.id && !['box','removeSlot'].includes(a.type) ? existing(s.nozzles,a.id) : null
  switch(a.type) {
    case 'box': {
      str(a.label,24,true)
      if(a.id) existing(s.box,a.id).label=a.label.trim()
      else s.box.push({id:randomUUID(),label:a.label.trim()})
      break
    }
    case 'removeSlot': {
      existing(s.box,a.id)
      check(a.moveToStorage===true,'Confirm moving any assembly to storage and clearing this home.')
      for(const item of s.nozzles) {
        if(item.place===a.id) item.place='storage'
        if(item.home===a.id) item.home=null
      }
      s.box=s.box.filter(b=>b.id!==a.id)
      break
    }
    case 'nozzle': {
      const {diameter,tip,name,note,home}=a
      if(n) Object.assign(n,{diameter,tip,name,note,home})
      else {
        check(a.place==='storage' || s.box.some(b=>b.id===a.place),'Add to storage or an empty box position.')
        s.nozzles.push({id:randomUUID(),diameter,tip,name,note,home,place:a.place})
      }
      break
    }
    case 'relocate': {
      check(n && (a.place==='storage' || a.place==='archive' || s.box.some(b=>b.id===a.place)),
        'Choose a valid destination.')
      if(a.place==='archive') check(a.confirm===true,'Confirm archiving the assembly.')
      if(n.place==='archive') check(a.place==='storage','Restore this assembly first.')
      n.place=a.place
      if(a.setHome && s.box.some(b=>b.id===a.place)) n.home=a.place
      break
    }
    case 'install': {
      const old=installed(s)
      check(n && n!==old && n.place!=='archive','Choose another available assembly.')
      if(old) {
        if(old.home && !boxAt(s,old.home)) old.place=old.home
        else {
          check(a.returnTo==='storage' || (s.box.some(b=>b.id===a.returnTo) && !boxAt(s,a.returnTo)),
            'Choose an empty box position or storage for the previous assembly.')
          old.place=a.returnTo
        }
      }
      n.place='printer'
      break
    }
    default: throw new Problem('Unknown inventory action.')
  }
}

function settings(s,a,preferred) {
  const p=existing(s.profiles,a.id)
  const n=installed(s)
  check(n && n.id===a.assembly,'Review the installed nozzle before recording settings.')
  const guide=guidance(s,p,preferred)
  const tested=accepted(p,n)
  check(a.kind==='accepted' || (a.kind==='trial' && !tested),'Use Edit & accept to change tested values.')
  check(!tested || a.edit===true,'Use Edit & accept to change tested values.')
  const values=a.values
  shape(values,'nozzle bed first firstBed')
  const changed=Object.keys(guide.values).some(k=>guide.values[k]!==values[k]) || a.plate!==guide.plate
  const origin=tested ? 'Personal edit' : changed ? 'Personal entry · '+guide.origin : guide.origin
  p.history.push({kind:a.kind,at:new Date().toISOString(),printer:'Kobra S1',assembly:n.id,
    diameter:n.diameter,tip:n.tip,identity:identity(p),origin:origin.slice(0,800),plate:a.plate,values})
}

function perform(s,a) {
  check(object(a) && typeof a.type==='string','Invalid action.')
  check(s.configured || a.type==='setup','Finish printer setup first.')
  switch(a.type) {
    case 'setup':
    case 'configure':
      configure(s,a)
      break
    case 'add': {
      const p=chooseProfile(s,a)
      const r={id:randomUUID(),code:code(a.code),profile:p.id,left:a.left,life:a.left<100?'open':a.life,
        location:'storage',note:a.note,override:a.override}
      check(a.left>0 && ['new','open'].includes(r.life),'Add a reel with some filament remaining.')
      s.reels.push(r)
      assign(s,r,a)
      break
    }
    case 'reel': {
      const r=existing(s.reels,a.id)
      check(r.life!=='empty','Restore this reel before editing it.')
      check(a.left>0 && ['new','open'].includes(a.life),'Mark empty to archive this reel.')
      Object.assign(r,{code:code(a.code),left:a.left,life:a.left<100?'open':a.life,note:a.note,override:a.override})
      if(a.details || a.profileId) r.profile=chooseProfile(s,a).id
      break
    }
    case 'notes':
      existing(s.profiles,a.id).notes=a.notes
      break
    case 'profile': {
      const p=existing(s.profiles,a.id)
      check(a.shared===true || s.reels.filter(r=>r.profile===a.id).length<2,'Confirm this shared edit.')
      Object.assign(p,fields(a.details))
      break
    }
    case 'move':
      assign(s,existing(s.reels,a.id),a)
      break
    case 'archive': {
      const r=existing(s.reels,a.id)
      check(a.confirm===true,'Confirm marking this reel empty.')
      Object.assign(r,{life:'empty',left:0,location:'storage'})
      break
    }
    case 'restoreReel': {
      const r=existing(s.reels,a.id)
      check(r.life==='empty' && int(a.left,1,100),'Restore an archived reel with 1–100% remaining.')
      Object.assign(r,{life:'open',left:a.left,location:'storage'})
      break
    }
    case 'settings':
      settings(s,a)
      break
    default:
      nozzleAction(s,a)
  }
}

export function change(previous,actions) {
  check(Array.isArray(actions) && actions.length>0 && actions.length<=10,'Choose 1–10 inventory changes.')
  const s=structuredClone(previous)
  for(const a of actions) {
    perform(s,a)
    validate(s)
  }
  return s
}
