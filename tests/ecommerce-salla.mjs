// Synthetic fixtures following official Salla schemas, not merchant captures.
import{mkdtempSync}from'node:fs';import{tmpdir}from'node:os';import{join}from'node:path';import{fileURLToPath}from'node:url';import assert from'node:assert/strict';import express from'express';import{createHmac}from'node:crypto';
const module=fileURLToPath(new URL('../src/ecommerce.js',import.meta.url));process.chdir(mkdtempSync(join(tmpdir(),'salla-schema-')));const{createEcommerce}=await import(module);let tenant='one';const app=express(),mount=createEcommerce({app,express,tenantId:()=>tenant,requireAdmin:(r,s,n)=>n()});app.use(express.json());mount();const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;let n=0;const check=(v,l)=>{assert.ok(v,l);n++;};
const req=async(path,body,headers={})=>{const r=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...headers},body:body?JSON.stringify(body):undefined});return{status:r.status,data:await r.json().catch(()=>null)};};
try{
 const c=(await req('/api/ecommerce/connections',{provider:'salla',label:'Synthetic schema',store_ref:'123'})).data.id;process.env.ECOM_WEBHOOK_BINDINGS=JSON.stringify({[c]:{provider:'salla',store_ref:'123',secret:'synthetic-only'}});
 const hook=async(topic,data,merchant=123)=>{const b={event:topic,merchant,data};return req('/hooks/ecommerce/'+c+'/'+topic,b,{'X-Salla-Security-Strategy':'Signature','X-Salla-Signature':createHmac('sha256','synthetic-only').update(JSON.stringify(b)).digest('hex')});};
 const rows=async()=>(await req('/api/ecommerce')).data.records;
 check((await hook('abandoned.cart',{id:11,total:{amount:99,currency:'SAR'},customer:{name:'Synthetic',mobile:'+966500000001'},checkout_url:'https://example.invalid/cart'})).status===200);
 check((await hook('abandoned.cart.purchased',{id:11,status:'purchased',total:99,currency:'SAR'})).status===200,'new official conversion topic');check((await rows())[0].status==='converted');
 await hook('abandoned.cart',{id:11,customer:{name:'Sparse'}});check((await rows())[0].status==='converted','late cart cannot reactivate');check((await rows())[0].amount==='99');
 const order={id:22,amounts:{total:{amount:149,currency:'SAR'}},customer:{first_name:'Synthetic',last_name:'Customer',mobile:501234567,mobile_code:'+966'},is_pending_payment:false,status:{slug:'completed'}};
 await hook('order.created',order);let o=(await rows()).find(x=>x.source_ref==='22');check(o.amount==='149'&&o.currency==='SAR');check(o.phone==='+966501234567');check(o.name==='Synthetic Customer');check(o.status==='created','completed/nonpending is not payment proof');
 check((await hook('order.status.updated',{id:999,status:'تم التنفيذ',order})).status===200);check(!(await rows()).some(x=>x.source_ref==='999'),'status ID is not order ID');check((await rows()).filter(x=>x.source_ref==='22').length===1);
 await hook('order.payment.updated',order);o=(await rows()).find(x=>x.source_ref==='22');check(o.status==='payment-review','payment update not inferred paid');
 await hook('order.created',order);check((await rows()).find(x=>x.source_ref==='22').status==='payment-review');
 await hook('order.cancelled',order);check((await rows()).find(x=>x.source_ref==='22').status==='cancelled');
 await hook('order.refunded',order);check((await rows()).find(x=>x.source_ref==='22').status==='cancelled','cancelled remains terminal');
 const p=await req('/api/ecommerce/records/'+o.id+'/preview');check(p.data.blocks.includes('الطلب غير مؤكد الدفع'));check(p.data.preview_only);
 check((await hook('order.created',{...order,id:33},999)).status===403);check(!(await rows()).some(x=>x.source_ref==='33'));
 check((await hook('order.status.updated',{id:999,status:'unknown'})).status===200);check(!(await rows()).some(x=>x.source_ref==='999'),'missing nested order ledger only');
 tenant='other';check((await req('/api/ecommerce')).data.records.length===0);
 tenant='one';
 check((await hook('app.uninstalled',{id:1},999)).status===403,'foreign merchant cannot revoke');
 check((await hook('app.uninstalled',{id:1})).data.installation_inactive===true,'verified lifecycle disables locally');
 check((await hook('app.uninstalled',{id:1})).data.installation_inactive===true,'authenticated uninstall retries acknowledged');
 check((await hook('app.uninstalled',{id:1},999)).status===403,'revoked binding still verifies identity');
 check((await hook('abandoned.cart',{id:44})).status===503,'revoked connector rejects processing');
 check((await req('/api/ecommerce')).data.connections[0].configured===false,'UI cannot claim configured after revoke');
 check((await req('/api/ecommerce/records/'+o.id+'/preview')).data.blocks.includes('تم إلغاء تثبيت الربط: المتابعة متوقفة'),'preview exposes inactive lifecycle');
 console.log('PASS '+n+' Salla official-schema mapping/terminal suppression/tenant checks; synthetic local only.');
}finally{server.close();}
