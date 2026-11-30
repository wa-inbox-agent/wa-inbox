// Provider-independent conservative projection. No provider timestamp/schema claims.
// With no authoritative ordering metadata, review/cancellation cannot be undone by
// a later-arriving paid/fulfilled event. Receipt order is not source event order.
export function projectOrder(previous={},incoming){
 const state={payment:previous.payment||'unknown',fulfillment:previous.fulfillment||'unknown',cancelled:previous.cancelled===true,review:previous.review===true};
 if(incoming==='cancelled')state.cancelled=true;
 if(incoming==='payment-review'){state.payment='review';state.review=true;}
 if(incoming==='paid'&&!state.review)state.payment='paid';
 if(incoming==='fulfilled')state.fulfillment='fulfilled';
 return state;
}
export function orderStatus(state){
 if(state.cancelled)return 'cancelled';
 if(state.review)return 'payment-review';
 if(state.fulfillment==='fulfilled')return 'fulfilled';
 if(state.payment==='paid')return 'paid';
 return 'created';
}
