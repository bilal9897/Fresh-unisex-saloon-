'use strict';
const REVIEW_URL='https://g.page/r/CS_Lg-PpHrxEEBM/review';
const $=id=>document.getElementById(id);
const service=$('service'),other=$('other-service'),review=$('review'),edit=$('edit'),loading=$('loading'),copyOpen=$('copy-open'),status=$('status');
const radios=[...document.querySelectorAll('input[name="rating"]')];
const servicePicker=$('service-picker'),servicePickerLabel=$('service-picker-label'),serviceDialog=$('service-dialog');
const popularPanel=$('popular-services'),allPanel=$('all-services'),moreServices=$('more-services');
const popularNames=['Hair Cut (Men)','Hair Cut (Women)','Clean Shave','Beard Trim','Hair Smoothening','Hair Keratin'];
let expandedServices=false;

let staff=0,rating=0,started=false,editing=false,busy=false;
const detail=$('detail'),key='fresh-visit-v1';
function save(){
 try{sessionStorage.setItem(key,JSON.stringify({service:service.value,other:other.value,rating,staff,base,requested,note,aiDraft,aiInput,text:review.value,editing,time:Date.now()}))}catch{}
}
function serviceName(){return service.value==='Other'?other.value.trim():service.value}
function ready(){return Boolean(serviceName()&&rating)}
const staffInputs=[...document.querySelectorAll('input[name="staff"]')];
let base='',requested=false,note='',aiDraft='',aiInput='';
function signature(){return JSON.stringify([serviceName(),rating,staff,note])}
function renderDraft(){
 if(!ready()){review.value='';return}
 if(aiDraft && aiInput===signature()){review.value=aiDraft;return}
 const name=serviceName();
 const label=({'Hair Cut (Men)':'haircut','Hair Cut (Women)':'haircut','Beard':'beard grooming'}[name]||name.toLowerCase());
 base=note||["","I was very disappointed with","I wasn't happy with","I had mixed feelings about","I was happy with","I was really pleased with"][rating]+" my "+label+" here.";
 const suffix=['','Very disappointed with the staff.','Disappointed with the staff.','Staff behaviour was okay.','The staff treated me well.','Really liked how the staff treated me.'][staff];
 review.value=staff&&base.trim().split(/\s+/).length+suffix.split(' ').length<=24&&!/staff|team|barber|stylist/i.test(base)?base.trim()+(/[.!?]$/.test(base.trim())?' ':'. ')+suffix:base;
}
staffInputs.forEach(r=>r.addEventListener('change',()=>{staff=Number(r.value);generate()}));
async function firstDraft(){
 requested=busy=true;
 const input=signature();
 save();update();
 try{
 const r=await fetch('/api/review/draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service:serviceName(),rating,staff,detail:note,variation:0})});
 if(r.ok){const data=await r.json();if(data.draft){aiDraft=data.draft;aiInput=input}}
 }catch{}
 busy=false;renderDraft();save();update();
}
const shortcuts=[...document.querySelectorAll('.quick')];
function update(){
 staffInputs.forEach((r,i)=>{r.checked=staff===i+1;r.closest('.star').classList.toggle('filled',i<staff)});
const extra=service.value&&service.value!=='Other'&&!shortcuts.some(b=>b.dataset.value===service.value);
shortcuts.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===service.value)));
servicePicker.classList.toggle('chosen',Boolean(extra));
servicePickerLabel.textContent=extra?service.value:'More';
servicePicker.dataset.empty=String(!service.value);$('rating-value').textContent=rating?rating+' / 5':'';radios.forEach((r,i)=>r.closest('.star').classList.toggle('filled',i<rating));
 loading.hidden=!busy;
 review.readOnly=!editing;
 review.closest('.editor').hidden=busy;
 edit.hidden=!started||editing||busy;
 detail.hidden=started;
 copyOpen.disabled=busy;
 $('draft-help').hidden=true;
}
function generate(){
 if(!editing&&!busy){
  if(!started&&ready()){started=true;note=detail.value.trim()}
  if(started){
   renderDraft();
   if(ready()&&!requested&&(staff||note)){firstDraft();return}
  }
 }
 if(started)save();
 update();
}
function syncOtherService(){
  const custom=service.value==='Other';
  other.hidden=!custom;servicePicker.hidden=custom;$('return-service').hidden=!custom;
  service.closest('.select-wrap').classList.toggle('custom-service',custom);
}
service.addEventListener('change',()=>{syncOtherService();generate();if(service.value==='Other')other.focus()});
$('return-service').addEventListener('click',()=>{service.value='';syncOtherService();generate();servicePicker.focus()});
other.addEventListener('change',()=>{generate()});
radios.forEach(r=>r.addEventListener('change',()=>{rating=Number(r.value);generate()}));
function beginEdit(){
 if(!started||busy||editing)return;
 editing=true;update();review.focus();review.setSelectionRange(review.value.length,review.value.length);save();
}
edit.onclick=beginEdit;
review.onclick=beginEdit;
review.oninput=()=>{save();$('copy-message').hidden=true};
try{
 const previous=JSON.parse(sessionStorage.getItem(key));
 if(previous&&Date.now()-previous.time<1800000){
 requested=previous.requested??true;note=previous.note||'';aiDraft=previous.aiDraft||'';aiInput=previous.aiInput||'';
 staff=previous.staff||0;base=previous.base||previous.text;started=true;editing=previous.editing;rating=previous.rating;
 service.value=previous.service;other.value=previous.other;review.value=previous.text;
 radios.forEach(r=>r.checked=Number(r.value)===rating);syncOtherService();
 }
}catch{}
copyOpen.addEventListener('click',async()=>{
  const text=review.value.trim();if(!text){window.location.assign(REVIEW_URL);return;}
  let copied=false;
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);copied=true;}}catch(_){}
  if(!copied){review.focus();review.select();try{copied=document.execCommand('copy')}catch(_){}}
  if(copied){
    status.textContent='Review copied. Paste it on Google and choose your rating.';
    window.location.assign(REVIEW_URL);
  }else{
    status.textContent='Copy the selected text manually, then open Google and paste your review.';
    $('copy-message').hidden=false;
  }
});
update();

const menuToggle=$('menu-toggle'),siteMenu=$('site-menu');
menuToggle.addEventListener('click',()=>{const open=siteMenu.hidden;siteMenu.hidden=!open;menuToggle.setAttribute('aria-expanded',String(open));});
document.addEventListener('click',e=>{if(!e.target.closest('.menu-wrap')){siteMenu.hidden=true;menuToggle.setAttribute('aria-expanded','false');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){siteMenu.hidden=true;menuToggle.setAttribute('aria-expanded','false');}});
shortcuts.forEach(b=>b.onclick=()=>{service.value=b.dataset.value;service.dispatchEvent(new Event('change'))});
$('close-message').addEventListener('click',()=>{$('copy-message').hidden=true;review.focus();});

function serviceTile(value,label){
  const b=document.createElement('button');b.type='button';b.className='service-tile';b.dataset.service=value;
  b.setAttribute('aria-pressed',String(service.value===value));b.textContent=label;
  b.addEventListener('click',()=>{
    service.value=value;serviceDialog.close();
    service.dispatchEvent(new Event('change',{bubbles:true}));
    if(value!=='Other')servicePicker.focus();
  });return b;
}
for(const name of popularNames){
  const option=[...service.options].find(o=>o.value===name);
  if(option)popularPanel.append(serviceTile(option.value,option.textContent));
}
for(const group of service.querySelectorAll('optgroup')){
  const section=document.createElement('section');section.className='service-category';
  const heading=document.createElement('h3');heading.textContent=group.label;section.append(heading);
  const grid=document.createElement('div');grid.className='service-grid';
  for(const opt of group.querySelectorAll('option'))if(!popularNames.includes(opt.value))grid.append(serviceTile(opt.value,opt.textContent));
  if(grid.children.length){section.append(grid);allPanel.append(section);}
}
const otherGrid=document.createElement('div');otherGrid.className='service-grid other-grid';
otherGrid.append(serviceTile('Other','Other Service'));allPanel.append(otherGrid);
function showMore(expanded){
  expandedServices=expanded;
  popularPanel.hidden=expanded;allPanel.hidden=!expanded;
  moreServices.setAttribute('aria-expanded',String(expanded));
  moreServices.firstElementChild.textContent=expanded?'Show Less':'More Services';
  serviceDialog.classList.toggle('show-all',expanded);
  if(expanded)allPanel.scrollTop=0;
}
function openServiceDialog(){
  showMore(false);
  serviceDialog.querySelectorAll('.service-tile').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.service===service.value)));
  serviceDialog.showModal();servicePicker.setAttribute('aria-expanded','true');
}
servicePicker.addEventListener('click',openServiceDialog);
moreServices.addEventListener('click',()=>showMore(!expandedServices));
$('close-service-dialog').addEventListener('click',()=>serviceDialog.close());
serviceDialog.addEventListener('click',e=>{if(e.target===serviceDialog){
  const r=serviceDialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)serviceDialog.close();
}});
serviceDialog.addEventListener('close',()=>{servicePicker.setAttribute('aria-expanded','false');if(!servicePicker.hidden)servicePicker.focus()});
