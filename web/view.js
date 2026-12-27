import {icon,reel,hotend} from './art.js'
import {norm,installed,accepted,fits,aceLabels,formatTip,tipContext,restrictions} from './guide.js'
import {parked,inStorage,unitOf,live,displayLocation,at,profile,summary,boxAt,life,LOW,kit} from './model.js'
import {products,brands,namesOnly,references,checked} from './catalogue.js'

const chars={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
export const e=s=>String(s??'').replace(/[&<>"']/g,c=>chars[c])
export const action=(name,key='')=>`data-act="${name}" data-key="${e(key)}"`
export const button=(name,key,label,cls='',access='',extra='')=>`<button type="button" class="${cls}" ${action(name,key)}
  ${access?`aria-label="${e(access)}" title="${e(access)}"`:''} ${extra}>${label}</button>`
export const opt=(value,label,current)=>`<option value="${e(value)}" ${String(current)===String(value)?'selected':''}>${e(label)}</option>`
export const options=(map,current)=>Object.entries(map).map(([v,t])=>opt(v,t,current)).join('')
export const link=(url,title)=>`<details class="citation"><summary>${e(title)}</summary><code>${e(url)}</code></details>`
export const tag=(text,cls='')=>`<span class="tag ${cls}">${text}</span>`
export const code=r=>`<b class="code">${e(r.code)}</b>`
export const line=p=>p.variant || p.material
export const label=p=>`${p.brand} ${line(p)} · ${p.colour}`
export const date=iso=>new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
export const empty=(title,hint,buttons='')=>`<div class="empty-state">${icon('reel',36)}<h3>${title}</h3><p>${hint}</p>${buttons}</div>`
export const warning=text=>`<div class="warning">${icon('warn',16)}<span>${e(text)}</span></div>`
export const sourceLinks=()=>`<div class="links">${link(references.ace,'ACE Pro guide')} ${link(references.manual,'S1 manual')} ${link(references.tpu,'TPU')} ${link(references.dryer,'Dryer limits')} ${link(references.plates,'Build plates')}</div>`
export const safetyHelp=()=>`<details class="help"><summary>Check reel fit &amp; material</summary>
  <p>Original ACE Pro · plastic reels preferred. Check 195–200 mm diameter, 60–68 mm width and a 3–6 mm rim. Paper rims can slip or shed. Check adapter fit.</p>
  <p>Keep flexible, absorbent PVA, brittle, reinforced and third-party silk filaments external. HIPS and TPU 95A are for drying only in the ACE. The ACE dryer tops out at 55°C, with up to 24 hours during printing.</p>
  ${sourceLinks()}</details>`

export function header(s,page) {
  return `<div class="wrap topbar">
    <a class="brand" href="#printer"><img src="/lockup.svg" alt="Spool Holder" width="294" height="58"></a>
    ${s.configured?`<nav aria-label="Main">
      ${[['printer','Printer'],['collection','Collection'],['settings','Settings']].map(([key,text])=>
        `<a href="#${key}" ${page===key?'aria-current="page"':''}>${icon(key,20)}${text}</a>`).join('')}
    </nav>${button('add','',icon('plus',20)+'Add reel','primary add')}`:tag('First setup')}
  </div>`
}

export function setup() {
  return `<div class="setup">
    <form id="setup" class="surface">
      <div class="eyebrow">Anycubic Kobra S1</div>
      <h1>Set up your printer</h1>
      <p>Choose your hardware. You can change it in Settings at any time.</p>
      <fieldset class="ace-picker"><legend>Connected ACE Pro units</legend>
      <div class="pick-row">${[0,1,2].map(n=>`<label>
        <input type="radio" name="aces" value="${n}" ${n===2?'checked':''}>
        <span>${n?icon('ace',30).repeat(n):icon('external',30)}</span>
        <strong>${['None','One ACE','Two ACEs'][n]}</strong>
        <small>${n?n*4+' slots':'External only'}</small>
      </label>`).join('')}</div></fieldset>
      <label class="tick"><input type="checkbox" name="kit" checked>Use the four-assembly nozzle box</label>
      <div id="setup-kit">
        <div class="kit-row">${hotend()}<label>Currently installed<select name="installed">
          ${kit.map(d=>opt(d,d+' mm',0.4)).join('')}${opt('','None')}</select></label></div>
        <p>0.2, 0.4, 0.6 and 0.8 mm. The installed assembly leaves its box position empty. Tip materials start as unknown.</p>
      </div>
      <div class="problem" role="alert" hidden></div>
      <button class="primary wide" type="submit">Open dashboard ${icon('next')}</button>
      ${button('import','','Restore from a backup','plain wide')}
    </form>
  </div>`
}

function meter(r) {
  const low=r.left<=LOW && r.life!=='empty'
  return `<span class="meter ${low?'low':''}"><span class="track"><i style="width:${r.left}%"></i></span>
    <span>${low?'Low · ':''}${r.left}%</span></span>`
}
function status(s,r,p) {
  const tested=accepted(p,installed(s))
  const fit=fits(r,p)
  const caution=restrictions(p,installed(s))
  const risk=fit==='unknown' || (fit!=='external' && caution.ace==='external')
  const fitText=parked(s,r.location)?'Stored':r.location==='external'?'External':fit==='external'?'External only':risk?'Check fit':'ACE'
  return `<span class="status"><span class="${tested?'good':''}">${icon(tested?'check':'heat',14)}${tested?'Accepted':'Untested'}</span>
    <span class="${risk || caution.blocked?'caution':''}">${icon(risk || caution.blocked?'warn':'ace',14)}${caution.blocked?'Check tip':fitText}</span></span>`
}
export function card(s,r,slot=0) {
  const p=profile(s,r)
  const archived=r.life==='empty'
  const desc=e(label(p))
  const where=parked(s,r.location)?'Holder · Stored':r.location==='storage'?life[r.life]==='Unopened'?'Unopened':'Storage':displayLocation(r.location)+(!live(s,r.location)?' · Inactive':'')
  return `<article class="spool ${slot?'bay':'stock'}" data-code="${r.code}" ${archived?'':`data-drag="${e(r.id)}" title="Drag to move · Click for details" ${slot?'data-drop="'+r.location+'"':''}`}>
    <button type="button" ${action('detail',r.id)} class="face" aria-label="Open ${r.code} · ${desc} · ${r.left}% · ${e(where)} · ${accepted(p,installed(s))?'Accepted':'Untested'} · ${e(aceLabels[fits(r,p)])}">
      <span class="rail">${slot?`<span class="slot">${slot}</span>`:''}${code(r)}
      ${slot?'':`<span class="where">${e(archived?'Archived':where)}</span>`}</span>
      <span class="art">${archived?'':'<span class="grip" aria-hidden="true" title="Drag to move">⠿</span>'}${reel(p)}</span>
      <span class="spec" title="${desc}"><strong>${e(line(p))}</strong>
      <span>${e(p.brand)} · ${e(p.colour)}</span></span>
      ${meter(r)}${status(s,r,p)}
    </button>
    ${archived?button('restoreReel',r.id,'Restore','quick','Restore '+r.code):slot?
      button('load',r.location,icon('swap',16)+'Swap','quick','Swap '+r.code):
      `<div class="card-actions">${button('move',r.id,icon(r.location==='storage'?'load':'swap',16)+(r.location==='storage'?'Load':'Move'),'quick','Move '+r.code)}
        ${button('repeat',p.id,icon('plus',16)+'Another','quick','Add another like '+r.code)}</div>`}
  </article>`
}

function aceGroup(s,i) {
  const slots=[1,2,3,4].map(j=>'ace'+i+'-'+j)
  const count=slots.filter(loc=>at(s,loc)).length
  const active=live(s,slots[0])
  if(i>s.aces && !count) return ''
  return `<section class="unit ${active?'':'inactive'}" aria-label="ACE Pro ${i}">
    <div class="section-heading">
      <h2>${icon('ace',22)} ACE Pro ${i}</h2>
      <span>${active?tag('Active','on'):tag('Inactive')}<small>${count} / 4 loaded</small>
        ${button('drying',i,icon('heat',20),'dry-action','Recommended drying settings for ACE Pro '+i,'aria-haspopup="dialog" aria-expanded="false"')}</span>
    </div>
    <div class="bays">${slots.map((loc,index)=>{
      const r=at(s,loc)
      if(r) return card(s,r,index+1)
      const available=i<=s.aces
      return `<button type="button" class="vacant" data-drop="${loc}" ${action('load',loc)} aria-label="Load ${displayLocation(loc)}" ${available?'':'disabled'}>
        <span class="slot">${index+1}</span><span class="cross">${icon('plus',24)}</span>
        <strong>${available?'Load reel':'Empty'}</strong><small>${active?'Empty slot':'Inactive'}</small></button>`
    }).join('')}</div></section>`
}

function external(s) {
  const r=at(s,'external')
  const p=r && profile(s,r)
  const active=live(s,'external')
  return `<section data-drop="external" class="external surface">
    <div class="section-heading"><h2>${icon('external',22)}External holder</h2>${tag(active?'External feed':'Storage · Not feeding',active?'on':'')}</div>
    <div class="external-body">${r?`<button type="button" class="row simple" data-drag="${e(r.id)}" ${action('detail',r.id)}>
      <span class="grip" aria-hidden="true" title="Drag to move">⠿</span>${reel(p)}<span>${code(r)} ${e(line(p))}<small>${e(p.brand)} · ${e(p.colour)}</small>
      ${meter(r)}${status(s,r,p)}</span></button>`:
      `<p>${active?'Ready for a single reel.':'Space for one reel · Storage only'}</p>`}
    ${button('load','external',icon(r?'swap':'plus')+(r?'Swap':active?'Load':'Park reel'),'secondary',active?'Load external holder':r?'Change parked reel':'Park a reel on the external holder')}</div>
  </section>`
}

export function hardware(s) {
  const n=installed(s)
  const count=s.nozzles.filter(x=>x.place==='storage').length
  return `<aside id="nozzles" tabindex="-1" aria-label="Nozzles">
    <div class="section-heading"><h2>${icon('nozzle',22)}Nozzles</h2>
      ${button('hardware','','Manage '+icon('next',15),'plain compact')}</div>
    <div class="surface hardware">
      <button type="button" class="installed" ${action(n?'nozzle':'hardware',n?.id)}>
        <span><span class="eyebrow">${n?'Installed':'Printer empty'}</span>
        <strong>${n?e(n.diameter)+' <small>mm</small>':'No nozzle'}</strong>
        <span>${n?e(formatTip(n.tip)):'Choose an assembly'}</span>
        ${n?.name?`<small>${e(n.name)}</small>`:''}</span>${hotend(n?.tip,!n)}
      </button>
      <div class="box-head"><h3>Spare box</h3>
        <small>${s.box.filter(b=>boxAt(s,b.id)).length} / ${s.box.length} stored</small>
      </div>
      <div class="foam">${s.box.map(b=>{
        const part=boxAt(s,b.id)
        const home=!part && n?.home===b.id
        return `<button type="button" ${action(part?'install':'position',part?.id || b.id)} class="pocket ${part?'':'hollow'}"
          aria-label="${e(part?'Install '+part.diameter+' mm '+part.name+' from '+b.label:'Empty position '+b.label)}">
          <b>${e(b.label)}</b>${hotend(part?.tip,!part)}
          <span>${part?'Install':home?'In use':'Empty'} ${part?icon('next',14):''}</span>
          ${part && (part.name || String(part.diameter)!==b.label)?
            `<small>${e(part.diameter)} mm ${e(part.name)}</small>`:''}
        </button>`
      }).join('') || button('box','',icon('plus')+'Add a position','plain wide')}</div>
      <div class="box-foot"><small>${count?count+' unassigned':'Labels in mm'}</small>
        ${button('newNozzle','',icon('plus',15)+'Assembly','plain compact')}</div>
    </div>
  </aside>`
}

function stockLinks(s) {
  const c=summary(s)
  return `<section class="stock-counts"><div class="section-heading"><h2>Stock</h2>
    <a href="#collection" class="soft-link">Collection ${icon('next',15)}</a></div>
    <div class="counts">${[['all','Reels',c.total],['storage','Stored',c.storage],['low','Low',c.low]].map(([k,t,n])=>
      button('stock',k,`<strong>${n}</strong><span>${t}</span>`,k==='low'&&n?'low':'')).join('')}</div>
  </section>`
}
export function dashboard(s) {
  const c=summary(s)
  const ace=s.aces>0
  return `<div class="page-head">
    <div><div class="eyebrow">Anycubic</div><h1>Kobra S1</h1>
      <p>${c.active} in active slots · ${c.storage} in storage${c.loaded>c.active?' · '+(c.loaded-c.active)+' inactive':''}</p></div>
    <a class="secondary" href="#settings">${ace?icon('ace',19)+'ACE Pro · '+s.aces+' connected':icon('external',19)+'External feed'} ${icon('next',15)}</a>
  </div>
  ${button('jump','',icon('nozzle')+'<span>'+e(tipContext(installed(s)))+'</span>'+icon('next'),'jump')}
  ${!s.reels.length?`<div class="first"><span>${icon('reel',22)} No reels yet. Start with the label on your spool.</span>
    ${button('add','',icon('plus')+'Add first reel','secondary')}</div>`:''}
  <div class="dashboard">
    <div class="units">${ace?'':external(s)}
      ${!ace && (s.aces||c.loaded>c.active)?'<p class="subtle">ACE units are inactive. Recorded reels stay in their slots.</p>':''}
      ${aceGroup(s,1)}${aceGroup(s,2)}${ace?external(s):''}
    </div>
    <div class="sidebar">${hardware(s)}${stockLinks(s)}</div>
  </div>`
}

export const defaultFilters=()=>({q:'',brand:'',material:'',colour:'',amount:'',compat:'',location:'',state:'all'})
export function filterReels(s,f) {
  const match=(v,wanted)=>!wanted || norm(v)===norm(wanted)
  const words=norm(f.q).split(/\s+/)
  return s.reels.filter(r=>{
    const p=profile(s,r)
    if((f.state==='archive')!==(r.life==='empty')) return false
    if(f.state==='low' && r.left>LOW || f.state==='loaded' && inStorage(s,r.location) ||
      f.state==='storage' && !inStorage(s,r.location)) return false
    if(f.amount==='low' && r.left>LOW || f.amount==='half' && r.left>50 ||
      f.amount==='more' && r.left<=50 || f.amount==='new' && r.life!=='new') return false
    if(!match(p.brand,f.brand) || !match(p.material,f.material) || !match(p.colour,f.colour) || !match(fits(r,p),f.compat)) return false
    if(f.location==='inactive' ? (live(s,r.location) || inStorage(s,r.location)) : f.location && !r.location.startsWith(f.location)) return false
    const hay=norm([r.code,p.brand,p.material,p.variant,p.colour,p.hex,p.printerHex,p.finish,displayLocation(r.location),r.note,p.notes].join(' '))
    return words.every(word=>hay.includes(word))
  }).reverse()
}
export function results(s,f,layout) {
  const rows=filterReels(s,f)
  const cards=rows.map(r=>card(s,r)).join('')
  return `<div class="results-meta"><small role="status">${rows.length} ${rows.length===1?'reel':'reels'}${f.state==='archive'?' archived':''}</small>
    ${rows.length && f.state!=='archive'?button('labels','','Labels','plain compact','Preview reel labels'):''}
    ${button('sort','','Clear filters','plain compact','',''+(JSON.stringify(f)===JSON.stringify(defaultFilters())?'hidden':''))}</div>
    <div class="stock-grid ${layout}">${cards}</div>
    ${!cards?(s.reels.length?empty('No matching reels','Try another filter or search by the ID on the reel.',button('sort','','Show all reels','secondary')):
      empty('Your first reel starts here','Pick a product and colour, then mark its short ID on the physical reel.',button('add','',icon('plus')+'Add first reel','primary'))):''}`
}
function collectionHolder(s) {
  const r=at(s,'external')
  const p=r && profile(s,r)
  const park=parked(s,'external')
  return `<button class="single-holder" data-drop="external" ${action('load','external')}>
    ${r?reel(p):icon('external',28)}
    <span><strong>External holder</strong><small>${park?'Storage only · Not feeding':'External feed'}</small></span>
    <span class="holder-target">${r?code(r)+' Swap':'Drop reel here'}</span>
  </button>`
}

export function collection(s,f,layout) {
  const c=summary(s)
  const count=Object.entries(f).filter(([k,v])=>v && !['state','q'].includes(k)).length
  return `<div class="page-head"><div><div class="eyebrow">Filament</div><h1>Collection</h1></div>
    ${button('profiles','',icon('box')+'Profiles · '+c.profiles,'secondary')}</div>
    <div class="tabs" role="group" aria-label="Stock">
    ${[['all','All',c.total],['loaded','Loaded',c.loaded],['storage','Storage',c.storage],['low','Low',c.low],['archive','Archive',c.archive]]
      .map(([key,text,n])=>button('stock',key,`${text} <b>${n}</b>`,'','',`aria-pressed="${f.state===key}"`)).join('')}</div>
    <div class="tools">
      <label class="search">${icon('search',19)}<input type="search" id="find" value="${e(f.q)}" placeholder="Find an ID, brand, colour or material" aria-label="Search collection"></label>
      ${button('filters','',icon('filter')+'Filters'+(count?' · '+count:''),'secondary')}
      <div class="mode small">${['grid','list'].map(k=>button('layout',k,icon(k),'',k==='grid'?'Grid view':'List view',`aria-pressed="${layout===k}"`)).join('')}</div>
    </div>
    ${s.reels.length?collectionHolder(s):''}
    <section id="results" aria-label="Reels">${results(s,f,layout)}</section>`
}

export function settingsPage(s,recovery) {
  const c=summary(s)
  return `<div class="page-head"><div><div class="eyebrow">Workshop</div><h1>Settings</h1></div></div>
    <div class="settings-grid">
    <div>
      <section class="surface settings"><h2>${icon('printer',22)}Kobra S1</h2>
        <p>Record hardware changes here. No printer commands are sent.</p>
        <form id="configure">
          <label>Connected ACE Pro units<select name="aces">${[0,1,2].map(i=>opt(i,[ 'None · external only','One · 4 slots','Two · 8 slots'][i],s.aces)).join('')}</select></label>
          <p>With ACE connected, the external holder stores one reel without feeding. Choose None to use it as the only feed. The reel stays in place.</p>
          <div id="removed"></div>
          <div class="problem" role="alert" hidden></div>
          <button class="primary" type="submit">Save printer</button>
          ${button('cancelConfigure','','Cancel','secondary')}
        </form>
        <hr><h3>Nozzle assemblies</h3><p>${e(tipContext(installed(s)))} · ${c.nozzles} total</p>
        ${button('hardware','','Manage nozzles '+icon('next',16),'secondary')}
      </section>
    </div>
    <div>
      <section class="surface settings"><h2>${icon('box',22)}Backup &amp; restore</h2>
        <p>Save the entire workshop in one JSON file, including hardware, notes, accepted settings and archived IDs.</p>
        <div class="actions"><a href="/api/export" class="primary" download>${icon('load')}Export backup</a>
        ${button('import','',icon('unload')+'Import','secondary')}</div>
        ${recovery.length?`<details class="help"><summary>Before previous restores</summary>
         <p>Download a safety copy, then import it to roll back. The five latest copies are kept.</p>
         ${recovery.map(x=>`<a class="archive-link" href="/api/export/${x.id}" download>${icon('load',15)}${e(new Date(x.saved).toLocaleString('en-GB'))} · #${x.id}</a>`).join('')}</details>`:''}
      </section>
      <section class="surface settings"><h2>${icon('heat',22)}Material catalogue</h2>
        <p>${products.length} product lines · ${brands.length-namesOnly.length} sourced brands · 8 Kobra S1 presets. Checked ${date(checked)}.</p>
        <p>Test suggestions in your slicer and follow your exact pack label. Only you can accept a setting.</p>
        ${button('catalogue','','Browse catalogue '+icon('next',16),'secondary')}
        ${safetyHelp()}
      </section>
    </div></div>`
}
