// Research snapshot, 25 December 2026. Everything here is reference data.
// A source is never evidence of a successful print on the owner's machine.
export const checked = '2026-12-25'
export const references = {
  plates: 'https://wiki.anycubic.com/en/general-knowledge/anycubic-build-plates-overview',
  manual: 'https://wiki.anycubic.com/kobra-s1/anycubic_kobra_s1_combo_user_manual-en-v1.3.pdf#page=6',
  ace: 'https://wiki.anycubic.com/en/fdm-3d-printer/kobra-3-combo/ace-pro-notes',
  tpu: 'https://wiki.anycubic.com/pt-br/fdm-3d-printer/kobra-s1-combo/tpu-printing-guide',
  dryer: 'https://wiki.anycubic.com/fr/fdm-3d-printer/ace-pro/ace-pro-dryerguide'
}

const slicer = 'https://github.com/ANYCUBIC-3D/AnycubicSlicerNext/blob/main/resources/profiles/Anycubic/filament/'
const preset = (variant, first, nozzle, bed, flow, plate='Textured PEI') => ({
  variant, printer:'Kobra S1', diameter:0.4, first, nozzle, bed, firstBed:bed, flow, plate, checked,
  url:slicer + encodeURIComponent('Anycubic ' + variant + ' @Anycubic Kobra S1 0.4 nozzle.json')
})
export const presets = [
  preset('PLA',215,205,55,12),
  preset('PLA+',215,210,55,15),
  preset('PLA High Speed',215,205,55,18),
  preset('PLA Silk',230,230,55,12),
  preset('PETG',250,250,70,12),
  // Only the initial textured value (90) is explicit. Never infer the later bed value.
  {...preset('ABS',250,250,90,15,'Hot plate'), textured:{firstBed:90,bed:null}},
  preset('ASA',260,260,100,12),
  preset('TPU',215,205,55,3.2)
]
export const products = []
function line(brand, material, variant, nozzleRange, bedRange, nozzle, bed, note, url, extra={}) {
  products.push({brand,material,variant,nozzleRange,bedRange,nozzle,bed,note,url,checked,
    kind:extra.preset ? 'Kobra preset' : brand === 'Creality' ? 'Maker point' : 'Derived test point',
    ace:'unknown', ...extra})
}

const uk = 'https://uk.anycubic.com/products/'
const ac = 'https://store.anycubic.com/products/'
line('Anycubic','PLA','PLA',[190,230],[55,56],205,55,'50–200 mm/s.',uk+'pla-filament?variant=45151042273565',{preset:'PLA'})
line('Anycubic','PLA','PLA+',[190,230],[55,65],210,55,'50–200 mm/s. ACE listed. Dry at 45–50°C for 6–8 h.',uk+'pla-plus-filament?variant=48388988764445',{preset:'PLA+',ace:'compatible',
  colours:{White:'#FFFFFF',Yellow:'#F3E500','Peach pink':'#FFC196',Red:'#E10600','Bright red':'#C8102E',Blue:'#003594',Green:'#009639',Beige:'#D4B996',Brown:'#927968',Grey:'#B1B3B3',Black:'#212721'}})
line('Anycubic','PLA','PLA High Speed',[190,240],null,205,55,'Slicer range only. Confirm the actual product label. Bed comes from the preset.',presets[2].url,{preset:'PLA High Speed',slicerOnly:true})
line('Anycubic','PLA','PLA Matte',[190,230],[60,65],205,60,'50–250 mm/s. ACE listed. Check older paper reels for slip and debris.',uk+'pla-matte-mix-match-deal',{ace:'compatible'})
for (const [variant,path] of [['PLA Silk','silk-pla-filament?variant=45643506483362'],['Dual Silk PLA','silk-pla-dual-tri-color-filament?variant=44831265816765'],['Tri Silk PLA','silk-pla-dual-tri-color-filament?variant=44831265816765']]) {
  line('Anycubic','PLA',variant,[210,240],[55,56],230,55,'Slow down for gloss. ACE listed. Uses the Silk preset.',ac+path,{preset:'PLA Silk',ace:'compatible'})
}
line('Anycubic','PETG','PETG',[230,250],[60,70],250,70,'50–250 mm/s. Dry at 55–65°C for 6–8 h. Above 55°C use a separate dryer.',ac+'petg-filament?variant=45649068097698',{preset:'PETG'})
line('Anycubic','ABS','ABS',[240,280],[80,100],250,90,'50–150 mm/s. Hot plate values. Textured PEI only specifies the first layer at 90°C.',uk+'abs-filament',{preset:'ABS'})
line('Anycubic','ASA','ASA',[260,280],[100,110],260,100,'Separate dryer for 80–85°C.','https://uk.anycubic3d.com/products/asa-filament',{preset:'ASA'})
line('Anycubic','TPU','TPU 95A',[195,230],[50,60],205,55,'External feed only.',uk+'tpu-filament?variant=50099184894237',{preset:'TPU',ace:'external',colours:{Clear:'#FFFFFF',Purple:'#A438A8',Black:'#212721'}})

const esun='https://www.esun3d.com/wiki/pla-vs-petg'
line('eSUN','PLA','PLA+',[210,230],[45,60],215,55,'Below 300 mm/s. Dry at 50°C for 8–12 h.',esun)
line('eSUN','PETG','PETG',[240,260],[75,90],250,80,'Below 150 mm/s. Separate dryer at 60°C for over 8 h.',esun)
line('eSUN','PLA','ePLA-Matte',[190,230],[45,60],210,55,'TDS v4.0. 40–100 mm/s. Softer extrusion.','https://esun3d.com/uploads/eSUN_ePLA-Matte-Filament_TDS_V4.0.pdf#page=2')
line('eSUN','ABS','ABS+',[230,270],[95,105],250,100,'Below 250 mm/s.','https://uk.esun3d.com/wiki/abs-plus-vs-abs')
line('eSUN','ASA','ASA',[250,280],[90,110],260,100,'30–60 mm/s. ASA only.','https://www.esun3d.com/wiki/asa-material')
line('eSUN','TPU','eTPU-95A',[220,250],[45,60],225,55,'TDS v4.0. 20–50 mm/s.','https://au.esun3d.com/media/esun/catalog/certification/product/TPU-95A/eSUN_TPU-95A_Filament_TDS_V4.0.pdf#page=2',{ace:'external'})

const sun='https://www.sunlu.com/wiki/general-filament'
line('SUNLU','PLA','PLA',[185,230],[50,60],205,55,'Textured PEI.',sun)
for (const variant of ['PLA+','PLA+2.0']) line('SUNLU','PLA',variant,[205,245],[50,60],215,55,'Textured PEI. Dry at 50°C.',sun)
line('SUNLU','PLA','PLA Classic',[200,260],[50,60],215,55,'Classic formula only.',sun)
line('SUNLU','PLA','APLA',[200,240],[50,60],210,55,'APLA formula only.',sun)
line('SUNLU','PETG','PETG',[240,260],[50,70],250,70,'Separate dryer at 60–65°C.',sun)
line('SUNLU','PETG','PETG 2.0',[230,240],[70,80],235,75,'50–100 mm/s. At 100–200 mm/s the range changes to 240–270°C.',sun)
line('SUNLU','ABS','ABS',[250,290],[80,100],260,90,'Separate dryer at 80°C.',sun)
line('SUNLU','PLA','Silk PLA',[210,230],[50,60],225,55,'50–200 mm/s.','https://uk.store.sunlu.com/products/silk-3d-printer-filament-1kg-2-2lbs',{ace:'external'})

const elegoo='https://uk.elegoo.com/products/3-kg-filament-spool'
const bundle='https://uk.elegoo.com/collections/edm-excluded/products/multi-color-250-g-filament-bundle'
line('ELEGOO','PLA','PLA',[190,230],[35,65],205,55,'Below 300 mm/s. Check spool fit.',elegoo)
line('ELEGOO','PLA','PLA Plus',[200,230],[35,65],210,55,'Below 280 mm/s.',elegoo)
line('ELEGOO','PLA','Rapid PLA Plus',[200,230],[35,65],215,55,'Below 600 mm/s advertised. Observe printer flow limits.',elegoo)
line('ELEGOO','PETG','PETG',[230,260],[65,75],250,70,'Below 250 mm/s.',elegoo)
line('ELEGOO','PETG','Rapid PETG',[240,270],[65,75],250,70,'Below 600 mm/s advertised. Observe printer flow limits.',elegoo)
line('ELEGOO','PLA','PLA Matte',[190,230],[35,65],210,55,'Below 300 mm/s. Check small spool fit.',bundle)
line('ELEGOO','PLA','PLA Silk',[190,230],[35,65],225,55,'Below 220 mm/s. Hardened steel ≥0.4 mm specified.',bundle,{ace:'external',requiresSteel:true,extraUrl:'https://uk.elegoo.com/products/silk-pla-filament-1-75mm-colored-10kg'})
line('ELEGOO','TPU','Rapid TPU 95A',[200,230],[30,45],215,45,'External feed only.','https://uk.elegoo.com/products/rapid-tpu-95a-filament-5-kg?variant=51416958435609',{ace:'external'})

const poly='https://wiki.polymaker.com/polymaker-products/more-about-our-products/documents/technical-data-sheets/'
line('Polymaker','PLA','PolyLite PLA',[190,230],[25,60],205,55,'50–200 mm/s. Textured PEI, glue if needed.',poly+'pla/polylite-tm-pla',
  {colourUrl:'https://shop.polymaker.com/products/polylite-pla?variant=44327067451449',colours:{Black:'#030305',White:'#DDD7D3',Red:'#D90102',Green:'#30A45F',Blue:'#013178'}})
line('Polymaker','PLA','PolyLite PLA Pro',[190,220],[30,60],210,55,'30–70 mm/s. BuildTak, glass or blue tape specified. Confirm plate.',poly+'pla/polylite-tm-pla-pro')
line('Polymaker','PLA','Panchroma Matte PLA',[190,230],[25,60],210,55,'Confirm exact product label.','https://shop.polymaker.com/products/matte-pla?variant=43631458091065')
line('Polymaker','PLA','Panchroma Silk PLA',[190,230],[25,60],225,55,'External feed recommended.','https://shop.polymaker.com/en-eu/products/silk-pla',{ace:'external'})
line('Polymaker','PETG','PolyLite PETG',[230,260],[70,80],245,75,'50–100 mm/s.',poly+'petg-pet/polylite-tm-petg')
line('Polymaker','PETG','PETG',[240,260],[80,80],250,80,'TDS dated 17 Nov 2025. New formula only.','https://polymaker.com/wp-content/uploads/lana-downloads/TDS_Polymaker_PETG_V2.0_2025-11-17.pdf')
line('Polymaker','ABS','PolyLite ABS',[245,265],[90,100],250,90,'50–200 mm/s. Textured PEI, glue if needed.',poly+'abs-asa/polylite-tm-abs')
line('Polymaker','ASA','ASA',[230,260],[75,95],250,90,'50–200 mm/s. Textured PEI, glue if needed.',poly+'abs-asa/polymaker-tm-asa')
line('Polymaker','TPU','PolyFlex TPU95',[210,230],[25,60],215,55,'30–50 mm/s.',poly+'tpu/polyflex-tm-tpu95',{ace:'external'})

const jayo='https://store.jayo3d.com/products/pla-pla-plus-5kg-large-spool-3d-printer-filament'
const jayoGuide='https://store.jayo3d.com/products/pla-matte-5kg-large-spool-3d-printer-filament-copy'
line('JAYO','PLA','PLA',[200,230],[50,65],205,55,'50–100 mm/s. Oversize reels require external feed.',jayo)
line('JAYO','PLA','PLA+',[210,235],[55,65],215,55,'Oversize reels require external feed.',jayo)
line('JAYO','PETG','PETG',[220,230],[60,70],225,70,'Confirm formula on the label.',jayoGuide)
line('JAYO','ABS','ABS',[250,260],[80,100],250,90,'40–60 mm/s.',jayoGuide)
line('ERYONE','PLA','Standard PLA',[190,220],[55,70],205,55,'30–100 mm/s.','https://eryone3d.com/products/pla-filament')
line('ERYONE','PETG','Transparent PETG',[215,230],[80,100],225,80,'40–80 mm/s. Check label. Source °F conversion is inconsistent.','https://uk.eryone3d.com/products/petg-filament')
line('Overture','PLA','High Speed PLA',[190,220],[25,60],205,55,'Up to 300 mm/s. Dry at 50°C for 7 h.','https://overture3d.com/products/overture-pla',{colours:{White:'#FFFEFA',Black:'#000000',Red:'#E9301E',Blue:'#033877'}})
line('Overture','PETG','High Speed PETG',[230,260],[65,70],245,70,'Below 300 mm/s. Separate dryer at 60°C for 5 h.','https://overture3d.com/en-gb/products/overture-high-speed-petg?variant=42224802758910',{colours:{Transparent:'#E8F4F8','Light Gray':'#D5D8DD','Digital Blue':'#0378D0'}})
line('Overture','PETG','New PETG',[230,260],[80,90],250,80,'New formula only.','https://overture3d.com/en-eu/blogs/overture-blogs/introducing-overture3d-new-petg-filament')

const cr='https://store.creality.com/blogs/all/creality-3d-printer-filaments-type-parameter'
for(const v of ['CR-PLA','CR-PLA Matte','Ender PLA','Ender PLA+']) line('Creality','PLA',v,[190,230],[0,60],200,50,'50 mm/s. Unheated bed allowed.',cr)
line('Creality','PLA','CR-Silk',[190,230],[50,60],200,50,'50 mm/s.',cr,{ace:'external'})
line('Creality','PETG','CR-PETG',[230,250],[60,100],240,90,'50 mm/s.',cr)
line('Creality','TPU','CR-TPU',[210,240],[50,50],225,50,'15 mm/s.',cr,{ace:'external'})
line('Creality','ABS','CR-ABS',[220,260],[90,110],240,100,'50 mm/s.',cr)
line('Creality','ASA','HP-ASA',[240,260],[80,110],250,80,'50 mm/s.',cr)

line('Geeetech','PLA','PLA',[185,215],[25,60],205,55,'197 × 59 mm reel is narrower than the original ACE specification. Check fit.','https://www.geeetech.com/en-gb/collections/pla/products/pla-3d-printer-filament-1-75mm-1kg-roll')
line('Geeetech','PETG','PETG',[220,240],[80,90],235,80,'Confirm the exact reel.','https://www.geeetech.com/products/petg-3d-printer-filament-1-75mm-1kg-roll?variant=49948736389368')
line('AMOLEN','PLA','Basic Silk',[210,240],[30,65],225,55,'Below 200 mm/s.','https://www.amolen.com/products/pla-silk-basic',{ace:'external'})
line('Bambu','PLA','PLA Basic',[190,230],[35,45],205,45,'With glue. Check plate. AMS fit does not establish ACE fit.','https://bambu-lab-uk.myshopify.com/products/pla-basic-filament')
line('Bambu','PETG','PETG HF',[230,260],[65,75],250,70,'Dry before use. With glue.','https://bambu-lab-uk.myshopify.com/products/petg-hf')
line('Prusament','PLA','PLA',[200,220],[40,60],210,55,'TDS dated 16 Feb 2022. Powder coated, satin or smooth PEI. Up to 200 mm/s.','https://prusament.com/wp-content/uploads/2022/10/PLA_Prusament_TDS_2021_10_EN.pdf')
line('Prusament','PETG','PETG',[240,260],[70,90],250,80,'Textured or satin plate. Glue separator on smooth PEI.','https://prusament.com/wp-content/uploads/2022/10/PETG_Prusament_TDS_2021_10_EN.pdf')
line('HATCHBOX','PLA','Black PLA',[180,220],null,200,null,'Heated bed optional. No bed range verified.','https://www.hatchbox3d.com/products/3d-pla-1kg1-75-blk',{pigment:'Black'})
line('HATCHBOX','PLA','White Matte PLA',[210,230],null,220,null,'Heated bed optional. No bed range verified.','https://www.hatchbox3d.com/products/3d-pla-1kg1-75-mat-wht',{pigment:'White'})
line('Flashforge','PLA','HS PLA',[190,240],[25,60],210,55,'60–350 mm/s. Higher speeds need higher temperatures.','https://uk.flashforge.com/products/hs-pla')
line('Fiberlogy','PLA','EASY PLA',[200,230],[50,70],210,60,'White pigment requires at least 230°C. Verify the label.','https://fiberlogy.com/wp-content/uploads/2017/02/TDS-EASY-PLA.pdf',{extraUrl:'https://fiberlogy.com/en/filaments/pla-en/easy-pla-en/'})
line('Fiberlogy','PETG','EASY PET-G',[220,250],[90,90],240,90,'Strong adhesion. Check the plate.','https://mrkarch.fiberlogy.com/wp-content/uploads/2021/12/FIBERLOGY_EASY_PET_G_TDS.pdf')
line('colorFabb','PLA','PLA/PHA',[195,220],[50,60],205,55,'40–100 mm/s. Guide dated 28 Jul 2026.','https://support.colorfabb.com/hc/en-150/articles/14729133442577-PLA-PHA-Printer-Settings')
line('colorFabb','PETG','PETG',[235,255],[70,80],245,75,'30–50 mm/s. Guide dated 28 Jul 2026.','https://support.colorfabb.com/hc/en-150/articles/14729329957393-PETG-Printer-Settings')
line('FormFutura','PLA','EasyFil PLA',[190,230],[50,70],205,55,'Medium speed.','https://b2b.formfutura.com/sale/easyfil-pla')
line('3DJAKE','PLA','ecoPLA',[195,215],[0,60],205,55,'Own-brand product. Bed may be unheated.','https://www.3djake.uk/3djake/ecopla-red?sai=1950')
line('TECBEARS','PLA','PLA',[200,210],[50,60],205,55,'50–100 mm/s. At 100–200 mm/s use the 210–240°C range.','https://store.tecbears.com/')
line('TECBEARS','PETG','PETG',[230,240],[60,70],235,65,'50–100 mm/s. With glue the page says 60–65°C bed. At 100–200 mm/s the nozzle range is 240–260°C.','https://store.tecbears.com/collections/new-customer/products/tecbears-petg-3d-printing-filament-1-75mm-1kg-spool2-2-lbs')
line('Sovol','PLA','Silk PLA',[200,240],[50,60],225,55,'50–300 mm/s.','https://sovol.uk/collections/pla-filament/products/sovol-3d-printer-silk-1-75mm-pla-filament-1kg-roll?variant=44379937341485',{ace:'external'})

export const namesOnly = ['Amazon Basics','GIANTARM']
export const brands = [...new Set([...products.map(x=>x.brand),...namesOnly])].sort((a,b)=>a.localeCompare(b))
export const families = ['PLA','PETG','ABS','ASA','TPU','TPE','PVA','HIPS','PC','PA','PP']
