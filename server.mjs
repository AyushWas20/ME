import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createHmac,timingSafeEqual,randomBytes} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const html=readFileSync(new URL('./public/index.html',import.meta.url));
const amount=20000,currency='INR';
export function server(env=process.env,request=fetch){
 const {RAZORPAY_KEY_ID:key,RAZORPAY_KEY_SECRET:secret,HEARTMUZE_URL:link}=env;
 const live=key?.startsWith('rzp_live_');
 const ready=Boolean(secret&&(live||key?.startsWith('rzp_test_'))&&(!live||/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view(\?.*)?$/.test(link||'')));
 const sign=text=>createHmac('sha256',secret).update(text).digest('hex');
 const valid=(text,sig)=>typeof sig==='string'&&/^[a-f0-9]{64}$/.test(sig)&&timingSafeEqual(Buffer.from(sign(text)),Buffer.from(sig));
 async function api(path,body){
  const result=await request('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
  if(!result.ok)throw Error('provider');
  return result.json();
 }
 const counts=new Map();
 setInterval(()=>counts.clear(),60000).unref();
 return createServer(async(req,res)=>{
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
  res.setHeader('Cache-Control','private, no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
  if(req.method==='GET'&&['/','/index.html'].includes(req.url.split('?')[0])){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}
  const files=new Map([['/style.css','text/css'],['/arcade.js','text/javascript'],['/three.min.js','text/javascript'],['/heart.png','image/png']]);
  if(req.method==='GET'&&files.has(req.url)){
   res.writeHead(200,{'Content-Type':files.get(req.url)});
   return res.end(readFileSync(new URL('./public'+req.url,import.meta.url)));
  }
  if(req.method==='GET'&&req.url==='/api/config')return send(200,{ready,live:!!live});
  if(req.method!=='POST'||!['/api/order','/api/check'].includes(req.url))return send(404,{});
  if(!ready)return send(503,{});
  if(req.headers['content-type']!=='application/json'||!req.headers.origin||new URLSafe(req.headers.origin).host!==req.headers.host)return send(403,{});
  try{
   const ip=(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').pop().trim()+req.url;
   counts.set(ip,(counts.get(ip)||0)+1);
   if(counts.get(ip)>(req.url==='/api/order'?12:100))return send(429,{});
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413,{})}
   let body;try{body=JSON.parse(raw)}catch{return send(400,{})}
   if(req.url==='/api/order'){
    const order=await api('orders',{amount,currency,receipt:'hm_'+randomBytes(14).toString('hex'),notes:{product:'HeartMuze'}});
    if(!/^order_[a-zA-Z0-9]+$/.test(order.id)||order.amount!==amount||order.currency!==currency)throw Error();
    const ticket=order.id+'.'+(Date.now()+604800000);
    res.setHeader('Set-Cookie','hm='+ticket+'.'+sign('hm:'+ticket)+'; Path=/api; HttpOnly; SameSite=Lax; Max-Age=604800'+(/^localhost(:|$)|^127\.0\.0\.1(:|$)/.test(req.headers.host)?'':'; Secure'));
    return send(200,{key,amount,currency,order_id:order.id});
   }
   const cookie=(req.headers.cookie||'').split(/; */).find(v=>v.startsWith('hm='))?.slice(3)||'';
   const [id,expires,mac]=cookie.split('.');
   if(!valid('hm:'+id+'.'+expires,mac)||Number(expires)<Date.now())return send(401,{});
   let payments;
   if(body.razorpay_payment_id||body.razorpay_signature||body.razorpay_order_id){
    const pid=body.razorpay_payment_id;
    if(body.razorpay_order_id!==id||!/^pay_[a-zA-Z0-9]+$/.test(pid)||!valid(id+'|'+pid,body.razorpay_signature))return send(403,{});
    const payment=await api('payments/'+pid);
    payments=payment.id===pid?[payment]:[];
   }else payments=(await api('orders/'+id+'/payments')).items;
   const paid=payments.some(p=>p.order_id===id&&p.status==='captured'&&p.captured===true&&p.amount===amount&&p.currency===currency&&p.amount_refunded===0&&!p.refund_status);
   return send(200,paid?(live?{state:'paid',url:link}:{state:'test'}):{state:'pending'});
  }catch{return send(502,{})}
 })
}
function URLSafe(s){try{return new URL(s)}catch{return {host:''}}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)server().listen(Number(process.env.PORT||3000),'0.0.0.0');
