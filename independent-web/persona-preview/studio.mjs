import {emptyPersonaDraft,ERA_OPTIONS,ATTIRE_OPTIONS} from '../../independent/persona-draft.mjs';
import {inspectPersonaInput,PERSONA_FIELDS,PERSONA_LIMITS} from '../../independent/persona-studio-state.mjs';

const labels={unspecified:'Not selected',historical:'Historical', 'golden-age':'Golden age','modern-vintage':'Modern vintage','retro-future':'Retro future','imagined-future':'Imagined future',mixed:'Mixed eras',tailored:'Tailored',silk:'Silk',velvet:'Velvet',metallic:'Metallic',crystal:'Crystal',botanical:'Botanical',eclectic:'Eclectic'};
const names={displayName:'Fictional name',description:'Persona description',era:'Era inspiration',attire:'Attire inspiration',caption:'Editorial caption'};
let sequence=0;
function el(tag,attrs={},text){const node=document.createElement(tag);for(const [key,value] of Object.entries(attrs)){if(key==='class')node.className=value;else node.setAttribute(key,value);}if(text!==undefined)node.textContent=text;return node;}
function button(text,handler,kind='secondary'){const b=el('button',{type:'button',class:`studio-button ${kind}`},text);b.addEventListener('click',handler);return b;}

// Disposable, DOM-only module. Host may later mount/unmount inside a React effect.
// No account identity, network calls, rewards, storage, or gameplay access.
export function mountPersonaStudio(root,{onExit=()=>{}}={}){
  const id=`persona-${++sequence}`;let raw=emptyPersonaDraft(),disposed=false;
  const clear=()=>{raw=emptyPersonaDraft();root.replaceChildren();};
  const destroy=()=>{if(disposed)return;disposed=true;clear();};
  function exit(){destroy();onExit();}
  function showDestination(skipped){
    const result=inspectPersonaInput(raw);if(!result.valid&&!skipped)return;
    if(skipped)raw=emptyPersonaDraft();else raw=result.draft;
    const section=el('section',{class:'studio-destination','aria-labelledby':`${id}-destination`});
    const heading=el('h1',{id:`${id}-destination`,tabindex:'-1'},'Creative salon');
    section.append(heading,el('p',{},skipped?'You skipped persona creation. Explore the creative experience without creating an identity.':'Your fictional identity is ready for this private preview. Nothing has been saved or shared.'));
    if(!skipped&&result.hasContent)section.append(makePreview(raw));
    const actions=el('div',{class:'studio-actions'});actions.append(button(skipped?'Create a persona':'Edit persona',()=>render(true),'primary'),button('Exit preview',exit));section.append(actions);root.replaceChildren(section);heading.focus();
  }
  function makePreview(draft){
    const card=el('article',{class:'studio-editorial','aria-label':'Editorial preview'});
    card.append(el('p',{class:'studio-kicker'},'Persona preview'),el('h2',{},draft.displayName||'Your fictional identity'));
    const dl=el('dl');for(const field of ['era','attire']){dl.append(el('dt',{},names[field]),el('dd',{},labels[draft[field]]));}card.append(dl);
    if(draft.description)card.append(el('p',{class:'studio-description'},draft.description));
    if(draft.caption)card.append(el('blockquote',{},draft.caption));
    return card;
  }
  function render(focus=false){
    const main=el('section',{class:'studio-layout','aria-labelledby':`${id}-title`});
    const form=el('form',{class:'studio-form',novalidate:''});
    const title=el('h1',{id:`${id}-title`,tabindex:'-1'},'Create your persona');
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
    const preview=el('div',{class:'studio-preview'}),status=el('p',{class:'studio-status',role:'status','aria-live':'polite'});
    const actions=el('div',{class:'studio-actions'});const submit=el('button',{type:'submit',class:'studio-button primary'},'Continue');
    const reset=button('Clear draft',()=>{raw=emptyPersonaDraft();for(const field of PERSONA_FIELDS)fields[field].value=raw[field];update();status.textContent='Draft cleared.';fields.displayName.focus();});
    actions.append(submit,button('Skip',()=>showDestination(true)),reset,button('Exit preview',exit));form.append(actions,status);main.append(form,preview);root.replaceChildren(main);
    function update(){const result=inspectPersonaInput(raw);for(const field of PERSONA_FIELDS){const msg=result.errors[field]||'';errors[field].textContent=msg;errors[field].hidden=!msg;fields[field].setAttribute('aria-invalid',String(Boolean(msg)));}preview.replaceChildren(makePreview(result.draft));status.textContent='';return result;}
    form.addEventListener('submit',event=>{event.preventDefault();const result=update();if(!result.valid){status.textContent='Please correct the highlighted fields, or skip.';fields[Object.keys(result.errors)[0]].focus();return;}showDestination(false);});
    update();if(focus)title.focus();
  }
  render();return destroy;
}
