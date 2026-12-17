import {authorizeTenant} from '../scripts/tenant-authorization.mjs';
// Pure decision; persistence must enforce the same tenant and membership revision atomically.
export function planRoleChange(identity,actor,target,role,tenantId){
 const deny={allowed:false,mutationsAuthorized:false};
 if(!authorizeTenant(identity,actor,{tenantId,permission:'roles:manage'}).allowed)return deny;
 if(!target||target.verified!==true||target.active!==true||target.tenantId!==tenantId||typeof target.sub!=='string'||!target.sub.trim()||target.sub===identity.sub)return deny;
 if(!role||role.tenantId!==tenantId||role.verified!==true||typeof role.id!=='string'||!role.id.trim()||!Array.isArray(role.permissions)||!role.permissions.length||!role.permissions.every(p=>typeof p==='string'&&p.trim()&&actor.permissions.includes(p))||role.permissions.includes('roles:manage'))return deny;
 if(!Number.isSafeInteger(target.revision)||target.revision<0)return deny;
 return {allowed:true,tenantId,subject:target.sub,roleId:role.id,expectedRevision:target.revision,mutationsAuthorized:false};
}
