// Adapter-realm private capabilities, authenticated against the existing parent
// bridge table and candidate liveness protocol. No cross-realm WeakSet check.
const registrations=new WeakSet();
export const isRegistration=value=>registrations.has(value);
export function authenticateRegistration(rootWindow,resolveBridge) {
  const element=rootWindow?.document?.documentElement;
  if(!element||typeof resolveBridge!=='function')throw Error('TRUSTED_PARENT_BRIDGE_REGISTRY_REQUIRED');
  const names=['取手机提供方V1','保存手机提供方V1','取成就提供方V1','成就提供方镜像V1'];
  const identities=names.map(name=>{
    const entry=element.__DSH热重载?.桥?.[name],fn=resolveBridge(name);
    if(!entry||typeof fn!=='function'||entry.值!==fn)throw Error('REGISTERED_BRIDGE_IDENTITY_UNPROVEN');
    return {name,entry,fn};
  });
  const current=()=>identities.every(({name,entry,fn})=>{
    const book=element.__DSH热重载,now=book?.桥?.[name],candidates=book?.[entry.键+'__候选'];
    if(!Array.isArray(candidates))return false;
    // Same election used by real 脚本在任/桥提供方在任: last live array entry.
    const latest=candidates.findLast(x=>x&&!x.已销毁);
    return now===entry&&now.值===fn&&latest?.令牌===entry.令牌;
  });
  if(!current())throw Error('REGISTERED_BRIDGE_PROVIDER_RETIRED');
  const phone=identities[0].fn(),achievement=identities[2].fn();
  if(phone?.instance!==identities[0].entry.令牌||achievement?.instance!==identities[2].entry.令牌||
    identities[1].entry.令牌!==phone.instance||identities[3].entry.令牌!==achievement.instance)throw Error('REGISTERED_OBSERVER_INSTANCE_MISMATCH');
  const registration=Object.freeze({phone,achievement,save:identities[1].fn,mirror:identities[3].fn,current});
  registrations.add(registration);return registration;
}
