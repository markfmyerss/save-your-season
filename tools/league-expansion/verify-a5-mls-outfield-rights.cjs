#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const file=path.resolve(__dirname,'../../data/league-expansion/mls-depth-outfield-rights-a5.json'),out=JSON.parse(fs.readFileSync(file));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'a5-mls-outfield-'));
try{
 const f=path.join(tmp,'out.json');execFileSync(process.execPath,[path.join(__dirname,'build-a5-mls-outfield-rights.cjs'),f],{stdio:'ignore'});assert.deepEqual(fs.readFileSync(f),fs.readFileSync(file));
 assert.equal(out.active,false);assert.equal(out.releaseApproved,false);assert.equal(out.rows.length+out.pending.length,103);
 assert.equal(new Set([...out.rows,...out.pending].map(r=>r.personKey)).size,103);
 assert.deepEqual([out.summary.reviewed,out.summary.pending,out.summary.newlyAdmitted],[87,16,0]);
 for(const r of out.rows)assert.deepEqual([r.currentRegistrationVerified,r.rightsClub,r.contractExpiry,r.recruit,r.releaseApproved],[false,null,null,false,false]);
 console.log('PASS A5 outfield retention: 87 of 103 reviewed, 16 pending, no loan conflict, nobody admitted, byte replay.');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
