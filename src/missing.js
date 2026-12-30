import { t } from './en.js';
import { modern,mountFrame } from './frame.mjs';
mountFrame(t);
document.title=t.missing;
document.querySelector('h1').textContent=t.missing;
const home=document.querySelector('a');
home.textContent=t.back;
home.href=modern?'/?look=new':'/';
