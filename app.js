/* Relegation Watch browser application. */
(function runApp(){
 "use strict";
 const $=id=>document.getElementById(id),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
 const E=RW,langs=Object.keys(RW_TEXT),state=new Map();
 const rawRoot="https://raw.githubusercontent.com/";
 const domesticIds=Object.keys(E.leagues).filter(id=>!E.leagues[id].uefa);
 const countryLeague=Object.fromEntries(domesticIds.map(id=>[E.leagues[id].country,id]));
 const zoneCountries={"Europe/Berlin":"DE","Europe/Busingen":"DE","Europe/London":"GB","Europe/Madrid":"ES","Atlantic/Canary":"ES","Europe/Rome":"IT","Europe/Paris":"FR"};
 function browserLocale(){
  let country=null,language="en";
  try{const ls=navigator.languages?.length?navigator.languages:[navigator.language];language=ls.map(l=>l?.split("-")[0]).find(l=>langs.includes(l))||"en";country=zoneCountries[Intl.DateTimeFormat().resolvedOptions().timeZone]||null;if(!country)for(const l of ls){const region=new Intl.Locale(l).region;if(countryLeague[region]){country=region;break;}}}catch{}
  return {country,language};
 }
 const browser=browserLocale(),initial=new URLSearchParams(location.search);
 let league=E.leagues[initial.get("league")]?initial.get("league"):initial.has("club")?"bundesliga":countryLeague[browser.country]||"bundesliga";
 let lang=langs.includes(initial.get("lang"))?initial.get("lang"):browser.language;
 let explicitLang=initial.has("lang")&&langs.includes(initial.get("lang")),currentSnapshot=null,svgText="",routeToken=0;
 const t=(key,values={})=>(RW_TEXT[lang][key]??RW_TEXT.en[key]??key).replace(/\{(\w+)\}/g,(_,k)=>String(values[k]??""));
 const palette=["#175f91","#a52e32","#12806a","#9a620f","#70509b","#b34483","#276d75","#614635","#4254a2","#486c27","#9b4c23","#207eb7","#684e83","#c14c12","#1c7460","#505050","#ab7847","#8f3857"];
 const dashes=["","7 3","2 3","10 3 2 3","12 4","4 3","2 2 7 2","12 3 3 3","3 5","5 2 2 2","10 5","2 5 2 2"];
 function getState(id=league){if(!state.has(id))state.set(id,{rows:[],data:null,history:null,visible:new Set(),focus:null,preset:"bottom",loading:false,liveLoading:false,historyStatus:"historyPending",progress:0,total:31,fromLive:false});return state.get(id);}
 function colour(row,rows){return palette[rows.findIndex(x=>x.c.id===row.c.id)%palette.length]||palette[0];}
 function dash(row,rows){return dashes[Math.floor(rows.findIndex(x=>x.c.id===row.c.id)/3)%dashes.length]||"";}
 function formatDate(date){if(!date)return "—";try{return new Intl.DateTimeFormat(lang,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z"));}catch{return date;}}
 function sortClubs(rows){return rows.slice().sort((a,b)=>a.c.name.localeCompare(b.c.name,lang));}
 function focused(s=getState()){return s.rows.find(r=>r.c.id===s.focus)||null;}
 function resolveClub(s,value){return s.rows.find(r=>r.c.id===value||r.c.slug===value||E.norm(league,value||"")===r.c.id)?.c.id||s.rows.at(-1)?.c.id||null;}
 function defaultPlots(s,id){return new Set(E.leagues[id].uefa?s.rows.filter(r=>r.rank>=22&&r.rank<=26).map(r=>r.c.id):s.rows.slice(-3).map(r=>r.c.id));}
 function syncURL(mode="push"){const s=getState(),c=focused(s),u=new URL(location.href);u.searchParams.set("league",league);if(c)u.searchParams.set("club",c.c.slug);else u.searchParams.delete("club");if(explicitLang)u.searchParams.set("lang",lang);else u.searchParams.delete("lang");try{if(u.href!==location.href)history[mode==="replace"?"replaceState":"pushState"](null,"",u);}catch{}return u;}
 function labels(){document.documentElement.lang=lang;$("language").value=lang;$("language").setAttribute("aria-label",t("language"));document.querySelectorAll("[data-t]").forEach(el=>{el.textContent=t(el.dataset.t);});$("league").value=league;const groups=$("league").querySelectorAll("optgroup");if(groups[0])groups[0].label=t("domesticGroup");$("leagueTitle").textContent=E.leagues[league].name;$("methodText").textContent=t(E.leagues[league].uefa?"methodUEFA":"methodDomestic");$("tableFoot").textContent=t(E.leagues[league].uefa?"uefaNote":E.leagues[league].playoff?"playoffNote":"domesticNote");$("offlineBox").hidden=!!E.leagues[league].uefa;$("range").textContent=E.leagues[league].uefa?(league==="champions-league"?"2024/25–2025/26":t("leaguePhase")):"1995/96–2025/26";}
 function setCurrent(id,data,live){const s=getState(id),l=E.leagues[id],old=s.focus;
  E.validateCurrent(id,data,s.data?.games.length||0);
  if(s.data&&[...s.data.names.keys()].some(k=>!data.names.has(k)))throw Error("Current roster changed");
  s.data=data;s.rows=E.standings(id,data.names,data.games);s.latest=data.games.at(-1)?.date;s.fromLive=live;
  s.focus=s.rows.some(r=>r.c.id===old)?old:s.rows.at(-1)?.c.id;
  if(s.preset==="bottom")s.visible=defaultPlots(s,id);else if(s.preset==="all")s.visible=new Set(s.rows.map(r=>r.c.id));
  if(id===league)render();
 }
 async function request(url,kind="text"){const res=await fetch(url,{signal:AbortSignal.timeout(15000),credentials:"omit",referrerPolicy:"no-referrer"});if(!res.ok)throw Error(`${res.status} ${url}`);return kind==="json"?res.json():res.text();}
 const ownRaw=rawRoot+"Tonikkl/relegationwatch/main/";
 let latestSnapshotPromise=null;
 async function newestSnapshot(force=false){
  if(force||!latestSnapshotPromise){latestSnapshotPromise=request(ownRaw+"data/current.json","json").then(x=>{if(x.season!==2026||!x.leagues)throw Error("Invalid current data");return x;}).catch(e=>{latestSnapshotPromise=null;throw e;});}
  return latestSnapshotPromise;
 }
 async function live(id,force=false){const s=getState(id);if(s.liveLoading)return;s.liveLoading=true;
  try{const latest=await newestSnapshot(force),entry=latest.leagues[id];if(!entry)throw Error("Missing competition");const data=E.fromSnapshot(id,entry);E.validateCurrent(id,data,s.data?.games.length||0);if(s.latest&&data.games.at(-1).date<s.latest)throw Error("Stale results");setCurrent(id,data,true);if(!s.history&&!s.loading)historical(id);}catch(e){console.warn("Current results",id,e);}finally{s.liveLoading=false;if(id===league)render();}
 }
 function validateHistory(id,h){
  const l=E.leagues[id],expected=l.uefa?2:31;
  if(!h||h.audit?.length!==expected||h.bounds?.length!==l.max||!Array.isArray(h.all)||h.all.length!==h.audit.reduce((n,x)=>n+x.clubs,0)||h.matches!==h.audit.reduce((n,x)=>n+x.matches,0))throw Error("Incomplete history cache");
  if(h.audit.some((x,i)=>x.year!==(l.uefa?2024:1995)+i)||h.all.some(o=>!Array.isArray(o.p)||!o.p.length||typeof o.retained!=="boolean"||o.p.some((p,i)=>!Number.isInteger(p)||p<0||(i?p-o.p[i-1]:p)>3||(i&&p<o.p[i-1]))))throw Error("Invalid history cache");
  for(let i=0;i<l.max;i++){
   const eligible=h.all.filter(o=>o.retained&&o.p.length>i),min=Math.min(...eligible.map(o=>o.p[i])),direct=l.uefa?Math.min(...eligible.filter(o=>o.direct).map(o=>o.p[i])):null;
   if(h.bounds[i].min!==(Number.isFinite(min)?min:null)||h.bounds[i].direct!==(Number.isFinite(direct)?direct:null))throw Error("History threshold mismatch");
  }
  return h;
 }
 async function historical(id,localFiles=null){
  const s=getState(id),l=E.leagues[id];if(s.loading||s.history&&!localFiles||!s.data)return;s.loading=true;s.progress=0;s.total=l.uefa?2:31;s.historyStatus="historyPending";if(id===league)render();
  try{
   if(l.uefa&&id!=="champions-league"){s.historyStatus="noHistory";return;}
   if(localFiles&&!l.uefa){
    const data=new Map();
    for(const file of localFiles){const m=file.name.match(/season-(\d{4})\.csv$/i),y=m&&E.years.find(y=>E.code(y)===m[1]);if(y){const d=E.readCSV(id,await file.text());E.validateSeason(id,y,d);data.set(y,d);}}
    if(data.size!==E.years.length)throw Error("Incomplete local archive");
    s.history=validateHistory(id,E.domesticHistory(id,data,s.data.names));
   }else{
    const path="data/history/"+id+".json";
    try{s.history=validateHistory(id,await request(path,"json"));}
    catch(e){s.history=validateHistory(id,await request(ownRaw+path,"json"));}
   }
   s.historyStatus="validated";
  }catch(e){console.warn("Historical data",id,e);s.historyStatus="failed";}finally{s.loading=false;if(id===league)render();}
 }
 function statusLine(){const s=getState();let status=!s.data?t("noCurrent"):s.loading&&s.progress?t("loading",{done:s.progress,total:s.total}):t(s.historyStatus);$("statusText").textContent=status;$("status").className="status "+(s.historyStatus==="failed"?"error":"");$("refresh").disabled=s.liveLoading;$("local").disabled=s.loading;}
 function renderTable(s){const l=E.leagues[league],headers=["#","plot","club","played","won","drawn","lost","gd","points"];
  $("ranking").innerHTML="<table><thead><tr>"+headers.map(k=>`<th scope="col">${esc(k==="#"?k:t(k))}</th>`).join("")+"</tr></thead><tbody>"+s.rows.map(r=>{
   const gd=r.gf-r.ga,zone=l.uefa?(r.rank<=8?"qualified":r.rank<=24?"playoff":"relegated"):(r.rank>l.size-l.down?"relegated":l.playoff&&r.rank===l.size-l.down?"playoff":"");
   return `<tr class="${zone} ${r.c.id===s.focus?"focus":""}"><td>${r.rank}</td><td><input type="checkbox" data-plot="${esc(r.c.id)}" aria-label="${esc(t("plot")+" "+r.c.name)}" ${s.visible.has(r.c.id)?"checked":""}></td><td><span class="swatch" style="background:${colour(r,s.rows)}"></span><button class="clubbtn" data-club="${esc(r.c.id)}">${esc(r.c.name)}</button></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${gd>0?"+":""}${gd}</td><td>${r.pts}</td></tr>`;
  }).join("")+"</tbody></table>";
  $("ranking").querySelectorAll("[data-plot]").forEach(el=>el.onchange=()=>{s.preset="custom";if(el.checked)s.visible.add(el.dataset.plot);else s.visible.delete(el.dataset.plot);drawChart(s);});
  $("ranking").querySelectorAll("[data-club]").forEach(el=>el.onclick=()=>chooseClub(el.dataset.club));
 }
 function drawChart(s){
  const l=E.leagues[league],shown=s.rows.filter(r=>s.visible.has(r.c.id)),bounds=s.history?.bounds||[],legendItems=[...(bounds.length?[{label:t("threshold"),color:"#222",dash:"6 4"}]:[]),...(l.uefa&&bounds.length?[{label:t("directThreshold"),color:"#777",dash:"2 4"}]:[]),...shown.map(r=>({label:r.c.abbr,color:colour(r,s.rows),dash:dash(r,s.rows)}))];
  if(l.uefa&&bounds.length)legendItems[0].label=t("qualThreshold");
  const thresholdRows=bounds.length?(l.uefa?2:1):0,legendRows=thresholdRows+Math.ceil(shown.length/5),W=780,H=440+Math.max(1,legendRows)*20,L=48,R=38,T=38,B=48+Math.max(1,legendRows)*20,PW=W-L-R,PH=H-T-B;
  const step=l.uefa?3:5,ymax=Math.max(l.uefa?l.max*3:35,Math.ceil(Math.max(0,...shown.map(r=>r.pts),...bounds.flatMap(b=>[b.min??0,b.direct??0]))/step)*step);
  const x=n=>L+n*PW/l.max,y=v=>T+PH-v*PH/ymax;
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(l.name+" "+t("chart"))}"><rect width="100%" height="100%" fill="#fff"/><g font-family="Arial,sans-serif" font-size="12" fill="#222"><text x="${L}" y="18" font-size="11">${esc(t("pointsAxis"))}</text><text x="${W-R}" y="18" font-size="11" text-anchor="end" font-weight="bold">${esc(l.name)} · Relegation Watch</text>`;
  for(let n=0;n<=ymax;n+=step)svg+=`<path d="M${L} ${y(n)}H${W-R}" stroke="#e0e0e0"/><text x="${L-8}" y="${y(n)+4}" text-anchor="end" fill="#666">${n}</text>`;
  const ticks=l.uefa?Array.from({length:l.max+1},(_,i)=>i):[0,5,10,15,20,25,30,...(l.max>35?[35]:[]),l.max];
  for(const n of ticks)svg+=`<path d="M${x(n)} ${T}V${T+PH}" stroke="#eee"/><text x="${x(n)}" y="${T+PH+17}" text-anchor="middle" fill="#666">${n}</text>`;
  svg+=`<path d="M${L} ${T}V${T+PH}H${W-R}" stroke="#aaa" fill="none"/><text x="${W/2}" y="${T+PH+35}" text-anchor="middle" fill="#666">${esc(t("gamesAxis"))}</text>`;
  for(const field of l.uefa?["min","direct"]:["min"]){
   let d="",last=null;for(let i=0;i<bounds.length;i++){const m=bounds[i][field];if(m===null||m<1)continue;const n=i+1,v=m-1;d+=last===null?`M${x(n)} ${y(v)}`:`H${x(n-.5)}V${y(v)}H${x(n)}`;last=v;}
   if(d)svg+=`<path d="${d}" fill="none" stroke="${field==="min"?"#222":"#777"}" stroke-width="2" stroke-dasharray="${field==="min"?"6 4":"2 4"}"/>`;
  }
  for(const r of shown){if(!r.track.length)continue;const color=colour(r,s.rows);svg+=`<polyline points="${[0,...r.track].map((v,i)=>`${x(i)},${y(v)}`).join(" ")}" stroke="${color}" stroke-width="2.6" stroke-dasharray="${dash(r,s.rows)}" stroke-linejoin="round" fill="none"><title>${esc(r.c.name)}: ${r.pts} ${esc(t("points"))}</title></polyline><circle cx="${x(r.p)}" cy="${y(r.pts)}" r="3" fill="${color}"><title>${esc(r.c.name)}: ${r.pts}</title></circle>`;}
  // Give the historical line descriptions their own rows; club codes fit five per row.
  const legend=legendItems.map(o=>`<span><svg class="legendline" viewBox="0 0 24 7" aria-hidden="true"><path d="M0 3.5H24" stroke="${o.color}" stroke-width="2" stroke-dasharray="${o.dash}"/></svg>${esc(o.label)}</span>`).join("");
  legendItems.forEach((item,i)=>{const k=i-thresholdRows,lx=i<thresholdRows?L:L+(k%5)*136,ly=T+PH+53+(i<thresholdRows?i:thresholdRows+Math.floor(k/5))*20,label=i<thresholdRows?t(i===0?(l.uefa?"qualLine":"survivalLine"):"directLine"):item.label;svg+=`<path d="M${lx} ${ly}h21" stroke="${item.color}" stroke-width="2.5" stroke-dasharray="${item.dash}"/><text x="${lx+25}" y="${ly+4}" font-size="11">${esc(label)}</text>`;});
  svg+="</g></svg>";svgText=svg;$("chart").innerHTML=svg;$("chartLegend").innerHTML="";$("chartnote").textContent=bounds.length?t("lineNote"):"";$("png").disabled=!s.data;
 }
 function renderSummary(s){const r=focused(s),l=E.leagues[league];$("csv").disabled=!s.history||!r;
  if(!r){$("clubSummary").textContent="";$("escapes").textContent="";return;}
  const short=`<strong>${esc(r.c.name)}</strong> · ${r.pts} ${esc(t("points"))} / ${r.p} ${esc(t("gamesAxis"))}`;
  if(!s.history||!r.p){$("clubSummary").innerHTML=short;$("escapes").textContent=t(s.loading?"historyPending":"noHistory");return;}
  const eligible=s.history.all.filter(o=>o.p.length>=r.p),same=eligible.filter(o=>o.p[r.p-1]<=r.pts),retained=same.filter(o=>o.retained),min=s.history.bounds[r.p-1]?.min;
  const rate=same.length?`${Math.round(retained.length/same.length*100)}% (${retained.length}/${same.length})`:"—";
  $("clubSummary").innerHTML=short+`<br><span class="small">${esc(t(l.uefa?"qualificationRate":"rate"))}: ${rate} · ${esc(t(l.uefa?"minimumQual":"lowest"))}: ${min??"—"}</span>`;
  const examples=eligible.filter(o=>o.retained).sort((a,b)=>a.p[r.p-1]-b.p[r.p-1]||a.p.at(-1)-b.p.at(-1)||a.year-b.year).slice(0,8);
  $("escapes").innerHTML=`<table><thead><tr><th>${esc(t("clubSeason"))}</th><th>${esc(t("then"))}</th><th>${esc(t("final"))}</th></tr></thead><tbody>`+examples.map(o=>`<tr><td>${esc(o.name)} ${E.season(o.year)}</td><td>${o.p[r.p-1]}</td><td>${o.p.at(-1)}</td></tr>`).join("")+"</tbody></table>";
 }
 function renderAudit(s){if(!s.history){$("audit").textContent=t(s.historyStatus);return;}$("audit").innerHTML=`<p>${esc(t("historicalSeasons",{n:s.history.audit.length}))} · ${s.history.matches.toLocaleString(lang)} ${esc(t("gamesAxis"))}</p><table><thead><tr><th>${esc(t("gamesAxis"))}</th><th>${esc(t(E.leagues[league].uefa?"minimumQual":"lowest"))}</th><th>${esc(t("clubSeason"))}</th></tr></thead><tbody>`+s.history.bounds.map((b,i)=>`<tr><td>${i+1}</td><td>${b.min??"—"}</td><td>${esc(b.holders.join("; "))}</td></tr>`).join("")+"</tbody></table>";}
 function render(){const s=getState(),r=focused(s),l=E.leagues[league];labels();$("club").innerHTML=sortClubs(s.rows).map(row=>`<option value="${esc(row.c.id)}">${esc(row.c.name)}</option>`).join("");$("club").value=s.focus||"";$("seasonText").textContent=s.latest?t(s.fromLive?"updated":"snapshot",{date:formatDate(s.latest)}):"";document.title=(r?r.c.name+" · ":"")+l.name+" | Relegation Watch";statusLine();renderTable(s);drawChart(s);renderSummary(s);renderAudit(s);}
 function chooseClub(id){const s=getState();if(!s.rows.some(r=>r.c.id===id))return;s.focus=id;if(!s.visible.has(id)){s.visible.add(id);s.preset="custom";}syncURL();render();}
 function preset(mode){const s=getState();s.preset=mode;s.visible=mode==="all"?new Set(s.rows.map(r=>r.c.id)):mode==="bottom"?new Set(s.rows.slice(-3).map(r=>r.c.id)):new Set();if(mode==="bottom"&&E.leagues[league].uefa)s.preset="custom";renderTable(s);drawChart(s);}
 function navigate(id,club,mode="push"){if(!E.leagues[id])return;league=id;const s=getState(id);if(!s.data&&currentSnapshot?.leagues[id])setCurrent(id,E.fromSnapshot(id,currentSnapshot.leagues[id]),false);if(club){s.focus=resolveClub(s,club);if(s.focus&&!s.visible.has(s.focus)){s.visible.add(s.focus);s.preset="custom";}}if(mode!=="pop")syncURL(mode);render();if(!s.history&&!s.loading)historical(id);if(!s.fromLive&&!s.liveLoading)live(id);}
 function save(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
 $("league").onchange=()=>navigate($("league").value,null);
 $("club").onchange=()=>chooseClub($("club").value);
 $("language").onchange=()=>{lang=$("language").value;explicitLang=true;syncURL("replace");render();};
 $("refresh").onclick=()=>{live(league,true);if(!getState().history)historical(league);};
 $("local").onclick=()=>historical(league,Array.from($("files").files));
 $("bottomThree").onclick=()=>preset("bottom");$("showAll").onclick=()=>preset("all");$("hideAll").onclick=()=>preset("none");
 $("share").onclick=async()=>{const u=syncURL("replace");try{await navigator.clipboard.writeText(u.href);$("share").textContent=t("copied");setTimeout(()=>$("share").textContent=t("share"),1400);}catch{prompt(t("share"),u.href);}};
 $("png").onclick=()=>{if(!svgText)return;const u=URL.createObjectURL(new Blob([svgText],{type:"image/svg+xml;charset=utf-8"})),im=new Image(),id=league;im.onload=()=>{const c=document.createElement("canvas");c.width=im.naturalWidth*2;c.height=im.naturalHeight*2;c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>{if(b)save(b,`relegation-watch-${id}.png`);});};im.onerror=()=>URL.revokeObjectURL(u);im.src=u;};
 $("csv").onclick=()=>{const s=getState(),r=focused(s);if(!r||!s.history)return;const q=v=>'"'+String(v??"").replace(/"/g,'""')+'"';save(new Blob([["matches,club_points,minimum_qualifying_or_surviving_points,minimum_direct_qualification_points,record_holders",...s.history.bounds.map((b,i)=>[i+1,r.track[i]??"",b.min??"",b.direct??"",q(b.holders.join("; "))].join(","))].join("\n")],{type:"text/csv"}),`relegation-watch-${league}.csv`);};
 window.addEventListener("popstate",()=>{const p=new URLSearchParams(location.search),id=E.leagues[p.get("league")]?p.get("league"):countryLeague[browser.country]||"bundesliga";explicitLang=langs.includes(p.get("lang"));lang=explicitLang?p.get("lang"):browser.language;navigate(id,p.get("club"),"pop");});
 document.querySelectorAll('a[href="#method"],a[href="#sources"]').forEach(a=>a.addEventListener("click",()=>{$(a.getAttribute("href").slice(1)).open=true;}));
 labels();$("statusText").textContent=t("historyPending");
 (async()=>{try{currentSnapshot=await request("data/current.json","json");if(currentSnapshot.season!==2026)throw Error("Invalid snapshot");const p=new URLSearchParams(location.search),id=E.leagues[p.get("league")]?p.get("league"):league;navigate(id,p.get("club"),"replace");}catch(e){console.warn(e);$("statusText").textContent=t("noCurrent");live(league);}})();
})();
