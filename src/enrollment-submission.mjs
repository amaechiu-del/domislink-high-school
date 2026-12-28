import {persistPendingEnrollment} from './enrollment-persistence.mjs';
// authorize and evaluate are trusted server adapters, never request data.
export async function submitEnrollment(request,{tenantId,authorize,evaluate,db,now=Date.now()}={}){
 const reply=(body,status)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
 if(request.method!=='POST')return reply({error:'method_not_allowed'},405);
 try{
 const auth=await authorize(request,{tenantId,permission:'enrollment:submit'});
 if(!auth?.allowed)return reply({error:'access_denied'},auth?.status===401?401:403);
 if(auth.tenantId!==tenantId||typeof auth.sub!=='string')return reply({error:'access_denied'},403);
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'invalid_request'},415);
 const reader=request.body?.getReader();if(!reader)return reply({error:'invalid_request'},400);
 let size=0;const decoder=new TextDecoder();let raw='';
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return reply({error:'request_too_large'},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();
 let body;try{body=JSON.parse(raw);}catch{return reply({error:'invalid_request'},400);}
 if(!body||Object.keys(body).length!==1||typeof body.courseId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(body.courseId))return reply({error:'invalid_request'},400);
 const record=await evaluate({tenantId,learnerId:auth.sub,courseId:body.courseId,now});
 if(!record||record.proposal?.tenantId!==tenantId||record.proposal?.learnerId!==auth.sub||record.proposal?.courseId!==body.courseId||record.proposal?.state!=='eligible-pending-confirmation')return reply({error:'not_eligible'},403);
 const result=await persistPendingEnrollment(db,{proposal:record.proposal,ageGroup:record.ageGroup,evidenceId:record.evidenceId,now});
 return reply(result,result.created?201:409);
 }catch{return reply({error:'unavailable'},503);}
}
