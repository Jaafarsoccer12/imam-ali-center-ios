// This server holds no form records. It only forwards submissions to the Center.
const fail = (status,message) => Object.assign(new Error(message),{status})
const types = ['page','volunteer','newsletter','contact']
const services = ['marriage','divorce','consultation','religious-question','rent-a-hall','membership','funeral']
const validID = id => typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id)
function send(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'})
  res.end(JSON.stringify(data))
}
async function json(req){
  if (req.headers['content-type']?.split(';')[0]!=='application/json') throw fail(415,'Expected JSON.')
  let size=0,parts=[]
  for await (const part of req){
    size+=part.length
    if(size>100000) throw fail(413,'Please shorten your message.')
    parts.push(part)
  }
  try {return JSON.parse(Buffer.concat(parts).toString())}
  catch {throw fail(400,'Invalid request.')}
}
async function contact(action,p,request){
  let url='https://imamalicenter.org/api/',options={}
  if(action==='verify')url+='captcha'
  else{
    if(!p||!validID(p.id)||p.policyConsent!==true||typeof p.captchaId!=='string'||!p.captchaId||
      typeof p.captchaAnswer!=='string'||p.captchaAnswer.trim().length!==5||
      !p.fields||Array.isArray(p.fields)||typeof p.fields!=='object'||
      !Object.keys(p.fields).length||Object.entries(p.fields).some(([key,v])=>key.length>120||typeof v!=='string'||v.length>15000))
        throw fail(400,'Check the required fields, consent and verification code.')
    const payload={id:p.id,fields:p.fields,policyConsent:true,marketingConsent:p.marketingConsent===true,
      captchaId:p.captchaId,captchaAnswer:p.captchaAnswer.trim()}
    let multipart=false
    if(action==='service'){
      if(!services.includes(p.service)||p.consent!==true) throw fail(400,'Select a service and confirm your consent.')
      url+='service-requests'
      payload.service=p.service
      payload.consent=true
      if(p.service==='rent-a-hall'&&Array.isArray(p.extras)){
        payload.extras=[...new Set(p.extras.filter(v=>['cleaning','decoration','utensils','kitchen'].includes(v)))]
      }else multipart=true
    }else{
      if(!types.includes(p.type))throw fail(400,'Unknown inquiry type.')
      url+='public-inquiries'
      payload.type=p.type
    }
    if(multipart){
      const body=new FormData()
      body.set('request',JSON.stringify(payload))
      options={method:'POST',body}
    }else options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}
  }
  if(options.method==='POST')options.headers={...options.headers,Origin:new URL(url).origin}
  const r=await request(url,{...options,signal:AbortSignal.timeout(25000),redirect:'error',cache:'no-store'})
  if(!r.headers.get('content-type')?.includes('application/json'))throw fail(503,'The Center could not confirm the request. Please check with IAC.')
  const data=await r.json()
  if(!r.ok||!data||data.error||data.success===false||data.ok===false)throw fail(422,typeof data?.error==='string'?data.error.slice(0,380):'IAC could not confirm your request.')
  if(action==='verify'){
    if(!data.id||!/^data:image\/(png|jpeg|bmp|webp);base64,/i.test(data.image)||data.image.length>900000)throw fail(502,'Verification is temporarily unavailable.')
    return {id:data.id,image:data.image}
  }
  if(data.received!==true||!['email','inbox'].includes(data.delivery)||typeof data.reference!=='string'||
    !data.reference.trim()||data.reference.length>64)throw fail(502,'No confirmation received. Please check with IAC before trying again.')
  return {received:true,reference:data.reference}
}
export function createCenterAPI(request=fetch){
  return async function centerAPI(req,res,next){
    const action=req.url.match(/^\/api\/iac\/(verify|service|inquiry)$/)?.[1]
    if(!action)return next()
    try{
      const host=req.headers.host,origin=req.headers.origin
      const local=/^(127\.0\.0\.1|localhost):\d+$/.test(host)
      if(!local&&host!=='imamalicenter.org')throw fail(403,'Unavailable host.')
      if(origin&&origin!==(local?'http://':'https://')+host)throw fail(403,'Use the app to continue.')
      if(req.method!=='POST'||req.headers['x-iac-client']!=='center-app'||(local&&!origin)) throw fail(403,'Use the app to continue.')
      const p=await json(req)
      const data=await contact(action,p,request)
      send(res,200,data)
    }catch(e){
      send(res,e.status||502,{error:e.status?e.message:action==='verify'?'Unable to load verification. Check your connection.':'No confirmation received. Check with IAC before retrying.'})
    }
  }
}
export const centerAPI=createCenterAPI()
