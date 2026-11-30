import assert from 'node:assert/strict';import{projectOrder,orderStatus}from'../src/ecommerce-state.js';
let n=0;const check=(v,l)=>{assert.ok(v,l);n++;};const apply=events=>events.reduce((s,e)=>projectOrder(s,e),{});
for(const seq of [['paid','cancelled'],['cancelled','paid'],['fulfilled','cancelled','paid'],['cancelled','fulfilled'],['paid','cancelled','created']])check(orderStatus(apply(seq))==='cancelled','cancellation suppresses '+seq);
for(const seq of [['paid','payment-review'],['payment-review','paid'],['fulfilled','payment-review'],['payment-review','fulfilled','paid'],['payment-review','created']])check(orderStatus(apply(seq))==='payment-review','unordered review suppresses '+seq);
for(const seq of [['paid','fulfilled'],['fulfilled','paid']]){const s=apply(seq);check(s.payment==='paid'&&s.fulfillment==='fulfilled');check(orderStatus(s)==='fulfilled');}
let s=apply(['paid']);check(orderStatus(s)==='paid');check(orderStatus(apply(['created']))==='created');check(orderStatus(apply(['fulfilled']))==='fulfilled');
s=apply(['paid','payment-review','cancelled','fulfilled']);check(s.cancelled&&s.review&&s.payment==='review'&&s.fulfillment==='fulfilled','independent facts retained');
check(JSON.stringify(projectOrder(s,'cancelled'))===JSON.stringify(s),'duplicate idempotency');
console.log('PASS '+n+' conservative order-axis and out-of-order suppression assertions; no provider chronology assumed.');
