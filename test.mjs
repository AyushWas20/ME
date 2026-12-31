import {server} from './server.mjs';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
const url='https://drive.google.com/file/d/fixture/view';
for(const live of [true,false]){
const env={RAZORPAY_KEY_ID:live?'rzp_live_fixture':'rzp_test_fixture',RAZORPAY_KEY_SECRET:'fixture',HEARTMUZE_URL:url};
let payment={id:'pay_abc',status:'captured',captured:true,order_id:'order_abc',amount:20000,currency:'INR',amount_refunded:0};
const mock=async(path,opts)=>{
 if(path.endsWith('/orders')){assert.equal(JSON.parse(opts.body).amount,20000);return Response.json({id:'order_abc',amount:20000,currency:'INR'})}
 return Response.json(path.endsWith('/payments')?{items:[payment]}:payment)
};
const app=server(env,mock);await new Promise(ok=>app.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+app.address().port;
let cookie='';
const post=(route,data={})=>fetch(origin+'/api/'+route,{method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(data)});
try{
assert.equal((await post('check')).status,401);
const r=await post('order',{amount:1});cookie=r.headers.get('set-cookie').split(';')[0];
assert.equal((await r.json()).amount,20000);
const proof={razorpay_payment_id:payment.id,razorpay_order_id:payment.order_id,razorpay_signature:createHmac('sha256','fixture').update('order_abc|pay_abc').digest('hex')};
assert.equal((await post('check',{...proof,razorpay_signature:'wrong'})).status,403);
for(const data of [proof,{}])assert.deepEqual(await (await post('check',data)).json(),live?{state:'paid',url}:{state:'test'});
const base=payment;
for(const override of [{status:'authorized'},{status:'failed'},{captured:false},{amount:100},{currency:'USD'},{order_id:'order_other'},{amount_refunded:20000},{refund_status:'partial'}]){
 payment={...base,...override};assert.deepEqual(await (await post('check',proof)).json(),{state:'pending'});
}
assert.equal((await fetch(origin+'/server.mjs')).status,404);
console.log('Passed simulated checkout and recovery',live?'live logic':'sandbox logic')
}finally{app.close()}
}
