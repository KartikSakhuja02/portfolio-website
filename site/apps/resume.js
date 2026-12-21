// Display the supplied PDF directly; viewing, downloading and printing use the same file.
import { h, setupRoot, toolbar, statusbar } from './projects.kit.js';
const PDF = '/data/Kartik_Sakhuja_Resume.pdf';
export default {
  id: 'resume', title: 'My Resume', icon: 'resume', size: [940, 780], minSize: [380, 320], single: true, resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    const open = () => window.open(PDF, '_blank', 'noopener');
    const save = () => { const a = h('a', {href: PDF, download: 'Kartik_Sakhuja_Resume.pdf'}); a.click(); };
    root.append(toolbar([
      {id:'open',icon:'resume',label:'Open PDF',action:open},
      {id:'save',icon:'save',label:'Download',action:save},
      {id:'contact',icon:'contact',label:'Contact Me',action:()=>ctx.openApp('contact')},
    ]));
    const fallback = h('p', {style:{margin:'0',padding:'8px 12px',fontSize:'12px',background:'#f6f3e9',color:'#443b32'}},
      'Kartik’s supplied résumé · ', h('a',{href:PDF,target:'_blank',rel:'noopener',text:'Open PDF in a new tab'}));
    const viewer = h('iframe', {src:PDF,title:'Kartik Sakhuja — original résumé PDF',style:{width:'100%',flex:'1',minHeight:'0',border:'0',background:'#525659'}});
    root.append(fallback, viewer, statusbar([{text:'Original supplied PDF · use the PDF viewer to zoom and print',flex:true}]));
    bag.on(root,'keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();}});
    return {unmount(){viewer.src='about:blank';bag.dispose();}};
  },
};
