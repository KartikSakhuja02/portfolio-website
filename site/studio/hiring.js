import resume from '../lib/resume-data.js';
import { el } from './panels.js';

const ROLES = [
  {id:'vision',label:'AI / Computer Vision',intro:'From model training to real-time inference on edge hardware.',evidence:[
    {entry:resume.experience[0],badge:'92% accuracy · 30 FPS',href:'/?open=about',label:'Read experience'},
    {entry:resume.projects[0],badge:'90% pose detection accuracy',href:'/projects/yoja.html',label:'Explore YoJa'},
    {entry:resume.certifications.find(e=>e.title.includes('AI Practitioner')),badge:'AWS certification',href:'/data/Kartik_Sakhuja_Resume.pdf',label:'View résumé'},
  ]},
  {id:'web',label:'Full Stack',intro:'Applications with real workflows: recruitment, subscriptions, payments and analytics.',evidence:[
    {entry:resume.projects[1],badge:'Team of four · RAG · analytics',href:'/projects/alignnova.html',label:'Explore AlignNova'},
    {entry:resume.projects[2],badge:'Multi-tenant SaaS · payments',href:'/projects/faceit-services.html',label:'Explore FACEIT Services'},
    {entry:resume.projects[0],badge:'FastAPI · PostgreSQL · ML integration',href:'/projects/yoja.html',label:'Explore YoJa'},
  ]},
  {id:'embedded',label:'Embedded / IoT',intro:'Experience where software, sensors and flight hardware meet.',evidence:[
    {entry:resume.experience[1],badge:'50+ sensors evaluated',href:'/?open=about',label:'Read experience'},
    {entry:resume.experience[0],badge:'NVIDIA Jetson Orin · edge inference',href:'/?open=about',label:'Read experience'},
    {entry:resume.education[0],badge:'Computer Science foundation',href:'/data/Kartik_Sakhuja_Resume.pdf',label:'View résumé'},
  ]},
  {id:'data',label:'Cloud / Data',intro:'Cloud fundamentals backed by deployment experience and data projects.',evidence:[
    {entry:resume.certifications.find(e=>e.title.includes('Cloud Practitioner')),badge:'AWS certification',href:'/data/Kartik_Sakhuja_Resume.pdf',label:'View résumé'},
    {entry:resume.projects[3],badge:'Tableau · Python · SQL',href:'/projects/air-quality.html',label:'Explore dashboard'},
    {entry:resume.projects[1],badge:'Snowflake · recruitment analytics',href:'/projects/alignnova.html',label:'Explore AlignNova'},
  ]},
];
function link(text,href,cls='object-button') { const a=el('a',cls,text);a.href=href;a.target='_blank';a.rel='noopener';return a; }
export function installHiring() {
  const dialog=el('dialog','hiring-dialog');dialog.id='hiring-dialog';dialog.setAttribute('aria-labelledby','hiring-title');
  const close=el('button','dialog-close','×');close.type='button';close.setAttribute('aria-label','Close hiring view');close.addEventListener('click',()=>dialog.close());
  const title=el('h1','','Choose a role. See the work.');title.id='hiring-title';
  dialog.append(close,el('p','eyebrow','A QUICK WAY TO GET TO KNOW MY WORK'),title,el('p','hiring-context','Kartik Sakhuja · B.Tech Computer Science · expected May 2027 · Pune, India'));
  const tabs=el('div','hiring-roles');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Choose the role you are hiring for');
  const intro=el('p','object-intro'),cards=el('div','hiring-evidence');
  const shortlist=el('div','hiring-shortlist'),summary=el('p'),status=el('p','hiring-status');status.setAttribute('role','status');
  const actions=el('div','object-actions'),copy=el('button','object-button','Copy interview brief'),email=link('Start a conversation ↗','mailto:kartik.sakhuja2004@gmail.com');copy.type='button';
  const pdf=link('Original résumé PDF ↗','/data/Kartik_Sakhuja_Resume.pdf','object-button quiet');
  const fallback=el('textarea','hiring-copy');fallback.hidden=true;fallback.readOnly=true;fallback.setAttribute('aria-label','Interview brief ready to copy');
  let selected=new Set(),role=ROLES[0];const roleButtons=[];
  function brief(){return `Kartik Sakhuja — ${role.label}\nB.Tech Computer Science, expected May 2027 · Pune\n\nWork to discuss:\n${[...selected].map(i=>{const e=role.evidence[i];return `• ${e.entry.title}\n  ${new URL(e.href,location.origin).href}`;}).join('\n')}\n\nResume: ${new URL('/data/Kartik_Sakhuja_Resume.pdf',location.origin).href}\nContact: kartik.sakhuja2004@gmail.com`;}
  function update(){summary.textContent=selected.size?`${selected.size} item${selected.size===1?'':'s'} in your interview brief`:'Select work you would like to discuss.';copy.disabled=!selected.size;email.href='mailto:kartik.sakhuja2004@gmail.com?subject='+encodeURIComponent(`Let’s talk about a ${role.label} opportunity`);status.textContent='';fallback.hidden=true;}
  function show(r){role=r;selected=new Set();intro.textContent=r.intro;cards.replaceChildren();
    roleButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(ROLES[i]===r)));
    r.evidence.forEach((item,i)=>{if(!item.entry)return;const card=el('article','hiring-card'),heading=el('h2','',item.entry.title);
      card.append(el('span','hiring-badge',item.badge),heading,el('p','hiring-org',item.entry.org));
      const facts=item.entry.bullets||[item.entry.note||item.entry.dates];const list=el('ul');facts.slice(0,2).forEach(f=>list.append(el('li','',f)));card.append(list);
      const row=el('div','hiring-card-actions'),checkLabel=el('label'),check=el('input');check.type='checkbox';check.addEventListener('change',()=>{check.checked?selected.add(i):selected.delete(i);update();});
      checkLabel.append(check,document.createTextNode(' Add to interview brief'));row.append(link(item.label+' ↗',item.href,'object-link'),checkLabel);card.append(row);cards.append(card);
    });update();
  }
  ROLES.forEach(r=>{const b=el('button','hiring-role',r.label);b.type='button';b.addEventListener('click',()=>show(r));tabs.append(b);roleButtons.push(b);});
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(brief());status.textContent='Interview brief copied. It includes your selected work, résumé and contact links.';}catch{fallback.hidden=false;fallback.value=brief();fallback.focus();fallback.select();status.textContent='Select and copy the brief below.';}});
  shortlist.append(el('h2','','Make the conversation specific'),el('p','','Pick the work you would like to discuss. Build a brief you can keep or share with your hiring team.'),summary);actions.append(copy,email,pdf);shortlist.append(actions,status,fallback);
  dialog.append(tabs,intro,cards,shortlist,el('p','hiring-footnote','Examples curated from my supplied résumé. The original PDF and project links are included so you can explore the details.'));
  document.body.append(dialog);show(ROLES[0]);
  document.getElementById('hiring-fit').addEventListener('click',()=>dialog.showModal());
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
}
