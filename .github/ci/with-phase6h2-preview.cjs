const {spawn} = require('node:child_process');
const {mkdtempSync, readFileSync, cpSync, mkdirSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {resolve, extname, join, basename} = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');

if(!process.argv[2])throw Error("Provide the offline preview output directory");
const root = resolve(process.argv[2]);
const server = http.createServer((req,res) => {
  const url = new URL(req.url, 'http://localhost');
  const file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (!file.startsWith(root + '/')) { res.writeHead(404).end(); return; }
  try {
    const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.txt':'text/plain'};
    const body=readFileSync(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'}).end(body);
  } catch {res.writeHead(404).end();}
});
const delay = ms => new Promise(r=>setTimeout(r,ms));

module.exports = async function withPreview(run,options={}) {
  await new Promise(r=>server.listen(options.port??0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const profile=mkdtempSync(tmpdir()+'/club-home-');
  if(options.storageSource){
    const source=resolve(options.storageSource);
    // Only clone storage from a private profile created by this test helper.
    assert.equal(resolve(source,".."),resolve(tmpdir()));
    assert(basename(source).startsWith("club-home-"));
    const destination=join(profile,"Default","Local Storage");
    mkdirSync(join(profile,"Default"),{recursive:true});
    cpSync(join(source,"Default","Local Storage"),destination,{recursive:true});
  }
  const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless','--no-first-run','--disable-background-networking','--disable-component-update',
    '--remote-debugging-pipe','--user-data-dir='+profile,
  ], {stdio:['ignore','ignore','ignore','pipe','pipe']});
  const pending = new Map();
  const errors = [];
  let dialogChoice = false;
  let sessionId;
  let sequence = 0;
  let buffer = '';
  function command(method, params={}, sessionOverride=sessionId) {
    const id = ++sequence;
    return new Promise((resolve,reject) => {
      pending.set(id, {resolve,reject});
      chrome.stdio[3].write(JSON.stringify({id, method, params, sessionId:sessionOverride})+'\0');
    });
  }
  chrome.stdio[4].on('data', data => {
    buffer+=data;
    let end = buffer.indexOf('\0');
    while(end!==-1) {
      const msg = JSON.parse(buffer.slice(0,end));
      buffer=buffer.slice(end+1);
      end=buffer.indexOf('\0');
      if (msg.id) {
        const reply=pending.get(msg.id);
        pending.delete(msg.id);
        if(msg.error) reply.reject(new Error(JSON.stringify(msg.error)));
        else reply.resolve(msg.result);
      } else if(msg.method==='Page.javascriptDialogOpening') {
        command('Page.handleJavaScriptDialog',{accept:dialogChoice}).catch(error=>errors.push(error.message));
      } else if(msg.method==='Runtime.exceptionThrown') {
        errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
      }
    }
  });
  async function evaluate(expression) {
    const response=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(response.exceptionDetails) throw Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text);
    return response.result.value;
  }
  async function until(expression) {
    for(let i=0;i<600;i++) {
      try { if(await evaluate(expression)) return; } catch {}
      await delay(100);
    }
    throw Error('Did not reach '+expression+' at '+await evaluate('location.href')+' '+JSON.stringify(errors));
  }
  async function navigate(url, check) {
    await command('Page.navigate',{url:origin+url});
    await until(check);
  }
  try {
    const {targetId}=await command('Target.createTarget',{url:'about:blank'});
    ({sessionId}=await command('Target.attachToTarget',{targetId,flatten:true}));
    await command('Page.enable');
    await command('Runtime.enable');
    await command('Page.addScriptToEvaluateOnNewDocument',{source:'addEventListener("pagereveal", event => {window.hasNavigationTransition=Boolean(event.viewTransition);}, {once:true})'});
    if(options.preload)await command("Page.addScriptToEvaluateOnNewDocument",{source:options.preload});
    await command('Emulation.setDeviceMetricsOverride',{width:1280,height:940,deviceScaleFactor:1,mobile:false});
    await run({root,origin,navigate,evaluate,until,command,delay,sessionId});
    assert.deepEqual(errors,[]);
  } finally {
    chrome.kill();
    server.close();
  }
};
