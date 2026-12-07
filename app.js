let events=[];let filteredEvents=[];
function formatDate(dateString){const d=new Date(dateString);return `${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;}
async function load(){events=await (await fetch("eventi.json")).json();init();applyFilters();}
function fill(id,values,label="Tutti"){const select=document.getElementById(id);select.innerHTML="";select.add(new Option(label,label));values.forEach(v=>select.add(new Option(v,v)));select.onchange=applyFilters;}
function resetFilters(){const cy=String(new Date().getFullYear());anno.value=[...anno.options].some(o=>String(o.value)===cy)?cy:"Tutti";mese.value='Tutti';giorno.value='Tutti';sezione.value='Tutti';tipologia.value='Tutti';durata.value='Tutte';descrizione.value='';applyFilters();}
function hasAdditionalFilters(){return mese.value!=='Tutti'||giorno.value!=='Tutti'||sezione.value!=='Tutti'||tipologia.value!=='Tutti'||durata.value!=='Tutte'||descrizione.value.trim()!=='';}
function updateExportButton(){document.getElementById('exportICS').disabled=!hasAdditionalFilters();}
function sanitize(v){return String(v).replace(/\s+/g,'_').replace(/[^A-Za-z0-9_]/g,'');}
function buildICSFilename(){let p=['Cai_Toscana',anno.value];if(mese.value!=='Tutti')p.push(sanitize(mese.value));if(giorno.value!=='Tutti')p.push(sanitize(giorno.value));if(sezione.value!=='Tutti')p.push(sanitize(sezione.value));if(tipologia.value!=='Tutti')p.push(sanitize(tipologia.value));if(durata.value!=='Tutte')p.push(sanitize(durata.value));if(descrizione.value.trim())p.push(sanitize(descrizione.value.trim()));return p.join('_')+'.ics';}
function exportICS(){let txt='BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//CAI Toscana//Calendario//IT
';filteredEvents.forEach(e=>{const s=e.data_inizio.replace(/-/g,'');let d=new Date(e.data_fine);d.setDate(d.getDate()+1);const end=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;txt+=`BEGIN:VEVENT
SUMMARY:${e.descrizione}
DTSTART;VALUE=DATE:${s}
DTEND;VALUE=DATE:${end}
CATEGORIES:${e.tipologia_descrizione}
URL:${e.link}
DESCRIPTION:Organizzatore: ${e.organizer}\nTipologia: ${e.tipologia_descrizione}\nDifficolta: ${e.difficolta||''}\nLink: ${e.link}
END:VEVENT
`;});txt+='END:VCALENDAR
';const blob=new Blob([txt],{type:'text/calendar'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=buildICSFilename();a.click();URL.revokeObjectURL(a.href);}
function init(){fill('anno',[...new Set(events.map(e=>e.anno))].sort());fill('mese',[...new Set(events.map(e=>e.mese_nome))]);fill('giorno',[...new Set(events.map(e=>e.giorno))].sort((a,b)=>a-b));fill('sezione',[...new Set(events.map(e=>e.organizer))].sort());fill('tipologia',[...new Set(events.map(e=>e.tipologia_descrizione))].sort());descrizione.oninput=applyFilters;durata.onchange=applyFilters;document.getElementById('resetFilters').addEventListener('click',resetFilters);document.getElementById('exportICS').addEventListener('click',exportICS);const cy=String(new Date().getFullYear());anno.value=[...anno.options].some(o=>String(o.value)===cy)?cy:'Tutti';}
function applyFilters(){filteredEvents=events.filter(event=>{if(anno.value!=="Tutti"&&String(event.anno)!==anno.value)return false;if(mese.value!=="Tutti"&&event.mese_nome!==mese.value)return false;if(giorno.value!=="Tutti"&&String(event.giorno)!==giorno.value)return false;if(sezione.value!=="Tutti"&&event.organizer!==sezione.value)return false;if(tipologia.value!=="Tutti"&&event.tipologia_descrizione!==tipologia.value)return false;if(descrizione.value&&!(event.descrizione||"").toLowerCase().includes(descrizione.value.toLowerCase()))return false;const duration=event.durata_giorni;if(durata.value==='1 giorno'&&duration!==1)return false;if(durata.value==='2+ giorni'&&duration<2)return false;if(durata.value==='3+ giorni'&&duration<3)return false;if(durata.value==='5+ giorni'&&duration<5)return false;return true;});updateExportButton();filteredEvents.sort((a,b)=>a.data_inizio.localeCompare(b.data_inizio));const tbody=document.querySelector('#tbl tbody');tbody.innerHTML='';filteredEvents.forEach(event=>{const tr=document.createElement('tr');if(event.durata_giorni>=5)tr.className='verylong';else if(event.durata_giorni>=2)tr.className='long';tr.innerHTML=`<td>${formatDate(event.data_inizio)}</td><td>${event.durata_giorni}g</td><td>${event.descrizione}</td><td>${event.organizer}</td><td>${event.tipologia_descrizione}</td><td>${event.difficolta||''}</td><td><a href="${event.link}" target="_blank">Apri</a></td>`;tbody.appendChild(tr);});count.textContent=`Eventi mostrati: ${filteredEvents.length}`;}
load();