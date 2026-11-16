const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const text=value=>typeof value==='string'&&value.length>0;
const identity=value=>typeof value==='string'&&/^[A-Za-z0-9_.:-]{1,160}$/.test(value);
const hash=value=>typeof value==='string'&&/^sha256:[a-f0-9]{64}$/.test(value);
const integer=value=>Number.isSafeInteger(value)&&value>=0;
const unavailable=reason=>({version:1,available:false,confirmed:false,reason});
const insist=(condition,reason)=>{if(!condition)throw Error(reason);};

function adapt(read,readContext,capabilityCurrent,capabilityScope){
  try{
    insist(typeof readContext==='function','archive-context-reader-required');
    const before=readContext();
    insist(object(before)&&text(before.chatId)&&identity(before.ownerLease),'archive-context-invalid');
    const scope={chatId:before.chatId,ownerLease:before.ownerLease};
    const current=()=>{
      const now=readContext();
      return object(now)&&now.chatId===scope.chatId&&now.ownerLease===scope.ownerLease
        &&(!capabilityScope||(capabilityScope.chatId===scope.chatId&&capabilityScope.ownerLease===scope.ownerLease))
        &&(!capabilityCurrent||capabilityCurrent()===true);
    };
    insist(current(),'archive-context-changed');
    insist(typeof read==='function','archive-capability-unavailable');
    const raw=read();
    insist(current(),'archive-context-changed');
    insist(object(raw)&&raw.version===1,'archive-view-version-invalid');
    if(raw.available===false&&raw.confirmed===false)return unavailable(text(raw.reason)?raw.reason:'archive-owner-unavailable');
    insist(raw.available===true&&raw.confirmed===true&&raw.layer==='server-readback','archive-view-unconfirmed');
    insist(raw.chatId===scope.chatId&&raw.ownerLease===scope.ownerLease,'archive-view-scope-mismatch');
    insist(integer(raw.ledgerRevision)&&hash(raw.ledgerDigest),'archive-ledger-receipt-invalid');
    insist(raw.returnTargetArchiveId===null||identity(raw.returnTargetArchiveId),'archive-return-target-invalid');
    insist(Array.isArray(raw.archives),'archive-list-invalid');
    const seen=new Set();
    for(const row of raw.archives){
      insist(object(row)&&identity(row.archiveId)&&!seen.has(row.archiveId),'archive-identity-invalid-or-duplicate');
      seen.add(row.archiveId);
      insist(text(row.gameTime)&&integer(row.timelineId)&&hash(row.stateRevision)
        &&['whole-message','exact-snapshot'].includes(row.anchorType)&&typeof row.initial==='boolean','archive-entry-invalid');
      insist(!Object.hasOwn(row,'location')||typeof row.location==='string','archive-location-invalid');
      const receipt=row.commit;
      insist(object(receipt)&&receipt.confirmed===true&&receipt.layer==='server-readback'
        &&receipt.archiveId===row.archiveId&&receipt.gameTime===row.gameTime&&receipt.stateRevision===row.stateRevision
        &&receipt.verifiedLedgerDigest===raw.ledgerDigest&&identity(receipt.batchId)
        &&integer(receipt.ledgerRevision)&&receipt.ledgerRevision<=raw.ledgerRevision
        &&object(receipt.source)&&identity(receipt.source.uid)&&hash(receipt.source.revision),'archive-commit-receipt-invalid');
    }
    const result=structuredClone(raw);
    result.archiveIds=result.archives.map(row=>row.archiveId);
    insist(current(),'archive-context-changed');
    return result;
  }catch(error){return unavailable(text(error?.message)?error.message:'archive-view-read-failed');}
}

export function readOwnerArchivesV1(ownerCapability,readContext){
  return adapt(typeof ownerCapability?.readArchiveViewV1==='function'?()=>ownerCapability.readArchiveViewV1():null,readContext);
}

export function readConsumerArchivesV1(consumerCapability,readContext){
  if(consumerCapability?.version!==1||consumerCapability.available!==true
    ||typeof consumerCapability.current!=='function')return unavailable('archive-consumer-capability-unavailable');
  return adapt(typeof consumerCapability.readArchives==='function'?()=>consumerCapability.readArchives():null,
    readContext,()=>consumerCapability.current(),consumerCapability);
}
