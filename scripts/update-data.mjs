#!/usr/bin/env node
// Run from the repository root. No dependencies (Node 22+).
import {readFile,mkdir,writeFile,rename} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {createHash} from 'node:crypto';
const E=runInNewContext(await readFile('engine.js','utf8')+'\nRW;');
const root='https://raw.githubusercontent.com/';
const mode=process.argv[2]||'current';
const ids=process.argv.slice(3).length?process.argv.slice(3):Object.keys(E.leagues);
const snap=JSON.parse(await readFile('data/current.json','utf8'));
async function save(path,data){
 await mkdir(path.slice(0,path.lastIndexOf('/')),{recursive:true});
 await writeFile(path+'.tmp',JSON.stringify(data)+'\n');await rename(path+'.tmp',path);
}
async function request(url){
 let last;for(let i=0;i<3;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);return await r.text();}catch(e){last=e;if(i<2)await new Promise(r=>setTimeout(r,1000*(i+1)));}}throw Error(url+': '+last);
}
const failures=[];
if(mode==='current'){
 for(const id of ids){try{
  const old=snap.leagues[id],config=E.leagues[id];if(!old||!config)throw Error('Unknown competition');
  const url=root+'oladeeayo/open-matchday/master/data/'+config.source+'/results_2627.csv';
  const d=E.readCSV(id,await request(url),true),prev=E.fromSnapshot(id,old);
  E.validateCurrent(id,d,prev.games.length);
  if([...prev.names.keys()].some(k=>!d.names.has(k))||d.games.at(-1).date<old.latest)throw Error('Stale or changed roster');
  const names=[...d.names.values()].sort(),games=d.games.map(g=>[g.date,d.names.get(g.h),d.names.get(g.a),g.hs,g.as]);
  snap.leagues[id]={...old,names,games,latest:d.games.at(-1).date};
  console.log(id, games.length, snap.leagues[id].latest);
 }catch(e){failures.push(id+': '+e.message);}}
 await save('data/current.json',snap);
}else if(mode==='history'){
 for(const id of ids){if(E.leagues[id]?.uefa)continue;try{
  if(!E.leagues[id])throw Error('Unknown competition');
  let saved=null;try{saved=JSON.parse(await readFile('data/archive/'+id+'.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
  const stored=new Map((saved?.seasons||[]).map(x=>[x.year,x]));
  const seasons=new Map(),archive=[],queue=E.years.slice(),errors=[];
  await Promise.all(Array.from({length:5},async()=>{while(queue.length){const year=queue.shift();try{
   const file='season-'+E.code(year)+'.csv',url=root+'datasets/football-datasets/main/datasets/'+id+'/'+file;
   let d,entry=stored.get(year);
   if(entry){d={names:new Map(entry.names),games:entry.games.map(([date,h,a,hs,as])=>({date,h,a,hs,as}))};}
   else{const raw=await request(url);d=E.readCSV(id,raw);entry={year,source:url,sha256:createHash('sha256').update(raw).digest('hex'),names:[...d.names],games:d.games.map(g=>[g.date,g.h,g.a,g.hs,g.as])};}
   E.validateSeason(id,year,d);seasons.set(year,d);archive.push(entry);
   console.log(id,year,d.games.length,stored.has(year)?'cached':'downloaded');
  }catch(e){errors.push(year+': '+e.message);}}}));
  if(errors.length||seasons.size!==E.years.length)throw Error(errors.join('; ')||'Incomplete archive');
  const h=E.domesticHistory(id,seasons,E.fromSnapshot(id,snap.leagues[id]).names);
  if(h.audit.length!==E.years.length||h.all.length!==h.audit.reduce((n,x)=>n+x.clubs,0)||h.matches!==h.audit.reduce((n,x)=>n+x.matches,0))throw Error('History audit mismatch');
  archive.sort((a,b)=>a.year-b.year);
  await save('data/archive/'+id+'.json',{version:1,competition:id,seasons:archive});
  await save('data/history/'+id+'.json',{...h,version:1,competition:id});
  console.log('VALIDATED',id,h.matches,h.all.length,h.audit.length);
 }catch(e){failures.push(id+': '+e.message);}}
}else throw Error('Usage: node scripts/update-data.mjs current|history [competition...]');
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}
