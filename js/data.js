(() => {
'use strict';
const config=window.HFLIX_CONFIG, PREF='hflix.settings.v2', HIST='hflix.history.v2', OLD='hflix.history.v1', SAVED='hflix.saved.v2', CACHE='hflix.metadata.v2', OMDBKEY='hflix.omdb.local.v2', SESSIONKEY='hflix.omdb.session.v2';
const defaultSettings={provider:'vidsrc',playerMode:'compatibility',autoplay:false,slideshow:true,interval:8,motion:'system',density:'comfortable',rememberKey:false,ratings:true,omdbProxy:config.OMDB_PROXY_PATH||'',customMovie:'',customTV:'',vidspeedMovie:config.VIDSPEED_MOVIE_URL||'',vidspeedTV:config.VIDSPEED_TV_URL||''};
const read=(key,fallback,storage=localStorage)=>{try{return JSON.parse(storage.getItem(key))??fallback;}catch{return fallback;}};
const save=(key,value,storage=localStorage)=>{try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
const settings=()=>({...defaultSettings,...read(PREF,{})});
const setSettings=s=>save(PREF,s);
const keyValue=()=>{try{return sessionStorage.getItem(SESSIONKEY)||localStorage.getItem(OMDBKEY)||'';}catch{return '';}};
function setKey(key,remember){try{sessionStorage.removeItem(SESSIONKEY);localStorage.removeItem(OMDBKEY);if(key)(remember?localStorage:sessionStorage).setItem(remember?OMDBKEY:SESSIONKEY,key);return true;}catch{return false;}}
const num=x=>Number.isSafeInteger(Number(x))&&Number(x)>0?Number(x):null;
const type=x=>x?.media_type==='tv'||x?.media_type==='movie'?x.media_type:x?.name&&!x?.title?'tv':'movie';
const year=x=>String(x?.release_date||x?.first_air_date||'').slice(0,4)||'—';
const title=x=>x?.title||x?.name||'Untitled';
const ids=x=>x?.genre_ids||x?.genres?.map(g=>g.id)||[];
const anime=x=>ids(x).includes(16)&&(x.original_language==='ja'||x.origin_country?.includes('JP'));
const kind=x=>anime(x)?'Anime':type(x)==='tv'?'Series':'Movie';
const id=x=>type(x)+':'+x.id;
const imdb=x=>/^tt\d+$/.test(x?.imdb_id||x?.external_ids?.imdb_id||'')?(x.imdb_id||x.external_ids.imdb_id):'';
function rate(n){return n!==null&&n!==''&&Number.isFinite(Number(n))&&Number(n)>0&&Number(n)<=10?Number(n).toFixed(1):null;}
function item(x,t){return {...x,id:Number(x.id),media_type:t||type(x)};}
function list(a,t){return (Array.isArray(a)?a:[]).filter(x=>x&&num(x.id)&&x.media_type!=='person'&&x.adult!==true).map(x=>item(x,t));}
function unique(a){return [...new Map(a.map(x=>[id(x),x])).values()];}
function summary(x){return {id:Number(x.id),media_type:type(x),title:x.title,name:x.name,poster_path:x.poster_path,backdrop_path:x.backdrop_path,overview:x.overview,release_date:x.release_date,first_air_date:x.first_air_date,original_language:x.original_language,origin_country:x.origin_country,genre_ids:ids(x),vote_average:x.vote_average,imdb_id:imdb(x),imdbRating:x.imdbRating};}
function validStored(a){return (Array.isArray(a)?a:[]).filter(x=>x&&num(x.id)&&['movie','tv'].includes(x.media_type));}
function history(){const v=read(HIST,null);if(v!==null)return validStored(v);const old=validStored(read(OLD,[]));save(HIST,old);return old;}
function historyFor(x){return history().find(z=>id(z)===id(x));}
function record(x,s,e,p){return save(HIST,[{...summary(x),season:s,episode:e,provider:p,watchedAt:new Date().toISOString()},...history().filter(z=>id(z)!==id(x))].slice(0,200));}
const favorites=()=>validStored(read(SAVED,[]));
function toggleFavorite(x){const a=favorites();return save(SAVED,a.some(z=>id(z)===id(x))?a.filter(z=>id(z)!==id(x)):[summary(x),...a].slice(0,250));}
const memory=new Map(),inflight=new Map();let snapshot,offline=false;
const params=p=>new URLSearchParams(Object.entries(p||{}).filter(([,v])=>v!==''&&v!==null&&v!==undefined).sort(([a],[b])=>a.localeCompare(b))).toString();
function cacheGet(k){return memory.get(k)||read(CACHE,{})[k];}
function cachePut(k,d){const entry={ts:Date.now(),data:d};memory.set(k,entry);const current=read(CACHE,{});current[k]=entry;save(CACHE,Object.fromEntries(Object.entries(current).sort((a,b)=>b[1].ts-a[1].ts).slice(0,45)));}
async function request(url,timeout=10000){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);try{const r=await fetch(url,{signal:ctl.signal,headers:{Accept:'application/json'}});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(!d||d.success===false||d.error)throw Error('API rejected request');return d;}finally{clearTimeout(timer);}}
async function api(path,p={},force=false){const q=params(p),k=path+(q?'?'+q:''),cached=cacheGet(k);if(!force&&cached&&Date.now()-cached.ts<1800000)return cached.data;if(inflight.has(k))return inflight.get(k);const promise=(async()=>{try{const d=await request(config.API_BASE_URL+config.API_PREFIX+k);cachePut(k,d);return d;}catch(err){snapshot||=fetch('assets/catalog-cache.json').then(r=>r.ok?r.json():{}).catch(()=>({}));const d=cached?.data??(await snapshot)[k];if(d){offline=true;return d;}throw err;}})();inflight.set(k,promise);try{return await promise;}finally{inflight.delete(k);}}
async function results(path,p,t,force=false){return list((await api(path,p,force)).results,t);}
const safeResults=(...args)=>results(...args).catch(()=>[]);
const genres={movie:[],tv:[]};async function loadGenres(){await Promise.all(['movie','tv'].filter(t=>!genres[t].length).map(async t=>{try{genres[t]=(await api('/genre/'+t+'/list')).genres||[];}catch{}}));return genres;}
const ratingRequests=new Map();let ratingGeneration=0;
async function ratingFor(x,path){const s=settings(),key=keyValue();if(!s.ratings||(!key&&!s.omdbProxy))return null;let iid=imdb(x);try{if(!iid)iid=imdb(await api(path+'/external_ids'));if(!iid)return null;const cached=cacheGet('rating:'+iid);if(cached&&Date.now()-cached.ts<86400000)return cached.data;if(ratingRequests.has(iid))return ratingRequests.get(iid);const gen=ratingGeneration;const task=(async()=>{try{let url;if(s.omdbProxy){if(!s.omdbProxy.startsWith('/')||s.omdbProxy.startsWith('//')||!s.omdbProxy.includes('{imdbId}'))return null;url=config.API_BASE_URL+s.omdbProxy.replace('{imdbId}',encodeURIComponent(iid));}else{const q=new URLSearchParams({apikey:key,i:iid});url='https://www.omdbapi.com/?'+q;}const d=await request(url,8000);const r=rate(d.imdbRating??d.imdb_rating??d.rating);if(r&&gen===ratingGeneration)cachePut('rating:'+iid,r);return r;}catch{return null;}})();ratingRequests.set(iid,task);try{return await task;}finally{ratingRequests.delete(iid);}}catch{return null;}}
async function testOMDb(key,proxy){let url;if(proxy){if(!proxy.startsWith('/')||proxy.startsWith('//')||!proxy.includes('{imdbId}'))throw Error('Use a Worker path containing {imdbId}.');url=config.API_BASE_URL+proxy.replace('{imdbId}','tt1375666');}else{if(!key)throw Error('Enter an OMDb API key first.');url='https://www.omdbapi.com/?'+new URLSearchParams({apikey:key,i:'tt1375666'});}const d=await request(url,8000);const r=rate(d.imdbRating??d.imdb_rating??d.rating);if(!r)throw Error(d.Error||'No IMDb rating returned.');return r;}
window.HData={config,settings,defaultSettings,setSettings,keyValue,setKey,read,save,num,type,year,title,ids,anime,kind,id,imdb,rate,item,list,unique,summary,history,historyFor,record,favorites,toggleFavorite,api,results,safeResults,genres,loadGenres,ratingFor,testOMDb,HIST,SAVED,CACHE,offline:()=>offline,resetOffline:()=>offline=false,clearCache(){memory.clear();ratingGeneration++;try{localStorage.removeItem(CACHE);}catch{}},clearHistory(){return save(HIST,[]);}};
})();
