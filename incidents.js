'use strict';
const CENTER=[41.69,2.16], RADIUS=15;
const SOURCE='https://infocar.dgt.es/datex2/sct/SituationPublication/all/content.xml';
const statusEl=document.getElementById('status'), items=document.getElementById('items');
const all=(el,n)=>Array.from(el.getElementsByTagNameNS('*',n));
const val=(el,n)=>all(el,n)[0]?.textContent.trim()||'';
function km(lat,lon){const r=Math.PI/180,a=Math.sin((lat-CENTER[0])*r/2)**2+Math.cos(CENTER[0]*r)*Math.cos(lat*r)*Math.sin((lon-CENTER[1])*r/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,a)));}
function parse(xml){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror')||!all(doc,'situation').length&&!all(doc,'payloadPublication').length)throw Error('Format XML no reconegut');
 const result=[];let omitted=0;
 for(const record of all(doc,'situationRecord')){
  if(['suspended','definedByValidityTimeSpec'].includes(val(record,'validityStatus'))){if(val(record,'validityStatus')==='suspended')continue;}
  const end=Date.parse(val(record,'overallEndTime'));if(Number.isFinite(end)&&end<Date.now())continue;
  const start=Date.parse(val(record,'overallStartTime'));if(Number.isFinite(start)&&start>Date.now())continue;
  const points=[];
  for(const lat of all(record,'latitude')){const lon=all(lat.parentElement,'longitude')[0];if(!lon)continue;const a=Number(lat.textContent),b=Number(lon.textContent);if(Number.isFinite(a)&&Number.isFinite(b)&&a>=40&&a<=43&&b>=-1&&b<=4)points.push(km(a,b));}
  if(!points.length){omitted++;continue;}
  const distance=Math.min(...points);if(distance>RADIUS)continue;
  const type=record.getAttributeNS('http://www.w3.org/2001/XMLSchema-instance','type')||'';
  const label=/Accident/i.test(type)?'Accident':/Roadworks|Maintenance/i.test(type)?'Obres':/AbnormalTraffic/i.test(type)?'Retencions':/RoadOrCarriagewayOrLaneManagement|NetworkManagement/i.test(type)?'Afectació viària':'Incidència viària';
  const road=val(record,'roadNumber')||val(record,'roadName');
  const comments=all(record,'generalPublicComment').flatMap(c=>all(c,'value').map(v=>v.textContent.trim())).filter(Boolean);
  const time=val(record,'situationRecordVersionTime')||val(record,'situationRecordCreationTime');
  result.push({label,road,description:[...new Set(comments)].join(' · '),distance,time,urgent:/Accident/i.test(type)||/closed|closure/i.test(record.textContent)});
 }
 return {events:result,omitted,publicationTime:val(doc,'publicationTime')};
}
function render(data){
 if(!Array.isArray(data.events)||!Number.isFinite(data.omitted))throw Error('Format no vàlid');
 const published=Date.parse(data.publicationTime), age=Date.now()-published;
 if(!Number.isFinite(published)||age>30*60000||age< -5*60000)throw Error('Font sense data recent verificable');
 items.replaceChildren();
 const sorted=data.events.sort((a,b)=>Number(b.urgent)-Number(a.urgent)||a.distance-b.distance);
 statusEl.textContent=(sorted.length?sorted.length+' afectacions a menys de 15 km':data.omitted?'Cap afectació geolocalitzada dins del radi':'Sense incidències notificades dins del radi')+' · Font: '+new Date(published).toLocaleString('ca-ES',{timeZone:'Europe/Madrid',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 if(data.omitted)statusEl.textContent+=' · '+data.omitted+' registres sense coordenades no classificats.';
 for(const e of sorted){const a=document.createElement('article');if(e.urgent)a.className='urgent';const h=document.createElement('h2');h.textContent=e.label+(e.road?' · '+e.road:'');a.append(h);if(e.description){const p=document.createElement('p');p.textContent=e.description;a.append(p);}const s=document.createElement('small');s.textContent=e.distance.toLocaleString('ca-ES',{maximumFractionDigits:1})+' km en línia recta'+(e.time&&Number.isFinite(Date.parse(e.time))?' · '+new Date(e.time).toLocaleString('ca-ES',{timeZone:'Europe/Madrid',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'');a.append(s);items.append(a);}
}
async function refresh(){try{let response=await fetch(SOURCE,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('HTTP '+response.status);render(parse(await response.text()));}catch(e){try{const response=await fetch('https://raw.githubusercontent.com/onacodinenca/transit/main/data/incidents.json',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('HTTP '+response.status);render(await response.json());}catch(e){items.replaceChildren();statusEl.textContent='Dades d’incidències temporalment no disponibles o desactualitzades. Consulta el visor oficial.';}}}
refresh();setInterval(refresh,5*60*1000);
