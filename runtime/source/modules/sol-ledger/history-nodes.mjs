import {canonical,digest} from './ledger.mjs';
const hash=value=>'sha256:'+digest(canonical(value));
const insist=(ok,reason)=>{if(!ok)throw Error(reason);};
export const historyVersionKey=(uid,revision,swipeId)=>hash([uid,revision,swipeId]);
export function createHistoryNodeCodec(nodes) {
 const put=node=>{const id=hash(node);if(Object.hasOwn(nodes,id))insist(canonical(nodes[id])===canonical(node),'history-node-collision');else nodes[id]=node;return id;};
 function encode(value) {
  if(value===null||typeof value!=='object')return put({type:'value',value});
  if(Array.isArray(value)){
   let layer=value.map(encode),height=0;
   do {const next=[];for(let i=0;i<layer.length;i+=32)next.push(put({type:'array',height,items:layer.slice(i,i+32)}));layer=next;height++;}while(layer.length>1);
   return layer[0]??put({type:'array',height:0,items:[]});
  }
  const properties=Object.keys(value).sort().map(key=>({key,path:digest(canonical(key)),value:encode(value[key])}));
  function trie(entries,depth=0){
   if(entries.length===1)return put({type:'property',key:entries[0].key,value:entries[0].value});
   insist(depth<64||!entries.length,'history-property-hash-collision');const groups=new Map();
   for(const entry of entries){const digit=entry.path[depth];if(!groups.has(digit))groups.set(digit,[]);groups.get(digit).push(entry);}
   return put({type:'object',entries:[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([digit,group])=>[digit,trie(group,depth+1)])});
  }
  return put({type:'object-root',trie:trie(properties)});
 }
 const read=id=>{const node=nodes[id];insist(node&&hash(node)===id,'history-node-missing-or-changed');return node;};
 function decode(root) {
  const visiting=new Set();
  function walk(id){insist(!visiting.has(id),'history-node-cycle');visiting.add(id);const node=read(id);let value;
   if(node.type==='value'){insist(node.value===null||['string','number','boolean'].includes(typeof node.value),'history-leaf-invalid');value=node.value;}
   else if(node.type==='object-root'){
    value={};const seen=new Set(),branching=new Set();
    function properties(key,prefix=''){
     insist(!branching.has(key),'history-property-cycle');branching.add(key);const part=read(key);
     if(part.type==='property'){insist(typeof part.key==='string'&&!seen.has(part.key)&&digest(canonical(part.key)).startsWith(prefix),'history-property-invalid');seen.add(part.key);Object.defineProperty(value,part.key,{value:walk(part.value),writable:true,enumerable:true,configurable:true});}
     else {insist(part.type==='object'&&Array.isArray(part.entries)&&part.entries.length<=16&&prefix.length<64,'history-object-invalid');const digits=new Set();for(const entry of part.entries){insist(Array.isArray(entry)&&entry.length===2&&/^[0-9a-f]$/.test(entry[0])&&!digits.has(entry[0]),'history-object-key-invalid');digits.add(entry[0]);properties(entry[1],prefix+entry[0]);}}
     branching.delete(key);
    }
    properties(node.trie);
   }
   else {insist(node.type==='array'&&Number.isSafeInteger(node.height)&&node.height>=0&&Array.isArray(node.items)&&node.items.length<=32,'history-array-invalid');value=[];for(const child of node.items){if(node.height){const part=read(child);insist(part.type==='array'&&part.height===node.height-1,'history-array-height-invalid');value.push(...walk(child));}else value.push(walk(child));}}
   visiting.delete(id);return value;
  }
  return walk(root);
 }
 return {encode,decode,verify(){for(const[id,node]of Object.entries(nodes))insist(hash(node)===id,'history-node-digest-changed');}};
}
