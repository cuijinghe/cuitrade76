import React, {useEffect, useRef, useState} from 'react';
import {ArrowUpRight, Globe2, Menu, X, Package, Factory, Ship, Handshake, MessageCircle, Mail, Phone, Copy as CopyIcon, Check, ArrowRight} from 'lucide-react';
import {localeCatalog, pages, translations, supported, pageHref, type TradePage, type Copy} from './content';
import {dasolPhotos} from './assets';
import TradeConsultation from './TradeConsultation';
import {consultationCopy, consultationDraftKey} from './consultation';
import './trade.css';

const origin = 'https://aivexa.co.kr';
const whatsapp = 'https://wa.me/821034481588';
const email = 'mailto:cuitrade76@gmail.com';
const ids = 'cuijinghe003';
const formEndpoint = 'https://formspree.io/f/xaqrrrrk';

export function resolveTradeRoute(path: string) {
  if (path === '/') return {locale: 'en', page: 'home' as TradePage};
  const parts = path.split('/').filter(Boolean);
  if (parts.length > 2 || !localeCatalog.some(([code]) => code === parts[0])) return null;
  const page = (parts[1] || 'home') as TradePage;
  return pages.includes(page) ? {locale: parts[0], page} : null;
}
function setMeta(key: string, value: string, property = false) {
  let el = document.head.querySelector<HTMLMetaElement>('meta['+(property?'property':'name')+'="'+key+'"]');
  if (!el) { el = document.createElement('meta'); el.setAttribute(property?'property':'name',key); document.head.appendChild(el); }
  el.content = value;
}
function ContactLinks({copy}: {copy: Copy}) {
  const [copied,setCopied] = useState('');
  const [copyError,setCopyError] = useState(false);
  async function copyId(type: string) { try { await navigator.clipboard.writeText(ids); setCopied(type); setCopyError(false); } catch { setCopyError(true); } }
  return <div className="trade-contact">
    <a href={email}><Mail size={20}/><span>Email<strong>cuitrade76@gmail.com</strong></span></a>
    <a href="tel:+821034481588"><Phone size={20}/><span>Tel<strong>+82-10-3448-1588</strong></span></a>
    <a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={20}/><span>WhatsApp<strong>+82-10-3448-1588</strong></span></a>
    {['WeChat','LINE'].map(type=><div key={type}><CopyIcon size={20}/><span>{type}<strong>{ids}</strong></span><button type="button" onClick={()=>copyId(type)}>{copied===type?copy.copied:copy.copy}</button></div>)}
    {copyError && <p role="status">{ids}</p>}
  </div>;
}
const fieldNames = ['company','name','country','email','phone','messenger','product','specifications','quantity','price','origin','destination','trade_terms','delivery','message','attachment','factory_location','main_products','capacity','moq','oem_odm','export_experience','certifications','catalog'];
const fieldTypes: Record<number,string> = {3:'email',4:'tel',13:'date'};
const maxSize = 5*1024*1024;
const fileTypes = ['application/pdf','image/jpeg','image/png','image/webp'];
export function validAttachment(file: File) { return file.size>0 && file.size<=maxSize && fileTypes.includes(file.type) && /\.(pdf|jpe?g|png|webp)$/i.test(file.name); }

function InquiryForm({copy, kind, locale}: {copy:Copy; kind:0|1|2|3; locale:string}) {
  const listing = kind===1?[0,1,2,3,4,5,16,17,18,19,20,21,22,23,14]:kind===0?[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]:kind===2?[0,1,2,3,4,5,6,8,14,15]:[0,1,2,3,4,5,14,15];
  const [status,setStatus] = useState<'idle'|'sending'|'success'|'failure'|'file'>('idle');
  const started = useRef(Date.now());
  const inFlight = useRef(false);
  const query = new URLSearchParams(window.location.search);
  const [consultationDraft]=useState<{question:string;language:string}|null>(()=>{
    if(kind!==3||query.get('from')!=='consultation')return null;
    try {const draft=JSON.parse(sessionStorage.getItem(consultationDraftKey)||'null');
      return draft&&typeof draft.question==='string'&&typeof draft.language==='string'&&Object.hasOwn(consultationCopy,draft.language)?{question:draft.question.slice(0,500),language:draft.language}:null;
    } catch {return null;}
  });
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (inFlight.current || !form.reportValidity()) return;
    const data = new FormData(form);
    if (String(data.get('_gotcha')||'').trim() || Date.now()-started.current<1500) {setStatus('failure'); return;}
    for(const item of [data.get('attachment'),data.get('catalog')]) if(item instanceof File && item.size>0 && !validAttachment(item)){setStatus('file'); return;}
    data.set('_subject','[CUITRADE] '+['Buyer RFQ','Manufacturer cooperation','DASOL inquiry','General inquiry'][kind]);
    data.set('inquiry_type',['buyer_rfq','manufacturer','dasol','general'][kind]);
    data.set('source_site','aivexa.co.kr');
    data.set('source_page',window.location.pathname);
    data.set('locale',locale); data.set('privacy_consent','yes');
    if(consultationDraft) data.set('consultation_language',consultationDraft.language);
    if (kind===2) data.set('dasol_request',query.get('request')||'general');
    inFlight.current=true; setStatus('sending');
    try {
      const result=await fetch(formEndpoint,{method:'POST',body:data,headers:{Accept:'application/json'}});
      const body=await result.json().catch(()=>null);
      if(!result.ok || !(body && body.ok===true)) throw new Error('unconfirmed');
      setStatus('success'); form.reset(); started.current=Date.now();
      if(consultationDraft){try{sessionStorage.removeItem(consultationDraftKey);}catch{/* Already accepted. */}const message=form.elements.namedItem('message');if(message instanceof HTMLTextAreaElement)message.value='';}
    } catch {setStatus('failure');} finally {inFlight.current=false;}
  }
  return <form className="trade-form" onSubmit={submit}>
    <h2>{copy.formTitle[kind]}</h2>
    <div className="trade-fields">{listing.map(i=>{
      const isFile = i===15||i===23;
      const isText = [7,14,17,18,20,21,22].includes(i);
      const required = [0,1,2,3].includes(i) || (kind===0 && [6,8].includes(i)) || (kind===1 && [16,17].includes(i)) || (kind===3 && i===14);
      return <label key={i} className={isText||isFile?'trade-wide':''}><span>{copy.fields[i]}{required?' *':''}</span>
        {isText?<textarea name={fieldNames[i]} required={required} rows={3} maxLength={3000} defaultValue={i===14?consultationDraft?.question:undefined}/>:isFile?<input name={fieldNames[i]} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e=>{const f=e.target.files?.[0]; if(f && !validAttachment(f)){setStatus('file');e.target.value='';}else if(status==='file')setStatus('idle');}}/>:
        <input name={fieldNames[i]} type={fieldTypes[i]||'text'} required={required} maxLength={i===3?254:200} defaultValue={kind===2&&i===6?'DASOL Purple Bamboo Salt Cream':undefined}/>}
      </label>;
    })}</div>
    <div className="trade-honeypot" aria-hidden="true"><label>Leave blank<input name="_gotcha" tabIndex={-1} autoComplete="off"/></label></div>
    <label className="trade-consent"><input name="consent" required type="checkbox" value="yes"/><span>{copy.consent} <a href="/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a></span></label>
    <button type="submit" className="trade-button" disabled={status==='sending'}>{status==='sending'?copy.sending:copy.submit}<ArrowUpRight size={18}/></button>
    {status!=='idle'&&status!=='sending'&&<p className={'trade-status '+(status==='success'?'ok':'error')} role="status">{status==='success'?copy.success:status==='file'?copy.invalidFile:copy.failure}</p>}
  </form>;
}

function Gallery({copy}:{copy:Copy}) {
  const [failed,setFailed]=useState<number[]>([]);
  return <div className="trade-gallery">
    {dasolPhotos.map((url,i)=>!failed.includes(i)&&<img key={url} src={url} alt={copy.photoCaption+' '+(i+1)} loading={i===0?'eager':'lazy'} onError={()=>setFailed(old=>old.includes(i)?old:[...old,i])}/>)}
    {(failed.length>0||dasolPhotos.length===0)&&<p className="trade-image-note">{copy.imagePending}</p>}
  </div>;
}

export default function TradeSite({locale,page}:{locale:string;page:TradePage}) {
  const copy=translations[locale]||translations.en;
  const displayLocale=translations[locale]?locale:'en';
  const [open,setOpen]=useState(false);
  const [suggest,setSuggest]=useState('');
  const href=(p:TradePage)=>pageHref(locale,p);
  const dasolInquiry=(request:string)=>href('contact')+'?kind=dasol&request='+request;
  useEffect(()=>{
    document.documentElement.lang=displayLocale;
    document.documentElement.dir=displayLocale==='ar'?'rtl':'ltr';
    document.title=(page==='home'?copy.hero:copy.nav[pages.indexOf(page)])+' | CUITRADE CO., LTD.';
    setMeta('description',page==='dasol'?copy.dasolIntro:copy.sub);
    setMeta('og:title',document.title,true);setMeta('og:description',page==='dasol'?copy.dasolIntro:copy.sub,true);
    setMeta('og:url',origin+href(page),true);setMeta('og:site_name','CUITRADE CO., LTD.',true);
    setMeta('twitter:title',document.title);setMeta('twitter:description',copy.sub);
    document.head.querySelectorAll('script[type="application/ld+json"]').forEach(el=>{
      if(!el.id || el.id==='trade-structured-data') el.remove();
    });
    const structured=document.createElement('script');structured.type='application/ld+json';structured.id='trade-structured-data';
    const organization={'@type':'Organization','@id':origin+'/#organization',name:'CUITRADE CO., LTD.',url:origin, email:'cuitrade76@gmail.com',telephone:'+82-10-3448-1588',address:{'@type':'PostalAddress',addressLocality:'Incheon',addressCountry:'KR'},founder:{'@type':'Person',name:'Kyungha Choi'}};
    const graph:unknown[]=[organization,{'@type':'WebSite',name:'CUITRADE CO., LTD.',url:origin,inLanguage:displayLocale}];
    if(page==='dasol')graph.push({'@type':'Product',name:copy.dasolName,description:copy.dasolIntro,brand:{'@type':'Brand',name:'DASOL'},...(dasolPhotos.length?{image:dasolPhotos.map(url=>origin+url)}:{})});
    structured.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph});document.head.appendChild(structured);
    let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical);}
    canonical.href=origin+pageHref(displayLocale,page);
    document.head.querySelectorAll('link[data-trade-alternate]').forEach(n=>n.remove());
    for(const code of [...supported,'x-default']){
      const link=document.createElement('link');link.rel='alternate';link.hreflang=code;link.href=origin+pageHref(code==='x-default'?'en':code,page);link.dataset.tradeAlternate='true';document.head.appendChild(link);
    }
    const saved=localStorage.getItem('cuitrade_locale');
    if(page==='home'&&locale==='en'){
      const browser=navigator.language.toLowerCase();
      const candidate=saved|| (browser.startsWith('zh')?'zh-Hans':browser.split('-')[0]);
      if(candidate!=='en'&&supported.includes(candidate))setSuggest(candidate);
    }
  },[locale,page]);
  const heading=copy.nav[pages.indexOf(page)];
  const introSection=(title:string,text:string)=><section className="trade-section trade-intro"><span className="trade-kicker">CUITRADE CO., LTD.</span><h1>{title}</h1><p>{text}</p></section>;
  const buttons=<div className="trade-actions"><a className="trade-button" href={href('buyers')}>{copy.actions[0]}<ArrowUpRight size={18}/></a><a className="trade-button secondary" href={href('sourcing')}>{copy.actions[1]}<ArrowRight size={18}/></a></div>;
  const services=<div className="trade-service-grid">{copy.services.map((service,i)=><article key={service}><span className="trade-service-icon">{i<2?<Factory/>:i===2?<Globe2/>:i===3?<Ship/>:i===4?<Package/>:<Handshake/>}</span><h3>{service}</h3></article>)}</div>;
  const groups=<div className="trade-category-grid">{copy.groups.map((group,i)=><article key={group}><span className="trade-kicker">{copy.sourced}</span><h3>{group}</h3><p>{copy.groupItems[i]}</p><a href={href('buyers')}>{copy.actions[2]} <ArrowUpRight size={16}/></a>{i===0&&<a href={href('dasol')}>{copy.own}: DASOL <ArrowUpRight size={16}/></a>}</article>)}</div>;
  const steps=<div className="trade-steps">{copy.steps.map((step,i)=><div key={step}><span>{String(i+1).padStart(2,'0')}</span><strong>{step}</strong></div>)}</div>;
  const contactCard=<section className="trade-section"><h2>{copy.contact}</h2><ContactLinks copy={copy}/></section>;
  const query = new URLSearchParams(window.location.search);
  const formKind=query.get('kind')==='dasol'?2:3;
  return <div className="trade-site" lang={displayLocale} dir={displayLocale==='ar'?'rtl':'ltr'}>
    <a className="trade-skip" href="#trade-main">{copy.nav[0]}</a>
    <header className="trade-header"><div className="trade-header-inner"><a className="trade-logo" href={href('home')} aria-label="CUITRADE Home"><span className="trade-mark" role="img" aria-label="DASOL"/><span>CUITRADE<small>CO., LTD.</small></span></a>
      <button className="trade-menu-button" aria-expanded={open} aria-label={copy.menu} onClick={()=>setOpen(o=>!o)}>{open?<X/>:<Menu/>}</button>
      <nav aria-label={copy.menu} className={open?'trade-nav expanded':'trade-nav'}>{pages.map((p,i)=><a key={p} href={href(p)} aria-current={p===page?'page':undefined}>{copy.nav[i]}</a>)}</nav>
      <label className="trade-language"><Globe2 size={18}/><select aria-label={copy.language} value={locale} onChange={e=>{localStorage.setItem('cuitrade_locale',e.target.value);window.location.href=pageHref(e.target.value,page);}}>{localeCatalog.map(([code,name])=><option key={code} value={code} disabled={!supported.includes(code)}>{name}{!supported.includes(code)?' · '+copy.pending:''}</option>)}</select></label>
    </div></header>
    {suggest&&<div className="trade-notice"><a href={pageHref(suggest,page)}>{localeCatalog.find(([code])=>code===suggest)?.[1]} <ArrowUpRight size={14}/></a><button onClick={()=>setSuggest('')} aria-label="Close"><X size={18}/></button></div>}
    {!translations[locale]&&<p className="trade-notice">{copy.readyNotice}</p>}
    <main id="trade-main">
      {page==='home'&&<>
        <section className="trade-hero"><div className="trade-hero-inner"><div><span className="trade-kicker">CUITRADE CO., LTD. · {copy.location}</span><h1>{copy.hero}</h1><p>{copy.sub}</p><strong>{copy.experience}</strong>{buttons}</div><div className="trade-hero-visual"><div className="trade-orbit" aria-hidden="true"><svg viewBox="0 0 400 220" role="presentation"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stopColor="#e7d6b7"/><stop offset="1" stopColor="#7fb2c9"/></linearGradient></defs><circle cx="200" cy="105" r="78" fill="none" stroke="url(#tg)" strokeWidth="1.5"/><ellipse cx="200" cy="105" rx="78" ry="30" fill="none" stroke="#ffffff55"/><ellipse cx="200" cy="105" rx="34" ry="78" fill="none" stroke="#ffffff55"/><path d="M40 185 Q200 40 360 170" fill="none" stroke="#e7d6b7" strokeWidth="2" strokeDasharray="6 6"/><path d="M60 60 Q210 150 345 55" fill="none" stroke="#7fb2c9" strokeWidth="2" strokeDasharray="6 6"/><circle cx="40" cy="185" r="6" fill="#e7d6b7"/><circle cx="360" cy="170" r="6" fill="#e7d6b7"/><circle cx="345" cy="55" r="6" fill="#7fb2c9"/><g fill="#ffffff22" stroke="#e7d6b7"><rect x="150" y="188" width="42" height="18"/><rect x="196" y="188" width="42" height="18"/><rect x="173" y="168" width="42" height="18"/></g></svg></div><div className="trade-hubs"><span><Factory size={24}/> {copy.hubs[0]}</span><span><Factory size={24}/> {copy.hubs[1]}</span><span><Ship size={24}/> {copy.hubs[2]}</span></div></div></div></section>
        <section className="trade-section trade-home-intro"><div><span className="trade-kicker">CUITRADE</span><h2>{copy.nav[2]}</h2><p>{copy.intro}</p><a className="trade-text-link" href={href('about')}>{copy.nav[1]} <ArrowUpRight size={18}/></a></div><div className="trade-lead"><span>{copy.experience}</span><p>{copy.company}</p></div></section>
        <section className="trade-section"><h2>{copy.nav[2]}</h2>{services}</section>
        <section className="trade-section trade-tinted"><h2>{copy.nav[3]}</h2><p>{copy.productNote}</p>{groups}</section>
        <section className="trade-section trade-brand-intro"><div><span className="trade-kicker">{copy.own}</span><h2>DASOL</h2><h3>{copy.dasolName}</h3><p>{copy.dasolIntro}</p><a className="trade-button" href={href('dasol')}>{copy.nav[4]} <ArrowUpRight size={18}/></a></div><Gallery copy={copy}/></section>
        <section className="trade-section"><h2>{copy.markets}</h2><p>{copy.marketList}</p>{steps}<div className="trade-actions"><a className="trade-button" href={href('buyers')}>{copy.actions[2]}</a><a className="trade-button secondary" href={href('manufacturers')}>{copy.actions[3]}</a><a className="trade-text-link" href={href('contact')}>{copy.actions[4]} <ArrowUpRight size={18}/></a></div></section>
      </>}
      {page==='about'&&<>{introSection(heading,copy.company)}<section className="trade-section"><h2>{copy.experience}</h2><p>{copy.intro}</p>{services}</section></>}
      {page==='sourcing'&&<>{introSection(heading,copy.intro)}<section className="trade-section">{services}{steps}{buttons}</section></>}
      {page==='products'&&<>{introSection(heading,copy.productNote)}<section className="trade-section">{groups}</section></>}
      {page==='dasol'&&<><section className="trade-dasol"><div className="trade-section trade-product"><Gallery copy={copy}/><div><span className="trade-kicker">DASOL · {copy.own}</span><h1>{copy.dasolName}</h1><p>{copy.dasolIntro}</p><ul>{copy.ingredients.map(v=><li key={v}><Check size={18}/>{v}</li>)}</ul><p>{copy.brandStory}</p><p>{copy.inquiryNote}</p><div className="trade-actions"><a href={dasolInquiry('sample')} className="trade-button">{copy.sample}</a><a href={dasolInquiry('wholesale')} className="trade-button secondary">{copy.wholesale}</a><a href={dasolInquiry('distribution')} className="trade-text-link">{copy.distributor}<ArrowUpRight size={18}/></a><a href={whatsapp} target="_blank" rel="noopener noreferrer" className="trade-text-link">WhatsApp <MessageCircle size={18}/></a></div></div></div></section></>}
      {page==='buyers'&&<>{introSection(heading,copy.buyerIntro)}<section className="trade-section">{steps}<InquiryForm copy={copy} kind={0} locale={displayLocale}/></section></>}
      {page==='manufacturers'&&<>{introSection(heading,copy.makerIntro)}<section className="trade-section"><InquiryForm copy={copy} kind={1} locale={displayLocale}/></section></>}
      {page==='ai-trade-solutions'&&<>{introSection(heading,copy.aiIntro)}<section className="trade-section"><a className="trade-button" href="/aivexa">{copy.aiLink}<ArrowUpRight size={18}/></a><a className="trade-text-link" href="/login">AIVEXA · Login <ArrowUpRight size={18}/></a></section></>}
      {page==='contact'&&<>{introSection(heading,copy.contact)}{contactCard}<section className="trade-section"><InquiryForm copy={copy} kind={formKind} locale={displayLocale}/></section></>}
    </main>
    {page!=='contact'&&contactCard}
    <footer className="trade-footer"><div><a className="trade-logo" href={href('home')}><span className="trade-mark" role="img" aria-label="DASOL"/><span>CUITRADE<small>CO., LTD.</small></span></a><p>{copy.location} · Kyungha Choi / 최경하 / 崔敬荷</p><p>© {new Date().getFullYear()} CUITRADE CO., LTD. {copy.copyright}</p></div><div><a href={href('contact')}>{copy.nav[8]}</a><a href="/privacy">{copy.privacy}</a><a href="/aivexa">AIVEXA</a></div></footer>
    <TradeConsultation locale={locale}/>
    <a className="trade-whatsapp" href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={24}/></a>
  </div>;
}
