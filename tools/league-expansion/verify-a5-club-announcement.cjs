#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),policy=require('../../market-expansion-policy.js');
const row=x=>({club:'A',expansion:{releaseApproved:true,loanRestricted:false,rightsClub:null,...x}});
const note={source:'https://example.com/roster',checkedOn:'2026-12-31'};
const ready=(x,s='labeled-estimate')=>policy.saleReady(row(x),s);
assert.equal(ready({clubAnnouncement:note}),true);
assert.equal(ready({registrationVerified:true}),true);
assert.equal(ready({}),false);
for(const bad of [{},{source:'http://x',checkedOn:'2026-12-31'},{source:note.source},{source:note.source,checkedOn:'today'}])assert.equal(ready({clubAnnouncement:bad}),false);
// The announcement replaces only the registration requirement.
assert.equal(ready({clubAnnouncement:note,releaseApproved:false}),false);
assert.equal(ready({clubAnnouncement:note,loanRestricted:true}),false);
assert.equal(ready({clubAnnouncement:note,rightsClub:'B'}),false);
assert.equal(ready({clubAnnouncement:note},'verified-only'),false);
console.log('PASS A5 club announcement: counts as registration only; loans, ownership, approval and contract gates unchanged.');
