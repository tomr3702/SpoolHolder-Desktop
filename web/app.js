import {loadLookup,lookupRow,results} from './lookup.js'
import {icon,reel} from './art.js'
import {products} from './catalogue.js'
import {installed,fits,restrictions,guidance,exactProfile,productFor,within} from './guide.js'
import {byId,profile,validHex,at,parked,live,unitOf,locations,displayLocation,validCode} from './model.js'
import * as view from './view.js'
import * as forms from './forms.js'

const $=selector=>document.querySelector(selector)
const drawer=$('#drawer')
const page=$('#content')
let drag=null
let printerDraft=null
let state,revision,recovery,ctx={},filters=view.defaultFilters(),layout='grid'
let saving=false,dirty=false,editingSetup=false,loading=false,noticeTimer,offline=false
const activePage=()=>['#collection','#settings'].includes(location.hash)?location.hash.slice(1):'printer'
const current=()=>drawer.open?drawer.querySelector('form'):page.querySelector('form')
const field=(form,name)=>form.elements.namedItem(name)
const get=(form,name)=>field(form,name)?.value ?? ''
const num=(form,name)=>get(form,name)===''?null:Number(get(form,name))
const checked=(form,name)=>!!field(form,name)?.checked
const put=(form,name,value)=>{ field(form,name).value=value }
const reelBy=id=>byId(state.reels,id)
const partBy=id=>byId(state.nozzles,id)
const profileBy=id=>byId(state.profiles,id)
const asHex=value=>value.trim().replace(/^#?/,'#').toUpperCase()
const bands=form=>Array.from(form.querySelectorAll('[name=band]'),el=>asHex(el.value))

function notice(message) {
  const box=$('#notice')
  box.textContent=message
  box.classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>box.classList.remove('show'),3400)
}
function fail(err) {
  const problem=current()?.querySelector('.problem')
  if(problem) {
    problem.textContent=err.message || String(err)
    problem.hidden=false
    if(err.status===409) {
      problem.insertAdjacentHTML('beforeend',view.button('refresh','','Refresh inventory','secondary compact'))
    }
    if(!drawer.open) problem.scrollIntoView({block:'nearest'})
  } else notice(err.message || String(err))
}
async function request(path,data,conditional=false) {
  let response
  try {
    response=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:
      {headers:conditional?{'If-None-Match':`"rev-${revision}"`}:{}})
  } catch {
    throw new Error('Cannot reach Spool Holder. Try again. Your edits are still here.')
  }
  if(response.status===304) return null
  if(!response.headers.get('content-type')?.includes('application/json')) throw new Error('Inventory data unavailable.')
  const result=await response.json()
  if(!response.ok) throw Object.assign(new Error(result.error || 'Save failed. Try again.'),{status:response.status})
  return result
}
function affectedIds(count) {
  return JSON.stringify(state.reels.filter(r=>unitOf(r.location)>count).map(r=>r.id).sort())
}
function renderRemoved(form) {
  const count=num(form,'aces')
  const affected=state.reels.filter(r=>unitOf(r.location)>count)
  $('#removed').innerHTML=count<state.aces && affected.length ?
    `${view.warning(affected.map(r=>r.code).join(', ')+' will be in removed units.')}
    <label>Recorded locations<select name="removed" required><option value="">Choose what to do</option>
    <option value="keep">Keep as inactive</option><option value="store">Move to storage</option></select></label>`:''
}
function render() {
  closeDrying()
  endDrag()
  const target=activePage()
  document.title=state.configured ? `${target[0].toUpperCase()+target.slice(1)} · Spool Holder` : 'Set up · Spool Holder'
  $('#top').innerHTML=view.header(state,target)
  page.innerHTML=!state.configured ? view.setup() : target==='collection' ? view.collection(state,filters,layout) :
    target==='settings'?view.settingsPage(state,recovery):view.dashboard(state)
  editingSetup=false
  const form=$('#configure')
  if(form && printerDraft) {
    const {aces,removed,affected}=printerDraft
    put(form,'aces',aces)
    renderRemoved(form)
    // A prior storage decision only applies to the same set of reels.
    if(field(form,'removed') && affected===affectedIds(aces)) put(form,'removed',removed)
    else printerDraft.removed=''
  }
}
function display(data) {
  state=data.inventory
  revision=data.revision
  recovery=data.recovery
  render()
}
async function sync(manual=false) {
  if(drag || saving || loading || drawer.open || editingSetup || (!manual && document.hidden)) return
  loading=true
  const original=revision
  try {
    const data=await request('state',null,!!state && !manual)
    if(data && revision===original && !saving && !drawer.open && !editingSetup) {
      const focused=document.activeElement?.id
      display(data)
      if(focused==='find') $('#find')?.focus({preventScroll:true})
      if(original!==undefined && original!==data.revision) notice('Inventory refreshed')
    }
    if(offline) notice('Back online')
    offline=false
  } catch(error) {
    if(!state) page.innerHTML=`<div class="boot"><img src="/lockup.svg" alt="Spool Holder" width="280">
      <p role="alert">${view.e(error.message)}</p>${view.button('refresh','','Try again','primary')}</div>`
    else if(!offline) notice('Connection lost. Showing the last saved inventory.')
    offline=true
  } finally { loading=false }
}

function discard() {
  return !dirty || window.confirm('Discard your unsaved edits?')
}
function close(force=false) {
  if(!force && (saving || !discard())) return false
  drawer.close()
  drawer.innerHTML=''
  document.body.classList.remove('modal')
  ctx={}
  dirty=false
  return true
}
function show(html,context={},force=false) {
  if(drawer.open && !force && !discard()) return
  drawer.innerHTML=html
  ctx=context
  dirty=false
  if(!drawer.open) drawer.showModal()
  document.body.classList.add('modal')
  const lookup=drawer.querySelector('#lookup')
  if(lookup) {
    lookup.ontoggle=()=>{
      if(!lookup.open || !lookup.isConnected) return
      renderLookup(lookup.closest('form'))
      lookup.scrollIntoView({block:'nearest'})
    }
    loadLookup().then(()=>{
      if(lookup.isConnected) forms.updateChoices(state,details(lookup.closest('form')))
      if(lookup.isConnected && lookup.open) {
        renderLookup(lookup.closest('form'))
        lookup.scrollIntoView({block:'nearest'})
      }
    }).catch(()=>{ lookup.querySelector('#lookupRows').textContent='Catalogue unavailable. Type your own values.' })
  }
  drawer.querySelector('.drawer-body').scrollTop=0
  drawer.querySelector('[autofocus],.drawer-head button')?.focus({preventScroll:true})
}
async function save(actions,message,restore) {
  if(saving) return
  saving=true
  const root=drawer.open?drawer:page
  root.setAttribute('aria-busy','true')
  const form=current()
  if(form?.querySelector('.problem')) form.querySelector('.problem').hidden=true
  try {
    const data=restore ? await request('restore',{revision,ticket:restore,confirm:true}):
      await request('actions',{revision,actions:Array.isArray(actions)?actions:[actions]})
    if(restore || actions.type==='configure') printerDraft=null
    close(true)
    display(data)
    notice(message)
  } catch(err) { fail(err) }
  finally { saving=false; root.removeAttribute('aria-busy') }
}

function details(form) {
  const finish=get(form,'finish')
  const hex=asHex(get(form,'hex'))
  return {
    brand:get(form,'brand').trim(),material:get(form,'material').trim(),variant:get(form,'variant').trim(),
    colour:get(form,'colour').trim(),hex,finish,bands:['multi','rainbow'].includes(finish)?bands(form):[],
    printerHex:['solid','silk'].includes(finish)?hex:asHex(get(form,'printerHex')),
    ace:get(form,'ace'),notes:get(form,'notes')
  }
}
function renderLookup(form,limit=12) {
  if(!lookupRow(0) || !form?.querySelector('#lookup[open]')) return
  if(limit===12) $('#lookupRows').scrollTop=0
  ctx.limit=limit
  $('#lookupRows').innerHTML=results(details(form),get(form,'lookupQuery'),checked(form,'lookupAll'),limit)
}
function prefill(form,key) {
  const x=lookupRow(key)
  if(!x || !form.querySelector('#lookup[open]') || ctx.shared || ctx.source) return
  if(get(form,'colour') && !confirm('Replace the draft product, colour and swatches? Check notes and fit before saving.')) return
  for(const name of ['brand','material','variant','colour','finish']) put(form,name,x[name])
  const [hex,...extra]=x.palette
  for(const name of ['hex','picker','printerHex']) put(form,name,hex)
  $('#bands').innerHTML=forms.bandFields(extra)
  ctx.hexEdited=false
  ctx.finishEdited=false
  if(form.id==='addReel' && !ctx.aceEdited) ctx.aceEdited='unknown'
  dirty=true
  $('#lookup').open=false
  refreshPreview(form,'product')
  const note=$('#lookupNote')
  note.hidden=false
  note.textContent='SpoolmanDB · Check appearance, printer hex and fit. Source ID: '+x.ids.join(', ')
  $('#lookup summary').focus({preventScroll:true})
  $('#lookup').scrollIntoView({block:'nearest'})
}
function refreshPreview(form,name) {
  if(!['addReel','editProfile'].includes(form.id) || !field(form,'brand')) return
  const p=details(form)
  const exact=exactProfile(state,p)
  const preview=exact || p
  if(validHex(p.hex)) $('#live-reel').innerHTML=reel(p)
  const identityChanged=['brand','material','variant','colour','finish','product','band','swatch','picker','hex'].includes(name)
  if(identityChanged && $('#lookupNote')) $('#lookupNote').hidden=true
  if(identityChanged && form.id==='addReel') put(form,'ace',exact?.ace || ctx.aceEdited || restrictions(p,installed(state)).ace)
  if(['brand','material','variant','product'].includes(name)) {
    renderLookup(form)
    if($('#lookup') && lookupRow(0)) forms.updateChoices(state,p)
    $('#variants').innerHTML=forms.variants(p)
    $('#published').innerHTML=forms.published(p)
  }
  $('#band-editor').hidden=!['multi','rainbow'].includes(p.finish)
  $('#representative').hidden=['solid','silk'].includes(p.finish)
  field(form,'printerHex').disabled=$('#representative').hidden
  field(form,'printerHex').required=!field(form,'printerHex').disabled
  if($('#matches')) {
    field(form,'ace').disabled=!!exact
    field(form,'notes').disabled=!!exact
    if(exact) put(form,'ace',exact.ace)
  }
  if($('#matches')) $('#matches').innerHTML=exact?`<div class="matched"><strong>Matching profile · reused on save</strong>
     <small>${view.e(view.label(exact))}. Shared notes and fit stay unchanged.</small>
     ${view.button('repeat',exact.id,'Use this profile','secondary compact')}</div>`:
    ctx.source?'':forms.profileOptions(state,'',p,2)
  if(identityChanged || name==='init') $('#live-guide').innerHTML=p.material?
    forms.guideBlock(state,preview,true,ctx.source?.id):''
}
function setColour(form,hex) {
  const old=asHex(get(form,'hex'))
  if(!ctx.hexEdited || old===asHex(get(form,'printerHex'))) put(form,'printerHex',hex)
  put(form,'hex',hex)
  put(form,'picker',hex)
}
function pickProduct(form,product) {
  put(form,'brand',product.brand)
  put(form,'material',product.material)
  put(form,'variant',product.variant)
  if(!ctx.finishEdited) put(form,'finish',/silk/i.test(product.variant)?'silk':/transparent/i.test(product.variant)?'transparent':'solid')
  if(product.pigment) {
    put(form,'colour',product.pigment)
    setColour(form,product.pigment==='White'?'#FFFFFF':'#151515')
  }
  ctx.aceEdited=false
  refreshPreview(form,'product')
  dirty=true
}
function addPanel(loc='storage',p=null,seed=null) {
  show(forms.addForm(state,loc,p,seed),{profile:p,loc})
  if(current()?.id==='addReel' && !p && ctx.loc===loc) refreshPreview(current(),'init')
}
function checkCode(value,id='') {
  const code=value.trim().toUpperCase()
  if(!validCode(code)) throw new Error('Use 1–3 letters or numbers for the reel ID.')
  if(state.reels.some(r=>r.code===code && r.id!==id)) throw new Error(`${code} is already in use, including archived reels. Choose another ID.`)
  return code
}
function verifyFit(r,p,loc) {
  if(!unitOf(loc)) return true
  const fit=fits(r,p)
  const caution=restrictions(p,installed(state))
  if(fit==='external') throw new Error('This reel is external only. Choose storage or the external holder.')
  if(fit==='unknown' || caution.ace==='external') {
    const message=caution.ace==='external'?caution.warnings.join(' '):'ACE fit is untested. Check material and physical reel dimensions.'
    return window.confirm(`${message}\n\nRecord ${r.code} in ${displayLocation(loc)} anyway?`)
  }
  return true
}
function editAction(form,r) {
  return {type:'reel',id:r.id,code:checkCode(get(form,'code'),r.id),left:num(form,'left'),life:get(form,'life'),
    override:get(form,'override')||null,note:get(form,'note')}
}

async function move(r,location,dragMove=false) {
  const old=location==='storage'?null:at(state,location)
  if(!verifyFit(r,profile(state,r),location)) return
  if(old && r.location!=='storage' && locations(state).includes(r.location) && (!dragMove || parked(state,r.location) || live(state,r.location))) {
    const exchange=()=>verifyFit(old,profile(state,old),r.location)
    show(forms.panel('exchange','Swap reels',
      `<p>${r.code} will move to ${displayLocation(location)}. Where should ${old.code} go?</p>
      ${view.button('exchange','yes',`Exchange · ${displayLocation(r.location)}`,'secondary wide')}
      ${view.button('exchange','no','Return '+old.code+' to storage','secondary wide')}`),
      {r,location,old,exchange})
    return
  }
  if(old && (dragMove || current()?.id!=='load' || parked(state,location)) && !confirm(`Return ${old.code} to storage and ${parked(state,location)?'park':'load'} ${r.code}?`)) return
  if(!discard()) return
  return save({type:'move',id:r.id,location,ack:true,displace:old?.id},`${r.code} · ${displayLocation(location)}`)
}
async function submitAdd(form) {
  const p=ctx.profile || details(form)
  const existing=ctx.profile || exactProfile(state,p)
  if(!validHex(p.hex) || !validHex(p.printerHex)) throw new Error('Check both hex values.')
  const a={type:'add',code:checkCode(get(form,'code')),left:num(form,'left'),life:get(form,'life'),
    note:get(form,'note'),override:get(form,'override')||null,location:get(form,'location'),ack:true}
  if(!a.left) throw new Error('Add the reel with at least 1% remaining.')
  if(!existing && ctx.source) a.fromProfile=ctx.source.id
  if(existing) a.profileId=existing.id
  else a.details=p
  if(!verifyFit(a,existing||p,a.location)) return
  const occupant=a.location!=='storage' && at(state,a.location)
  if(occupant) {
    if(!confirm('Move '+occupant.code+' to storage and '+(parked(state,a.location)?'park ':'load ')+a.code+'?')) return
    a.displace=occupant.id
  }
  return save(a,`${a.code} added · ${displayLocation(a.location)}`)
}
function values(form) {
  return Object.fromEntries(['nozzle','bed','first','firstBed'].map(k=>[k,num(form,k)]))
}
async function submitDetail(form,kind) {
  const r=ctx.r
  const p=profile(state,r)
  const n=installed(state)
  const g=guidance(state,p)
  const edit=editAction(form,r)
  const accept=kind==='accept'
  let message='Reel saved'
  const actions=[]
  if(kind==='archive' || edit.left===0) {
    if(!confirm('Mark '+r.code+' empty, unload and archive it? The ID stays reserved.')) return
    actions.push({...edit,left:r.left,life:r.life},{type:'archive',id:r.id,confirm:true})
    message=r.code+' archived'
  } else actions.push(edit)
  if(get(form,'notes')!==p.notes) actions.push({type:'notes',id:p.id,notes:get(form,'notes')})
  if(n && (g.status!=='accepted' || ctx.editing)) {
    const data=values(form)
    const plate=get(form,'plate').trim()
    const changed=Object.keys(data).some(k=>data[k]!==g.values[k]) || g.plate!==plate
    if(!accept && ctx.editing && changed) throw new Error('Use Edit & accept settings to confirm the tested temperatures.')
    if(accept || changed) {
      if(data.nozzle===null) throw new Error('Enter a nozzle temperature before saving a test.')
      if((g.blocked || !within(data,productFor(p))) && !confirm('These values or this nozzle differ from the reference guidance. Save your own values?')) return
      actions.push({type:'settings',id:p.id,assembly:n.id,kind:accept?'accepted':'trial',values:data,plate,edit:!!ctx.editing})
      message=accept?'Settings accepted · '+n.diameter+' mm':'Untested trial saved'
    }
  }
  return save(actions,message)
}
async function submitProfile(form) {
  const p=details(form)
  if(!validHex(p.hex) || !validHex(p.printerHex)) throw new Error('Check the hex values.')
  const r=ctx.r
  if(ctx.shared) return save({type:'profile',id:r.profile,details:p,shared:checked(form,'shared')},'Shared profile saved')
  const match=exactProfile(state,p)
  if(match?.id===r.profile) throw new Error('Choose a different product, colour or appearance. Use Edit shared profile to change notes or fit.')
  if(match && !confirm('Use the existing matching profile? Its notes and settings will stay unchanged.')) return
  return save({type:'reel',id:r.id,code:r.code,left:r.left,life:r.life,note:r.note,override:r.override,details:p},'Reel profile changed')
}
async function submitNozzle(form) {
  const n=ctx.n
  const place=get(form,'place')
  const diameter=num(form,'diameter')
  if(!(diameter>0)) throw new Error('Enter a positive diameter in mm.')
  const ops=[{type:'nozzle',id:n?.id,diameter,tip:get(form,'tip'),name:get(form,'name').trim(),
    note:get(form,'note'),home:get(form,'home')||null,place}]
  if(n && place!==n.place) ops.push({type:'relocate',id:n.id,place})
  return save(ops,'Assembly saved')
}
async function preview(form) {
  const file=field(form,'file').files[0]
  if(!file || file.size>8*1024*1024) throw new Error('Choose an export file up to 8 MiB.')
  let backup
  try { backup=JSON.parse(await file.text()) } catch { throw new Error('Invalid JSON. Choose a complete export file.') }
  const result=await request('preview',{revision,backup})
  if(current()===form) show(forms.previewForm(result),{ticket:result.ticket},true)
}
async function submitForm(form,kind) {
  const aces=num(form,'aces')
  switch(form.id) {
    case 'setup': return save({type:'setup',aces,mode:aces?'ace':'external',kit:checked(form,'kit'),
      installed:num(form,'installed')},'Printer setup saved')
    case 'configure': return save({type:'configure',aces,mode:aces?'ace':'external',
      removed:get(form,'removed')},'Printer saved')
    case 'addReel': return submitAdd(form)
    case 'editProfile': return submitProfile(form)
    case 'detail': return submitDetail(form,kind)
    case 'filters':
      Object.assign(filters,Object.fromEntries(new FormData(form)))
      close(true)
      render()
      return
    case 'restoreReel': return save({type:'restoreReel',id:ctx.r.id,left:num(form,'left')},ctx.r.code+' restored to storage')
    case 'install': return save({type:'install',id:ctx.n.id,returnTo:get(form,'returnTo')},ctx.n.diameter+' mm installed')
    case 'nozzle': return submitNozzle(form)
    case 'position': return save({type:'box',id:ctx.b?.id,label:get(form,'label')},'Box position saved')
    case 'importForm': return preview(form)
    case 'restore':
      if(checked(form,'confirm')) return save(null,'Backup restored',ctx.ticket)
      break
  }
}
function handleInput(el) {
  if(el.id==='find') {
    filters.q=el.value
    $('#results').innerHTML=view.results(state,filters,layout)
    return
  }
  const form=el.form
  if(!form || saving) return
  const name=el.name
  if(form.id==='labels') return updateLabels(form,el.name==='all')
  if(form.id==='setup') editingSetup=true
  if(form.id==='setup') {
    $('#setup-kit').hidden=!checked(form,'kit')
    return
  }
  if(form.id==='configure') {
    if(name==='aces') renderRemoved(form)
    const aces=num(form,'aces')
    printerDraft=aces===state.aces?null:{aces,removed:get(form,'removed'),affected:affectedIds(aces)}
    return
  }
  if(name==='lookupAll'||name==='lookupQuery') return renderLookup(form)
  if(name==='query') {
    if(form.id==='load') $('#load-list').innerHTML=forms.loadRows(state,ctx.loc,el.value)
    if(form.id==='profiles') $('#profile-list').innerHTML=forms.profileOptions(state,el.value)
    if(form.id==='catalogue') $('#catalogue-list').innerHTML=forms.catalogueRows(el.value)
    return
  }
  if(['addReel','editProfile','detail','nozzle','position'].includes(form.id)) dirty=true
  if(name==='left') {
    $('#left-output').textContent=el.value+'%'
    if(+el.value<100 && field(form,'life')) put(form,'life','open')
  }
  if(name==='code' && /^[a-z0-9]+$/i.test(el.value)) el.value=el.value.toUpperCase()
  if(name==='place' && byId(state.box,el.value)) put(form,'home',el.value)
  if(!['addReel','editProfile'].includes(form.id) || !field(form,'brand')) return
  if(name==='ace') ctx.aceEdited=el.value
  if(name==='printerHex') ctx.hexEdited=true
  if(name==='picker') setColour(form,asHex(el.value))
  if(name==='hex' && validHex(asHex(el.value))) {
    put(form,'picker',asHex(el.value))
    if(!ctx.hexEdited) put(form,'printerHex',asHex(el.value))
  }
  if(name==='finish') {
    ctx.finishEdited=true
    if(['multi','rainbow'].includes(el.value) && !bands(form).length) {
      $('#bands').innerHTML=forms.bandFields(el.value==='multi'?['#548DDE']:['#FF663D','#EA4E95','#855DF1','#2AB8E2','#56C974'])
    }
  }
  refreshPreview(form,name)
}

async function copyHex(btn,key) {
  try { await navigator.clipboard.writeText(key) }
  catch {
    const el=document.createElement('textarea')
    el.value=key
    drawer.append(el)
    el.select()
    const ok=document.execCommand('copy')
    el.remove()
    if(!ok) throw new Error('Copy unavailable. Select the hex value manually.')
  }
  btn.textContent='Copied '+key
  setTimeout(()=>{btn.innerHTML=key+' '+icon('copy',15)},1800)
}
// A single non-modal reference next to its trigger in keyboard order.
let drying=null
function closeDrying(restore=false) {
  if(!drying) return
  const {trigger,pop}=drying
  drying=null
  pop.remove()
  trigger.setAttribute('aria-expanded','false')
  if(restore) trigger.focus({preventScroll:true})
}
function positionDrying() {
  if(!drying) return
  const {trigger,pop}=drying
  const r=trigger.getBoundingClientRect()
  const height=document.documentElement.clientHeight
  if(r.bottom<0 || r.top>height) return closeDrying()
  const nav=$('nav')
  const edge=nav && getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:height
  const below=edge-r.bottom-16, above=r.top-16
  const up=above>below && below<Math.min(360,height*.46)
  pop.style.maxHeight=Math.min(360,height*.46,up?above:below)+'px'
  pop.style.top=up?'auto':r.bottom+6+'px'
  pop.style.bottom=up?height-r.top+6+'px':'auto'
  pop.style.left=Math.max(10,Math.min(r.right,document.documentElement.clientWidth-10)-pop.offsetWidth)+'px'
}
function toggleDrying(trigger) {
  const same=drying?.trigger===trigger
  closeDrying()
  if(same) return
  const unit=Number(trigger.dataset.key)
  const pop=document.createElement('section')
  pop.id='drying'
  pop.setAttribute('role','dialog')
  pop.setAttribute('aria-labelledby','dry-title')
  pop.innerHTML=forms.dryingPanel(state,unit)
  trigger.closest('.section-heading').after(pop)
  trigger.setAttribute('aria-expanded','true')
  drying={trigger,pop}
  pop.querySelector('button').onclick=()=>closeDrying(true)
  pop.oninput=event=>{
    if(event.target.name==='dryRating') {
      $('#dry-summary').innerHTML=forms.dryingSummary(state,unit,event.target.value)
      pop.scrollTop=0
    }
  }
  positionDrying()
  pop.querySelector('button').focus({preventScroll:true})
}
function dismissOutside(event) {
  if(drying && !drying.trigger.contains(event.target) && !drying.pop.contains(event.target)) closeDrying()
}
document.addEventListener('pointerdown',dismissOutside,true)
document.addEventListener('focusin',dismissOutside)
document.addEventListener('keydown',event=>{
  if(event.target.name==='lookupQuery' && event.key==='Enter') event.preventDefault()
  if(drying && event.key==='Escape') closeDrying(true)
})
window.addEventListener('resize',positionDrying)
window.addEventListener('scroll',positionDrying,{passive:true})

async function handleButton(btn) {
  const {act,key}=btn.dataset
  const form=current()
  const r=state && reelBy(key)
  const n=state && partBy(key)
  const b=state && byId(state.box,key)
  switch(act) {
    case 'prefill': return prefill(form,key)
    case 'moreColours': return renderLookup(form,ctx.limit+24)
    case 'cancelConfigure':
      printerDraft=null
      render()
      return field($('#configure'),'aces').focus()
    case 'refresh':
      if(close()) { editingSetup=false; return sync(true) }
      return
    case 'close': close(); return
    case 'drying': return toggleDrying(btn)
    case 'jump': $('#nozzles').focus(); $('#nozzles').scrollIntoView({block:'start'}); return
    case 'add': return addPanel(key || 'storage')
    case 'detail': return show(forms.detailForm(state,r),{r})
    case 'copy': return copyHex(btn,key)
    case 'recolour': {
      const source=profileBy(key)
      const seed={...forms.blankProfile(),brand:source.brand,material:source.material,variant:source.variant,
        finish:source.finish,bands:[...source.bands],notes:source.notes,ace:source.ace}
      show(forms.addForm(state,'storage',null,seed,source),{source,loc:'storage'})
      if(ctx.source===source) refreshPreview(current(),'init')
      return
    }
    case 'repeat': return addPanel(ctx.loc||'storage',profileBy(key))
    case 'profiles': return show(forms.profilesPanel(state),{loc:(form && get(form,'location')) || 'storage'})
    case 'catalogue': return show(forms.catalogueForm())
    case 'seed': {
      const p=products[+key]
      addPanel('storage',null,{...forms.blankProfile(),brand:p.brand,material:p.material,variant:p.variant,ace:p.ace})
      return pickProduct(current(),p)
    }
    case 'product': return pickProduct(form,products[+key])
    case 'swatch':
      put(form,'colour',btn.dataset.colour)
      setColour(form,key)
      if(['clear','transparent'].includes(btn.dataset.colour.toLowerCase())) put(form,'finish','transparent')
      dirty=true
      return refreshPreview(form,'swatch')
    case 'addBand':
    case 'removeBand': {
      const palette=bands(form)
      if(act==='addBand' && palette.length<7) palette.push('#EF6853')
      if(act==='removeBand') palette.splice(+key,1)
      $('#bands').innerHTML=forms.bandFields(palette)
      dirty=true
      return refreshPreview(form,'band')
    }
    case 'profile':
    case 'split':
      return show(forms.profileForm(state,r,act==='profile'),{r,shared:act==='profile',aceEdited:true,hexEdited:true,finishEdited:true})
    case 'accept':
      if(form.reportValidity()) return submitDetail(form,'accept')
      return
    case 'editTemps':
      ctx.editing=true
      $('#temp-edit').hidden=false
      $('#temp-edit fieldset').disabled=false
      btn.hidden=true
      field(form,'nozzle').focus()
      return
    case 'move': return show(forms.moveForm(state,r),{r})
    case 'unload': return move(r,'storage')
    case 'destination': return move(ctx.r,key)
    case 'load':
      if(!locations(state).includes(key)) {
        const old=at(state,key)
        return show(forms.panel('inactive','Inactive unit',`<p>Enable this unit in Settings to load another reel, or return ${old.code} to storage.</p>`,
          view.button('unload',old.id,'Unload '+old.code,'primary')))
      }
      if(!state.reels.some(x=>x.life!=='empty')) return addPanel(key)
      return show(forms.loadForm(state,key),{loc:key})
    case 'choose': return move(r,ctx.loc)
    case 'exchange': {
      const swap=key==='yes'
      if(swap && !ctx.exchange()) return
      return save({type:'move',id:ctx.r.id,location:ctx.location,ack:true,displace:ctx.old.id,exchange:swap},
        swap?'Reels exchanged':'Reel moved')
    }
    case 'archive':
      if(dirty) return submitDetail(form,'archive')
      if(confirm(`Mark ${r.code} empty and archive it? Its profile and ID are kept.`)) return save({type:'archive',id:key,confirm:true},r.code+' archived')
      return
    case 'restoreReel': return show(forms.restoreReelForm(r),{r})
    case 'labels': return show(forms.labelsPanel(state,view.filterReels(state,filters)))
    case 'printLabels': return window.print()
    case 'filters': return show(forms.filtersForm(state,filters))
    case 'stock': {
      if(activePage()!=='collection') {
        filters=view.defaultFilters()
        filters.state=key
        location.hash='collection'
      } else {
        filters.state=key
        render()
      }
      return
    }
    case 'sort':
      close(true)
      filters=view.defaultFilters()
      render()
      return
    case 'layout':
      layout=key
      render()
      return
    case 'hardware': return show(forms.hardwareForm(state))
    case 'nozzle': return show(forms.nozzleForm(state,n),{n})
    case 'newNozzle': return show(forms.nozzleForm(state,null,key || 'storage'))
    case 'position': return show(forms.positionForm(state,b),{b})
    case 'box': return show(forms.positionForm(state,null))
    case 'removeSlot':
      if(!discard()) return
      if(confirm('Remove position '+b.label+'? Any assembly there moves to storage. Any link to this home is cleared.')) {
        return save({type:'removeSlot',id:key,moveToStorage:true},'Position removed · inventory kept')
      }
      return
    case 'install': return show(forms.installForm(state,n),{n})
    case 'toBox': if(!discard()) return
      return save({type:'relocate',id:key,place:ctx.b.id,setHome:true},'Assembly stored')
    case 'archiveNozzle':
      if(!discard()) return
      if(confirm('Archive this assembly? It will leave its current position and its history will be kept.')) return save({type:'relocate',id:key,place:'archive',confirm:true},'Assembly archived')
      return
    case 'restoreNozzle': return save({type:'relocate',id:key,place:'storage'},'Assembly restored to storage')
    case 'import': return show(forms.importForm())
  }
}

document.addEventListener('click',event=>{
  if(event.target.closest('a.skip')) {
    event.preventDefault()
    page.focus({preventScroll:true})
    page.scrollIntoView({block:'start'})
    return
  }
  const btn=event.target.closest('button[data-act]')
  if(btn && !saving) handleButton(btn).catch(fail)
})
document.addEventListener('submit',event=>{
  event.preventDefault()
  if(!saving) submitForm(event.target,event.submitter?.value || 'save').catch(fail)
})
document.addEventListener('input',event=>handleInput(event.target))
drawer.addEventListener('cancel',event=>{ event.preventDefault(); close() })
drawer.addEventListener('click',event=>{
  if(event.target!==drawer) return
  const rect=drawer.getBoundingClientRect()
  if(event.clientX<rect.left || event.clientY<rect.top) close()
})
window.addEventListener('hashchange',()=>{
  if(drawer.open && !close()) return
  if(state) { render(); window.scrollTo(0,0); page.focus({preventScroll:true}) }
})
window.spoolHasChanges=()=>Boolean(dirty || saving || editingSetup || printerDraft)
window.addEventListener('beforeunload',event=>{
  if(window.spoolHasChanges()) { event.preventDefault(); event.returnValue=true }
})
document.addEventListener('visibilitychange',()=>sync())
window.addEventListener('focus',()=>sync())
window.addEventListener('online',()=>sync())
setInterval(()=>sync(),15000)
sync(true)

// Dragging is only another route to move(). Never mutate a reel in the browser.
function blocked(r,loc) {
  if(loc===r.location) return 'Already here'
  if(loc==='storage') return ''
  if(!parked(state,loc) && !live(state,loc)) return 'Inactive holder'
  return unitOf(loc) && fits(r,profile(state,r))==='external' ? 'External only' : ''
}
function reveal(d) {
  const {r,source}=d
  source.setPointerCapture(d.id)
  source.classList.add('moving')
  document.body.classList.add('dragging')
  const dock=d.dock=document.createElement('div')
  dock.className='destinations '+(activePage()==='printer' && innerWidth>=1100?'side':d.y>innerHeight/2?'above':'below')
  const holder=at(state,'external')
  const row=(text,places)=>'<div><b>'+text+'</b>'+places.map((loc,i)=>{
    const occupant=at(state,loc)
    return '<span data-drop="'+loc+'">'+(places.length>1?i+1+' · ':'')+(occupant?.code || 'Free')+'</span>'
  }).join('')+'</div>'
  const places=locations(state)
  dock.innerHTML='<strong>Move '+r.code+' · Drop on a slot</strong>'+
    Array.from({length:state.aces},(_,i)=>row('ACE '+(i+1),places.filter(l=>unitOf(l)===i+1))).join('')+
    '<span class="tray-holder" data-drop="external">External holder · '+(state.aces?'Storage':'Feed')+
    '<small>'+(holder?'Swap '+holder.code:'Drop here')+'</small></span>'+
    (r.location==='storage'?'':'<span data-drop="storage">Unload to storage</span>')
  document.body.append(dock)
  // Keep the visible holder clear when dragging from the bottom half of the screen.
  const direct=page.querySelector('[data-drop="external"]')?.getBoundingClientRect()
  if(direct && direct.bottom>0 && direct.top<innerHeight && !dock.classList.contains('side')) {
    dock.className='destinations '+(direct.top+direct.height/2<innerHeight/2?'below':'above')
  }
  d.targets=Array.from(document.querySelectorAll('[data-drop]'))
  for(const el of d.targets) {
    const loc=el.dataset.drop
    const reason=blocked(r,loc)
    el.classList.add(reason?'denied':'allowed')
    if(reason && dock.contains(el) && loc!=='external') el.textContent=reason==='Already here'?'Here':reason==='External only'?'No ACE':'Off'
  }
  const ghost=d.ghost=document.createElement('div')
  ghost.className='drag-label'
  ghost.textContent=r.code
  ghost.style.borderColor=profile(state,r).hex
  document.body.append(ghost)
}
function aim(d,event) {
  const {clientX:x,clientY:y}=event
  d.ghost.style.left=Math.max(4,Math.min(x-24,innerWidth-70))+'px'
  d.ghost.style.top=(y<58?y+22:y-52)+'px'
  const target=document.elementFromPoint(x,y)?.closest('[data-drop]')
  d.ghost.hidden=!!target && d.dock.contains(target)
  if(d.target===target) return
  d.target?.classList.remove('aim')
  d.target=target
  target?.classList.add('aim')
  const loc=target?.dataset.drop
  const old=loc && loc!=='storage' && at(state,loc)
  const hint=!loc?'Drop on a slot':blocked(d.r,loc) ||
    (loc==='storage'?'Unload to storage':(parked(state,loc)?'Holder · Storage':displayLocation(loc))+(old?' · Review '+old.code:''))
  d.dock.firstChild.textContent=d.r.code+' → '+hint
}
function endDrag(event,drop=false) {
  const d=drag
  if(!d || (event?.pointerId!=null && event.pointerId!==d.id)) return
  drag=null
  if(!d.dock) return
  if(drop) aim(d,event)
  if(d.source.hasPointerCapture(d.id)) d.source.releasePointerCapture(d.id)
  // Cancel the compatibility click from this gesture, never a later tap or keyboard click.
  const stop=e=>{
    if(e.detail && e.pointerId===d.id) {e.stopImmediatePropagation();e.preventDefault()}
    clear()
  }
  function clear(){
    window.removeEventListener('click',stop,true)
    window.removeEventListener('pointerdown',clear,true)
  }
  window.addEventListener('click',stop,true)
  window.addEventListener('pointerdown',clear,true)
  d.source.classList.remove('moving')
  document.body.classList.remove('dragging')
  d.targets.forEach(el=>el.classList.remove('allowed','denied','aim'))
  d.dock.remove()
  d.ghost.remove()
  const loc=d.target?.dataset.drop
  if(!drop || !loc || d.rev!==revision || saving || drawer.open) return
  const reason=blocked(d.r,loc)
  if(reason) return notice(reason+' · Reel unchanged')
  move(d.r,loc,true).catch(fail)
}
page.addEventListener('pointerdown',event=>{
  if(drag || saving || drawer.open || !event.isPrimary || event.button!==0) return
  const source=event.target.closest('[data-drag]')
  if(!source || event.target.closest('.quick') || (event.pointerType!=='mouse' && !event.target.closest('.grip'))) return
  const r=reelBy(source.dataset.drag)
  if(!r || r.life==='empty') return
  drag={source,r,id:event.pointerId,x:event.clientX,y:event.clientY,rev:revision}
})
window.addEventListener('pointermove',event=>{
  const d=drag
  if(!d || event.pointerId!==d.id) return
  if(!d.source.isConnected || !(event.buttons&1)) return endDrag()
  if(!d.dock) {
    if(Math.hypot(event.clientX-d.x,event.clientY-d.y)<7) return
    reveal(d)
  }
  aim(d,event)
})
window.addEventListener('pointerup',event=>endDrag(event,true))
window.addEventListener('pointercancel',event=>endDrag(event))
window.addEventListener('lostpointercapture',event=>{
  if(event.target===drag?.source) endDrag(event)
})
window.addEventListener('blur',()=>endDrag())
window.addEventListener('keydown',event=>{ if(event.key==='Escape') endDrag() })

function updateLabels(form,all) {
  const boxes=form.querySelectorAll('[name=pick]')
  const master=form.elements.namedItem('all')
  if(all) for(const box of boxes) box.checked=master.checked
  const count=form.querySelectorAll('[name=pick]:checked').length
  master.checked=count===boxes.length
  master.indeterminate=count>0 && !master.checked
  const print=form.querySelector('[data-act=printLabels]')
  print.disabled=!count
  print.textContent='Print… ('+count+')'
}

// The native dialog is fixed to the viewport. Print its selected tags in normal flow.
window.addEventListener('beforeprint',()=>{
  const selected=drawer.querySelectorAll('#labels input:checked + .reel-label')
  if(!selected.length || $('#label-sheet')) return
  const sheet=document.createElement('div')
  sheet.id='label-sheet'
  for(const label of selected) sheet.append(label.cloneNode(true))
  document.body.append(sheet)
})
window.addEventListener('afterprint',()=>$('#label-sheet')?.remove())
