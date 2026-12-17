// Inputs must originate from verified server-side identity and membership lookup.
export function authorizeTenant(identity,membership,request){
 if(!identity||identity.verified!==true||typeof identity.sub!=='string'||!identity.sub.trim()) return {allowed:false,status:401};
 if(!request||typeof request.tenantId!=='string'||!request.tenantId.trim()||typeof request.permission!=='string'||!request.permission.trim()) return {allowed:false,status:403};
 if(!membership||membership.verified!==true||membership.active!==true||membership.sub!==identity.sub||membership.tenantId!==request.tenantId||!Array.isArray(membership.permissions)||!membership.permissions.includes(request.permission)) return {allowed:false,status:403};
 return {allowed:true,status:200,tenantId:membership.tenantId,sub:identity.sub};
}
