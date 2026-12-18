import {emptyPersonaDraft,ERA_OPTIONS,ATTIRE_OPTIONS} from '../../independent/persona-draft.mjs';
import {inspectPersonaInput,PERSONA_FIELDS,PERSONA_LIMITS} from '../../independent/persona-studio-state.mjs';

const labels={unspecified:'Not selected',historical:'Historical', 'golden-age':'Golden age','modern-vintage':'Modern vintage','retro-future':'Retro future','imagined-future':'Imagined future',mixed:'Mixed eras',tailored:'Tailored',silk:'Silk',velvet:'Velvet',metallic:'Metallic',crystal:'Crystal',botanical:'Botanical',eclectic:'Eclectic'};
const names={displayName:'Fictional name',description:'Persona description',era:'Era inspiration',attire:'Attire inspiration',caption:'Editorial caption'};
let sequence=0;
function el(tag,attrs={},text){const node=document.createElement(tag);for(const [key,value] of Object.entries(attrs)){if(key==='class')node.className=value;else node.setAttribute(key,value);}if(text!==undefined)node.textContent=text;return node;}
function button(text,handler,kind='secondary'){const b=el('button',{type:'button',class:`studio-button ${kind}`},text);b.addEventListener('click',handler);return b;}

// A fixed set of private image slots; no draft values may enter a URL.
const artSlots=new Set(['logo','arrival','gateway','atelier','salon','ocean-gallery','editorial-gown']);
function artwork(slot,cssClass,alt=''){
  if(!artSlots.has(slot))throw new TypeError('Unknown preview art slot');
  const img=el('img',{class:cssClass,alt,decoding:'async',draggable:'false'});
  img.addEventListener('error',()=>{img.hidden=true;});
  img.src='/persona-art/'+slot+'.webp';
  return img;
}
export function sceneHeading(title){return el('h1',{tabindex:'-1',class:'scene-heading'},title);}
export {el as element,button as sceneButton};
export function sceneFrame({kind,art,onExit}){
  const frame=el('section',{class:'aurum-scene scene-'+kind});
  const header=el('header',{class:'scene-header'});
  const brand=el('div',{class:'scene-identity',role:'img','aria-label':'AURUM'});
  const logo=artwork('logo','scene-logo');
  const fallback=el('span',{class:'scene-wordmark','aria-hidden':'true'},'AURUM');fallback.hidden=true;
  logo.addEventListener('error',()=>{fallback.hidden=false;});
  brand.append(logo,fallback);header.append(brand,el('p',{class:'scene-context'},'Private creative preview'));
  if(onExit)header.append(button('Exit preview',onExit));
  const stage=el('div',{class:'scene-stage'});
  if(art)stage.append(el('figure',{class:'scene-visual','aria-hidden':'true'}));
  if(art)stage.firstChild.append(artwork(art,'scene-art'));
  const content=el('div',{class:'scene-content'});stage.append(content);
  frame.append(header,stage);
  return {frame,content};
}

// Disposable, DOM-only module. Host may later mount/unmount inside a React effect.
// No account identity, network calls, rewards, storage, or gameplay access.
export function mountPersonaStudio(root,{onExit=()=>{},startAt='atelier'}={}){
  const id=`persona-${++sequence}`;let raw=emptyPersonaDraft(),disposed=false;
  const clear=()=>{raw=emptyPersonaDraft();root.replaceChildren();};
  const destroy=()=>{if(disposed)return;disposed=true;clear();};
  function exit(){destroy();onExit();}
  function showDestination(skipped){
    const result=inspectPersonaInput(raw);if(!result.valid&&!skipped)return;
    if(skipped)raw=emptyPersonaDraft();else raw=result.draft;
    const {frame,content}=sceneFrame({kind:'salon',art:'salon',onExit:exit});
    const section=el('section',{class:'scene-panel studio-destination','aria-labelledby':`${id}-destination`});
    const heading=sceneHeading('Grand Salon');heading.id=`${id}-destination`;
    section.append(heading,el('p',{},'Discover the art and atmosphere of AURUM. Persona creation is optional; no draft is saved or shared.'));
    if(!skipped&&result.hasContent)section.append(makePreview(raw));
    const actions=el('div',{class:'studio-actions'});
    actions.append(button('Explore Oceanic Gallery',()=>showGallery(skipped),'primary'),button(skipped||!result.hasContent?'Create a persona':'Edit persona',()=>render(true)));
    section.append(actions);content.append(section);root.replaceChildren(frame);heading.focus();
  }
  function showGallery(skipped){
    const {frame,content}=sceneFrame({kind:'gallery',art:'ocean-gallery',onExit:exit});
    const section=el('section',{class:'scene-panel'});
    const heading=sceneHeading('Oceanic Gallery');
    section.append(heading,el('p',{},'Take a moment to explore the crystalline gallery. This is a quiet, non-wagering space.'));
    const actions=el('div',{class:'studio-actions'});
    actions.append(button('Return to Grand Salon',()=>showDestination(skipped),'primary'),button(skipped||!inspectPersonaInput(raw).hasContent?'Create a persona':'Edit persona',()=>render(true)));
    section.append(actions);content.append(section);root.replaceChildren(frame);heading.focus();
  }
  function showReveal(){
    const result=inspectPersonaInput(raw);if(!result.valid)return;
    raw=result.draft;
    if(!result.hasContent){showDestination(false);return;}
    const {frame,content}=sceneFrame({kind:'reveal',art:'atelier',onExit:exit});
    const section=el('section',{class:'scene-panel studio-reveal'});
    const heading=sceneHeading('Your editorial reveal');
    section.append(heading,el('p',{},'Your fictional persona exists only in this private preview.'),makePreview(raw,true));
    const actions=el('div',{class:'studio-actions'});
    actions.append(button('Enter Grand Salon',()=>showDestination(false),'primary'),button('Edit persona',()=>render(true)));
    section.append(actions);content.append(section);root.replaceChildren(frame);heading.focus();
  }
  function makePreview(draft,withArt=false){
    const card=el('article',{class:'studio-editorial','aria-label':'Editorial preview'});
    if(withArt){const illustration=el('figure',{class:'editorial-inspiration'});illustration.append(artwork('editorial-gown','editorial-gown','Ivory petal couture gown, an AURUM design reference'),el('figcaption',{},'Couture inspiration'));card.append(illustration);}
    card.append(el('p',{class:'studio-kicker'},'Persona preview'),el('h2',{},draft.displayName||'Your fictional identity'));
    const dl=el('dl');for(const field of ['era','attire']){dl.append(el('dt',{},names[field]),el('dd',{},labels[draft[field]]));}card.append(dl);
    if(draft.description)card.append(el('p',{class:'studio-description'},draft.description));
    if(draft.caption)card.append(el('blockquote',{},draft.caption));
    return card;
  }
  function render(focus=false){
    const {frame,content}=sceneFrame({kind:'atelier',art:'atelier',onExit:exit});
    const main=el('section',{class:'studio-layout','aria-labelledby':`${id}-title`});
    const form=el('form',{class:'studio-form',novalidate:''});
    const title=el('h1',{id:`${id}-title`,tabindex:'-1'},'Persona Atelier');
    form.append(title,el('p',{},'Imagine a fictional identity, inspired by an era and a style. Every field is optional. Do not enter real identity or sensitive information.'));
    const fields={},errors={};
    for(const field of PERSONA_FIELDS){
      const group=el('div',{class:'studio-field'});const fieldId=`${id}-${field}`;const label=el('label',{for:fieldId},names[field]);let input;
      if(field==='era'||field==='attire'){
        input=el('select',{id:fieldId,name:field});
        for(const option of field==='era'?ERA_OPTIONS:ATTIRE_OPTIONS)input.append(el('option',{value:option},labels[option]));
      }else if(field==='description'||field==='caption')input=el('textarea',{id:fieldId,name:field,rows:field==='description'?'3':'2',autocomplete:'off'});
      else input=el('input',{id:fieldId,name:field,type:'text',autocomplete:'off'});
      input.value=raw[field];const error=el('p',{id:`${fieldId}-error`,class:'studio-error'});error.hidden=true;
      if(PERSONA_LIMITS[field]){const hint=el('p',{id:`${fieldId}-hint`,class:'studio-hint'},`Up to ${PERSONA_LIMITS[field]} characters; single paragraph.`);input.setAttribute('aria-describedby',`${hint.id} ${error.id}`);group.append(label,input,hint,error);}else{input.setAttribute('aria-describedby',error.id);group.append(label,input,error);}
      fields[field]=input;errors[field]=error;input.addEventListener('input',()=>{raw[field]=input.value;update();});form.append(group);
    }
    const preview=el('div',{class:'studio-preview'}),editorialArt=el('figure',{class:'editorial-inspiration atelier-inspiration'}),livePreview=el('div',{class:'studio-live-preview'}),status=el('p',{class:'studio-status',role:'status','aria-live':'polite'});
    const actions=el('div',{class:'studio-actions'});const submit=el('button',{type:'submit',class:'studio-button primary'},'Continue');
    const reset=button('Clear draft',()=>{raw=emptyPersonaDraft();for(const field of PERSONA_FIELDS)fields[field].value=raw[field];update();status.textContent='Draft cleared.';fields.displayName.focus();});
    editorialArt.append(artwork('editorial-gown','editorial-gown','Ivory petal couture gown, an AURUM design reference'),el('figcaption',{},'Couture inspiration'));
    actions.append(submit,button('Skip to Grand Salon',()=>showDestination(true)),reset);form.append(actions,status);
    preview.append(editorialArt,livePreview);main.append(form,preview);content.append(main);root.replaceChildren(frame);
    function update(){const result=inspectPersonaInput(raw);for(const field of PERSONA_FIELDS){const msg=result.errors[field]||'';errors[field].textContent=msg;errors[field].hidden=!msg;fields[field].setAttribute('aria-invalid',String(Boolean(msg)));}livePreview.replaceChildren(makePreview(result.draft));status.textContent='';return result;}
    form.addEventListener('submit',event=>{event.preventDefault();const result=update();if(!result.valid){status.textContent='Please correct the highlighted fields, or skip.';fields[Object.keys(result.errors)[0]].focus();return;}showReveal();});
    update();if(focus)title.focus();
  }
  if(startAt==='salon')showDestination(true);else render(true);return destroy;
}
