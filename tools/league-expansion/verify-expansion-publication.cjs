#!/usr/bin/env node
'use strict';
// Run from checkout for static config/runtime boundary. At A6 ALSO pass the
// actual generated Pages artifact directory; a checkout is NOT a Pages build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'../..'),drafts=['data/league-expansion','data/market-candidates'];
const config=fs.readFileSync(path.join(ROOT,'_config.yml'),'utf8');
for(const draft of drafts)assert(config.split(/\r?\n/).includes('  - '+draft),'Pages config must exclude '+draft);
assert(/^exclude:\s*\n(?:[ \t]+- [^\n]*\n)+/m.test(config),'Pages config must include an exclusion list');
assert(!fs.existsSync(path.join(ROOT,'.nojekyll')),'No .nojekyll bypass during branch Pages publishing');
const draftNames=new Set(drafts.flatMap(d=>fs.readdirSync(path.join(ROOT,d))));
const rehearsalNames=new Set(['expansion-ledger.json','expansion-roster-report.json','expansion-evidence-report.json',
 'expansion-review-queue.json','expansion-notification-preview.json','.expansion-review.lock']);
const forbiddenRehearsal=name=>rehearsalNames.has(name)||[...rehearsalNames].some(n=>name.startsWith(n+'.')&&name.endsWith('.tmp'));
for(const name of fs.readdirSync(ROOT)){
 assert(!forbiddenRehearsal(name),'Rehearsal cache artifact in Pages source root: '+name);
 if(!/\.(?:html|js|css)$/.test(name))continue;
 const body=fs.readFileSync(path.join(ROOT,name),'utf8');
 assert(drafts.every(d=>!body.includes(d)),`Runtime references draft directory: ${name}`);
 for(const staged of [...draftNames,...rehearsalNames])assert(!body.includes(staged),`Runtime references draft file: ${name} / ${staged}`);
}
console.log('PASS static Jekyll exclude and browser-runtime draft-reference guard');
if(process.argv[2]){
 const artifact=path.resolve(process.argv[2]);assert.notEqual(artifact,ROOT,'Pass generated site, not source checkout');
 for(const f of ['index.html','career.html','p2-opening-data.js'])assert(fs.statSync(path.join(artifact,f)).isFile(),`Missing approved runtime asset ${f}`);
 for(const draft of drafts)assert(!fs.existsSync(path.join(artifact,draft)),'Published artifact includes staged data directory: '+draft);
 function walk(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   assert(!draftNames.has(e.name)&&!forbiddenRehearsal(e.name),`Draft data file copied into artifact: ${e.name}`);
   if(e.isDirectory())walk(path.join(dir,e.name));
  }
 }
 walk(artifact);console.log('PASS built-site asset boundary');
}else console.log('NOT RUN: generated Pages artifact check (provide the built site at A6); live staged-path 404 verification also required.');
