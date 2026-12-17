import {mountPersonaStudio} from './studio.mjs';
const root=document.getElementById('persona-root');
mountPersonaStudio(root,{onExit(){const message=document.createElement('p');message.textContent='Preview closed. Your draft has been cleared.';message.tabIndex=-1;root.append(message);message.focus();}});
