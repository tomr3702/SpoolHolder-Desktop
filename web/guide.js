import {products, presets, checked} from './catalogue.js'

export const norm = s => (s || '').trim().replace(/\s+/g,' ').toLowerCase()
const same = (a,b) => norm(a) === norm(b)
export const identity = p => JSON.stringify([
  p.brand,p.material,p.variant || p.material,p.colour,p.hex,p.finish,...p.bands
].map(norm))
export const exactProfile = (state,p) => state.profiles.find(x => identity(x) === identity(p))
export function productFor(p) {
  return products.find(x => same(x.brand,p.brand) && same(x.material,p.material)
    && same(x.variant,p.variant || p.material))
}
export const installed = s => s.nozzles.find(n => n.place === 'printer')
export const emptyValues = () => ({nozzle:null,bed:null,first:null,firstBed:null})
export const formatTip = tip => ({brass:'Brass',steel:'Hardened steel',unknown:'Unknown tip',other:'Other'})[tip]
export const aceLabels = {compatible:'Compatible',unknown:'Not tested',external:'External only'}
export const fits = (r,p) => r.override || p.ace
export const tipContext = n => n ? `${n.diameter} mm · ${formatTip(n.tip)}` : 'No nozzle installed'

export function restrictions(p,n) {
  const entry = productFor(p)
  const line = `${p.material} ${p.variant}`
  const silk = p.finish === 'silk' || /silk/i.test(line)
  const abrasive = /\b(?:cf|gf|glass|carbon|fib(?:re|er)|glow|metal|wood|abrasive)\b|(?:pla|petg|pa\d*|abs)(?:cf|gf)\b/i.test(line)
  const flexible = /tpu|tpe|flexible/i.test(line)
  const nonFeed = flexible || /hips|pva|brittle/i.test(line)
  const unlistedSilk = silk && !(entry?.preset === 'PLA Silk')
  const ace = nonFeed || abrasive || unlistedSilk ? 'external' : entry?.ace || 'unknown'
  const warnings = []
  if (nonFeed) warnings.push('Use the external holder. The original ACE Pro should not feed this material.')
  if (flexible) warnings.push('Check Shore hardness. The S1 TPU guide covers ≥95A. 85A and softer is unsupported. Intermediate grades are unverified.')
  if (abrasive) warnings.push('Possible abrasive filler. Avoid ACE feeding. Check the pack for minimum diameter and a hardened nozzle.'+
    (n?.tip !== 'steel' ? ' Hardened steel is not recorded here.' : ''))
  if (unlistedSilk) warnings.push('Use external feed for third-party or unverified silk on the original ACE Pro.')
  if (entry?.requiresSteel && (!n || n.tip !== 'steel' || n.diameter < 0.4)) {
    warnings.push('ELEGOO specifies hardened steel ≥0.4 mm. This assembly does not confirm both requirements.')
  }
  if (/abs|asa/i.test(p.material)) warnings.push('Use an enclosure and suitable ventilation.')
  const grade = line.match(/(\d{2,3})\s*a\b/i)
  const unsupported = flexible && grade && Number(grade[1]) < 95
  const mismatch = entry?.pigment && !norm(p.colour).includes(norm(entry.pigment))
  if (mismatch) warnings.push('The published range applies only to the named pigment. Confirm the exact colour.')
  return {ace,warnings,abrasive,flexible,blocked:!!(unsupported || mismatch ||
    (entry?.requiresSteel && (!n || n.tip !== 'steel' || n.diameter < 0.4)))}
}

export function matchesContext(record,p,n) {
  return !!n && record.printer === 'Kobra S1' && record.assembly === n.id &&
    record.diameter === n.diameter && record.tip === n.tip && record.identity === identity(p)
}
export function accepted(p,n) {
  return p.history?.findLast(a => a.kind === 'accepted' && matchesContext(a,p,n))
}

function valuesOf(record) {
  const {nozzle,bed,first=null,firstBed=null}=record
  return {nozzle,bed,first,firstBed}
}
export function within(values,product) {
  if (!product) return true
  return ['nozzle','bed','first','firstBed'].every(k=>{
    const range = ['bed','firstBed'].includes(k) ? product.bedRange : product.nozzleRange
    return values[k] == null || !range || (values[k]>=range[0] && values[k]<=range[1])
  })
}

function related(s,p,n,preferred) {
  const candidates = []
  for (const other of s.profiles) {
    if (!same(p.material,other.material) || identity(p)===identity(other)) continue
    const record = accepted(other,n)
    if (!record) continue
    const brand = same(p.brand,other.brand)
    const line = same(p.variant || p.material,other.variant || other.material)
    candidates.push({other,record,score:(brand ? 2:0)+(line ? 1:0),preferred:other.id===preferred})
  }
  return candidates.sort((a,b)=>b.score-a.score || b.preferred-a.preferred || b.record.at.localeCompare(a.record.at))[0]
}

// Only exact, currently installed hardware can confer personal acceptance.
// A related colour, family or vendor point is always an untested suggestion.
export function guidance(s,p,preferred) {
  const n=installed(s)
  const product=productFor(p)
  const restriction=restrictions(p,n)
  const base={product,...restriction,values:emptyValues(),status:'manual',plate:'',origin:'Enter your own settings'}
  if (!n) return {...base,origin:'Install an assembly to record settings'}
  const history = p.history || []
  const match = accepted(p,n)
  if (match) return {...base,status:'accepted',origin:match.origin,values:match.values,plate:match.plate,at:match.at}
  const trial = history.findLast(r=>r.kind==='trial' && matchesContext(r,p,n))
  if (trial) return {...base,status:'suggested',origin:trial.origin,values:trial.values,plate:trial.plate,at:trial.at}
  if (restriction.blocked) return {...base,origin:'Check product and nozzle requirements'}
  const white = product?.variant==='EASY PLA' &&
    (/\bwhite\b/i.test(p.colour) || /^#F[0-9A-F]F[0-9A-F]F[0-9A-F]$/i.test(p.hex))
  if (white) return {...base,origin:'Check the white pigment exception before testing'}
  const near=related(s,p,n,preferred)
  const result={...base,status:'suggested'}
  if (near) {
    const {other,record,score}=near
    const reason=score===3 ? 'Same product, different colour or finish' : 'Material family only'
    const origin=`${reason} · ${other.brand} ${other.variant || other.material} • ${other.colour} • ${record.at.slice(0,10)}`
    if (within(record.values,product) && (score===3 || (!restriction.abrasive && !restriction.flexible &&
      !restrictions(other,n).abrasive && !restrictions(other,n).flexible))) {
      return {...result,origin,sourceId:other.id,values:record.values,plate:record.plate}
    }
    result.warnings=[...result.warnings,'Related personal settings differ from this product’s limits or composition. Check the exact label.']
  }
  if (product) {
    const preset = presets.find(x=>x.variant===product.preset)
    const label = `${product.brand} ${product.variant} · ${checked}`
    if (preset) {
      if (n.diameter!==0.4) return {...base,origin:'Only a 0.4 mm preset is documented. Check your nozzle.'}
      return {...result,origin:'Kobra S1 0.4 mm preset · '+label,values:valuesOf(preset),plate:preset.plate,preset}
    }
    if (n.diameter!==0.4) return {...base,origin:'Product range only. Confirm a point for this diameter.'}
    return {...result,origin:product.kind+' · '+label,values:valuesOf(product)}
  }
  if (n.diameter===0.4 && same(p.variant || p.material,p.material) && !restriction.abrasive &&
      !restriction.flexible && !['silk','multi','rainbow'].includes(p.finish)) {
    const preset=presets.find(x=>same(x.variant,p.material) && ['PLA','PETG','ABS','ASA'].includes(x.variant))
    if (preset) return {...result,origin:`Generic ${preset.variant} · Kobra S1 0.4 mm · ${checked}`,
      values:valuesOf(preset),plate:preset.plate,preset}
  }
  return base
}

// Pre-drying references for the original ACE Pro. Upper values are guidance,
// never certified spool ratings. Keep product matching deliberately narrow.
const dryGuide=(source,min,max,hours)=>({source,min,max,hours})
function dryingGuide(p) {
  const brand=norm(p.brand), material=norm(p.material)
  const variant=norm(p.variant || material)
  if(p.finish==='silk' && !variant.includes('silk')) return null
  if(material==='petg' && variant==='petg') {
    if(brand==='esun') return dryGuide('eSUN',60,60,'over 8 h')
    if(brand==='sunlu') return dryGuide('SUNLU',60,65,'6–8 h')
    return dryGuide('Generic PETG',55,60,'6–8 h')
  }
  if(material==='abs' && variant==='abs') return dryGuide('Generic ABS',70,80,'6–8 h')
  if(!['pla','pla+'].includes(material)) return null
  if(['silk pla','pla silk','silk pla+ tri-color','silk pla+ tri-colour','tri silk pla'].includes(variant))
    return brand==='sunlu' ? dryGuide('SUNLU silk family',50,55,'6–8 h') : null
  if(!['pla','pla+','pla plus','standard pla','pla high speed','high speed pla'].includes(variant)) return null
  if(brand==='esun' && ['pla+','pla plus'].includes(variant)) return dryGuide('eSUN',50,50,'8–12 h')
  if(brand==='sunlu') return dryGuide('SUNLU',50,55,'6–8 h')
  return dryGuide('Generic PLA',45,50,'6–8 h')
}

export function dryingPlan(state,unit,rating='check') {
  const slots=[1,2,3,4].map(slot=>{
    const reel=state.reels.find(r=>r.location==='ace'+unit+'-'+slot && r.life!=='empty')
    if(!reel) return {slot}
    const p=state.profiles.find(x=>x.id===reel.profile)
    const blocked=fits(reel,p)==='external' || /^(tpu|tpe|pva|hips)/.test(norm(p.material))
    return {slot,reel,p,blocked,guide:dryingGuide(p)}
  })
  const loaded=slots.filter(x=>x.reel)
  const cap=rating==='check'?55:Math.min(55,Number(rating))
  const hold=!loaded.length || !cap || loaded.some(x=>x.blocked || !x.guide)
  const ceiling=hold?null:Math.min(cap,...loaded.map(x=>x.guide.max))
  // Lowest setpoint meeting the most minimums without exceeding any upper value.
  const reachable=hold?[]:loaded.filter(x=>x.guide.min<=ceiling)
  const target=reachable.length ? Math.max(...reachable.map(x=>x.guide.min)) : null
  const limits=loaded.filter(x=>x.guide?.max===ceiling).map(x=>x.reel.code)
  if(ceiling===cap) limits.push(cap===55?'ACE Pro':'reel rating')
  for(const row of loaded) {
    if(row.blocked) row.status='external'
    else if(!row.guide) row.status='unknown'
    else if(row.guide.min>55) row.status='separate'
    else if(!target) row.status='hold'
    else row.status=row.guide.min>target?'below':'within'
  }
  const hours=new Set(reachable.map(x=>x.guide.hours))
  // 8 h is the sole overlap between 6–8 h and 8–12 h.
  const duration=hours.size===2?'8 h':reachable[0]?.guide.hours
  return {slots,loaded:loaded.length,target,limits,hours:duration}
}
