import assert from 'node:assert/strict';
import {createAcademyTaskLogin,isTaskKeyword} from '../src/academy-task-login.js';
let n=0;const ck=(c,l)=>{assert.ok(c,l);n++;};
const SEC='x'.repeat(30),URL='https://academy.example';
const sent=[],calls=[];
const mk=(over={})=>createAcademyTaskLogin({url:URL,secret:SEC,sendText:async(...a)=>sent.push(a),now:()=>1e9*1000,fetchImpl:async(u,o)=>{calls.push([u,o]);return over.res||{ok:true,json:async()=>({ok:true,code:'123456',name:'x'})};},...over});
const msg=(o={})=>({id:'m'+Math.random(),type:'text',from:'966501112233',text:{body:'دخول المهام'},timestamp:String(1e9),...o});
ck(isTaskKeyword('مهام')&&isTaskKeyword(' دخول المهام ')&&!isTaskKeyword('دخول')&&!isTaskKeyword('مهام اليوم'),'keywords: only task keywords, never plain دخول');
{const h=createAcademyTaskLogin({url:'',secret:'',sendText:async()=>{throw new Error('no')}});ck(await h(msg(),'p')===false,'off without config');}
{const h=createAcademyTaskLogin({url:'http://insecure',secret:SEC,sendText:async()=>{throw new Error('no')}});ck(await h(msg(),'p')===false,'refuses non-https');}
{const h=createAcademyTaskLogin({url:URL,secret:'short',sendText:async()=>{throw new Error('no')}});ck(await h(msg(),'p')===false,'refuses weak secret');}
{sent.length=0;calls.length=0;const h=mk();const m=msg();
 ck(await h(m,'pid')===true,'handled');ck(sent.length===1&&sent[0][0]==='966501112233'&&sent[0][1].includes('123456')&&sent[0][2]==='pid','code sent only to the sender');
 ck(calls[0][0]===URL+'/api/auth/code/issue'&&calls[0][1].headers['x-login-code-secret']===SEC&&JSON.parse(calls[0][1].body).phone==='966501112233','request shape');
 ck(await h(m,'pid')===false&&sent.length===1,'replay of same message id ignored');
 ck(await h(msg(),'pid')===false&&sent.length===1,'cooldown 60s');}
{sent.length=0;const h=mk({res:{ok:false,status:404}});ck(await h(msg(),'p')===false&&!sent.length,'unregistered number: silent, falls through to normal handling');}
{sent.length=0;const h=mk({res:{ok:true,json:async()=>({ok:true,code:'12'})}});ck(await h(msg(),'p')===false&&!sent.length,'malformed code never sent');}
{sent.length=0;const h=mk({fetchImpl:async()=>{throw new Error('net')}});ck(await h(msg(),'p')===false&&!sent.length,'network failure: silent');}
{sent.length=0;const h=mk();ck(await h(msg({timestamp:String(1e9-600)}),'p')===false&&!sent.length,'stale message ignored');}
{sent.length=0;const h=mk();ck(await h(msg({type:'image'}),'p')===false&&await h(msg({text:{body:'مرحبا'}}),'p')===false&&!sent.length,'non-keyword ignored');}
console.log(n+' assertions passed');
