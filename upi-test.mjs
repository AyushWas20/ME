import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const source=readFileSync('public/arcade.js','utf8');
const config=Function(source.slice(source.indexOf('function upiConfig'),source.indexOf('pay.onclick=async'))+'; return upiConfig')();
for(const [app,id] of Object.entries({fam:'com.fampay.in',paytm:'net.one97.paytm',gpay:'com.google.android.apps.nbu.paisa.user'})){
 assert(readFileSync('public/index.html','utf8').includes('data-app="'+app+'"'));
 for(const android of [true,false]){
 const option=config(app,android).display.blocks.selected.instruments[0];
 assert.deepEqual(option.apps,android?[id]:undefined); assert(option.flows.includes('qr'));assert.equal(option.method,'upi')
 }
}
console.log('3 UPI configuration tests passed');
