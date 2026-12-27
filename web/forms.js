import {catalogueChoices} from './lookup.js'
import {e,button,opt,options,tag,warning,label,line,code,date,link,safetyHelp,empty} from './view.js'
import {icon,reel,hotend} from './art.js'
import {products,brands,families,checked} from './catalogue.js'
import {dryingPlan,norm,installed,accepted,tipContext,aceLabels,formatTip,fits,restrictions,guidance,productFor} from './guide.js'
import {parked,inStorage,life,locations,unitOf,displayLocation,profile,nextCode,at,boxAt,finishes,tips,byId,live,emptyBox,nozzleName} from './model.js'

const heading=(text,side='')=>`<div class="split"><h3>${text}</h3>${side}</div>`
export const submit=(text,kind='',cls='primary',extra='')=>`<button class="${cls}" type="submit" value="${kind}" ${extra}>${text}</button>`
export const panel=(name,title,body,footer='',sub='')=>`<form id="${name}" autocomplete="off">
  <div class="drawer-head"><div>${sub?`<div class="eyebrow">${e(sub)}</div>`:''}<h2 id="heading">${e(title)}</h2></div>
    ${button('close','',icon('close',22),'icon-btn','Close')}</div>
  <div class="drawer-body">${body}</div>
  <div class="problem" role="alert" hidden></div>
  ${footer?`<div class="drawer-foot">${footer}</div>`:''}</form>`
const input=(name,title,value='',extra='')=>`<label>${e(title)}<input name="${name}" value="${e(value)}" ${extra}></label>`
const textarea=(name,title,value='',limit=2000)=>`<label>${e(title)}<textarea rows="2" name="${name}" maxlength="${limit}">${e(value)}</textarea></label>`
const select=(name,title,map,current,extra='')=>`<label>${e(title)}<select name="${name}" ${extra}>${options(map,current)}</select></label>`
const toggle=(name,title,extra='')=>`<label class="tick"><input name="${name}" type="checkbox" ${extra}>${e(title)}</label>`
const choices=values=>[...new Set(values)].sort((a,b)=>a.localeCompare(b))
const list=(id,items)=>`<datalist id="${id}">${choices(items).map(x=>opt(x,x)).join('')}</datalist>`
const showTemp=v=>v===null?'—':v+'°C'
const range=a=>a ? (a[0]===a[1]?a[0]:a.join('–'))+'°C' : 'Unspecified'
const clockText=at=>e(new Date(at).toLocaleString('en-GB'))
const firstLayer=v=>v.first!=null || v.firstBed!=null
const display=v=>`${showTemp(v.nozzle)} nozzle · ${showTemp(v.bed)} bed`
export const blankProfile=()=>({brand:'',material:'',variant:'',colour:'',hex:'#F5CB35',printerHex:'#F5CB35',finish:'solid',bands:[],ace:'unknown',notes:''})
export function source(product,preset) {
  if(!product && !preset) return ''
  return `<details class="help source"><summary>Ranges &amp; sources</summary>
    ${product?`<p><b>${e(product.brand)} ${e(product.variant)}</b> · ${product.slicerOnly?'Slicer':'Manufacturer'} range</p>
    <dl><dt>Nozzle</dt><dd>${range(product.nozzleRange)}</dd><dt>Bed</dt><dd>${range(product.bedRange)}</dd></dl>
    <p>${e(product.note)}</p><div class="links">${link(product.url,product.slicerOnly?'Slicer profile':'Product source')}
    ${product.extraUrl?link(product.extraUrl,'Product notes'):''}
    ${product.colourUrl?link(product.colourUrl,'Published colours'):''}</div>`:''}
    ${preset?`<p>Kobra S1 · 0.4 mm · ${e(preset.plate)} · max ${preset.flow} mm³/s<br>
      First layer ${preset.first} / ${preset.firstBed}°C · later ${preset.nozzle} / ${preset.bed}°C (nozzle / bed).</p>
      ${link(preset.url,'Anycubic Slicer Next')}`:''}
    <p>Checked ${date(checked)}. Check your pack, plate and slicer before testing at modest speed.</p>
  </details>`
}

export function guideBlock(s,p,compact=false,preferred) {
  const g=guidance(s,p,preferred)
  const ok=g.status==='accepted'
  const v=g.values
  const product=g.product
  const history=p.history?.filter(r=>r.kind==='accepted') || []
  const other=history.length && !ok
  return `<div class="guide">
    <div class="split"><b>${icon('heat',17)} Print settings</b>
      ${ok?tag('Accepted','on'):tag(g.status==='suggested'?'Suggested · untested':'Manual')}</div>
    <small>${e(tipContext(installed(s)))}${g.plate?' · '+e(g.plate):''}</small>
    ${v.nozzle!=null?`<div class="temperature"><div><span>Nozzle</span><strong>${showTemp(v.nozzle)}</strong></div>
      <div><span>Bed</span><strong>${showTemp(v.bed)}</strong></div></div>
      ${firstLayer(v)?`<small>First layer · ${showTemp(v.first)} nozzle · ${showTemp(v.firstBed)} bed</small>`:''}`:''}
    <p class="origin">${e(g.origin)}${g.at?' · Saved '+date(g.at):''}</p>
    ${other?'<p class="caution">Previous acceptance is for a different assembly, tip or profile.</p>':''}
    ${product && !ok?`<small>${product.slicerOnly?'Slicer range':'Product range'} · ${range(product.nozzleRange)} / ${range(product.bedRange)}</small>`:''}
    ${source(product,g.preset)}${g.warnings.map(warning).join('')}
  </div>${compact?'':`<p class="hint">Run the test in your slicer. Only accept temperatures you tried with this setup.</p>`}`
}

function colourButtons(map,official=false) {
  return Object.entries(map).map(([name,hex])=>button('swatch',hex,`<span style="background:${hex}"></span>`,
    'colour',`${name} ${hex}${official?' · published':''}`,`data-colour="${e(name)}"`)).join('')
}
const colours={Black:'#212121',Charcoal:'#53565B',Silver:'#A9ADB3',White:'#F5F5F5',Sand:'#DCC7A6',Brown:'#814731',
  Red:'#E73834',Orange:'#FF821C',Yellow:'#F5CB35',Lime:'#9BD34D',Green:'#11A65A',Teal:'#12BEB2',
  Sky:'#6AC9F0',Blue:'#3479E5',Navy:'#163D82',Violet:'#815ADB',Magenta:'#D7379F',Pink:'#FF97AD'}
export const published=p=>{
  const product=productFor(p)
  return product?.colours ? `<div class="split"><small>Published for ${e(product.variant)}</small>${link(product.colourUrl || product.url,'Source')}</div>
    <div class="colours">${colourButtons(product.colours,true)}</div>` : ''
}
export function bandFields(bands) {
  return bands.map((hex,i)=>`<span class="band"><input type="color" value="${e(hex)}" name="band" aria-label="Band ${i+2}">
    ${button('removeBand',i,icon('close',14),'','Remove band '+(i+2))}</span>`).join('')+
    (bands.length<7?button('addBand','',icon('plus',15)+'Band','secondary compact'):'')
}
export function variants(p) {
  const entries=products.filter(x=>norm(x.brand)===norm(p.brand) && (!p.material || norm(p.material)===norm(x.material)))
  return entries.map(x=>button('product',products.indexOf(x),e(x.variant),norm(x.variant)===norm(p.variant)?'chip selected':'chip')).join('')
}

export function updateChoices(s,p) {
  for(const [key,base] of [['brand',brands],['material',families],['variant',[]]]) {
    const values=[...base,...s.profiles.map(x=>x[key]),...catalogueChoices(p,key)]
    document.getElementById(key+'Choices').innerHTML=choices(values.filter(Boolean)).map(x=>opt(x,x)).join('')
  }
}

function visualFields(s,p,locked=false,lookup=!locked) {
  return `${locked?'<div hidden>':''}<div class="pair">
    ${input('brand','Brand',p.brand,'list="brandChoices" placeholder="Search or type" maxlength="80" required')}
    ${input('material','Material',p.material,'list="materialChoices" placeholder="e.g. PLA" maxlength="48" required')}</div>
    ${list('brandChoices',[...brands,...s.profiles.map(p=>p.brand)])}${list('materialChoices',[...families,...s.profiles.map(p=>p.material)])}
    ${input('variant','Product / variant',p.variant,'list="variantChoices" placeholder="Optional · e.g. PLA+ or Matte" maxlength="100"')}
    <div class="chips" id="variants">${variants(p)}</div>${locked?'</div>':''}
    <datalist id="variantChoices"></datalist>
    ${lookup?`<details id="lookup" class="help">
      <summary>Find a colour in SpoolmanDB</summary>
      <small>Community data · 1.75 mm · 27 Dec 2026</small>
      <small>Tap to fill the draft. Check the label and swatch before saving. No temperatures or fit imported.</small>
      <input type="search" name="lookupQuery" aria-label="Search SpoolmanDB" placeholder="Brand, product, colour or ID" maxlength="150">
      <label><input type="checkbox" name="lookupAll"> Search all brands and products</label>
      <div id="lookupRows">Opening local catalogue…</div>
    </details><small id="lookupNote" hidden></small>`:''}
    <div class="pair">${input('colour','Colour name',p.colour,'placeholder="e.g. Signal blue" maxlength="80" required')}
    ${select('finish','Appearance',finishes,p.finish)}</div>
    <div id="published">${published(p)}</div>
    <div class="colour-editor">
      <div id="live-reel">${reel(p)}</div>
      <div><small>Common colours</small><div class="colours">${colourButtons(colours)}</div>
      <div class="hex-line"><input type="color" name="picker" aria-label="Choose colour" value="${p.hex}">
      <input name="hex" aria-label="Filament hex" class="mono" required maxlength="7" pattern="#?[A-Fa-f0-9]{6}" value="${p.hex}"></div></div>
    </div>
    <div id="band-editor" ${['multi','rainbow'].includes(p.finish)?'':'hidden'}>
      <small>Additional colour bands</small><div id="bands">${bandFields(p.bands)}</div></div>
    <div id="representative" ${['solid','silk'].includes(p.finish)?'hidden':''}>
      ${input('printerHex','Representative printer hex',p.printerHex,'class="mono" maxlength="7" pattern="#?[A-Fa-f0-9]{6}" required')}
    </div>`
}

export function profileOptions(s,q='',p=null,limit=Infinity) {
  let profiles=s.profiles.slice().reverse()
  if(q) {
    const tokens=norm(q).split(' ')
    profiles=profiles.filter(x=>tokens.every(term=>norm([label(x),x.hex,x.material].join(' ')).includes(term)))
  }
  if(p) {
    const keys=['brand','material','variant','colour'].filter(k=>norm(p[k]))
    if(!keys.length) return ''
    profiles=profiles.filter(x=>keys.every(k=>norm(x[k] || (k==='variant'?x.material:'')).includes(norm(p[k]))))
  }
  const rows=profiles.slice(0,limit).map(x=>{
    const record=accepted(x,installed(s))
    const choice=button('repeat',x.id,`${reel(x)}<span><strong>${e(label(x))}</strong>
      <small>${record?'Accepted · '+display(record.values):'Untested for this setup'}</small></span>${icon('plus')}`,'row profile-row','Reuse '+label(x))
    return `<div class="profile-choice">${choice}${newColour(x,true)}</div>`
  }).join('')
  return rows || (p?'':empty('No profiles found','Profiles are saved when you add reels.'))
}
export const profilesPanel=s=>panel('profiles','Reuse a profile',
  `<p>Tap a profile for the same colour or choose New colour to reuse its settings as a suggestion.</p>
  ${input('query','Find profile','','autofocus type="search" placeholder="Brand, material or colour"')}
  <div id="profile-list">${profileOptions(s)}</div>`,button('add','','Create new profile','primary'))
export const overrideSelect=value=>select('override','ACE fit for this reel',{'':'Use shared profile',...aceLabels},value||'')
const codeField=(s,r)=>input('code','Reel ID',r?.code || nextCode(s),'maxlength="3" class="mono upper" required pattern="[a-zA-Z0-9]{1,3}" title="1–3 letters or numbers"')
const lifecycle=(r,s)=>select('life','Condition',{new:life.new,open:life.open},r?.life || 'new',
  r && !inStorage(s,r.location)?'disabled':'')
export const remaining=value=>`<label class="remaining"><span>Remaining <output id="left-output">${value}%</output></span>
  <input type="range" min="0" max="100" step="1" name="left" value="${value}"></label>`
const personalFields=(s,r)=>`<div class="pair">${codeField(s,r)}${lifecycle(r,s)}</div>
  ${overrideSelect(r?.override)}${textarea('note','Reel note',r?.note)}`
const chooseLocation=(s,loc)=>`<label>Put in<select name="location">${locations(s).map(dest=>{
  const used=dest!=='storage' && at(s,dest)
  return opt(dest,displayLocation(dest)+(parked(s,dest)?' · Storage':dest!=='storage' && !live(s,dest)?' · inactive':'')+(used?' · replace '+used.code:''),loc)
}).join('')}</select></label>`
const basic=(s,p)=>`<div class="mini-preview">${reel(p)}<span><strong>${e(line(p))}</strong>
  <small>${e(p.brand)} · ${e(p.colour)}</small>${tag(e(aceLabels[p.ace]))}</span></div>`
const newColour=(p,short=false)=>button('recolour',p.id,short?'New colour':'New spool from this profile · New colour',
  short?'secondary':'secondary wide','New spool from '+label(p)+' in a different colour')
export function addForm(s,loc,p,seed,source) {
  const current=p || seed || blankProfile()
  const previous=s.profiles.length && !p && !source
  return panel('addReel',source?'New colour':p?'Add another reel':'Add reel',`
    ${p?basic(s,p)+newColour(p):`${source?`<div class="matched"><strong>${e(source.brand)} · ${e(line(source))}</strong><small>From ${e(source.colour)}. Notes are copied. Test this colour before accepting its settings.</small></div>`:''}${previous?button('profiles','',icon('copy')+'Reuse an existing profile '+icon('next'),'secondary wide'):''}
    ${visualFields(s,current,!!source)}
    <div id="matches" aria-live="polite"></div>
    <div class="pair">${select('ace','ACE compatibility',aceLabels,current.ace)}
    ${chooseLocation(s,loc)}</div>`}
    ${p?chooseLocation(s,loc):''}
    <div class="pair">${codeField(s)}${lifecycle()}</div>
    ${remaining(100)}
    <div id="live-guide">${p || seed?guideBlock(s,current,true):''}</div>
    <details class="help"><summary>Notes &amp; physical reel fit</summary>
      ${p?'':textarea('notes','Shared printing notes',current.notes,6000)}
      ${overrideSelect(null)}${textarea('note','Reel note')}
    </details>${safetyHelp()}`,submit(p?'Add another reel':'Save reel'),'Collection')
}
export function profileForm(s,r,shared) {
  const p=profile(s,r)
  const total=s.reels.filter(x=>x.profile===p.id).length
  return panel('editProfile',shared?'Edit shared profile':'Change this reel',`
    ${shared?warning(`This updates ${total} reel${total===1?'':'s'}, including archived reels. Changing identity keeps earlier tests in history.`):
      '<p>This reel will use the matching profile or a new one. Other reels keep their original settings.</p>'}
    ${visualFields(s,p,false,!shared)}
    ${select('ace','ACE compatibility',aceLabels,p.ace)}${textarea('notes','Shared printing notes',p.notes,6000)}
    <div id="live-guide">${guideBlock(s,p,true)}</div>${safetyHelp()}
    ${shared && total>1?toggle('shared',`Apply to all ${total} reels`,'required'):''}`,
    submit(shared?'Save shared profile':'Change this reel'),r.code)
}
export function tempFields(g,edit=false) {
  const v=g.values
  const temp=(name,title,min,max)=>input(name,title,v[name]??'',`type="number" inputmode="numeric" min="${min}" max="${max}" placeholder="—" ${edit && name==='nozzle'?'required':''}`)
  return `<div class="pair">${temp('nozzle','Nozzle °C',1,500)}${temp('bed','Bed °C',0,250)}</div>
    <details class="help" ${firstLayer(v) && (v.first!==v.nozzle || v.firstBed!==v.bed)?'open':''}>
      <summary>First layer &amp; plate</summary>
      <div class="pair">${temp('first','First nozzle °C',1,500)}${temp('firstBed','First bed °C',0,250)}</div>
      ${input('plate','Build plate',g.plate,'maxlength="100" placeholder="Optional"')}</details>`
}
function history(p) {
  if(!p.history.length) return ''
  return `<details class="help"><summary>Settings history · ${p.history.length}</summary>
    ${p.history.slice().reverse().map(r=>`<div class="record"><strong>${r.kind==='accepted'?'Accepted':'Trial'} · ${e(r.diameter)} mm · ${e(formatTip(r.tip))}</strong>
      <small>${clockText(r.at)} · ${e(r.plate || 'Plate unspecified')}</small><p>${display(r.values)}
      ${firstLayer(r.values)?`<br>First layer · ${showTemp(r.values.first)} / ${showTemp(r.values.firstBed)}`:''}</p>
      <small>${e(r.origin)}</small></div>`).join('')}</details>`
}
export function detailForm(s,r) {
  const p=profile(s,r)
  const g=guidance(s,p)
  const n=installed(s)
  const tested=g.status==='accepted'
  const stored=r.location==='storage'
  const archived=r.life==='empty'
  const sharing=s.reels.filter(x=>x.profile===p.id).length
  const title=`${r.code} · ${line(p)}`
  const summary=`<div class="mini-preview">${reel(p)}<div><strong>${e(p.colour)}</strong>
    <small>${e(p.brand)} · ${e(p.material)} · ${e(aceLabels[fits(r,p)])}</small>
    ${button('copy',p.printerHex,`${p.printerHex} ${icon('copy',15)}`,'hex-copy','Copy printer hex '+p.printerHex)}
    </div></div>`
  if(archived) return panel('archiveInfo',title,summary+guideBlock(s,p,true)+history(p)+`<p>${e(r.note)}</p><p>${e(p.notes)}</p>`,
    button('restoreReel',r.id,'Restore reel','primary'),'Archived')
  return panel('detail',title,`${summary}
    <div class="actions">
      ${button('move',r.id,icon(stored?'load':'swap')+(stored?'Load':'Move'),'secondary')}
      ${!stored?button('unload',r.id,icon('unload')+'Unload','secondary'):''}
      ${button('repeat',p.id,icon('plus')+'Another','secondary')}
    </div>
    ${newColour(p)}
    ${remaining(r.left)}
    <details class="help"><summary>Reel ID, condition &amp; note</summary>${personalFields(s,r)}
      ${button('split',r.id,'Change profile for this reel '+icon('next',15),'plain')}</details>
    <hr>
    ${heading('Shared profile',button('profile',r.id,icon('edit',15)+'Edit','plain compact'))}
    <p class="hint">Notes and accepted settings apply to ${sharing===1?'this profile':`all ${sharing} matching reels`}.</p>
    ${textarea('notes','Printing notes',p.notes,6000)}
    ${guideBlock(s,p)}
    ${!n?'':tested?`${button('editTemps','',icon('edit')+'Edit &amp; accept','secondary wide')}
      <div id="temp-edit" hidden><fieldset disabled>${tempFields(g,true)}${button('accept','','Edit &amp; accept settings','secondary wide')}</fieldset></div>`:
      `${tempFields(g)}<p class="hint">Save changes keeps edited values as an untested trial.</p>
      ${button('accept','','Accept settings','secondary wide')}`}
    ${history(p)}${safetyHelp()}
  `,button('archive',r.id,'Mark empty','plain danger')+submit('Save changes','save'),displayLocation(r.location)+(parked(s,r.location)?' · Storage':!stored && !live(s,r.location)?' · Inactive':''))
}

export function loadRows(s,loc,q='') {
  const target=at(s,loc)
  const score=r=>({compatible:0,unknown:1,external:2})[fits(r,profile(s,r))]+(r.location==='storage'?0:3)
  const rows=s.reels.filter(r=>r.life!=='empty' && r!==target &&
    norm(r.code+' '+label(profile(s,r))+' '+profile(s,r).material).includes(norm(q))).sort((a,b)=>score(a)-score(b))
  const row=r=>{
    const p=profile(s,r)
    const fit=fits(r,p)
    const blocked=unitOf(loc) && fit==='external'
    return button('choose',r.id,`${reel(p)}<span><strong>${code(r)} ${e(line(p))} · ${r.left}%</strong>
      <small>${e(p.brand)} · ${e(p.colour)}</small>
      <small class="${fit!=='compatible'?'caution':''}">${e(aceLabels[fit])} · ${displayLocation(r.location)}</small></span>
      ${icon(blocked?'warn':'next')}`,'row pick','Load '+r.code+' · '+label(p),blocked?'disabled':'')
  }
  const stored=rows.filter(r=>inStorage(s,r.location))
  const others=rows.filter(r=>!inStorage(s,r.location))
  return `${stored.map(row).join('')}${others.length?heading('Move from another slot')+others.map(row).join(''):''}
    ${!rows.length?empty('No other reels','Add a reel or try another search.'):''}`
}
export function loadForm(s,loc) {
  const target=at(s,loc)
  return panel('load',target?'Swap '+target.code:parked(s,loc)?'Park a reel':'Load reel',`
    ${parked(s,loc)?'<p>Store one reel here. The holder is not feeding.</p>':!live(s,loc)?warning('Inactive location. This records where the reel sits without changing the printing mode.'):''}
    ${target?`<p>${target.code} will return to storage. For a reel already loaded, you can exchange the two positions.</p>
      ${button('unload',target.id,icon('unload')+'Unload '+target.code,'secondary wide')}`:''}
    ${input('query','Find a reel','','type="search" placeholder="ID, brand, material or colour"')}
    <div id="load-list">${loadRows(s,loc)}</div>
    ${safetyHelp()}`,button('add',loc,icon('plus')+'Add a new reel','primary'),displayLocation(loc))
}
export function moveForm(s,r) {
  const p=profile(s,r)
  return panel('move','Move '+r.code,`${basic(s,p)}<p>Currently in ${displayLocation(r.location)}. Choose a destination.</p>
    ${locations(s).filter(loc=>loc!==r.location).map(loc=>{
      const other=loc!=='storage' && at(s,loc)
      const blocked=unitOf(loc) && fits(r,p)==='external'
      return button('destination',loc,`${icon(loc==='storage'?'box':unitOf(loc)?'ace':'external')}
        <span>${displayLocation(loc)}${parked(s,loc)?' · Storage':loc!=='storage' && !live(s,loc)?' · inactive':''}
        <small>${blocked?'External only':other?'Swap with '+other.code:loc==='storage'?'Unload':'Empty'}</small></span>${icon('next')}`,'row',displayLocation(loc),blocked?'disabled':'')
    }).join('')}`)
}

export function filtersForm(s,f) {
  const distinct=k=>Object.fromEntries(choices(s.profiles.map(p=>p[k])).map(x=>[x,x]))
  return panel('filters','Filter collection',`<div class="pair">
    ${select('brand','Brand',{'':'Any brand',...distinct('brand')},f.brand)}
    ${select('material','Material',{'':'Any material',...distinct('material')},f.material)}</div>
    ${select('colour','Colour',{'':'Any colour',...distinct('colour')},f.colour)}
    ${select('amount','Remaining',{'':'Any amount',low:'Low · 10% or less',half:'50% or less',more:'More than 50%',new:'Unopened'},f.amount)}
    ${select('compat','ACE compatibility',{'':'Any fit',...aceLabels},f.compat)}
    ${select('location','Location',{'':'Anywhere',storage:'Shelf storage',ace1:'ACE Pro 1',ace2:'ACE Pro 2',external:'External holder',inactive:'Inactive holders'},f.location)}`,
    button('sort','','Reset','plain')+submit('Apply filters'))
}

export function hardwareForm(s) {
  const n=installed(s)
  const row=x=>button('nozzle',x.id,`${hotend(x.tip)}<span><strong>${e(nozzleName(x))}</strong><small>${e(tipContext(x))}</small></span>${icon('edit',16)}`,'row')
  const loose=s.nozzles.filter(x=>x.place==='storage')
  const archived=s.nozzles.filter(x=>x.place==='archive')
  return panel('hardware','Nozzle assemblies',`
    ${heading('Installed')}${n?row(n):'<p>Printer empty</p>'}
    ${heading('Box positions',button('box','',icon('plus',15)+'Position','plain compact'))}
    ${s.box.map(b=>{
      const x=boxAt(s,b.id)
      return `<div class="assembly-line">${button('position',b.id,`${e(b.label)} ${icon('edit',14)}`,'secondary compact','Edit position '+b.label)}
        ${x?row(x):button('position',b.id,'Empty'+(n?.home===b.id?' · installed home':'')+icon('next',16),'plain')}</div>`
    }).join('') || '<p>No box positions configured.</p>'}
    ${heading('Unassigned')}${loose.map(row).join('') || '<small>None in storage</small>'}
    ${archived.length?`<details class="help"><summary>Archived · ${archived.length}</summary>
       ${archived.map(x=>button('restoreNozzle',x.id,'Restore '+e(nozzleName(x))+' · '+e(formatTip(x.tip)),'row')).join('')}</details>`:''}
  `,button('newNozzle','',icon('plus')+'Add assembly','primary'))
}
const slots=(s,all=false)=>Object.fromEntries((all?s.box:emptyBox(s)).map(b=>[b.id,'Box · '+b.label]))
export function nozzleForm(s,n,place='storage') {
  const current=n?.place || place
  const available=slots(s)
  const home=n?n.home:place==='storage'?null:place
  const choices={'':'No home',...slots(s,true)}
  const destination={storage:'Unassigned / storage',...available}
  if(n) {
    if(current==='printer') destination.printer='Installed'
    else if(current!=='storage') destination[current]='Box · '+byId(s.box,current).label
  }
  return panel('nozzle',n?'Edit assembly':'Add assembly',`
    <div class="preview-part">${hotend(n?.tip)}</div>
    ${n && current!=='printer'?button('install',n.id,icon('nozzle')+'Install this assembly','secondary wide'):''}
    <div class="pair">
      ${input('diameter','Diameter (mm)',n?.diameter,'type="number" step="any" inputmode="decimal" required placeholder="0.4"')}
      ${select('tip','Tip material',tips,n?.tip || 'unknown')}</div>
    ${input('name','Name (optional)',n?.name,'maxlength="80" placeholder="e.g. Spare hardened"')}
    ${select('place','Position',destination,current)}
    ${select('home','Labelled home',choices,home||'')}
    ${textarea('note','Assembly note',n?.note)}
    <p>Track the whole assembly. After replacing a tip, change its diameter or material here. Earlier tests remain in history.</p>`,
    (n?button('archiveNozzle',n.id,'Archive','plain danger'):'')+submit(n?'Save assembly':'Add assembly'))
}
export function positionForm(s,b) {
  const x=b && boxAt(s,b.id)
  return panel('position',b?'Box position':'Add box position',`
    ${input('label','Label (usually mm)',b?.label,'required maxlength="24" placeholder="e.g. 0.5"')}
    ${b?x?`<p>Occupied by ${e(nozzleName(x))} · ${e(formatTip(x.tip))}</p>
      ${button('nozzle',x.id,'Edit assembly','secondary')}`:
      `<p>Empty. Choose an unassigned assembly or add one.</p>
      ${s.nozzles.filter(n=>n.place==='storage').map(n=>button('toBox',n.id,'Store '+e(nozzleName(n))+' · '+e(formatTip(n.tip)),'row')).join('')}
      ${button('newNozzle',b.id,icon('plus')+'New assembly here','secondary')}`:''}
    ${b?'<p>Removing this position moves its contents to storage and clears any home linked to this position.</p>':''}`,
    (b?button('removeSlot',b.id,'Remove position','plain danger'):'')+submit('Save position'))
}
export function installForm(s,n) {
  const old=installed(s)
  const home=old && byId(s.box,old.home)
  const free=home && !boxAt(s,home.id)
  return panel('install','Install '+n.diameter+' mm',`
    <div class="preview-part">${hotend(n.tip)}</div>
    ${heading(e(nozzleName(n)),tag(e(formatTip(n.tip))))}
    <p>${e(n.note)}</p>
    ${old?free?`<p>The ${e(nozzleName(old))} assembly returns to its empty <b>${e(home.label)}</b> position.</p>`:
      `${warning('The current assembly has no free home position.')}
        <label>Return ${e(nozzleName(old))} to<select name="returnTo" required><option value="">Choose a position</option>
        ${options({...slots(s),storage:'Unassigned / storage'})}</select></label>`:'<p>The printer is currently empty.</p>'}
    ${n.place!=='storage'?`<p>The <b>${e(byId(s.box,n.place).label)}</b> position will be empty.</p>`:''}
    <p>Make the physical change yourself. Accepted settings are kept separately for each assembly and tip configuration.</p>`,
    submit('Record installation'),'Kobra S1')
}

export const importForm=()=>panel('importForm','Restore a backup',`
  <p>Choose a Spool Holder JSON export. You will see what would change before anything is saved.</p>
  <label>Backup file<input name="file" type="file" accept=".json,application/json" required></label>`,submit('Check & preview'))
export function previewForm(data) {
  const cols={total:'Active stock',archive:'Archived',profiles:'Profiles',loaded:'Loaded',aces:'ACE units',nozzles:'Assemblies',accepted:'Acceptances'}
  return panel('restore','Review restore',`<p>Exported ${clockText(data.date)}</p>
    <table><thead><tr><th>Inventory</th><th>Now</th><th>Backup</th></tr></thead>
    <tbody>${Object.entries(cols).map(([k,title])=>`<tr><td>${title}</td><td>${data.before[k]}</td><td>${data.after[k]}</td></tr>`).join('')}</tbody></table>
    <p><strong>Reel IDs including archived stock</strong><br>
      ${[['added','Added'],['replaced','Replaced'],['removed','Removed']].map(([key,label])=>{
        const codes=data.changes[key]
        return e(label)+' ('+codes.length+')'+(codes.length?': '+codes.slice(0,10).map(e).join(', '):'')+
          (codes.length>10?' … and '+(codes.length-10)+' more':'')
      }).join('<br>')}</p>
    ${warning('This replaces the entire workshop. A recovery copy is saved automatically on this PC.')}
    <a class="secondary wide" href="/api/export" download>${icon('load')}Download current data</a>
    ${toggle('confirm','Replace my current inventory with this backup','required')}`,submit('Restore inventory'))
}
export const restoreReelForm=r=>panel('restoreReel','Restore '+r.code,`<p>Return the reel to storage with its original ID.</p>${remaining(100)}`,submit('Restore reel'))
export function catalogueRows(q) {
  const words=norm(q).split(/\s+/)
  return products.filter(x=>words.every(t=>norm(x.brand+' '+x.variant+' '+x.material).includes(t))).map(x=>`<details class="catalogue-entry">
    <summary>${e(x.brand)} · ${e(x.variant)}<small>${range(x.nozzleRange)} / ${range(x.bedRange)}</small></summary>
    <p>${e(x.kind)} · ${showTemp(x.nozzle)} / ${showTemp(x.bed)} · untested</p><p>${e(x.note)}</p>
    <div class="split">${link(x.url,'Source')}${button('seed',products.indexOf(x),'Use this product','secondary compact')}</div></details>`).join('') ||
    empty('No sourced match','Custom brands and manual settings are always available.')
}
export const catalogueForm=()=>panel('catalogue','Material catalogue',`
  <p>Nozzle / bed · reference ranges and untested points. Name-only entries for Amazon Basics and GIANTARM have no sourced temperatures.</p>
  ${input('query','Search products','','type="search" placeholder="Brand, line or family"')}
  <div id="catalogue-list">${catalogueRows('')}</div>`)

export function labelsPanel(s,rows) {
  const labels=rows.map(r=>{
    const p=profile(s,r)
    return `<label class="tick" title="${e(label(p))}"><input type="checkbox" name="pick" checked>
      <span class="reel-label"><span>Spool Holder</span><b>${e(r.code)}</b>
        <span>${e(p.material)} · ${e(p.colour)}</span></span></label>`
  })
  return panel('labels','Reel labels',`
    <p>A4 · 44 × 22 mm · 48 per sheet. Print at 100% with headers and footers off. Cut along the borders.</p>
    ${toggle('all','Select all matching reels','checked')}
    <div class="label-options">${labels.join('')}</div>`,
    button('close','','Cancel','secondary')+
    button('printLabels','','Print… ('+rows.length+')','primary'))
}

const dryingStatus={
  external:['bad','Remove before heating · external only'],
  unknown:['warn','Check the product label · no verified guide'],
  separate:['bad','Needs a separate dryer'],
  below:['warn','Below target · dry separately'],
  within:['good','In range'],
  hold:['muted','On hold']
}
export function dryingSummary(s,unit,rating) {
  const plan=dryingPlan(s,unit,rating)
  if(!plan.loaded) return `<p>No reels in ACE Pro ${unit}</p>`
  const {target,hours,limits,slots}=plan
  const partial=slots.some(x=>x.status==='below'||x.status==='separate')
  const headline=target?`<strong>${target}°C · ${hours}</strong>
    <p>${partial?'Partial coverage. ':''}Upper limit from ${e(limits.join(', '))}.</p>`:
    '<strong>Hold off heating</strong><p>Check unknown limits or separate the load before drying.</p>'
  return `<section class="dry-result">
    ${target && rating==='check'?'<div class="eyebrow">Verify reel ratings first</div>':''}
    ${headline}
    ${target && partial?'<small>Lower heat may leave moisture.</small>':''}</section>
    <div class="dry-rows">${slots.map(({slot,reel,p,guide,status})=>{
      if(!reel) return `<div><b>${slot}</b><small>Empty</small></div>`
      const [tone,message]=dryingStatus[status]
      return `<div><b>${slot}</b><section><strong>${e(reel.code)} · ${e(p.brand)} ${e(line(p))}</strong>
        <span class="dry-${tone}">${message}</span>
        ${guide?`<small>${guide.min}${guide.min===guide.max?'':'–'+guide.max}°C · ${guide.hours} · ${guide.source}</small>`:''}</section></div>`
    }).join('')}</div>`
}

export function dryingPanel(s,unit) {
  const populated=s.reels.some(r=>r.location.startsWith('ace'+unit+'-'))
  const controls=populated?`<div class="dry-check">
    <p>Check product, notes and refill carrier. Round down to the lowest rating.</p>
    ${select('dryRating','Lowest reel rating', {check:'Preview · verify before heating',unknown:'Unknown or below 45°C',45:'45°C',50:'50°C',55:'55°C or higher'},'check')}
    </div>`:''
  const sources=populated?`<details class="help"><summary>Guidance & sources · 27 Dec 2026</summary>
    <p>Manual reference only. One chamber, up to 55°C. Confirm brand and formulation, especially silk. Check third-party silk feed compatibility separately. These ranges describe drying conditions, not safety limits or proof of dryness.</p>
    <p>Reopen after a slot change. During printing, Anycubic caps time at 24 h. eSUN advises 5°C lower for its own direct-feed table. Check the product before printing.</p>
    <div class="links">${link('https://help.anycubic.com/en/fdm-3d-printer/ace-pro/ace-pro-dryerguide','Anycubic ACE Pro')}
    ${link('https://www.sunlu.com/wiki/quick-start-guide-new-user-fdm','SUNLU')}
    ${link('https://www.esun3d.com/wiki/pla-vs-petg','eSUN')}
    ${link('https://www.esun3d.com/wiki/how-filament-dryers-work','eSUN direct feed')}</div></details>`:''
  return `<div class="dry-head"><strong id="dry-title">ACE Pro ${unit} · Pre-drying</strong>
    <button type="button" aria-label="Close drying settings">${icon('close',18)}</button></div>
    <div id="dry-summary" aria-live="polite">${dryingSummary(s,unit,'check')}</div>${controls}${sources}`
}
