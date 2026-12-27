"""Run from repo root with Node 24, Python Playwright, Chromium and PyMuPDF."""
import json, subprocess, os, pathlib, fitz
from playwright.sync_api import sync_playwright

out=pathlib.Path('evidence')
out.mkdir(exist_ok=True)
inventory=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {validate,fresh} from './state.mjs'
import assert from 'node:assert/strict'
const s=fresh()
s.configured=true
for(const [material,colour,hex] of [['PLA','Midnight blue','#142849'],['PETG','Signal yellow','#FFDD00'],['PETG','Forest green','#286043'],['TPU','<red> & '+ 'X'.repeat(70),'#FF1010']])
  s.profiles.push({id:crypto.randomUUID(),brand:'Demo',material,variant:'',colour,hex,printerHex:hex,finish:'solid',bands:[],ace:'unknown',notes:'',history:[]})
for(let i=49;i>0;i--) s.reels.push({id:crypto.randomUUID(),profile:s.profiles[i===49?3:(i-1)%3].id,
  code:({1:'001',2:'B7',3:'X'})[i]||'A'+String(i).padStart(2,'0'),left:100,life:'new',location:'storage',note:'',override:null})
validate(s)
const duplicate=structuredClone(s)
duplicate.reels[0].code='001'
assert.throws(()=>validate(duplicate),/already in use/)
console.log(JSON.stringify(s))
"""]))
codes=[r['code'] for r in inventory['reels'][::-1]]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=browser.new_page(viewport={'width':1100,'height':810})
    p.set_default_timeout(3000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    def serve(route):
        path=route.request.url.removeprefix('http://localhost/')
        if route.request.method!='GET':
            errors.append(route.request.method)
            return route.abort()
        if path=='api/state':
            return route.fulfill(json={'inventory':inventory,'revision':1,'recovery':[]})
        file=pathlib.Path('web')/(path or 'index.html')
        if file.is_file(): return route.fulfill(path=file)
        return route.abort()
    p.route('**/*',serve)
    p.add_init_script("""window.print=()=>window.printCalls++
      window.printCalls=0
      const original=Response.prototype.json
      Response.prototype.json=async function(){
        const data=await original.call(this)
        if(data.inventory) (window.snapshots??=[]).push(data.inventory)
        return data
      }""")
    p.goto('http://localhost/#collection')
    click=lambda act:p.locator('[data-act="'+act+'"]').first.click()
    click('labels')
    picks=p.locator('[name=pick]')
    assert picks.count()==49 and p.evaluate('printCalls')==0
    assert p.locator('.reel-label b').all_text_contents()==codes
    def pdf(name,expected):
        data=p.pdf(prefer_css_page_size=True)
        (out/name).write_bytes(data)
        doc=fitz.open(stream=data,filetype='pdf')
        assert len(doc)==(len(expected)+47)//48,len(doc)
        for i,page in enumerate(doc):
            ids=[s['text'].strip() for b in page.get_text('dict')['blocks'] for l in b['lines'] for s in l['spans'] if s['size']>25]
            print(page.rect,len(ids),ids[:4])
            assert ids==expected[i*48:(i+1)*48],ids
            assert abs(page.rect.width-595)<2 and abs(page.rect.height-842)<2
            assert all(page.rect.contains(fitz.Rect(w[:4])) for w in page.get_text('words'))
            assert 'Collection' not in page.get_text()
        assert not p.locator('#label-sheet').count()
    rect=p.locator('.reel-label').first.bounding_box()
    assert all(abs(rect[k]*25.4/96-mm)<0.1 for k,mm in [('width',44),('height',22)])
    assert p.locator('.reel-label span:last-child').last.evaluate('el=>el.scrollWidth>el.clientWidth && getComputedStyle(el).textOverflow==="ellipsis"')
    pdf('full.pdf',codes)
    master=p.locator('[name=all]')
    master.uncheck()
    assert p.locator('[data-act=printLabels]').is_disabled()
    master.check()
    master.uncheck()
    for i in range(5): picks.nth(i).check()
    assert master.evaluate('el=>el.indeterminate')
    p.screenshot(path=out/'preview.png')
    click('printLabels')
    assert p.evaluate('printCalls')==1
    pdf('sample.pdf',codes[:5])
    p.get_by_role('button',name='Cancel',exact=True).click()
    assert not p.locator('dialog').is_visible()
    p.set_viewport_size({'width':320,'height':640})
    p.fill('#find','001')
    click('labels')
    assert picks.count()==1
    assert p.evaluate("""[document.documentElement,...document.querySelectorAll('.drawer-body,.reel-label,.reel-label b')].every(el=>el.scrollWidth<=el.clientWidth+1)""")
    p.keyboard.press('Escape')
    assert p.input_value('#find')=='001'
    assert not p.evaluate('spoolHasChanges()')
    assert all(s==inventory for s in p.evaluate('snapshots'))
    assert not errors,errors
    browser.close()
    print('PASS')
