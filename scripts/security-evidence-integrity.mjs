import {createHmac,timingSafeEqual} from 'node:crypto';
// Shared key must be supplied by a trusted evidence collector, never by the report submitter.
export function sealEvidence(payload,key){
 if(!Buffer.isBuffer(key)||key.length<32||typeof payload!=='string')throw Error('Invalid evidence or key');
 return createHmac('sha256',key).update('domislink-security-evidence-v1\n').update(payload).digest('hex');
}
export function verifyEvidence(payload,signature,key,target,now=Date.now()){
 if(typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature))return false;
 if(!timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(sealEvidence(payload,key),'hex')))return false;
 try{const e=JSON.parse(payload);const t=Date.parse(e.checkedAt);return typeof target==='string'&&target.length>0&&e.target===target&&Number.isFinite(now)&&Number.isFinite(t)&&t<=now&&now-t<=3600000;}catch{return false;}
}
