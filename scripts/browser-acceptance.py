"""Optional graphical acceptance harness; no application dependency changes.
Run against a freshly built independent frontend using Python Playwright.
All accounts and wallet records are disposable and held in memory.
"""
import subprocess, json, pathlib, time, base64, hmac, struct, hashlib, re, sys, os, argparse, tempfile
from playwright.sync_api import sync_playwright, expect
root=pathlib.Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--report-dir', type=pathlib.Path, help='Directory for synthetic screenshots and JSON evidence (default: a temporary directory).')
parser.add_argument('--require-emerald-art', action='store_true', help='Require the eleven V02 private runtime derivatives to load.')
args=parser.parse_args()
out=(args.report_dir or pathlib.Path(tempfile.mkdtemp(prefix='aurum-browser-'))).resolve()
out.mkdir(parents=True, exist_ok=True)
if not (root/'dist/independent/index.html').is_file():
 sys.exit('Build the independent app first: cd independent-web && npm run build')
print('Browser evidence:',out,flush=True)
password='Synthetic-qa-fixture-only-1234'
server_code="""
import {openAuth} from './independent/auth.mjs';
import {openStore} from './independent/store.mjs';
import {createLocalApi} from './independent/http.mjs';
import {totp} from './independent/totp.mjs';
import {resolve} from 'node:path';
const auth=openAuth(),store=openStore();
const pwd='Synthetic-qa-fixture-only-1234';
for(const [username,role] of [['qa-player','player'],['qa-operator','operator'],['qa-mfa','player'],['qa-other','player']])auth.provision({username,password:pwd,role});
const secret=auth.beginMfa('qa-mfa');
function decode(s){let bits=0,v=0,b=[];for(const c of s){v=(v<<5)|'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c);bits+=5;if(bits>=8){b.push((v>>>(bits-8))&255);bits-=8}}return Buffer.from(b)}
const prior=Date.now()-30000; if(!auth.confirmMfa('qa-mfa',totp(decode(secret),Math.floor(prior/30000)),prior))throw Error('Synthetic MFA setup failed');
const server=createLocalApi({auth,store,staticRoot:resolve('dist/independent')});
server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({port:server.address().port,secret})));
process.on('SIGTERM',()=>server.close(()=>{auth.close();store.close();process.exit(0);}));
"""
proc=subprocess.Popen(['node','--input-type=module','-e',server_code],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
results=[]; networks=[]; errors=[]; violations=[]; failed=[]; consoles=[]
def step(name,fn):
 try:
  details=fn(); results.append({'name':name,'status':'pass','detail':details}); print('PASS',name,details or '',flush=True)
 except Exception as e:
  msg=str(e).split('\n')[0][:300]; results.append({'name':name,'status':'fail','detail':msg}); print('FAIL',name,msg,flush=True)
def require(condition,msg):
 if not condition: raise AssertionError(msg)
def mfa_code(secret):
 key=base64.b32decode(secret+'='*((8-len(secret)%8)%8)); mac=hmac.new(key,struct.pack('>Q',int(time.time())//30),hashlib.sha1).digest(); offset=mac[-1]&15
 return str((struct.unpack('>I',mac[offset:offset+4])[0]&0x7fffffff)%1000000).zfill(6)
try:
 setup=json.loads(proc.stdout.readline()); base='http://127.0.0.1:'+str(setup['port'])
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('AURUM_CHROMIUM_EXECUTABLE') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  def new_context(width=1440,height=900,reduced='no-preference'):
   ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion=reduced,accept_downloads=True)
   def route(r):
    u=r.request.url
    if u.startswith(base+'/') or u.startswith(('data:','blob:')): r.continue_()
    else: violations.append(u);r.abort()
   ctx.route('**/*',route)
   p=ctx.new_page();p.set_default_timeout(6000)
   p.on('response',lambda r:networks.append({'url':r.url.replace(base,''),'status':r.status,'kind':r.request.resource_type}))
   p.on('pageerror',lambda e:errors.append(str(e)[:400]))
   p.on('console',lambda m:consoles.append({'type':m.type,'text':m.text[:300]}))
   p.on('requestfailed',lambda r:failed.append({'url':r.url.replace(base,''),'failure':r.failure}))
   return ctx,p
  def login(p,user,code=None):
   p.goto(base+'/'); p.get_by_label('Username',exact=True).fill(user);p.get_by_label('Password',exact=True).fill(password)
   if code:p.get_by_label('Authenticator code (if enrolled)').fill(code)
   p.get_by_role('button',name='Sign in',exact=True).click()
   expect(p.get_by_role('navigation',name='Main navigation')).to_be_visible()
  def nav(p,name):
   p.get_by_role('navigation',name='Main navigation').get_by_role('button',name=name,exact=True).click()
  def page_check(p,label,screens=False):
   p.wait_for_timeout(120); info=p.evaluate("""() => ({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,heading:document.querySelector('main h1')?.innerText,active:document.querySelector('[aria-current=page]')?.innerText})""")
   if screens:p.screenshot(path=str(out/(label+'.png')),full_page=True,animations='disabled')
   require(info['scroll']<=info['width']+1, f"horizontal overflow {info['scroll']} > {info['width']} ({label})");return info
  ctx,p=new_context()
  def signin():
   p.goto(base+'/');expect(p.get_by_role('heading',name='Private development')).to_be_visible();p.screenshot(path=str(out/'desktop-login.png'),animations='disabled');
   p.keyboard.press('Tab');require(p.evaluate("document.activeElement !== document.body"),'No keyboard focus')
   login(p,'qa-player');expect(p.get_by_text('The casino floor',exact=True)).to_be_visible();expect(p.get_by_text('YOUR GOLD COINS',exact=True)).to_be_visible()
   return page_check(p,'desktop-floor',True)
  step('desktop login and floor',signin)
  def unapproved():
   for n in ['Emerald Vault','Champagne Blackjack','Rouge Roulette','Sapphire Reef']:
    nav(p,n);expect(p.get_by_role('heading',name='Play unavailable')).to_be_visible();expect(p.get_by_text('An operator must confirm adult tester eligibility.')).to_be_visible()
  step('unapproved player blocked in all rooms',unapproved)
  def filter_rooms():
   nav(p,'Casino floor'); p.get_by_role('button',name='Slots',exact=True).click();expect(p.locator('.ah-game-card')).to_have_count(1);p.get_by_role('button',name='All games',exact=True).click();p.get_by_label('Search games').fill('Sapphire');expect(p.locator('.ah-game-card')).to_have_count(1);p.get_by_label('Search games').fill('nonexistent');expect(p.get_by_text('No rooms match this search.',exact=False)).to_be_visible();p.get_by_label('Search games').fill('');expect(p.locator('.ah-game-card')).to_have_count(4)
  step('floor filters and search',filter_rooms)
  opctx,op=new_context()
  def approve():
   login(op,'qa-operator');expect(op.get_by_role('heading',name='Operator lounge')).to_be_visible();require(op.get_by_role('navigation').get_by_role('button',name='Emerald Vault').count()==0,'operator game nav leaked')
   nav(op,'Operations');op.get_by_label('Player username').fill('qa-player');expect(op.get_by_role('button',name='Approve tester')).to_be_disabled();op.get_by_label('I independently verified this tester is at least 21 years old.').check();op.get_by_role('button',name='Approve tester').click();expect(op.get_by_text('Approval recorded.',exact=True)).to_be_visible();return page_check(op,'desktop-operator',True)
  step('operator role and synthetic tester approval',approve)
  def room_views():
   nav(p,'Emerald Vault');p.get_by_role('button',name='Refresh eligibility').click();expect(p.get_by_role('button',name=re.compile('Spin ·'))).to_be_visible()
   for n in ['Emerald Vault','Champagne Blackjack','Rouge Roulette','Sapphire Reef']:
    nav(p,n);expect(p.get_by_role('heading',name=n,exact=True)).to_be_visible();page_check(p,'desktop-'+n.lower().replace(' ','-'),True)
  step('approved room UI and desktop bounds',room_views)
  emerald_assets=['treasury-v03','cabinet-v03','control-rail-v03','control-v02']+['symbol-'+v+'-v02' for v in ['wild','crown','seven','diamond','club','heart','spade']]
  def emerald_artwork():
   nav(p,'Emerald Vault')
   expect(p.locator('.ev-reel-column')).to_have_count(5)
   expect(p.locator('.ev-reel-cell')).to_have_count(15)
   expect(p.locator('.ev-reel-cell[aria-label]')).to_have_count(15)
   expect(p.locator('.ev-symbol-name')).to_have_count(0)
   require('cabinet-v03.webp' in p.locator('.ev-cabinet-art').evaluate('el=>getComputedStyle(el).backgroundImage'),'Wrong cabinet source')
   require('treasury-v03.webp' in p.locator('.ah-emerald-vault').evaluate('el=>getComputedStyle(el).backgroundImage'),'Wrong treasury source')
   spin=p.get_by_role('button',name=re.compile('Spin ·'))
   bounds=spin.bounding_box()
   require(bounds is not None and bounds['y']+bounds['height']<=p.viewport_size['height'],'Desktop spin control below first screen')
   expect(p.locator('.ev-rules')).not_to_have_attribute('open','')
   p.locator('.ev-rules summary').click()
   expect(p.get_by_text('Multipliers are paid per line',exact=False)).to_be_visible()
   p.locator('.ev-rules summary').click()
   if args.require_emerald_art:
    for asset in emerald_assets:
     require(p.request.get(base+'/room-art/emerald/'+asset+'.webp').status==200,'Missing private asset: '+asset)
    expect(p.locator('.ev-symbol-image.is-loaded')).to_have_count(15)
   p.screenshot(path=str(out/'desktop-emerald-v03.png'),full_page=False,animations='disabled')
   return {'required_art':args.require_emerald_art,'visible_cells':15}
  step('Emerald V03 cabinet, controls, paytable and optional private artwork',emerald_artwork)
  def games():
   nav(p,'Emerald Vault');spin=p.get_by_role('button',name=re.compile('Spin ·'));expect(spin).to_be_enabled()
   with p.expect_response(lambda r:'/api/games/slots' in r.url or '/api/slots' in r.url) as response:spin.click()
   require(response.value.status==200 and response.value.json().get('ok') is True,'slot API did not succeed');expect(spin).to_be_enabled(timeout=10000)
   outcome=response.value.json()
   expect(p.locator('.ev-reel-cell')).to_have_count(15)
   rendered=p.locator('.ev-reel-cell').evaluate_all("els=>els.map(el=>el.dataset.symbol)")
   require(rendered==[symbol for column in outcome['reels'] for symbol in column],'Rendered symbols differed from server result')
   winners={(i,row) for line in outcome['lines'] for i,row in enumerate(line['rows'][:line['count']])}
   expect(p.locator('.ev-reel-cell[data-winning=true]')).to_have_count(len(winners))
   nav(p,'Champagne Blackjack');deal=p.get_by_role('button',name=re.compile('Deal ·'));expect(deal).to_be_enabled()
   with p.expect_response(lambda r:'blackjack' in r.url and r.request.method=='POST') as response:deal.click()
   require(response.value.status==200,'deal failed');p.wait_for_timeout(750)
   stand=p.get_by_role('button',name='Stand',exact=True)
   if stand.is_visible():
    with p.expect_response(lambda r:'blackjack' in r.url and r.request.method=='POST') as response: stand.click()
    require(response.value.status==200,'stand failed')
   nav(p,'Rouge Roulette');p.get_by_role('button',name='0',exact=True).click();spin=p.get_by_role('button',name=re.compile('Spin ·'));expect(spin).to_be_enabled()
   with p.expect_response(lambda r:'roulette' in r.url and r.request.method=='POST') as response:spin.click()
   require(response.value.status==200 and response.value.json().get('ok') is True,'roulette failed');expect(spin).to_be_disabled();expect(p.get_by_role('button',name='0',exact=True)).to_be_enabled()
  step('one simulated command per table / slot',games)
  def fish():
   nav(p,'Sapphire Reef');p.get_by_role('button',name='Start practice').click()
   for i in range(6):p.locator('.ah-fish-target').first.click()
   expect(p.get_by_role('heading',name='Reef cleared')).to_be_visible();expect(p.get_by_text('6 / 6',exact=True)).to_be_visible()
  step('free arcade practice completed',fish)
  def wallet():
   nav(p,'Wallet');expect(p.get_by_role('heading',name='Wallet & activity')).to_be_visible();expect(p.get_by_text(re.compile('Balance: .*Reconciled'))).to_be_visible()
   with p.expect_download() as dl:p.get_by_role('button',name='Export activity').click()
   data=json.loads(pathlib.Path(dl.value.path()).read_text());require(data['currency']=='simulated GC','export currency');require(len(data['entries'])>=1,'missing entries');return {'entries':len(data['entries'])}
  step('wallet reconciliation and export',wallet)
  def support():
   nav(p,'Concierge');p.get_by_label('Subject').fill('Synthetic QA case');p.get_by_label('Message',exact=True).fill('Synthetic local browser acceptance test.');p.get_by_role('button',name='Open case').click();expect(p.get_by_role('heading',name='Synthetic QA case')).to_be_visible()
   nav(op,'Concierge');op.get_by_role('button',name=re.compile('Synthetic QA case')).click();op.get_by_label('Reply').fill('Synthetic operator acknowledgement.');op.get_by_label('Status').select_option('resolved');op.get_by_role('button',name='Send reply').click();expect(op.get_by_text('Synthetic operator acknowledgement.',exact=True)).to_be_visible()
   p.get_by_role('button',name='Refresh cases').click();expect(p.get_by_text('Synthetic operator acknowledgement.',exact=True)).to_be_visible()
  step('support case, operator reply and resolution',support)
  def pref():
   nav(p,'Player controls');p.get_by_label('Session reminder').select_option('15');p.get_by_role('button',name='Save preferences').click();expect(p.get_by_text('Preferences saved.')).to_be_visible()
   p.reload();expect(p.get_by_role('navigation')).to_be_visible();nav(p,'Player controls');expect(p.get_by_label('Session reminder')).to_have_value('15')
  step('preferences persist after reload',pref)
  def responsive():
   for w,h in [(768,1024),(360,800)]:
    p.set_viewport_size({'width':w,'height':h})
    for n in ['Casino floor','Emerald Vault','Champagne Blackjack','Rouge Roulette','Sapphire Reef','Wallet','Player controls','Concierge','Rules']:
     nav(p,n); label=f"{w}-"+n.lower().replace(' ','-')
     try: info=page_check(p,label, w==360 or n=='Casino floor');results.append({'name':label,'status':'pass','detail':info})
     except Exception as e: results.append({'name':label,'status':'fail','detail':str(e)});print('FAIL',label,str(e),flush=True)
   p.set_viewport_size({'width':320,'height':800})
   nav(p,'Rouge Roulette')
   def narrow_roulette():
    info=page_check(p,'320-rouge-roulette',True)
    container=p.locator('.ah-room-roulette + .grid .overflow-x-auto').first
    require(container.evaluate('el=>el.scrollWidth>el.clientWidth'),'Roulette board no longer has local scrolling')
    container.evaluate('el=>el.scrollLeft=el.scrollWidth')
    require(container.evaluate('el=>el.scrollLeft>0'),'Roulette board cannot scroll to far numbers')
    return info
   step('320px roulette board scrolls locally',narrow_roulette)
  responsive()
  def reduced():
   p.emulate_media(reduced_motion='reduce');nav(p,'Casino floor');require(p.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"),'media emulation mismatch');require(p.locator('.ah-nav').first.evaluate("el=>getComputedStyle(el).transitionDuration")== '0s','transition not reduced')
   nav(p,'Sapphire Reef');p.get_by_role('button',name='Start practice').click();target=p.locator('.ah-fish-target').first;target.focus();p.keyboard.press('Enter');expect(p.locator('.ah-fish-target')).to_have_count(5)
  step('reduced motion and keyboard target interaction',reduced)
  def controls():
   nav(p,'Player controls');p.get_by_role('button',name='24-hour break').click();expect(p.get_by_text('24-hour break started.')).to_be_visible();nav(p,'Emerald Vault');expect(p.get_by_text('Your requested break is active.')).to_be_visible()
   nav(p,'Player controls');p.once('dialog',lambda d:d.accept());p.get_by_role('button',name='Self-exclude for 30 days').click();expect(p.get_by_text('30-day self-exclusion started.')).to_be_visible();nav(p,'Sapphire Reef');expect(p.get_by_text('Your self-exclusion is active.')).to_be_visible()
  step('break and self-exclusion UI gates',controls)
  def logout():
   p.get_by_role('button',name='Sign out').click();expect(p.get_by_role('heading',name='Private development')).to_be_visible();require(p.request.get(base+'/api/wallet').status==401,'wallet still authenticated');p.reload();expect(p.get_by_role('heading',name='Private development')).to_be_visible()
  step('logout revokes browser session',logout)
  mfactx,mfa=new_context(360,800)
  def mfa_check():
   mfa.goto(base+'/');mfa.get_by_label('Username',exact=True).fill('qa-mfa');mfa.get_by_label('Password',exact=True).fill(password);mfa.get_by_role('button',name='Sign in',exact=True).click();expect(mfa.get_by_role('alert')).to_contain_text('Invalid credentials')
   login(mfa,'qa-mfa',mfa_code(setup['secret']));return page_check(mfa,'mobile-mfa-logged-in',False)
  step('synthetic MFA browser login',mfa_check)
  step('no attempted external network',lambda:require(not violations,str(violations)))
  step('no uncaught browser exceptions',lambda:require(not errors,str(errors)))
  def expected_statuses():
   unexpected=[n for n in networks if n['status']>=400 and not
    (n['status']==401 and n['url'] in ('/api/session','/api/login','/api/wallet')) and not
    (n['status']==404 and n['url'] in ('/assets/aurum-slots.png','/assets/aurum-blackjack.png','/assets/aurum-roulette.png','/room-art/emerald/cover.webp','/room-art/emerald/gallery.webp')) and not
    (n['status']==404 and not args.require_emerald_art and n['url'] in ['/room-art/emerald/'+name+'.webp' for name in emerald_assets])]
   require(not unexpected,str(unexpected))
  step('no unexpected HTTP errors',expected_statuses)
  for c in [ctx,opctx,mfactx]:c.close()
  browser.close()
finally:
 proc.terminate()
 try:proc.wait(timeout=5)
 except subprocess.TimeoutExpired:proc.kill()
 summary={'results':results,'networks':networks,'external':violations,'page_errors':errors,'failed':failed,'console':consoles}
 (out/'browser-results.json').write_text(json.dumps(summary,indent=2))
 print('SUMMARY',sum(r['status']=='pass' for r in results),'passed',sum(r['status']=='fail' for r in results),'failed',len(networks),'responses',len(violations),'external attempts',flush=True)

if any(r['status']=='fail' for r in results): sys.exit(1)
