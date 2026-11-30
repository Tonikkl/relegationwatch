/* Relegation Watch: shared calculation engine. */
const RW = (function createEngine(){
 const leagues={
 "bundesliga":{name:"Bundesliga",country:"DE",size:18,down:2,playoff:true,max:34,source:"GER_1_bundesliga",hub:"german-bundesliga"},
 "premier-league":{name:"Premier League",country:"GB",size:20,down:3,playoff:false,max:38,source:"ENG_1_premier-league",hub:"english-premier-league"},
 "la-liga":{name:"La Liga",country:"ES",size:20,down:3,playoff:false,max:38,source:"ESP_1_la-liga",hub:"spanish-la-liga"},
 "serie-a":{name:"Serie A",country:"IT",size:20,down:3,playoff:false,max:38,source:"ITA_1_serie-a",hub:"italian-serie-a"},
 "ligue-1":{name:"Ligue 1",country:"FR",size:18,down:2,playoff:true,max:34,source:"FRA_1_ligue-1",hub:"french-ligue-1"},
 "champions-league":{name:"Champions League",size:36,max:8,uefa:true,end:"2027-01-27",source:"UEFA_1_champions-league"},
 "europa-league":{name:"Europa League",size:36,max:8,uefa:true,end:"2027-01-28",source:"UEFA_1_europa-league"},
 "conference-league":{name:"Conference League",size:36,max:6,uefa:true,end:"2026-12-17",source:"UEFA_1_conference-league"}};
 const aliases={
 "bundesliga":{borussiamgladbach:"mgladbach",fsvmainz:"mainz",mainz05:"mainz",fsvmainz05:"mainz","1fsvmainz05":"mainz",bayerleverkusen:"leverkusen",bayer04leverkusen:"leverkusen",borussiadortmund:"dortmund",vfbstuttgart:"stuttgart",tsghoffenheim:"hoffenheim",fcaugsburg:"augsburg",scfreiburg:"freiburg",monchengladbach:"mgladbach",borussiamonchengladbach:"mgladbach",bayernmunchen:"bayernmunich",fcbayernmunchen:"bayernmunich",koln:"fckoln","1fckoln":"fckoln",eintrachtfrankfurt:"einfrankfurt",hamburgersv:"hamburg",vflbochum:"bochum",scpaderborn07:"paderborn",sv07elversberg:"elversberg",energiecottbus:"cottbus",arminiabielefeld:"bielefeld",fortunedusseldorf:"dusseldorf",fortunadusseldorf:"dusseldorf",greutherfuerth:"greutherfurth","1fcunionberlin":"unionberlin",fcschalke04:"schalke04",svwerderbremen:"werderbremen",fcstpauli:"stpauli",vflwolfsburg:"wolfsburg"},
 "premier-league":{manutd:"manunited",manchesterunited:"manunited",manchestercity:"mancity",spurs:"tottenham",tottenhamhotspur:"tottenham",nottinghamforest:"nottmforest",nottsforest:"nottmforest",newcastleunited:"newcastle",brightonhovealbion:"brighton",brightonandhovealbion:"brighton",coventrycity:"coventry",hullcity:"hull",ipswichtown:"ipswich",leedsunited:"leeds",wolverhampton:"wolves",wolverhamptonwanderers:"wolves",westhamunited:"westham",sheffieldwednesday:"sheffieldweds"},
 "la-liga":{athleticclub:"athbilbao",athleticbilbao:"athbilbao",atleticodemadrid:"athmadrid",atleticomadrid:"athmadrid",caosasuna:"osasuna",deportivoalaves:"alaves",elchecf:"elche",fcbarcelona:"barcelona",getafecf:"getafe",levanteud:"levante",malagacf:"malaga",rracingclub:"santander",racingsantander:"santander",racingdesantander:"santander",rcdeportivo:"lacoruna",deportivolacoruna:"lacoruna",deportivo:"lacoruna",coruna:"lacoruna",rcdespanyoldebarcelona:"espanol",rcdespanyol:"espanol",espanyol:"espanol",rayovallecano:"vallecano",realbetis:"betis",realsociedad:"sociedad",sevillafc:"sevilla",valenciacf:"valencia",villarrealcf:"villarreal"},
 "serie-a":{internazionale:"inter",intermilan:"inter",acmilan:"milan",asroma:"roma",sslazio:"lazio"},
 "ligue-1":{ajauxerre:"auxerre",asmonaco:"monaco",angerssco:"angers",estactroyes:"troyes",fclorient:"lorient",havreathleticclub:"lehavre",lehavreac:"lehavre",losclille:"lille",lemansfc:"lemans",ogcnice:"nice",olympiquelyonnais:"lyon",olympiquedemarseille:"marseille",parissaintgermain:"parissg",psg:"parissg",rclens:"lens",rcstrasbourgalsace:"strasbourg",rcstrasbourg:"strasbourg",stadebrestois29:"brest",staderennaisfc:"rennes",toulousefc:"toulouse",asstetienne:"stetienne",saintetienne:"stetienne"}
 };
 const shortNames={"premier-league":{manunited:"Manchester United",mancity:"Manchester City",tottenham:"Tottenham Hotspur",nottmforest:"Nottingham Forest",newcastle:"Newcastle United",brighton:"Brighton & Hove Albion",coventry:"Coventry City",hull:"Hull City",ipswich:"Ipswich Town",leeds:"Leeds United"},"bundesliga":{mgladbach:"Borussia Mönchengladbach",werderbremen:"Werder Bremen",elversberg:"SV Elversberg",leverkusen:"Bayer Leverkusen",mainz:"1. FSV Mainz 05"},"la-liga":{santander:"Racing de Santander",lacoruna:"Deportivo La Coruña",espanol:"RCD Espanyol",athmadrid:"Atlético de Madrid",sociedad:"Real Sociedad",vallecano:"Rayo Vallecano"},"serie-a":{inter:"Inter",milan:"AC Milan"},"ligue-1":{parissg:"Paris Saint-Germain",marseille:"Olympique de Marseille",lyon:"Olympique Lyonnais",lehavre:"Le Havre AC",rennes:"Stade Rennais",lemans:"Le Mans FC"}};
 const abbreviations={"bundesliga":{bayernmunich:"FCB",stuttgart:"VFB",rbleipzig:"RBL",mgladbach:"BMG",mainz:"M05",paderborn:"SCP",unionberlin:"FCU",einfrankfurt:"SGE",fckoln:"KOE",hoffenheim:"TSG",elversberg:"SVE",leverkusen:"B04",dortmund:"BVB",hamburg:"HSV",freiburg:"SCF",werderbremen:"SVW",augsburg:"FCA",schalke04:"S04"},"premier-league":{arsenal:"ARS",astonvilla:"AVL",bournemouth:"BOU",brentford:"BRE",brighton:"BHA",chelsea:"CHE",coventry:"COV",crystalpalace:"CRY",everton:"EVE",fulham:"FUL",hull:"HUL",ipswich:"IPS",leeds:"LEE",liverpool:"LIV",mancity:"MCI",manunited:"MUN",newcastle:"NEW",nottmforest:"NFO",tottenham:"TOT",sunderland:"SUN"}};
 const key=x=>String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
 function norm(id,x){const k=key(x);return aliases[id]?.[k]||k;}
 const slug=x=>String(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const season=y=>`${y}/${String((y+1)%100).padStart(2,"0")}`;
 const code=y=>String(y%100).padStart(2,"0")+String((y+1)%100).padStart(2,"0");
 const years=Array.from({length:31},(_,i)=>1995+i);
 function parseLine(line){const a=[];let v="",q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(q&&line[i+1]==='"'){v+='"';i++;}else q=!q;}else if(c===","&&!q){a.push(v.trim());v="";}else v+=c;}a.push(v.trim());return a;}
 function dateKey(x){if(/^\d{4}-\d{2}-\d{2}$/.test(x))return x;const m=x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);if(!m)throw Error("Invalid date "+x);let y=+m[3];if(y<100)y+=y>=90?1900:2000;return `${y}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;}
 function sizeAt(id,y){if(id==="la-liga")return y<1997?22:20;if(id==="serie-a")return y<2004?18:20;if(id==="ligue-1")return (y>=1997&&y<=2001)||y>=2023?18:20;return leagues[id].size;}
 function readCSV(id,raw,current=false){
 const lines=raw.replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim()),h=parseLine(lines.shift());
 const cols=(current?["date","home","away","ft_home","ft_away"]:["Date","HomeTeam","AwayTeam","FTHG","FTAG"]).map(k=>h.indexOf(k));if(cols.some(i=>i<0))throw Error("CSV columns missing");
 const round=h.indexOf("gw"),games=[],names=new Map(),pairs=new Set();
 for(const l of lines){const a=parseLine(l),[d,home,away,hs,as]=cols.map(i=>a[i]);if(!home&&!away)continue;
 if(current&&leagues[id].uefa){const gw=+a[round];if(!Number.isInteger(gw)||gw<1||gw>leagues[id].max||dateKey(d)>leagues[id].end)continue;}
 if(!home||!away||!/^\d+$/.test(hs)||!/^\d+$/.test(as)){if(current)continue;throw Error("Invalid completed result");}
 const homeId=norm(id,home),awayId=norm(id,away),k=(leagues[id].uefa?[homeId,awayId].sort():[homeId,awayId]).join("|");if(homeId===awayId||pairs.has(k))throw Error("Duplicate fixture: "+k);
 pairs.add(k);names.set(homeId,home);names.set(awayId,away);games.push({date:dateKey(d),h:homeId,a:awayId,hs:+hs,as:+as});}
 games.sort((a,b)=>a.date.localeCompare(b.date));return {names,games};
 }
 function fromSnapshot(id,s){const names=new Map(s.names.map(n=>[norm(id,n),n]));const games=s.games.map(([date,h,a,hs,as])=>({date,h:norm(id,h),a:norm(id,a),hs,as}));return {names,games};}
 function clubList(id,names){let used=new Set();return [...names].map(([id2,raw])=>{const name=shortNames[id]?.[id2]||raw,base=abbreviations[id]?.[id2]||name.replace(/^(FC|AC|AS|RC|SC|SV|FK|CF|CA|CD|RCD|AJ|OGC)\s+/i,"").replace(/[^A-Za-zÀ-ž]/g,"").slice(0,3).toUpperCase();let abbr=base||id2.slice(0,3).toUpperCase();if(used.has(abbr)){let suffix=2;while(used.has(abbr+suffix))suffix++;abbr+=suffix;}used.add(abbr);return {id:id2,name,abbr,slug:slug(name)};});}
 function standings(id,names,games){
 const map=new Map(clubList(id,names).map(c=>[c.id,{c,p:0,w:0,d:0,l:0,gf:0,ga:0,aw:0,ag:0,pts:0,track:[]}]));
 for(const g of games){const h=map.get(g.h),a=map.get(g.a);if(!h||!a)throw Error("Unknown club in result");h.p++;a.p++;h.gf+=g.hs;h.ga+=g.as;a.gf+=g.as;a.ga+=g.hs;a.ag+=g.as;if(g.hs>g.as){h.w++;a.l++;h.pts+=3;}else if(g.hs<g.as){a.w++;a.aw++;h.l++;a.pts+=3;}else{h.d++;a.d++;h.pts++;a.pts++;}h.track.push(h.pts);a.track.push(a.pts);}
 const vals=[...map.values()],uefa=leagues[id].uefa;
 const cmp=(a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||(uefa?b.ag-a.ag||b.w-a.w||b.aw-a.aw:0);
 vals.sort((a,b)=>cmp(a,b)||a.c.name.localeCompare(b.c.name));
 let rank=0;vals.forEach((v,i)=>{if(!i||cmp(vals[i-1],v))rank=i+1;v.rank=rank;});return vals;
 }
 function validateCurrent(id,data,minMatches=0){const l=leagues[id],rows=standings(id,data.names,data.games),pairs=new Set(data.games.map(g=>(l.uefa?[g.h,g.a].sort():[g.h,g.a]).join("|")));
 if(data.names.size!==l.size||pairs.size!==data.games.length||data.games.length<minMatches||data.games.length>l.size*l.max/2||data.games.some(g=>g.h===g.a||!Number.isInteger(g.hs)||!Number.isInteger(g.as)||g.hs<0||g.as<0||g.date<"2026-07-01"||g.date>"2027-07-01")||rows.some(t=>t.p>l.max))throw Error("Incomplete or invalid current results");return data;}
 function validateSeason(id,y,data){const size=sizeAt(id,y),rows=standings(id,data.names,data.games),short=id==="ligue-1"&&y===2019;
 if(data.names.size!==size)throw Error(`${season(y)}: expected ${size} clubs, found ${data.names.size}`);
 if(short){if(data.games.length!==279||rows.some(x=>x.p<27||x.p>28))throw Error("2019/20 incomplete shortened season");}
 else if(data.games.length!==size*(size-1)||rows.some(x=>x.p!==2*(size-1)))throw Error(`${season(y)}: incomplete season (${data.games.length} matches)`);
 return rows;
 }
 function domesticHistory(id,seasons,nextNames){
 const all=[],audit=[];let matches=0;
 for(const y of years){const now=seasons.get(y),next=y===2025?nextNames:seasons.get(y+1)?.names;if(!now||!next)throw Error("Missing "+season(y));
 const rows=validateSeason(id,y,now),retained=rows.filter(t=>next.has(t.c.id)),out=rows.filter(t=>!next.has(t.c.id)),inCount=[...next.keys()].filter(k=>!now.names.has(k)).length;
 const exact=id==="bundesliga"?(y<2008||[2008,2011,2018,2025].includes(y)?3:2):id==="premier-league"?3:y===2025?(id==="ligue-1"?2:3):null;
 if(exact!==null?out.length!==exact:(out.length<1||out.length>6||inCount<1||inCount>6))throw Error(`${season(y)}: unexpected membership changes (${out.length} out, ${inCount} in)`);
 if(y===2025&&next.size!==leagues[id].size)throw Error("Invalid next-season roster");
 matches+=now.games.length;audit.push({year:y,matches:now.games.length,clubs:rows.length,retained:retained.length,out:out.map(t=>t.c.name)});
 for(const t of rows)all.push({name:t.c.name,year:y,p:t.track,retained:next.has(t.c.id),direct:false});
 }
 return historyBounds(id,all,audit,matches);
 }
 function historyBounds(id,all,audit,matches){const l=leagues[id];const bounds=Array.from({length:l.max},(_,i)=>{const eligible=all.filter(t=>t.p.length>i&&t.retained),min=Math.min(...eligible.map(t=>t.p[i]));const direct=l.uefa?Math.min(...eligible.filter(t=>t.direct).map(t=>t.p[i])):null;return {min:Number.isFinite(min)?min:null,direct:Number.isFinite(direct)?direct:null,holders:eligible.filter(t=>t.p[i]===min).map(t=>`${t.name} (${season(t.year)})`)};});return {all,audit,matches,bounds};}
 function uefaHistory(id,seasons){
 const all=[],audit=[];let matches=0;
 for(const [year,data] of seasons){const rows=standings(id,data.names,data.games),l=leagues[id];if(data.names.size!==36||data.games.length!==36*l.max/2||rows.some(t=>t.p!==l.max))throw Error("Incomplete UEFA league phase");
 // Equal points at the boundary have the same final points, but could have different trajectories.
 // Refuse ambiguous cutoff ranks unless the source supplies official final positions.
 if(!data.officialRanks&&[8,24].some(n=>rows[n-1].rank===rows[n].rank))throw Error("Official UEFA tiebreak required at qualification cutoff");
 const pos=t=>data.officialRanks?.[t.c.id]??t.rank;
 if(rows.filter(t=>pos(t)<=8).length!==8||rows.filter(t=>pos(t)<=24).length!==24)throw Error("Invalid UEFA qualification ranks");
 for(const t of rows)all.push({name:t.c.name,year,p:t.track,retained:pos(t)<=24,direct:pos(t)<=8});
 matches+=data.games.length;audit.push({year,matches:data.games.length,clubs:36,retained:24,out:rows.filter(t=>pos(t)>24).map(t=>t.c.name)});
 }
 return historyBounds(id,all,audit,matches);
 }
 return {leagues,years,key,norm,slug,season,code,readCSV,fromSnapshot,clubList,standings,validateCurrent,validateSeason,domesticHistory,uefaHistory};
})();
