// Browser candidate. Dependencies are explicit trusted adapters, never AI fields.
export const SCHEDULE_KEY = '随机排期';
export const MIN_DELAY = 20 * 3600, MAX_DELAY = 24 * 3600;
export const copy = value => structuredClone(value);
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
export function seconds(time) {
  if (typeof time !== 'string') return null;
  const m=time.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if(!m)return null;
  const [y,mo,d,h,mi,s]=m.slice(1).map(Number),date=new Date(0);
  if(y<1||mo<1||mo>12||d<1||h>23||mi>59||s>59)return null;
  date.setUTCFullYear(y,mo-1,d);date.setUTCHours(h,mi,s,0);
  return date.getUTCFullYear()===y&&date.getUTCMonth()===mo-1&&date.getUTCDate()===d ? date.getTime()/1000 : null;
}
export function gameTime(sec) {
  const text=new Date(sec*1000).toISOString();
  if(!/^\d{4}-/.test(text))throw Error('calendar-overflow');
  return text.slice(0,19).replace('T',' ');
}
export function validPlan(p) {
  const base=seconds(p?.baseTime),target=seconds(p?.targetTime);
  return p?.version===1&&typeof p.id==='string'&&p.id.length>0
    &&base!==null&&target!==null&&Number.isSafeInteger(p.delaySeconds)
    &&p.delaySeconds>=MIN_DELAY&&p.delaySeconds<=MAX_DELAY&&target-base===p.delaySeconds;
}
export function randomSecond(min=MIN_DELAY,max=MAX_DELAY) {
  const range=max-min+1,limit=Math.floor(2**32/range)*range,u=new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(u); } while(u[0]>=limit);
  return min+u[0]%range;
}
const engineering=(reason,extra={})=>({ok:false,code:'ENGINEERING_INCOMPLETE',reason,retryable:true,ruleException:false,...extra});
const confirmed=r=>r?.confirmed===true&&r.layer==='server-readback'&&r.committed===true;
export function createRandomScheduler(host) {
  for(const key of ['getStore','isCurrent','mint','persistJournal','commitArchive','validateBatch','sample','verifyBoundary','verifyComplete','verifyInputBaseline','deathGate','isDuel','verifyOpening'])
    if(typeof host[key]!=='function')throw Error('missing-adapter:'+key);
  const rng=host.randomInt||randomSecond;
  let busy=false,unconfirmed=null;
  const current=()=>host.isCurrent()===true;
  async function journal(value,store) {
    if(!current()||host.getStore()!==store)return engineering('STALE_OWNER');
    const receipt=await host.persistJournal(copy(value),{still:()=>current()&&host.getStore()===store});
    if(!confirmed(receipt))return engineering('RESERVATION_NOT_CONFIRMED');
    if(!current()||host.getStore()!==store||!equal(store[SCHEDULE_KEY],value))return engineering('JOURNAL_PUBLICATION_UNPROVEN');
    return {ok:true};
  }
  async function reserve(store,state,fromPlanId,archiveTime) {
    const persisted=store[SCHEDULE_KEY],existing=persisted?.pending;
    const matches=r=>r?.fromPlanId===fromPlanId&&r.archiveTime===archiveTime&&validPlan(r.nextPlan);
    if(existing)return matches(existing)?{ok:true,reservation:copy(existing)}:engineering('PENDING_IDENTITY_MISMATCH');
    if(unconfirmed&&!matches(unconfirmed))return engineering('UNCONFIRMED_IDENTITY_MISMATCH');
    if(!unconfirmed) {
      const delay=rng(MIN_DELAY,MAX_DELAY);
      if(!Number.isSafeInteger(delay)||delay<MIN_DELAY||delay>MAX_DELAY)return engineering('RNG_OUT_OF_RANGE');
      unconfirmed={fromPlanId,archiveTime,nextPlan:{version:1,id:host.mint('schedule'),baseTime:archiveTime,targetTime:gameTime(seconds(archiveTime)+delay),delaySeconds:delay}};
    }
    const next={version:1,current:persisted?.current??null,pending:copy(unconfirmed),duelDeferred:persisted?.duelDeferred===true};
    const saved=await journal(next,store);
    if(!saved.ok)return saved;
    const reservation=copy(unconfirmed);unconfirmed=null;
    return {ok:true,reservation};
  }
  async function archive(sample,batch,fromPlanId,{silent=false}={}) {
    const store=host.getStore();
    // Sample the actual boundary after its continuous effects and timestamped events.
    if(!current()||host.verifyBoundary(sample,batch)!==true)return engineering('BOUNDARY_UNPROVEN',{due:true});
    const gate=await host.deathGate(sample,batch);
    if(!current()||host.getStore()!==store)return engineering('STALE_OWNER',{due:true});
    if(gate?.confirmed!==true)return engineering('DEATH_GATE_UNPROVEN',{due:true});
    if(gate.alive!==true)return {ok:false,code:'DEATH_FIRST',due:true,ruleException:false};
    if(host.isDuel(sample.state)===true) {
      const old=store[SCHEDULE_KEY];
      if(!validPlan(old?.current))return engineering('OPENING_DUEL_UNRESOLVED');
      const deferred={...copy(old),duelDeferred:true};
      const saved=await journal(deferred,store);
      return saved.ok?{ok:false,code:'DUEL_DEFERRED',due:true,ruleException:true}:saved;
    }
    const time=sample?.gameTime??sample?.time;
    const receipt=sample?.protocolReceipt;
    const pointProof=sample?.type==='exact-snapshot'&&sample.scope==='point'&&receipt?.schemaVersion===1
      &&receipt.requestId===batch.requestId&&receipt.gameTime===time&&receipt.inputComplete===true&&receipt.stateComplete===true
      &&Array.isArray(receipt.unresolved)&&receipt.unresolved.length===0&&receipt.source&&receipt.span&&receipt.locationProof;
    const wholeProof=silent&&sample?.type==='whole-message'&&sample.scope==='whole'&&host.verifyOpening(batch)===true;
    if(pointProof) {
      // This readback certifies the input baseline, never the archive being prepared.
      const baseline=receipt.committedReceipt;
      if(baseline?.confirmed!==true||baseline.layer!=='server-readback'
        ||(baseline.purpose!=='trusted-input-baseline'&&baseline.kind!=='input-baseline')
        ||baseline.requestId!==batch.requestId||baseline.baseTime!==batch.baseTime
        ||receipt.baseTime!==batch.baseTime||typeof baseline.batchId!=='string'||!baseline.batchId
        ||!/^sha256:[0-9a-f]{64}$/.test(baseline.stateDigest??'')
        ||!equal(baseline.source,receipt.source)||host.verifyInputBaseline(baseline,sample,batch)!==true)
        return engineering('INPUT_BASELINE_UNPROVEN',{due:true});
      if(sample.archiveCommitted!==false||sample.snapshotSaveReceipt!==null)
        return engineering('PREPARED_POINT_RECEIPT_SCOPE_INVALID',{due:true});
    }
    if(sample?.completeSnapshot!==true||(!pointProof&&!wholeProof)||sample.state?.顶层?.时间!==time||seconds(time)===null||host.verifyComplete(sample,batch)!==true)
      return engineering('COMPLETE_SNAPSHOT_UNPROVEN',{due:true});
    const reserved=await reserve(store,sample.state,fromPlanId,time);
    if(!reserved.ok)return reserved;
    const reservation=reserved.reservation;
    if(!current()||host.getStore()!==store)return engineering('STALE_OWNER',{due:true});
    const saved=await host.commitArchive({sample:copy(sample),batch,reservation:copy(reservation),silent,
      ownerCurrent:()=>current()&&host.getStore()===store,
      still:()=>current()&&host.getStore()===store&&equal(store[SCHEDULE_KEY]?.pending,reservation)});
    if(!confirmed(saved))return engineering('ARCHIVE_NOT_COMMITTED',{due:true});
    // The existing three-slot transaction must publish the schedule and consume the ticket.
    if(!current()||host.getStore()!==store)return engineering('COMMITTED_OWNER_EXPIRED',{committed:true});
    if(!equal(store[SCHEDULE_KEY]?.current,reservation.nextPlan)||store[SCHEDULE_KEY]?.pending!==null||store[SCHEDULE_KEY]?.duelDeferred!==false)
      return engineering('COMMITTED_SCHEDULE_PUBLICATION_UNPROVEN',{committed:true});
    return {ok:true,committed:true,archiveId:saved.archiveId,time,nextPlan:copy(reservation.nextPlan)};
  }
  async function locked(run) {
    if(busy)return engineering('IN_FLIGHT');
    if(!current())return engineering('STALE_OWNER');
    busy=true;try{return await run();}catch(e){return engineering('ADAPTER_FAILURE:'+String(e.message));}finally{busy=false;}
  }
  return {
    opening:input=>locked(async()=>{
      const store=host.getStore();
      if(store[SCHEDULE_KEY]?.current)return engineering('OPENING_ALREADY_COMMITTED');
      if(host.verifyOpening(input)!==true)return engineering('NEW_OPENING_REQUIRED');
      return archive(input.sample,input,'new-opening',{silent:true});
    }),
    advance:batch=>locked(async()=>{
      if(host.validateBatch(batch)!==true)return engineering('BATCH_UNPROVEN');
      const start=seconds(batch.baseTime),end=seconds(batch.endTime),commits=[];
      if(start===null||end===null||end<start)return engineering('BATCH_CLOCK_INVALID');
      while(current()) {
        const schedule=host.getStore()[SCHEDULE_KEY],plan=schedule?.current;
        if(schedule?.version!==1||!validPlan(plan))return engineering('NEW_OPENING_REQUIRED',{commits});
        const target=seconds(plan.targetTime);
        if(target>end)return {ok:true,code:'NOT_DUE',commits,nextPlan:copy(plan)};
        // An already expired duel ticket needs the earliest certified exit, not the turn end.
        const overdue=target<start;
        if(overdue&&!schedule.duelDeferred)return engineering('OVERDUE_TARGET_UNPROVEN',{due:true,commits});
        let time=plan.targetTime,sample;
        if(overdue) {
          const baseSample=await host.sample(batch.baseTime,batch);
          if(!current())return engineering('STALE_OWNER',{commits});
          if(!baseSample||host.verifyBoundary(baseSample,batch)!==true)return engineering('DUEL_BASE_UNPROVEN',{due:true,commits});
          if(host.isDuel(baseSample.state)!==true) {time=batch.baseTime;sample=baseSample;}
          else {
            const exit=await host.findDuelEnd?.(batch.baseTime,batch),exitSec=seconds(exit);
            if(exit===null||exit===undefined)return {ok:false,code:'DUEL_DEFERRED',due:true,ruleException:true,commits};
            if(exitSec===null||exitSec<start||exitSec>end)return engineering('DUEL_EXIT_UNPROVEN',{due:true,commits});
            time=exit;
          }
        }
        sample??=await host.sample(time,batch);
        if(!current())return engineering('STALE_OWNER',{commits});
        if(!sample)return engineering('SAMPLE_UNAVAILABLE',{due:true,commits});
        if((sample.gameTime??sample.time)!==time)return engineering('SAMPLE_TIME_MISMATCH',{due:true,commits});
        let result=await archive(sample,batch,plan.id);
        if(result.code==='DUEL_DEFERRED'&&typeof host.findDuelEnd==='function') {
          // A certified timed exit in this same turn must save immediately, not wait a turn.
          const exit=await host.findDuelEnd(time,batch),exitSec=seconds(exit);
          if(exit!==null&&exit!==undefined) {
            if(exitSec===null||exitSec<seconds(time)||exitSec>end)return engineering('DUEL_EXIT_UNPROVEN',{due:true,commits});
            const exitSample=await host.sample(exit,batch);
            if(!current())return engineering('STALE_OWNER',{commits});
            if((exitSample?.gameTime??exitSample?.time)!==exit)return engineering('DUEL_EXIT_SAMPLE_TIME_MISMATCH',{due:true,commits});
            result=await archive(exitSample,batch,plan.id);
            time=exit;
            if(result.code==='DUEL_DEFERRED')return engineering('DUEL_EXIT_STATE_MISMATCH',{due:true,commits});
          }
        }
        if(!result.ok)return {...result,commits};
        if(overdue||time!==plan.targetTime)result.reason='DUEL_EXPIRED_SAVED_CURRENT';
        commits.push(result);
      }
      return engineering('STALE_OWNER',{commits});
    }),
    inspect:()=>copy(host.getStore()[SCHEDULE_KEY]??null)
  };
}
