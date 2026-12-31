'use strict';
// Historical A3/A4A calculation manifests pin exact runtime files. A4C changes
// those files; verify/replay the original bytes rather than rewriting history.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),checkpoint='0dd824de89655f33cebd457794b169b13932271b';
const sha=raw=>crypto.createHash('sha256').update(raw).digest('hex');
function historicalRuntime(file,expected){
 assert(typeof expected==='string'&&/^[0-9a-f]{64}$/.test(expected),'missing pinned source hash');
 assert(/^[a-z0-9-]+\.(?:js|cjs)$/i.test(file),'unexpected historical path');
 const current=fs.readFileSync(path.join(root,file));
 if(sha(current)===expected)return current;
 const historical=execFileSync('git',['show',checkpoint+':'+file],{cwd:root,maxBuffer:30*1024*1024});
 assert.equal(sha(historical),expected,'Historical source mismatch: '+file);
 return historical;
}
module.exports={historicalRuntime};
