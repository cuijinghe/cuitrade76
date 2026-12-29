import React, {useEffect, useRef, useState} from 'react';
import {MessageSquare, X, ArrowUpRight} from 'lucide-react';
import {localeCatalog, pageHref, supported} from './content';
import {aiConsentCopy, consultationCopy, consultationDraftKey, getConsultationReply, type ConsultationLocale} from './consultation';

function initialLocale(locale: string): ConsultationLocale {
  const browser = navigator.language.toLowerCase();
  const candidate = locale !== 'en' ? locale : /zh-(tw|hk|mo|hant)/.test(browser) ? 'zh-Hant' : browser.startsWith('zh') ? 'zh-Hans' : browser.split('-')[0];
  return Object.hasOwn(consultationCopy, candidate) ? candidate as ConsultationLocale : 'en';
}

export default function TradeConsultation({locale}: {locale:string}) {
  const [language, setLanguage] = useState<ConsultationLocale>(()=>initialLocale(locale));
  const [open,setOpen] = useState(false);
  const [question,setQuestion] = useState('');
  const [asked,setAsked] = useState('');
  const [available,setAvailable]=useState(false);
  const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [answer,setAnswer]=useState('');
  const [mode,setMode]=useState<'local'|'ai'|'fallback'>('local');
  const [previous,setPrevious]=useState('');
  const inFlight=useRef(false);
  const active=useRef<AbortController|null>(null);
  const copy = consultationCopy[language];
  const aiCopy=aiConsentCopy[language];
  useEffect(()=>()=>active.current?.abort(),[]);
  useEffect(()=>{
    if(!open)return;
    const controller=new AbortController();
    fetch('/api/consultation/status',{signal:controller.signal,cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>setAvailable(v?.available===true)).catch(()=>setAvailable(false));
    return ()=>controller.abort();
  },[open]);
  async function ask(e:React.FormEvent){
    e.preventDefault();const text=question.trim();if(!text||inFlight.current)return;
    setAsked(text);setMode('local');setAnswer('');
    if(!available||!consent){setAnswer(getConsultationReply(language,text));setPrevious('');return;}
    inFlight.current=true;setBusy(true);const controller=new AbortController();active.current=controller;
    const timer=window.setTimeout(()=>controller.abort(),20000);
    try{
      const result=await fetch('/api/consultation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text,previous,locale:language,consent:true}),signal:controller.signal});
      const body=await result.json();
      if(!result.ok||body.mode!=='ai'||typeof body.answer!=='string')throw Error('unavailable');
      setAnswer(body.answer);setMode('ai');setPrevious(text);
    }catch{setMode('fallback');setAnswer(getConsultationReply(language,text));setPrevious('');}
    finally{window.clearTimeout(timer);inFlight.current=false;active.current=null;setBusy(false);}
  }
  const handoff = () => {
    try { sessionStorage.setItem(consultationDraftKey, JSON.stringify({question:question.trim().slice(0,500), language})); } catch { /* A blank inquiry form remains available. */ }
    window.location.href=pageHref(supported.includes(language)?language:'en','contact')+'?from=consultation';
  };
  return <aside className="trade-consultation" lang={language} dir={language==='ar'?'rtl':'ltr'}>
    <button className="trade-consult-toggle" type="button" aria-expanded={open} aria-controls="trade-consult-panel" onClick={()=>setOpen(v=>!v)}><MessageSquare size={22}/><span>{copy[0]}</span></button>
    {open&&<section id="trade-consult-panel" className="trade-consult-panel" aria-label={copy[0]}>
      <div className="trade-consult-head"><strong>{copy[0]}</strong><button type="button" onClick={()=>setOpen(false)} aria-label="Close"><X size={22}/></button></div>
      <label className="trade-consult-language"><select aria-label="Language" disabled={busy} value={language} onChange={e=>{setLanguage(e.target.value as ConsultationLocale);setPrevious('');setConsent(false);setAsked('');setAnswer('');}}>{localeCatalog.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select></label>
      <p>{available?aiCopy[3]:copy[4]}</p>
      {available&&<label className="trade-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={e=>{setConsent(e.target.checked);if(!e.target.checked)setPrevious('');}}/><span>{aiCopy[1]}</span></label>}
      <form onSubmit={ask}>
        <label htmlFor="trade-consult-question">{copy[1]}</label><textarea id="trade-consult-question" maxLength={500} required rows={3} value={question} onChange={e=>setQuestion(e.target.value)}/>
        <button className="trade-button" type="submit" disabled={busy}>{available&&consent?aiCopy[0]:copy[2]}{busy?'…':''}</button>
      </form>
      {asked&&answer&&<div className="trade-consult-answer" role="status" aria-live="polite"><strong>{asked}</strong>{mode==='fallback'&&<p>{aiCopy[2]}</p>}{mode==='ai'&&<p>{aiCopy[0]}</p>}<div>{answer}</div></div>}
      <button className="trade-button secondary" type="button" onClick={handoff}>{copy[3]} <ArrowUpRight size={18}/></button>
    </section>}
  </aside>;
}
