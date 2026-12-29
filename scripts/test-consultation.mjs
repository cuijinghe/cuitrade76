// Offline mock integration: no Cloudflare account, provider requests, or production database.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleConsultation, AI_MODEL, DAILY_CAP, OUTPUT_CAP} from '../worker/consultation.ts';
import {consultationCopy, aiConsentCopy, getConsultationReply} from '../src/trade/consultation.ts';

const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../worker/consultation-quota.sql',import.meta.url),'utf8'));
let calls=0,permit=true,fail=false;
const env={TRADE_AI_ENABLED:'true',TRADE_AI_FREE_ACCOUNT_CONFIRMED:'true',
  DB:{prepare:sql=>({bind:(...args)=>({first:async()=>db.prepare(sql).get(...args)??null})})},
  TRADE_AI_RATE:{limit:async()=>({success:permit})},
  AI:{run:async(model,input)=>{calls++;assert.equal(model,AI_MODEL);assert.equal(input.max_completion_tokens,OUTPUT_CAP);assert.equal(input.store,false);assert.equal(input.tool_choice,'none');assert.equal(input.chat_template_kwargs.enable_thinking,false);assert.equal(input.messages.length,2);if(fail)throw Error('mock provider failure');return {choices:[{message:{content:'Mock business answer'},finish_reason:'stop'}]};}}
};
const origin='https://aivexa.co.kr';
const payload={question:'Can you help find a Korean supplier?',locale:'en',consent:true};
const request=(body=payload,headers={})=>new Request(origin+'/api/consultation',{method:'POST',body:JSON.stringify(body),headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1',...headers}});
const status=async(e,b=payload,headers={})=>(await handleConsultation(request(b,headers),e)).status;
assert.equal(Object.keys(consultationCopy).length,18);
assert.equal(Object.keys(aiConsentCopy).length,18);
for(const k of Object.keys(consultationCopy))assert.equal(aiConsentCopy[k].length,4);
assert.equal(getConsultationReply('ko','한국 제조업체를 찾을 수 있나요?'),consultationCopy.ko[6]);
assert.notEqual(getConsultationReply('ko','한국 제조업체를 찾을 수 있나요?'),consultationCopy.ko[5]);
const publicStatus=await handleConsultation(new Request(origin+'/api/consultation/status'),{...env,TRADE_AI_ENABLED:'false'});
assert.deepEqual(await publicStatus.json(),{available:false});
assert.equal(await status({...env,TRADE_AI_ENABLED:'false'}),503);
assert.equal(await status({...env,TRADE_AI_FREE_ACCOUNT_CONFIRMED:'false'}),503);
assert.equal(await status({...env,AI:undefined}),503);
assert.equal(await status(env,{...payload,consent:false}),400);
assert.equal(await status(env,{...payload,locale:'invalid'}),400);
assert.equal(await status(env,{...payload,question:'a'.repeat(501)}),400);
assert.equal(await status(env,{...payload,question:'a'.repeat(5000)}),400);
assert.equal(await status(env,{...payload,question:'buyer@example.com'}),400);
assert.equal(await status(env,{...payload,question:'Call +82-10-1234-5678'}),400);
assert.equal(await status(env,{...payload,previous:'buyer@example.com'}),400);
assert.equal(await status(env,payload,{Origin:'https://example.org'}),403);
permit=false;assert.equal(await status(env),429);permit=true;
assert.equal(calls,0);
fail=true;assert.equal(await status(env),503);fail=false;
for(let i=1;i<DAILY_CAP;i++){const r=await handleConsultation(request({...payload,locale:Object.keys(consultationCopy)[i%18]}),env);assert.equal(r.status,200);assert.equal((await r.json()).mode,'ai');}
assert.equal(await status(env),429);assert.equal(calls,DAILY_CAP);
assert.equal(db.prepare('SELECT attempts FROM trade_ai_daily_quota').get().attempts,DAILY_CAP);
console.log(`Passed: 18 language consent sets, validation, opt-in, cross-origin rejection, contact-data filter, failure fallback status, strict ${DAILY_CAP}-attempt quota. All model calls mocked.`);
