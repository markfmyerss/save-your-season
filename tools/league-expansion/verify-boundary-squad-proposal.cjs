#!/usr/bin/env node
'use strict';
// Proposal only: real source players, sane fields, and still unused by the game.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const p=JSON.parse(read('data/league-expansion/boundary-squad-proposal.json')),b=vm.runInNewContext(read('boundary-rosters.js')+'\nboundaryRosters');
assert.equal(p.status,'PROPOSED-NOT-APPLIED');assert.equal(p.active,false);
assert.equal(new Set(p.players.map(x=>x.sourceId)).size,p.players.length);
for(const x of p.players){const s=b[x.club].find(r=>r.id===x.sourceId);assert(s&&s.name===x.sourceName,x.name);assert.equal(s.birthDate||null,x.birthDate);assert(x.proposedOverall>=55&&x.proposedOverall<=73&&x.proposedValueEur>0&&x.starts<=x.appearances);assert.match(x.source,/^https:\/\//);}
for(const [club,rows] of Object.entries(b))assert.equal(p.players.filter(x=>x.club===club).length+p.leaveOut.filter(x=>x.club===club).length,rows.length);
assert(!read('career.html').includes('boundary-squad-proposal'));
console.log(`PASS boundary squad proposal: ${p.players.length} players, ${p.leaveOut.length} left out; not applied.`);
