import {brands} from './catalogue.js'
import {norm} from './guide.js'
import {e} from './view.js'

const fold=s=>norm(s).replace(/grey/g,'gray').replace(/[\s_-]/g,'')
const maker=s=>fold(s)==='bambu'?'bambulab':fold(s)
let rows=[],loading
export function loadLookup(){
  return loading??=import('./spooldb.js').then(({default:data})=>{
    rows=data.map(([name,sourceMaterial,variant,colour,palette,finish,ids],index)=>{
      const brand=brands.find(b=>maker(b)===maker(name))||name
      const material=sourceMaterial==='PLA+' && variant==='PLA+'?'PLA':sourceMaterial
      const terms=[brand,material,variant,colour,...palette,...ids].map(fold).join(' ')
      return {index,brand,material,variant,colour,palette,finish,ids,terms}
    })
  })
}
export const lookupRow=index=>rows[index]
export function catalogueChoices(p,name){
  if(name==='brand') return rows.map(x=>x.brand)
  const b=maker(p.brand),m=norm(p.material)
  return rows.filter(x=>maker(x.brand)===b && (name==='material'||!m||norm(x.material)===m)).map(x=>x[name])
}
export function results(p,query,all,limit){
  const tokens=norm(query).split(' ').filter(Boolean).map(fold)
  const b=maker(p.brand),m=norm(p.material),v=norm(p.variant)
  const found=rows.filter(x=>(all||((!b||maker(x.brand)===b)&&(!m||norm(x.material)===m)&&(!v||norm(x.variant)===v))) &&
    tokens.every(t=>x.terms.includes(t)))
  const list=found.slice(0,limit).map(x=>{
    const swatch=x.palette.map(hex=>`<i style="background:${hex}"></i>`).join('')
    return `<button type="button" data-act="prefill" data-key="${x.index}">
      <span class="samples">${swatch}</span><span><b>${e(x.colour)}</b>
      <small>${e([x.brand,x.material,x.variant===x.material?'':x.variant].filter(Boolean).join(' · '))}</small></span>
      <span aria-hidden="true">＋</span></button>`
  }).join('')
  return `<small role="status">${found.length?found.length.toLocaleString('en-GB')+(found.length===1?' match':' matches'):'No match · search all or type your own'}</small>`+list+
    (found.length>limit?'<button type="button" data-act="moreColours">Show more</button>':'')
}
