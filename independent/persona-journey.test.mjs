// DOM-event contract tests in Node, not a browser or visual acceptance test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mountPersonaPreview} from '../independent-web/persona-preview/preview.mjs';

class TestElement{
  constructor(tag,doc){this.tagName=tag;this.doc=doc;this.children=[];this.attrs={};this.events={};this.text='';this.value='';this.hidden=false;}
  setAttribute(key,value){this.attrs[key]=String(value);if(key==='id')this.id=String(value);}
  addEventListener(key,fn){(this.events[key]??=[]).push(fn);}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.text='';this.children=children;}
  get firstChild(){return this.children[0];}
  set textContent(text){this.text=String(text);this.children=[];}
  get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}
  focus(){this.doc.activeElement=this;}
  fire(event){let prevented=false;for(const fn of this.events[event]??[])fn({preventDefault(){prevented=true;}});return prevented;}
}
function descendants(el){return [el,...el.children.flatMap(descendants)];}
function fixture(t){
  const doc={activeElement:null,createElement:tag=>new TestElement(tag,doc)};
  const previous=globalThis.document;globalThis.document=doc;
  const root=doc.createElement('main');const destroy=mountPersonaPreview(root);
  t.after(()=>{destroy();if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
  const nodes=()=>descendants(root);
  const byTag=tag=>nodes().filter(n=>n.tagName===tag);
  const heading=()=>byTag('h1')[0];
  const click=label=>{const b=byTag('button').find(n=>n.textContent===label);assert.ok(b,'missing '+label);b.fire('click');};
  const input=name=>nodes().find(n=>n.attrs.name===name);
  const set=(name,value)=>{const f=input(name);assert.ok(f);f.value=value;f.fire('input');};
  const submit=()=>assert.equal(byTag('form')[0].fire('submit'),true,'default form submission must be prevented');
  const checkScene=(title,asset)=>{assert.equal(heading().textContent,title);assert.equal(doc.activeElement,heading());if(asset)assert.ok(byTag('img').some(n=>n.src==='/persona-art/'+asset+'.webp'));};
  return{root,doc,nodes,byTag,heading,click,input,set,submit,checkScene};
}
test('arrival and gateway offer immediate atelier and salon bypass; no mandatory intro',t=>{
  const f=fixture(t);
  f.checkScene('Welcome aboard AURUM','arrival');assert.equal(f.byTag('form').length,0);
  f.click('Enter AURUM');f.checkScene('The Crystal Gateway','gateway');
  f.click('Back to arrival');f.checkScene('Welcome aboard AURUM','arrival');
  f.click('Go directly to Atelier');f.checkScene('Persona Atelier','atelier');
  assert.equal(f.nodes().filter(n=>n.attrs.name).length,5);
});
test('live plain text, invalid continue, editorial reveal, salon/gallery return and retained edit',t=>{
  const f=fixture(t);f.click('Enter AURUM');f.click('Enter Persona Atelier');
  f.set('displayName','x'.repeat(81));f.submit();
  assert.equal(f.heading().textContent,'Persona Atelier');assert.equal(f.doc.activeElement,f.input('displayName'));
  assert.equal(f.input('displayName').attrs['aria-invalid'],'true');
  f.set('displayName','<b>Fictional Name</b>');f.set('description','An imagined story');f.set('era','retro-future');f.set('attire','silk');f.set('caption','Private caption');
  assert.equal(f.byTag('h2')[0].textContent,'<b>Fictional Name</b>');assert.equal(f.byTag('b').length,0);
  f.submit();f.checkScene('Your editorial reveal','atelier');assert.ok(f.byTag('img').some(n=>n.src==='/persona-art/editorial-gown.webp'));
  f.click('Enter Grand Salon');f.checkScene('Grand Salon','salon');
  f.click('Explore Oceanic Gallery');f.checkScene('Oceanic Gallery','ocean-gallery');
  f.click('Return to Grand Salon');f.checkScene('Grand Salon','salon');
  f.click('Edit persona');assert.equal(f.input('displayName').value,'<b>Fictional Name</b>');assert.equal(f.input('era').value,'retro-future');
  f.click('Clear draft');assert.equal(f.input('displayName').value,'');assert.equal(f.input('era').value,'unspecified');assert.equal(f.doc.activeElement,f.input('displayName'));
  f.submit();f.checkScene('Grand Salon','salon');assert.equal(f.byTag('h2').length,0);
});
test('skip clears even invalid draft; exit and reopen always start without prior identity',t=>{
  const f=fixture(t);f.click('Skip to Grand Salon');f.checkScene('Grand Salon','salon');
  f.click('Create a persona');f.set('displayName','x'.repeat(81));f.click('Skip to Grand Salon');
  f.checkScene('Grand Salon','salon');f.click('Create a persona');assert.equal(f.input('displayName').value,'');
  f.set('displayName','Temporary');f.click('Exit preview');f.checkScene('Preview closed');assert.match(f.root.textContent,/cleared/);
  assert.doesNotMatch(f.root.textContent,/Temporary/);f.click('Return to arrival');f.click('Go directly to Atelier');assert.equal(f.input('displayName').value,'');
});
test('image error fallback still supports navigation; fixed art URLs never contain persona text',t=>{
  const f=fixture(t);const logo=f.byTag('img').find(n=>n.src==='/persona-art/logo.webp');logo.fire('error');assert.equal(logo.hidden,true);
  assert.equal(f.nodes().find(n=>n.className==='scene-wordmark').hidden,false);
  f.byTag('img').find(n=>n.src==='/persona-art/arrival.webp').fire('error');
  f.click('Go directly to Atelier');f.set('displayName','PRIVATE/DO NOT TRANSMIT');f.submit();
  for(const img of f.byTag('img'))assert.match(img.src,/^\/persona-art\/(logo|arrival|gateway|atelier|salon|ocean-gallery|editorial-gown)\.webp$/);
});
