import {mountPersonaStudio,sceneFrame,sceneHeading,sceneButton,element} from './studio.mjs';

// This entry owns only the isolated arrival and departure; the existing
// disposable studio owns the fictional draft. No accounts or game routes.
export function mountPersonaPreview(root){
  let disposeStudio=null;
  function close(){
    disposeStudio?.();disposeStudio=null;
    const {frame,content}=sceneFrame({kind:'closed'});
    const panel=element('section',{class:'scene-panel'});
    const heading=sceneHeading('Preview closed');
    panel.append(heading,element('p',{},'Your private draft has been cleared.'),sceneButton('Return to arrival',()=>arrival(),'primary'));
    content.append(panel);root.replaceChildren(frame);heading.focus();
  }
  function openStudio(startAt){
    disposeStudio?.();
    disposeStudio=mountPersonaStudio(root,{startAt,onExit:close});
  }
  function arrival(threshold=false){
    disposeStudio?.();disposeStudio=null;
    const {frame,content}=sceneFrame({kind:threshold?'gateway':'arrival',art:threshold?'gateway':'arrival',onExit:close});
    const panel=element('section',{class:'scene-panel'});
    const heading=sceneHeading(threshold?'The Crystal Gateway':'Welcome aboard AURUM');
    panel.append(heading,element('p',{},threshold
      ? 'Enter the Persona Atelier to create an optional fictional identity, or go straight to the Grand Salon.'
      : 'Explore a private creative experience inspired by couture, art and the ocean. Create a persona if you wish, or simply explore.' ));
    const actions=element('div',{class:'studio-actions'});
    actions.append(sceneButton(threshold?'Enter Persona Atelier':'Enter AURUM',()=>threshold?openStudio('atelier'):arrival(true),'primary'));
    if(!threshold)actions.append(sceneButton('Go directly to Atelier',()=>openStudio('atelier')));
    actions.append(sceneButton('Skip to Grand Salon',()=>openStudio('salon')));
    if(threshold)actions.append(sceneButton('Back to arrival',()=>arrival()));
    panel.append(actions);content.append(panel);root.replaceChildren(frame);heading.focus();
  }
  arrival();
  return ()=>{disposeStudio?.();disposeStudio=null;root.replaceChildren();};
}
const root=typeof document!=='undefined'?document.getElementById('persona-root'):null;
if(root)mountPersonaPreview(root);
