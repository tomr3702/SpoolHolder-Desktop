import os,sys,json,sqlite3,tempfile,subprocess,secrets,uuid
from pathlib import Path
from playwright.sync_api import sync_playwright
def fixture(codes,note):
    profile=dict(id=str(uuid.uuid4()),brand='Example',material='PLA',variant='',colour='Blue',hex='#0000FF',finish='solid',bands=[],printerHex='#0000FF',ace='unknown',notes='',history=[])
    reels=[dict(id=str(uuid.uuid4()),code=c,profile=profile['id'],left=100,life='new',location='storage',note=note,override=None) for c in codes]
    return dict(format='spool-holder',version=1,exportedAt='2026-01-01T00:00:00Z',inventory=dict(version=1,configured=True,aces=1,mode='ace',box=[],nozzles=[],profiles=[profile],reels=reels))
def start():
    global proc,p,browser,proxy
    key=secrets.token_hex(32)
    proc=subprocess.Popen(['node','server.mjs','--desktop'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=dict(os.environ,LOCALAPPDATA=root))
    proc.stdin.write(key+'\n');proc.stdin.flush()
    ready=proc.stdout.readline();assert ready.startswith('READY '),ready
    url='http://127.0.0.1:'+ready.split()[1]
    # Emulate the desktop host's header injection for navigation and downloads.
    import http.server,http.client,threading
    class Bridge(http.server.BaseHTTPRequestHandler):
        def log_message(self,*a): pass
        def do_GET(self):
            h=dict(self.headers)
            h['Host']=url[7:]
            if self.headers.get('Host')!=local[7:] or self.headers.get('Origin',local)!=local or not self.path.startswith('/'):
                return self.send_error(403)
            if 'Origin' in h: h['Origin']=url
            h['X-Spool-Session']=key
            c=http.client.HTTPConnection(url[7:])
            c.request(self.command,self.path,self.rfile.read(int(h.get('Content-Length',0))),h)
            r=c.getresponse();self.send_response(r.status)
            for k,v in r.getheaders():
                if k.lower() not in ('connection','keep-alive','transfer-encoding'): self.send_header(k,v)
            self.end_headers();self.wfile.write(r.read());c.close()
        do_POST=do_GET
    proxy=http.server.ThreadingHTTPServer(('127.0.0.1',0),Bridge)
    local='http://127.0.0.1:'+str(proxy.server_port)
    threading.Thread(target=proxy.serve_forever,daemon=True).start()
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    p=browser.new_page(viewport={'width':980,'height':830})
    p.set_default_timeout(4000)
    p.on('dialog',lambda d:d.accept())
    p.goto(local)
    print('Chromium',browser.version)
def stop():
    proc.stdin.close();proc.wait(timeout=6);browser.close();proxy.shutdown();proxy.server_close()
def click(s): p.locator(s).first.click()
def preview(data,error=None):
    click('[data-act=import]')
    p.locator('input[type=file]').set_input_files(dict(name='synthetic.json',mimeType='application/json',buffer=data if isinstance(data,bytes) else json.dumps(data).encode()))
    click('#importForm button[type=submit]')
    if error:
        msg=p.locator('#importForm .problem:visible').inner_text();assert error in msg,msg
        print('Rejected',msg);click('#importForm [data-act=close]')
    else:
        p.wait_for_selector('#restore')
def commit():
    p.locator('#restore input[name=confirm]').check()
    click('#restore button[type=submit]')
    p.wait_for_selector('#restore',state='hidden')
    click('a[href="#settings"]')
    p.wait_for_selector('a[href="/api/export"]')
def download(path):
    with p.expect_download() as out: click('a[href="/api/export'+path+'"]')
    return json.loads(out.value.path().read_text())
def snapshot():
    with sqlite3.connect(db) as con:
        return [con.execute('select * from '+t+' order by id').fetchall() for t in ['inventory','recovery']]
import fitz
out=Path('evidence')
out.mkdir(exist_ok=True)
def labels(expected,colour,print_sample=False):
    before=snapshot()
    click('a[href="#collection"]')
    click('[data-act=labels]')
    tags=p.locator('.reel-label')
    assert tags.locator('b').all_text_contents()==expected
    assert all(colour in text for text in tags.all_text_contents())
    assert not p.evaluate('spoolHasChanges()')
    if print_sample:
        p.evaluate('() => { window.calls=0; window.print=()=>window.calls++ }')
        click('[data-act=printLabels]')
        assert p.evaluate('window.calls')==1
        data=p.pdf(prefer_css_page_size=True)
        pdf=fitz.open(stream=data,filetype='pdf')
        assert len(pdf)==1 and abs(pdf[0].rect.width-595)<2 and abs(pdf[0].rect.height-842)<2
        assert pdf[0].get_text().splitlines()==[v for code in expected for v in ('SPOOL HOLDER',code,'PLA · '+colour)],pdf[0].get_text()
        (out/'labels.pdf').write_bytes(data)
    p.get_by_role('button',name='Cancel',exact=True).click()
    assert snapshot()==before
    print('Labels',expected,colour,'PDF' if print_sample else 'preview','cancel, SQLite inventory + recovery unchanged')
    click('a[href="#settings"]')
    p.wait_for_selector('[data-act=import]')

a=fixture(['001','B2','Z8'],'original')
b=fixture(['001','C3','Z9'],'incoming')
for data in (a,b):
    data['inventory']['reels'][-1].update(life='empty',left=0)
b['inventory']['profiles'][0].update(colour='Amber',hex='#FFBF00',printerHex='#FFBF00')
with tempfile.TemporaryDirectory() as root,sync_playwright() as pw:
    db=Path(root)/'SpoolHolder/Desktop/spools.sqlite'
    start()
    try:
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        preview(a);commit()
        original=download('')
        assert original['inventory']==a['inventory']
        labels(['B2','001'],'Blue')
        before=snapshot()
        preview(b)
        detail=p.locator('#restore').inner_text()
        for line in ['Added (2): C3, Z9','Replaced (1): 001','Removed (2): B2, Z8']:
            assert line in detail,detail
            print(line)
        click('#restore [data-act=close]')
        assert snapshot()==before
        labels(['B2','001'],'Blue')
        preview(b);commit()
        assert download('')['inventory']==b['inventory']
        labels(['C3','001'],'Amber',True)
        p.reload()
        labels(['C3','001'],'Amber')
        preview(original);commit()
        p.reload()
        assert download('')['inventory']==a['inventory']
        labels(['B2','001'],'Blue')
        assert not errors,errors
        print('PASS import cancel, restore, print, reload, rollback and reload')
    finally:
        stop()
