import {canonical,digest} from './ledger.mjs';
import {SOURCE_VERSIONS} from './source-versions.mjs';
import {REPLAY_COMPATIBILITY} from './replay-compatibility-data.mjs';
const hash=value=>'sha256:'+digest(canonical(value));
export function replayVersionsCompatible(versions,current=SOURCE_VERSIONS){
 try {
  if(canonical(versions)===canonical(current))return true;
  const pair=REPLAY_COMPATIBILITY.find(pair=>pair.beforeDigest===hash(versions)&&pair.afterDigest===hash(current));
  if(!pair||canonical(Object.keys(versions).sort())!==canonical(Object.keys(current).sort()))return false;
  const changed=Object.keys(current).filter(key=>canonical(versions[key])!==canonical(current[key]));
  return canonical(changed.sort())===canonical(Object.keys(pair.changes).sort())&&changed.every(key=>pair.changes[key].before===versions[key]&&pair.changes[key].after===current[key]);
 }catch{return false;}
}
