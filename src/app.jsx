const {useState,useEffect,useRef}=React;

/* ---------- dates ---------- */
const pad=n=>String(n).padStart(2,'0');
const toI=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD=s=>new Date(s+'T00:00:00');
const addDays=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return toI(d);};
const NOW=new Date();
const TODAY=toI(NOW);
const doy=d=>Math.floor((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(d.getFullYear(),0,1))/864e5)+1;
const daysInYear=y=>((y%4===0&&y%100!==0)||y%400===0)?366:365;
const fShort=s=>parseD(s).toLocaleDateString('en-PH',{month:'short',day:'numeric'});
const fLong=s=>parseD(s).toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric'});
const fTime=t=>{if(!t)return'';const p=t.split(':');let h=+p[0];const m=p[1];const ap=h>=12?'pm':'am';h=h%12||12;return h+(m==='00'?'':':'+m)+ap;};
const fDur=m=>!m?'':m>=60?(m%60?Math.floor(m/60)+'h '+(m%60)+'m':(m/60)+'h'):m+'m';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const MOF=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const peso=n=>'₱'+Math.round(n||0).toLocaleString('en-PH');

/* ---------- vocab ---------- */
const GC=['Career','Fitness','Finance','Relationships','Growth'];
const GCL={Career:'#3b82f6',Fitness:'#60a5fa',Finance:'#38bdf8',Relationships:'#93c5fd',Growth:'#818cf8'};
const GCI={Career:'fa-briefcase',Fitness:'fa-dumbbell',Finance:'fa-coins',Relationships:'fa-heart',Growth:'fa-seedling'};
const TC={Work:'fa-briefcase',Health:'fa-dumbbell',Personal:'fa-user',Social:'fa-user-group',Learning:'fa-book-open',Errand:'fa-bag-shopping',Other:'fa-circle-dot'};
const DEF_FUNCATS=['Create','Read','Explore','Taste','Try','Learn','Experience','Other'];
const HICONS=['fa-dumbbell','fa-pills','fa-scissors','fa-spa','fa-pump-soap','fa-book-open','fa-droplet','fa-pen-nib','fa-moon','fa-graduation-cap','fa-leaf','fa-person-running','fa-apple-whole','fa-broom','fa-music','fa-palette','fa-bed','fa-mug-hot','fa-heart-pulse','fa-circle-check'];
const DH=[{id:'h1',name:'Exercise',icon:'fa-dumbbell',priority:true},{id:'h9',name:'Drink meds',icon:'fa-pills',priority:true},{id:'h10',name:'Hair care',icon:'fa-scissors',priority:true},{id:'h3',name:'Skin care',icon:'fa-spa',priority:true},{id:'h2',name:'Read',icon:'fa-book-open'},{id:'h4',name:'Hydrate',icon:'fa-droplet'},{id:'h5',name:'Journal',icon:'fa-pen-nib'},{id:'h6',name:'Sleep early',icon:'fa-moon'},{id:'h7',name:'Study',icon:'fa-graduation-cap'},{id:'h8',name:'Meditate',icon:'fa-leaf'}];
const MOODC={5:'#93c5fd',4:'#60a5fa',3:'#3b82f6',2:'#1d4ed8',1:'#1e3a8a'};
const MOODL={5:'Great',4:'Good',3:'Okay',2:'Low',1:'Down'};
const PIE=['#1e40af','#2563eb','#3b82f6','#60a5fa','#93c5fd','#38bdf8','#818cf8','#a5b4fc','#0ea5e9','#6366f1'];
const TABS=[{id:'today',ic:'fa-sun',l:'Today'},{id:'calendar',ic:'fa-calendar-days',l:'Calendar'},{id:'goals',ic:'fa-bullseye',l:'Goals'},{id:'productivity',ic:'fa-feather',l:'Productivity'},{id:'tracker',ic:'fa-chart-simple',l:'Tracker'},{id:'settings',ic:'fa-gear',l:'Settings'}];

/* ---------- storage + Supabase sync ---------- */
const KEYS=['userName','goals','tasks','habits','habitLogs','funGoals','funCats','journal','notes','books','moods','savingsGoals','budgets','income','focus','calFeeds'];
const LS={
  get:k=>{try{const v=localStorage.getItem('y27_'+k);return v===null?null:JSON.parse(v);}catch(e){return null;}},
  set:(k,v)=>{try{localStorage.setItem('y27_'+k,JSON.stringify(v));}catch(e){}},
};
const getT=k=>{try{return +(localStorage.getItem('y27t_'+k)||0);}catch(e){return 0;}};
const setT=(k,t)=>{try{localStorage.setItem('y27t_'+k,String(t));}catch(e){}};
const CFG=window.APP_CONFIG||{};
const CONFIGURED=!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&CFG.SUPABASE_URL.indexOf('YOUR_')<0&&CFG.SUPABASE_ANON_KEY.indexOf('YOUR_')<0);
// Accept the URL in any form the dashboard shows it (e.g. with /rest/v1/ on the end) and keep only https://xxxx.supabase.co
const SB_URL=(()=>{try{return new URL(String(CFG.SUPABASE_URL).trim()).origin;}catch(e){return String(CFG.SUPABASE_URL||'').trim();}})();
const SB_KEY=String(CFG.SUPABASE_ANON_KEY||'').trim();
const sb=(CONFIGURED&&window.supabase)?window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}}):null;
const Sync={lastError:'',uid:null,appliers:{},timers:{},onStatus:()=>{},onUser:()=>{},channel:null,defaults:{}};

function explainSyncError(m){
  m=String(m||'');
  if(/does not exist|schema cache|Could not find the table/i.test(m))return 'The user_data table is missing in Supabase. Run supabase/schema.sql in the SQL Editor.';
  if(/row-level security|permission denied|42501/i.test(m))return 'Supabase blocked the save (permissions). Re-run supabase/schema.sql in the SQL Editor.';
  if(/JWT|token|401/i.test(m))return 'Your sign-in expired. Sign out and sign in again.';
  if(/Failed to fetch|NetworkError|network/i.test(m))return 'No connection to Supabase right now. It will retry when you are back online.';
  return m;
}
function syncFail(where,err){Sync.lastError=explainSyncError(err&&err.message||err);console.warn('sync '+where,err);Sync.onStatus('error');}
function applyLocal(k,v,t){LS.set(k,v);setT(k,t);if(Sync.appliers[k])Sync.appliers[k](v,t);}
async function pushNow(k){
  if(!sb||!Sync.uid)return;
  const {error}=await sb.from('user_data').upsert({user_id:Sync.uid,key:k,value:LS.get(k),updated_at:getT(k)},{onConflict:'user_id,key'});
  if(error)syncFail('push '+k,error);
}
function schedulePush(k){
  if(!sb||!Sync.uid)return;
  clearTimeout(Sync.timers[k]);
  Sync.timers[k]=setTimeout(()=>pushNow(k),600);
}
async function pullAll(){
  if(!sb||!Sync.uid)return;
  Sync.lastError='';Sync.onStatus('syncing');
  const {data,error}=await sb.from('user_data').select('key,value,updated_at');
  if(error){syncFail('pull',error);return;}
  const remote={};(data||[]).forEach(r=>{remote[r.key]=r;});
  for(const k of KEYS){
    const r=remote[k],rt=r?(+r.updated_at||0):0,lt=getT(k);
    if(r&&rt>lt)applyLocal(k,r.value,rt);
    else if(lt>0&&rt<lt)await pushNow(k);
  }
  if(!Sync.lastError)Sync.onStatus('synced');
}
function subscribe(){
  if(Sync.channel){sb.removeChannel(Sync.channel);Sync.channel=null;}
  Sync.channel=sb.channel('user_data_'+Sync.uid)
    .on('postgres_changes',{event:'*',schema:'public',table:'user_data',filter:'user_id=eq.'+Sync.uid},p=>{
      const r=p.new;if(!r||!r.key)return;
      if((+r.updated_at||0)>getT(r.key))applyLocal(r.key,r.value,+r.updated_at);
    })
    .subscribe();
}
async function handleSession(session){
  const u=session&&session.user;
  if(!u){
    if(Sync.channel){sb.removeChannel(Sync.channel);Sync.channel=null;}
    Sync.uid=null;Sync.onUser(null);Sync.onStatus('signedout');return;
  }
  if(Sync.uid===u.id)return;
  // A different account than the one this device last synced with: start clean so data never mixes.
  const owner=LS.get('_owner');
  if(owner&&owner!==u.id){KEYS.forEach(k=>applyLocal(k,Sync.defaults[k],0));}
  LS.set('_owner',u.id);
  Sync.uid=u.id;Sync.onUser(u);
  await pullAll();
  subscribe();
}
async function startSync(onStatus,onUser){
  Sync.onStatus=onStatus;Sync.onUser=onUser;
  if(!sb){onStatus(CONFIGURED?'error':'nocfg');return;}
  try{
    const {data}=await sb.auth.getSession();
    await handleSession(data&&data.session);
    sb.auth.onAuthStateChange((_e,s)=>{setTimeout(()=>handleSession(s),0);});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Sync.uid)pullAll();});
    window.addEventListener('online',()=>{if(Sync.uid)pullAll();});
  }catch(e){syncFail('start',e);}
}
const Auth={
  google:()=>sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/',queryParams:{prompt:'select_account'}}}),
  sendCode:email=>sb.auth.signInWithOtp({email,options:{shouldCreateUser:true}}),
  verify:(email,token)=>sb.auth.verifyOtp({email,token,type:'email'}),
  signOut:()=>sb.auth.signOut(),
};
/* ---------- connected calendars (Google / iCloud feeds, read-only) ---------- */
const FEED_COLORS=['#38bdf8','#a5b4fc','#5eead4','#f0abfc','#fcd34d','#fda4af'];
const CalCache={
  get:()=>{try{return JSON.parse(localStorage.getItem('y27_calcache')||'{}')||{};}catch(e){return {};}},
  set:v=>{try{localStorage.setItem('y27_calcache',JSON.stringify(v));}catch(e){}},
};
const normFeedUrl=u=>{u=String(u||'').trim();return /^webcal:\/\//i.test(u)?'https://'+u.slice(9):u;};
function parseICS(text,feedId){
  const ICAL=window.ICAL;
  if(!ICAL)throw new Error('The calendar reader did not load. Check your connection and refresh.');
  const root=new ICAL.Component(ICAL.parse(text));
  root.getAllSubcomponents('vtimezone').forEach(tz=>{try{ICAL.TimezoneService.register(tz);}catch(e){}});
  const from=new Date(Date.now()-120*864e5), to=new Date(Date.now()+400*864e5);
  const winStart=ICAL.Time.fromJSDate(from,true), winEnd=ICAL.Time.fromJSDate(to,true);
  const vevents=root.getAllSubcomponents('vevent');
  const exc={},masters=[];
  vevents.forEach(v=>{if(v.hasProperty('recurrence-id')){const id=v.getFirstPropertyValue('uid');(exc[id]=exc[id]||[]).push(v);}else masters.push(v);});
  const out=[];
  const add=(title,start,end,loc,key)=>{
    if(!start)return;
    const allDay=!!start.isDate;
    const s=start.toJSDate();
    let e=end?end.toJSDate():null;
    if(allDay){
      let days=e?Math.round((new Date(e.getFullYear(),e.getMonth(),e.getDate())-new Date(s.getFullYear(),s.getMonth(),s.getDate()))/864e5):1;
      days=Math.max(1,Math.min(days,31));
      for(let i=0;i<days;i++){const d=new Date(s.getFullYear(),s.getMonth(),s.getDate()+i);if(d<from||d>to)continue;
        out.push({id:feedId+'|'+key+'|'+i,feed:feedId,title:title||'(No title)',date:toI(d),time:'',endTime:'',allDay:true,days,loc:loc||''});}
    }else{
      if(s>to||(e||s)<from)return;
      out.push({id:feedId+'|'+key,feed:feedId,title:title||'(No title)',date:toI(s),time:pad(s.getHours())+':'+pad(s.getMinutes()),
        endTime:e&&toI(e)===toI(s)?pad(e.getHours())+':'+pad(e.getMinutes()):'',allDay:false,loc:loc||''});
    }
  };
  const cancelled=c=>String((c&&c.getFirstPropertyValue('status'))||'').toUpperCase()==='CANCELLED';
  masters.forEach(v=>{
    try{
      if(cancelled(v))return;
      const ev=new ICAL.Event(v);
      (exc[ev.uid]||[]).forEach(x=>{try{ev.relateException(x);}catch(e){}});
      if(ev.isRecurring()){
        const it=ev.iterator();let next,steps=0,added=0;
        while((next=it.next())&&steps<20000&&added<1500){
          steps++;
          if(next.compare(winEnd)>0)break;
          const d=ev.getOccurrenceDetails(next);
          if(d.endDate&&d.endDate.compare(winStart)<0)continue;
          if(cancelled(d.item.component))continue;
          add(d.item.summary,d.startDate,d.endDate,d.item.location,ev.uid+'@'+next.toString());added++;
        }
      }else add(ev.summary,ev.startDate,ev.endDate,ev.location,ev.uid||Math.random().toString(36));
    }catch(e){}
  });
  return out;
}
async function fetchFeed(feed){
  if(!sb||!Sync.uid)throw new Error('Sign in to load this calendar.');
  const {data,error}=await sb.functions.invoke('ics-proxy',{body:{url:normFeedUrl(feed.url)}});
  if(error){
    let m=error.message||'Could not load this calendar.';
    try{if(error.context&&typeof error.context.json==='function'){const j=await error.context.json();if(j&&j.error)m=j.error;}}catch(e){}
    if(/Failed to send|not found|404/i.test(m))m='The ics-proxy function isn\'t deployed yet. See "Connected calendars" in the README.';
    throw new Error(m);
  }
  const text=typeof data==='string'?data:'';
  if(text.indexOf('BEGIN:VCALENDAR')<0)throw new Error('That link did not return a calendar.');
  return parseICS(text,feed.id);
}

// A home-screen app can stay open past midnight; reload so "today" is right.
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&toI(new Date())!==TODAY)window.location.reload();});

function useStore(k,init){
  const [d,s]=useState(()=>{const v=LS.get(k);return v===null||v===undefined?init:v;});
  const ref=useRef(d); ref.current=d;
  useEffect(()=>{
    Sync.appliers[k]=(v,t)=>{LS.set(k,v);setT(k,t);ref.current=v;s(v);};
    return()=>{delete Sync.appliers[k];};
  },[k]);
  const set=v=>{
    const nv=typeof v==='function'?v(ref.current):v;
    ref.current=nv; s(nv); LS.set(k,nv); setT(k,Date.now()); schedulePush(k);
  };
  return [d,set];
}

/* ---------- small ui ---------- */
function Mod({open,onClose,title,children}){
  if(!open)return null;
  return <div className="mb" onClick={onClose}><div className="md" onClick={e=>e.stopPropagation()}>
    <div className="md-h"><b>{title}</b><button className="ib" onClick={onClose} aria-label="Close"><i className="fas fa-xmark"/></button></div>
    {children}
  </div></div>;
}
function Ring({s=56,w=5,p=0,color='#3b82f6',track='rgba(96,165,250,.1)',children}){
  const r=(s-w)/2,c=2*Math.PI*r,off=c*(1-Math.max(0,Math.min(p,100))/100);
  return <div style={{position:'relative',width:s,height:s,flexShrink:0}}>
    <svg width={s} height={s} style={{transform:'rotate(-90deg)'}}>
      <circle cx={s/2} cy={s/2} r={r} fill="none" stroke={track} strokeWidth={w}/>
      <circle cx={s/2} cy={s/2} r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off} style={{transition:'stroke-dashoffset .6s'}}/>
    </svg>
    <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',textAlign:'center'}}>{children}</div>
  </div>;
}
function Chk({on,onClick,label}){return <button className={'chk'+(on?' on':'')} onClick={onClick} aria-label={label||'Toggle'}>{on?<i className="fas fa-check"/>:null}</button>;}
function CardHead({icon,title,meta,onMeta}){
  return <div className="ch"><span className="ch-ic"><i className={'fas '+icon}/></span><span className="ch-t">{title}</span>
    {meta!==undefined?(onMeta?<button className="ch-m lnk" onClick={onMeta}>{meta}</button>:<span className="ch-m">{meta}</span>):null}</div>;
}
const pct=(a,b)=>b?Math.round(a/b*100):0;
function goalPct(goals,id){const s=goals.filter(x=>x.parentId===id);return s.length?pct(s.filter(x=>x.completed).length,s.length):0;}

/* ---------- task modal (shared) ---------- */
function TaskModal({state,onClose,onSave,onDelete,onDuplicate}){
  const [f,setF]=useState(null);
  const [copyTo,setCopyTo]=useState('');
  useEffect(()=>{
    if(state){
      const t=state.task;
      setF(t?{...t,cat:t.cat||'Other',time:t.time||'',dur:t.dur||0,flag:!!t.flag}:{title:'',dueDate:state.date||TODAY,time:'',dur:0,cat:'Other',flag:false});
      setCopyTo(t?addDays(t.dueDate,1):'');
    }
  },[state]);
  if(!state||!f)return null;
  const editing=!!state.task;
  const save=()=>{if(!f.title.trim())return;onSave(f);onClose();};
  return <Mod open onClose={onClose} title={editing?'Edit task':'New task'}>
    <div className="fld"><label>Task</label><input className="inp" autoFocus value={f.title} placeholder="What needs doing?" onChange={e=>setF({...f,title:e.target.value})} onKeyDown={e=>{if(e.key==='Enter')save();}}/></div>
    <div className="g2">
      <div className="fld"><label>Date</label><input type="date" className="inp" value={f.dueDate} onChange={e=>setF({...f,dueDate:e.target.value})}/></div>
      <div className="fld"><label>Time (puts it on today's plan)</label><input type="time" className="inp" value={f.time} onChange={e=>setF({...f,time:e.target.value})}/></div>
    </div>
    <div className="g2">
      <div className="fld"><label>Duration</label><select className="inp" value={f.dur} onChange={e=>setF({...f,dur:+e.target.value})}>{[0,15,30,45,60,90,120,180].map(m=><option key={m} value={m}>{m?fDur(m):'None'}</option>)}</select></div>
      <div className="fld"><label>Type</label><select className="inp" value={f.cat} onChange={e=>setF({...f,cat:e.target.value})}>{Object.keys(TC).map(c=><option key={c}>{c}</option>)}</select></div>
    </div>
    <label style={{display:'flex',alignItems:'center',gap:10,fontSize:'.82rem',margin:'4px 0 16px',cursor:'pointer'}}>
      <Chk on={f.flag} onClick={e=>{e.preventDefault();setF({...f,flag:!f.flag});}} label="Top priority"/> Top priority for that day
    </label>
    <button className="bt bp" style={{width:'100%'}} onClick={save}>{editing?'Save changes':'Add task'}</button>
    {editing?<>
      <div style={{display:'flex',gap:8,marginTop:14,alignItems:'center'}}>
        <input type="date" className="inp" value={copyTo} onChange={e=>setCopyTo(e.target.value)} style={{flex:1}}/>
        <button className="bt bs" onClick={()=>{if(copyTo){onDuplicate(f,copyTo);onClose();}}}><i className="fas fa-clone"/> Duplicate</button>
      </div>
      <button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{onDelete(f.id);onClose();}}><i className="fas fa-trash-can"/> Delete task</button>
    </>:null}
  </Mod>;
}

/* ================= SPLASH ================= */
function Splash({onNav,stats,userName}){
  const [out,setOut]=useState(false);
  const go=p=>{setOut(true);setTimeout(()=>onNav(p),450);};
  const segs=[{id:'today',l:'Today',ic:'fa-sun',a:270},{id:'goals',l:'Goals',ic:'fa-bullseye',a:342},{id:'tracker',l:'Tracker',ic:'fa-chart-simple',a:54},{id:'productivity',l:'Journal',ic:'fa-feather',a:126},{id:'calendar',l:'Calendar',ic:'fa-calendar-days',a:198}];
  const pos=[{x:'6%',y:'14%'},{x:'72%',y:'10%'},{x:'4%',y:'70%'},{x:'70%',y:'76%'},{x:'80%',y:'42%'},{x:'2%',y:'42%'},{x:'36%',y:'88%'},{x:'52%',y:'5%'}];
  return <div className={'splash'+(out?' out':'')}>
    {stats.map((st,i)=>pos[i]?<div key={i} className="fl" style={{left:pos[i].x,top:pos[i].y,animationDelay:(i*.6)+'s',animationDuration:(13+i*2)+'s'}}><b style={{color:st.color}}>{st.value}</b><small>{st.label}</small></div>:null)}
    <div className="sp-t">2027</div>
    {userName?<div className="sp-nm">{userName}'s year</div>:null}
    <div className="sp-s">Plan intentionally. Track consistently. Grow continuously.</div>
    <div className="wh"><div className="wh-r"/><div className="wh-r2"/>
      <div className="wh-c" onClick={()=>go('today')} role="button" aria-label="Open today"><b>2027</b><small>Open</small></div>
      {segs.map(sg=>{const rad=sg.a*Math.PI/180,R=118,x=Math.cos(rad)*R,y=Math.sin(rad)*R;
        return <button key={sg.id} className="wh-sg" style={{left:'calc(50% + '+x+'px - 35px)',top:'calc(50% + '+y+'px - 16px)'}} onClick={()=>go(sg.id)}><i className={'fas '+sg.ic}/><span>{sg.l}</span></button>;})}
    </div>
  </div>;
}

/* ================= TODAY ================= */
function Today(P){
  const {tasks,setTasks,habits,habitLogs,setHabitLogs,goals,funGoals,notes,journal,moods,setMoods,savings,focus,nav,userName}=P;
  const events=P.events||[];
  const [txt,setTxt]=useState('');const [tm,setTm]=useState('');
  const [ptxt,setPtxt]=useState('');const [padd,setPadd]=useState(false);
  const [all,setAll]=useState(null);
  const hr=NOW.getHours();
  const greet=hr<12?'Good morning':hr<18?'Good afternoon':'Good evening';
  const yr=NOW.getFullYear(), dP=doy(NOW), dY=daysInYear(yr);
  const toNew=Math.ceil((new Date(2027,0,1)-new Date(NOW.getFullYear(),NOW.getMonth(),NOW.getDate()))/864e5);
  const today=tasks.filter(t=>t.dueDate===TODAY);
  const list=today.filter(t=>!t.flag).sort((a,b)=>(a.completed-b.completed)||((a.time||'99').localeCompare(b.time||'99')));
  const prio=today.filter(t=>t.flag).sort((a,b)=>a.completed-b.completed);
  const timed=today.filter(t=>t.time).sort((a,b)=>a.time.localeCompare(b.time));
  const logged=(hid,d)=>habitLogs.some(l=>l.habitId===hid&&l.date===d);
  const hDone=habits.filter(h=>logged(h.id,TODAY)).length;
  const tDone=today.filter(t=>t.completed).length;
  const dayPct=pct(tDone+hDone,today.length+habits.length);
  const nowHM=pad(NOW.getHours())+':'+pad(NOW.getMinutes());
  const exT=events.filter(e=>e.date===TODAY&&!e.allDay), exA=events.filter(e=>e.date===TODAY&&e.allDay);
  const plan=timed.map(t=>({k:'t',id:t.id,time:t.time,t})).concat(exT.map(e=>({k:'e',id:e.id,time:e.time,e}))).sort((a,b)=>a.time.localeCompare(b.time));
  const nextUp=timed.filter(t=>!t.completed).concat(exT).filter(x=>x.time>=nowHM).sort((a,b)=>a.time.localeCompare(b.time))[0]||today.find(t=>!t.completed);
  const add=(title,time,flag)=>{if(!title.trim())return;setTasks([...tasks,{id:uid(),title:title.trim(),dueDate:TODAY,time:time||'',dur:0,cat:'Other',flag:!!flag,completed:false}]);};
  const upd=(id,p)=>setTasks(tasks.map(t=>t.id===id?{...t,...p}:t));
  const del=id=>setTasks(tasks.filter(t=>t.id!==id));
  const togH=hid=>{if(logged(hid,TODAY))setHabitLogs(habitLogs.filter(l=>!(l.habitId===hid&&l.date===TODAY)));else setHabitLogs([...habitLogs,{habitId:hid,date:TODAY}]);};
  const streak=hid=>{let d=logged(hid,TODAY)?TODAY:addDays(TODAY,-1),s=0;while(logged(hid,d)){s++;d=addDays(d,-1);}return s;};
  const last7=Array.from({length:7},(_,i)=>addDays(TODAY,i-6));
  const mood=moods.find(m=>m.date===TODAY);
  const setMood=v=>{if(mood)setMoods(moods.map(m=>m.date===TODAY?{...m,mood:v}:m));else setMoods([...moods,{date:TODAY,mood:v}]);};
  const dim=new Date(NOW.getFullYear(),NOW.getMonth()+1,0).getDate();
  const mDays=Array.from({length:dim},(_,i)=>toI(new Date(NOW.getFullYear(),NOW.getMonth(),i+1)));
  const sec=t=>{const h=+t.split(':')[0];return h<12?'Morning':h<17?'Afternoon':'Evening';};
  const tS=savings.reduce((s,g)=>s+(+g.cur||0),0), tT=savings.reduce((s,g)=>s+(+g.tgt||0),0);
  const fDone=funGoals.filter(f=>f.completed).length;
  const recent=(notes.length?notes:journal).slice(-3).reverse();
  const prioDone=prio.filter(t=>t.completed).length;
  const rings=[{l:'Tasks',a:tDone,b:today.length,c:'#3b82f6'},{l:'Habits',a:hDone,b:habits.length,c:'#60a5fa'},{l:'Priorities',a:prioDone,b:prio.length,c:'#93c5fd'}];
  const pH=habits.filter(h=>h.priority).slice(0,4);
  const oH=habits.filter(h=>pH.indexOf(h)<0);
  const sp=fn=>e=>{e.stopPropagation();fn();};
  // week stats
  const week=last7.map(d=>{const ts=tasks.filter(t=>t.dueDate===d);const hl=habitLogs.filter(l=>l.date===d&&habits.some(h=>h.id===l.habitId)).length;return {d,p:pct(ts.filter(t=>t.completed).length+hl,ts.length+habits.length)};});
  const wTasks=tasks.filter(t=>last7.indexOf(t.dueDate)>=0&&t.completed).length;
  const wChecks=habitLogs.filter(l=>last7.indexOf(l.date)>=0).length;
  const wFocus=last7.reduce((s,d)=>s+((focus&&focus[d])||0),0);
  const wMoods=moods.filter(m=>last7.indexOf(m.date)>=0);
  const wMood=wMoods.length?MOODL[Math.round(wMoods.reduce((s,m)=>s+m.mood,0)/wMoods.length)]:'—';

  const taskRow=t=><div key={t.id} className="row">
    <Chk on={t.completed} onClick={sp(()=>upd(t.id,{completed:!t.completed}))}/>
    <span className={'tx'+(t.completed?' done':'')}>{t.title}{t.time?<span className="mute" style={{fontSize:'.7rem'}}> · {fTime(t.time)}</span>:null}</span>
    {t.flag?<button className="ib on" title="Remove from priorities" onClick={sp(()=>upd(t.id,{flag:false}))}><i className="fas fa-flag"/></button>
      :<button className="ib" title="Make top priority" onClick={sp(()=>upd(t.id,{flag:true}))}><i className="far fa-flag"/></button>}
    <button className="ib" title="Move to tomorrow" onClick={sp(()=>upd(t.id,{dueDate:addDays(TODAY,1)}))}><i className="fas fa-arrow-right"/></button>
    <button className="ib" title="Delete" onClick={sp(()=>del(t.id))}><i className="fas fa-xmark"/></button>
  </div>;
  const addBar=<div className="addbar" onClick={e=>e.stopPropagation()}>
    <input value={txt} placeholder="Add a thing" onChange={e=>setTxt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){add(txt,tm);setTxt('');setTm('');}}}/>
    <input type="time" value={tm} onChange={e=>setTm(e.target.value)} aria-label="Time (optional)"/>
    <button className="rnd" onClick={()=>{add(txt,tm);setTxt('');setTm('');}} aria-label="Add"><i className="fas fa-plus"/></button>
  </div>;

  return <div>
    {/* ===== band 1 ===== */}
    <div className="band b1">
      <section className="gc hero c-hero">
        <div style={{display:'flex',justifyContent:'space-between',gap:12}}>
          <div>
            <div className="mute" style={{fontSize:'.78rem'}}>{NOW.toLocaleDateString('en',{weekday:'long'})}</div>
            <div className="hero-d">{NOW.toLocaleDateString('en',{month:'short'}).toUpperCase()} <span>{NOW.getDate()}</span></div>
          </div>
          <Ring s={92} w={7} p={dayPct}><div><div className="big" style={{fontSize:'1.7rem'}}>{dayPct}<span style={{fontSize:'.8rem'}}>%</span></div><div className="mute" style={{fontSize:'.55rem'}}>today</div></div></Ring>
        </div>
        <div style={{marginTop:14,fontSize:'1.02rem',fontWeight:600}}>{greet}{userName?', '+userName:''}.</div>
        <div className="mute" style={{fontSize:'.8rem',marginTop:3,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{nextUp?'Next up: '+nextUp.title+(nextUp.time?' at '+fTime(nextUp.time):''):'All clear for now.'}</div>
        <div className="foot">
          <div style={{display:'flex',justifyContent:'space-between',fontSize:'.7rem'}} className="mute"><span>Day {dP} of {dY}</span><span>{yr<2027?toNew+' days to 2027':pct(dP,dY)+'% of '+yr}</span></div>
          <div className="pb" style={{marginTop:6,height:4}}><div className="pf" style={{width:pct(dP,dY)+'%'}}/></div>
        </div>
      </section>

      <section className="gc c-list" style={{cursor:list.length>3?'pointer':'default'}} onClick={()=>{if(list.length>3)setAll('list');}}>
        <CardHead icon="fa-list-ul" title="The list" meta={list.filter(t=>!t.completed).length+' open'}/>
        {addBar}
        <div className="fill">
          {list.slice(0,3).map(taskRow)}
          {list.length===0?<div className="empty">Nothing yet.</div>:null}
        </div>
        {list.length>3?<button className="more-btn foot" onClick={sp(()=>setAll('list'))}>View all {list.length} <i className="fas fa-up-right-and-down-left-from-center"/></button>:null}
      </section>

      <section className="gc c-prio" style={{cursor:prio.length>3?'pointer':'default'}} onClick={()=>{if(prio.length>3)setAll('prio');}}>
        <CardHead icon="fa-bullseye" title="Top priorities" meta={prioDone+' of '+prio.length}/>
        <div className="fill">
          {prio.slice(0,3).map(t=><div key={t.id} className="row">
            <Chk on={t.completed} onClick={sp(()=>upd(t.id,{completed:!t.completed}))}/>
            <span className={'tx'+(t.completed?' done':'')} style={{fontSize:'.92rem'}}>{t.title}</span>
            <span className="mute" style={{fontSize:'.76rem'}}>{t.dur?fDur(t.dur):(t.time?fTime(t.time):'')}</span>
            <button className="ib on" title="Remove from priorities" onClick={sp(()=>upd(t.id,{flag:false}))}><i className="fas fa-flag"/></button>
          </div>)}
          {prio.length===0&&!padd?<div className="empty">Flag a task to add it here.</div>:null}
          {padd?<div className="addbar" style={{marginTop:8}} onClick={e=>e.stopPropagation()}>
            <input autoFocus value={ptxt} placeholder="Priority" onChange={e=>setPtxt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){add(ptxt,'',true);setPtxt('');setPadd(false);}if(e.key==='Escape')setPadd(false);}}/>
            <button className="rnd" onClick={()=>{add(ptxt,'',true);setPtxt('');setPadd(false);}} aria-label="Add priority"><i className="fas fa-check"/></button>
          </div>:null}
        </div>
        <div className="foot" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          {prio.length>3?<button className="more-btn" onClick={sp(()=>setAll('prio'))}>View all {prio.length} <i className="fas fa-up-right-and-down-left-from-center"/></button>:<span/>}
          {!padd?<button className="bt ghost" onClick={sp(()=>setPadd(true))}><i className="fas fa-plus"/> Add priority</button>:null}
        </div>
      </section>
    </div>

    {/* ===== band 2 ===== */}
    <div className="band2">
      <div className="plan-wrap">
        <section className="gc plan">
          <CardHead icon="fa-clock" title="Today's plan" meta={(exT.length+exA.length?(exT.length+exA.length)+' events · ':'')+timed.filter(t=>t.completed).length+'/'+timed.length+' tasks'}/>
          <div className="scroll">
            {exA.length?<div className="allday">{exA.map(e=><span key={e.id} className="ad-chip" style={{'--c':e.color}} title={e.cal}><i className="fas fa-circle"/>{e.title}</span>)}</div>:null}
            {plan.length===0&&exA.length===0?<div className="empty">Tasks with a time and your calendar events show here. <button onClick={()=>nav('calendar')}>Open calendar</button></div>:
            <div className="tl">
              {plan.map((p,i)=><React.Fragment key={p.id}>
                {(i===0||sec(plan[i-1].time)!==sec(p.time))?<div className="tl-sec">{sec(p.time)}</div>:null}
                {p.k==='t'?<div className="tl-row">
                  <span className="tl-time">{fTime(p.t.time)}</span>
                  <span className={'tl-dot'+(p.t.completed?' on':'')}/>
                  <div className={'tl-tx'+(p.t.completed?' done':'')}><b>{p.t.title}</b>{p.t.dur?<small>{fDur(p.t.dur)}</small>:null}</div>
                  <Chk on={p.t.completed} onClick={()=>upd(p.t.id,{completed:!p.t.completed})}/>
                </div>:<div className="tl-row">
                  <span className="tl-time">{fTime(p.e.time)}</span>
                  <span className="tl-dot" style={{borderColor:p.e.color,background:p.e.color}}/>
                  <div className="tl-tx"><b>{p.e.title}</b><small>{p.e.cal}{p.e.endTime?' · until '+fTime(p.e.endTime):''}</small></div>
                  <span/>
                </div>}
              </React.Fragment>)}
            </div>}
          </div>
        </section>
      </div>

      <div className="b2r">
        {pH.map(h=>{const on=logged(h.id,TODAY);const st=streak(h.id);
          return <button key={h.id} className={'gc ptile'+(on?' on':'')} onClick={()=>togH(h.id)} aria-pressed={on}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',width:'100%'}}>
              <span className="pt-ic"><i className={'fas '+h.icon}/></span>
              <span className="pt-st">{st}d <i className="fas fa-fire"/></span>
            </div>
            <div className="pt-nm">{h.name}</div>
            <div className="pt-sub">{on?'Done today':'Tap when done'}</div>
            <div className="dots" style={{marginTop:'auto'}}>{last7.map(d=><i key={d} className={logged(h.id,d)?'on':''}/>)}</div>
          </button>;})}
        {pH.length<4?Array.from({length:4-pH.length},(_,i)=><button key={'e'+i} className="gc ptile empty-tile" onClick={()=>nav('tracker')}><i className="fas fa-plus"/><span>Pick a priority habit</span></button>):null}

        <section className="gc c-half">
          <CardHead icon="fa-chart-pie" title="The day so far" meta={dayPct+'%'}/>
          <div style={{display:'flex',alignItems:'center',gap:18,flex:1}}>
            <svg width="120" height="120" viewBox="0 0 130 130" style={{transform:'rotate(-90deg)',flexShrink:0}}>
              {rings.map((r,i)=>{const R=56-i*14,C=2*Math.PI*R,p=r.b?r.a/r.b:0;return <g key={r.l}>
                <circle cx="65" cy="65" r={R} fill="none" stroke="rgba(96,165,250,.09)" strokeWidth="9"/>
                <circle cx="65" cy="65" r={R} fill="none" stroke={r.c} strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C*(1-p)} style={{transition:'stroke-dashoffset .6s'}}/>
              </g>;})}
            </svg>
            <div style={{flex:1,minWidth:0}}>
              {rings.map(r=><div key={r.l} className="stat-pill">
                <span style={{width:8,height:8,borderRadius:'50%',background:r.c,flexShrink:0}}/>
                <div style={{flex:1,minWidth:0}}><div style={{fontSize:'.72rem',fontWeight:600}}>{r.l}</div><div className="mute" style={{fontSize:'.64rem'}}>{r.a} of {r.b} done</div></div>
                <span className="big" style={{fontSize:'1.25rem'}}>{pct(r.a,r.b)}%</span>
              </div>)}
            </div>
          </div>
        </section>

        <section className="gc c-half">
          <CardHead icon="fa-face-smile" title="Mood" meta={mood?MOODL[mood.mood]:'Not logged'}/>
          <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6}}>
            {[1,2,3,4,5].map(v=><button key={v} onClick={()=>setMood(v)} style={{padding:'10px 0',borderRadius:12,border:'1px solid '+(mood&&mood.mood===v?MOODC[v]:'var(--line)'),background:mood&&mood.mood===v?MOODC[v]:'rgba(13,25,52,.6)',color:mood&&mood.mood===v&&v>=4?'#0b1a3a':'var(--ink)',fontSize:'.72rem',fontWeight:600}}>{MOODL[v]}</button>)}
          </div>
          <div className="foot">
            <div className="mute" style={{fontSize:'.68rem',marginBottom:6}}>{MOF[NOW.getMonth()]}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
              {mDays.map(d=>{const m=moods.find(x=>x.date===d);return <span key={d} title={fShort(d)+(m?': '+MOODL[m.mood]:'')} style={{width:15,height:15,borderRadius:4,background:m?MOODC[m.mood]:'rgba(96,165,250,.06)',outline:d===TODAY?'1.5px solid #e8effb':'none',outlineOffset:1}}/>;})}
            </div>
          </div>
        </section>

        <section className="gc c-full">
          <CardHead icon="fa-repeat" title="Other habits" meta={oH.filter(h=>logged(h.id,TODAY)).length+'/'+oH.length+' today'} onMeta={()=>nav('tracker')}/>
          {oH.length===0?<div className="empty">All your habits are priorities.</div>:
          <div className="hgrid">
            {oH.map(h=>{const on=logged(h.id,TODAY);return <div key={h.id} className="row">
              <Chk on={on} onClick={()=>togH(h.id)} label={h.name}/>
              <i className={'fas '+h.icon} style={{color:'var(--b4)',width:16,fontSize:'.8rem'}}/>
              <span className="tx" style={{color:on?'var(--mute)':undefined}}>{h.name}</span>
              <div className="dots">{last7.map(d=><i key={d} className={logged(h.id,d)?'on':''}/>)}</div>
              <span className="mute" style={{fontSize:'.72rem',width:24,textAlign:'right'}}>{streak(h.id)}d</span>
            </div>;})}
          </div>}
        </section>
      </div>
    </div>

    {/* ===== band 3 ===== */}
    <div className="band b3a">
      <section className="gc c-wide">
        <CardHead icon="fa-chart-column" title="Your last 7 days" meta={'avg '+Math.round(week.reduce((s,w)=>s+w.p,0)/7)+'% complete'}/>
        <div className="wk-wrap">
          <div className="bars">
            {week.map(w=><div key={w.d} className="bar-col">
              <span className="mute" style={{fontSize:'.64rem'}}>{w.p}%</span>
              <div className="bar-tr"><div className="bar" style={{height:Math.max(4,w.p)+'%',background:w.d===TODAY?'linear-gradient(180deg,#93c5fd,#3b82f6)':'linear-gradient(180deg,#3b82f6,#1e40af)'}}/></div>
              <span className="mute" style={{fontSize:'.66rem'}}>{parseD(w.d).toLocaleDateString('en',{weekday:'short'})}</span>
            </div>)}
          </div>
          <div className="mini-stats">
            {[['fa-check','Tasks done',wTasks],['fa-repeat','Habit check-ins',wChecks],['fa-hourglass-half','Focus minutes',wFocus],['fa-face-smile','Average mood',wMood]].map(s=><div key={s[1]} className="ms">
              <i className={'fas '+s[0]}/><div><div className="big" style={{fontSize:'1.35rem'}}>{s[2]}</div><div className="mute" style={{fontSize:'.64rem'}}>{s[1]}</div></div>
            </div>)}
          </div>
        </div>
      </section>
      <section className="gc c-goals">
        <CardHead icon="fa-mountain-sun" title="2027 goals" meta="View all" onMeta={()=>nav('goals')}/>
        {GC.map(c=>{const cg=goals.filter(g=>!g.parentId&&g.category===c);const avg=cg.length?Math.round(cg.reduce((s,g)=>s+goalPct(goals,g.id),0)/cg.length):0;
          return <div key={c} style={{display:'flex',alignItems:'center',gap:12,marginBottom:11}}>
            <Ring s={28} w={4} p={avg} color={GCL[c]}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:'.8rem',marginBottom:5}}><span>{c}</span><b>{avg}%</b></div>
              <div className="pb" style={{height:5}}><div className="pf" style={{width:avg+'%',background:GCL[c]}}/></div>
            </div>
          </div>;})}
      </section>
    </div>

    <div className="band b3b">
      <section className="gc c-third">
        <CardHead icon="fa-piggy-bank" title="Savings" meta="Budget" onMeta={()=>nav('goals')}/>
        <div style={{display:'flex',alignItems:'center',gap:16}}>
          <Ring s={72} w={7} p={pct(tS,tT)}><span className="big" style={{fontSize:'1.15rem'}}>{pct(tS,tT)}%</span></Ring>
          <div><div className="big" style={{fontSize:'1.9rem'}}>{peso(tS)}</div><div className="mute" style={{fontSize:'.74rem'}}>saved of {peso(tT)}</div></div>
        </div>
        <div className="foot">
          {savings.slice(0,2).map(g=><div key={g.id} style={{marginTop:10}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:'.74rem',marginBottom:5}}><span>{g.title}</span><span className="mute">{pct(g.cur,g.tgt)}%</span></div>
            <div className="pb"><div className="pf" style={{width:Math.min(100,pct(g.cur,g.tgt))+'%'}}/></div>
          </div>)}
          {savings.length===0?<div className="empty">No savings goals yet.</div>:null}
        </div>
      </section>
      <section className="gc c-third">
        <CardHead icon="fa-star" title="100 fun goals" meta="Open" onMeta={()=>nav('goals')}/>
        <div style={{display:'flex',alignItems:'center',gap:16}}>
          <Ring s={72} w={7} p={fDone}><span className="big" style={{fontSize:'1.15rem'}}>{fDone}</span></Ring>
          <div><div className="big" style={{fontSize:'1.9rem'}}>{fDone}<span className="mute" style={{fontSize:'1rem'}}> / 100</span></div><div className="mute" style={{fontSize:'.74rem'}}>done</div></div>
        </div>
        <div className="foot">
          <div style={{display:'flex',justifyContent:'space-between',fontSize:'.74rem',marginBottom:5}}><span>Written down</span><span className="mute">{funGoals.length} of 100</span></div>
          <div className="pb"><div className="pf" style={{width:Math.min(100,funGoals.length)+'%'}}/></div>
        </div>
      </section>
      <section className="gc c-third">
        <CardHead icon="fa-note-sticky" title="Notes" meta={(notes.length||journal.length)+(notes.length?' notes':' entries')}/>
        <div className="fill">
          {recent.map(n=><div key={n.id} className="row" style={{cursor:'pointer'}} onClick={()=>nav('productivity')}>
            <i className="far fa-file-lines mute"/><span className="tx">{n.title||(n.content||n.body||'').slice(0,40)||'Untitled'}</span><i className="fas fa-arrow-right dim" style={{fontSize:'.7rem'}}/>
          </div>)}
          {recent.length===0?<div className="empty">Nothing written yet.</div>:null}
        </div>
        <div className="foot" style={{display:'flex',justifyContent:'flex-end'}}><button className="bt ghost" onClick={()=>nav('productivity')}><i className="fas fa-plus"/> New note</button></div>
      </section>
    </div>

    <Mod open={!!all} onClose={()=>setAll(null)} title={all==='prio'?'Top priorities':'The list'}>
      {all==='list'?addBar:null}
      {(all==='prio'?prio:list).map(taskRow)}
    </Mod>
  </div>;
}

/* ================= CALENDAR ================= */
function EventModal({ev,onClose}){
  if(!ev)return null;
  return <Mod open onClose={onClose} title={ev.title}>
    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}><span style={{width:10,height:10,borderRadius:3,background:ev.color}}/><span className="mute" style={{fontSize:'.8rem'}}>{ev.cal}</span></div>
    <div style={{fontSize:'.9rem',marginBottom:6}}><i className="far fa-calendar" style={{width:20,color:'var(--b4)'}}/>{fLong(ev.date)}</div>
    <div style={{fontSize:'.9rem',marginBottom:6}}><i className="far fa-clock" style={{width:20,color:'var(--b4)'}}/>{ev.allDay?(ev.days>1?'All day · '+ev.days+' days':'All day'):fTime(ev.time)+(ev.endTime?' – '+fTime(ev.endTime):'')}</div>
    {ev.loc?<div style={{fontSize:'.9rem',marginBottom:6}}><i className="fas fa-location-dot" style={{width:20,color:'var(--b4)'}}/>{ev.loc}</div>:null}
    <div className="mute" style={{fontSize:'.74rem',marginTop:14}}>This comes from your {ev.cal} calendar. Edit or delete it there.</div>
  </Mod>;
}
function Calendar({tasks,setTasks,events,feeds,setFeeds,nav}){
  const [mode,setMode]=useState('month');
  const [cur,setCur]=useState(TODAY);
  const [over,setOver]=useState(null);
  const [copy,setCopy]=useState(false);
  const [modal,setModal]=useState(null);
  const [evOpen,setEvOpen]=useState(null);
  const dragRef=useRef(null);
  const d0=parseD(cur);
  const upd=(id,p)=>setTasks(tasks.map(t=>t.id===id?{...t,...p}:t));
  const saveTask=f=>{if(f.id&&tasks.some(t=>t.id===f.id))upd(f.id,f);else setTasks([...tasks,{...f,id:uid(),completed:false}]);};
  const dup=(f,date)=>setTasks([...tasks,{...f,id:uid(),dueDate:date,completed:false}]);
  const del=id=>setTasks(tasks.filter(t=>t.id!==id));
  const dropTo=(e,iso)=>{
    e.preventDefault();setOver(null);
    const id=(e.dataTransfer&&e.dataTransfer.getData('text/plain'))||dragRef.current;
    const t=tasks.find(x=>x.id===id);if(!t)return;
    if(copy||e.altKey)setTasks([...tasks,{...t,id:uid(),dueDate:iso,completed:false}]);
    else if(t.dueDate!==iso)upd(id,{dueDate:iso});
  };
  const dz=iso=>({onDragOver:e=>{e.preventDefault();if(over!==iso)setOver(iso);},onDragLeave:()=>setOver(o=>o===iso?null:o),onDrop:e=>dropTo(e,iso)});
  // tasks + connected events for a day, all-day events first, then by time
  const items=iso=>{
    const a=events.filter(e=>e.date===iso).map(e=>({k:'e',id:e.id,e,s:e.allDay?'00':'1'+e.time}));
    const b=tasks.filter(t=>t.dueDate===iso).map(t=>({k:'t',id:t.id,t,s:t.time?'1'+t.time:'9'}));
    return a.concat(b).sort((x,y)=>x.s.localeCompare(y.s));
  };
  const Ev=({t})=><button className={'ev'+(t.completed?' done':'')+(t.flag?' flag':'')} draggable
    onDragStart={e=>{dragRef.current=t.id;try{e.dataTransfer.setData('text/plain',t.id);e.dataTransfer.effectAllowed='copyMove';}catch(err){}}}
    onDragEnd={()=>{dragRef.current=null;setOver(null);}}
    onClick={e=>{e.stopPropagation();setModal({task:t});}}>
    <i className={'fas '+(TC[t.cat]||TC.Other)}/><span>{t.time?fTime(t.time)+' ':''}{t.title}</span>
  </button>;
  const Ext=({e})=><button className={'ev ext'+(e.allDay?' allday':'')} style={{'--c':e.color}} onClick={x=>{x.stopPropagation();setEvOpen(e);}} title={e.cal}>
    <i className="fas fa-circle"/><span>{!e.allDay?fTime(e.time)+' ':''}{e.title}</span>
  </button>;
  const Item=({it})=>it.k==='e'?<Ext e={it.e}/>:<Ev t={it.t}/>;
  const shift=n=>{const d=parseD(cur);if(mode==='month')d.setMonth(d.getMonth()+n,1);else d.setDate(d.getDate()+n*(mode==='week'?7:1));setCur(toI(d));};
  const wStart=addDays(cur,-d0.getDay());
  const title=mode==='month'?MOF[d0.getMonth()]+' '+d0.getFullYear():mode==='week'?fShort(wStart)+' – '+fShort(addDays(wStart,6))+', '+parseD(addDays(wStart,6)).getFullYear():fLong(cur);

  let body=null;
  if(mode==='month'){
    const first=new Date(d0.getFullYear(),d0.getMonth(),1);
    const start=addDays(toI(first),-first.getDay());
    const dim=new Date(d0.getFullYear(),d0.getMonth()+1,0).getDate();
    const n=Math.ceil((first.getDay()+dim)/7)*7;
    const cells=Array.from({length:n},(_,i)=>addDays(start,i));
    body=<div className="cal">
      <div className="cal-hd">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><div key={d}>{d}</div>)}</div>
      <div className="cal-g">{cells.map(iso=>{const dt=parseD(iso);const out=dt.getMonth()!==d0.getMonth();const its=items(iso);
        return <div key={iso} className={'cal-c'+(out?' out':'')+(iso===TODAY?' today':'')+(over===iso?' drop':'')} {...dz(iso)} onClick={()=>setModal({date:iso})}>
          <button className="cal-n" onClick={e=>{e.stopPropagation();setCur(iso);setMode('day');}}>{dt.getDate()}</button>
          <button className="cal-add" onClick={e=>{e.stopPropagation();setModal({date:iso});}} aria-label="Add task"><i className="fas fa-plus"/></button>
          {its.slice(0,3).map(it=><Item key={it.id} it={it}/>)}
          {its.length>3?<button className="more" onClick={e=>{e.stopPropagation();setCur(iso);setMode('day');}}>+{its.length-3} more</button>:null}
        </div>;})}</div>
    </div>;
  } else if(mode==='week'){
    body=<div className="wk">{Array.from({length:7},(_,i)=>addDays(wStart,i)).map(iso=>{const dt=parseD(iso);
      return <div key={iso} className={'wk-c'+(iso===TODAY?' today':'')+(over===iso?' drop':'')} {...dz(iso)}>
        <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between'}}>
          <span className="mute" style={{fontSize:'.72rem'}}>{dt.toLocaleDateString('en',{weekday:'short'})}</span>
          <button className="cal-n" style={{fontSize:'1.6rem'}} onClick={()=>{setCur(iso);setMode('day');}}>{dt.getDate()}</button>
        </div>
        {items(iso).map(it=><Item key={it.id} it={it}/>)}
        <button className="more" style={{marginTop:10}} onClick={()=>setModal({date:iso})}><i className="fas fa-plus"/> Add</button>
      </div>;})}</div>;
  } else {
    const its=items(cur);const ts=its.filter(i=>i.k==='t').map(i=>i.t);
    body=<div className="gc" {...dz(cur)}>
      <CardHead icon="fa-calendar-day" title={fLong(cur)} meta={ts.filter(t=>t.completed).length+' of '+ts.length+' tasks done'}/>
      {its.map(it=>it.k==='e'?
        <div key={it.id} className="row" style={{cursor:'pointer'}} onClick={()=>setEvOpen(it.e)}>
          <span style={{width:22,display:'grid',placeItems:'center'}}><span style={{width:10,height:10,borderRadius:3,background:it.e.color}}/></span>
          <span className="mute" style={{width:64,fontFamily:'var(--disp)',fontSize:'1rem'}}>{it.e.allDay?'All day':fTime(it.e.time)}</span>
          <span className="tx">{it.e.title}<span className="mute" style={{fontSize:'.7rem'}}> · {it.e.cal}{it.e.endTime?' · until '+fTime(it.e.endTime):''}</span></span>
          <i className="fas fa-lock dim" style={{fontSize:'.65rem'}} title="Edit in the original calendar"/>
        </div>:
        <div key={it.id} className="row">
          <Chk on={it.t.completed} onClick={()=>upd(it.t.id,{completed:!it.t.completed})}/>
          <span className="mute" style={{width:64,fontFamily:'var(--disp)',fontSize:'1rem'}}>{it.t.time?fTime(it.t.time):'Any time'}</span>
          <i className={'fas '+(TC[it.t.cat]||TC.Other)} style={{color:'var(--b4)',fontSize:'.8rem'}}/>
          <span className={'tx'+(it.t.completed?' done':'')}>{it.t.title}{it.t.dur?<span className="mute" style={{fontSize:'.7rem'}}> · {fDur(it.t.dur)}</span>:null}</span>
          {it.t.flag?<i className="fas fa-flag" style={{color:'var(--b4)',fontSize:'.7rem'}}/>:null}
          <button className="ib" onClick={()=>setModal({task:it.t})} aria-label="Edit"><i className="fas fa-pen"/></button>
        </div>)}
      {its.length===0?<div className="empty">Nothing on this day yet.</div>:null}
      <button className="bt bs" style={{marginTop:12}} onClick={()=>setModal({date:cur})}><i className="fas fa-plus"/> Add task</button>
    </div>;
  }

  return <div>
    <div className="toolbar">
      <div className="seg">{[['month','fa-calendar','Month'],['week','fa-list','Week'],['day','fa-clock','Day']].map(m=><button key={m[0]} className={mode===m[0]?'on':''} onClick={()=>setMode(m[0])}><i className={'fas '+m[1]}/>{m[2]}</button>)}</div>
      <div style={{display:'flex',alignItems:'center',gap:14}}>
        <button className="ib" onClick={()=>shift(-1)} aria-label="Previous"><i className="fas fa-chevron-left"/></button>
        <span style={{fontSize:'1.15rem',fontWeight:600,minWidth:170,textAlign:'center'}}>{title}</span>
        <button className="ib" onClick={()=>shift(1)} aria-label="Next"><i className="fas fa-chevron-right"/></button>
      </div>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <div className="seg" title="What dragging a task does"><button className={!copy?'on':''} onClick={()=>setCopy(false)}><i className="fas fa-arrows-up-down-left-right"/>Move</button><button className={copy?'on':''} onClick={()=>setCopy(true)}><i className="fas fa-clone"/>Copy</button></div>
        <button className="bt ghost" onClick={()=>setCur(TODAY)}><i className="fas fa-crosshairs"/> Today</button>
        <button className="bt bp" onClick={()=>setModal({date:mode==='day'?cur:TODAY})}><i className="fas fa-plus"/> New</button>
      </div>
    </div>
    <div className="chips" style={{marginBottom:12,alignItems:'center'}}>
      <span className="chip on" style={{cursor:'default'}}><i className="fas fa-list-check"/> Tasks</span>
      {feeds.map(f=><button key={f.id} className={'chip'+(f.on!==false?' on':'')} onClick={()=>setFeeds(feeds.map(x=>x.id===f.id?{...x,on:x.on===false}:x))} aria-pressed={f.on!==false}>
        <span style={{width:9,height:9,borderRadius:3,background:f.color,opacity:f.on===false?.35:1}}/>{f.name}</button>)}
      <button className="chip" onClick={()=>nav('settings')}><i className="fas fa-plus"/> {feeds.length?'Manage calendars':'Connect Google or iOS calendar'}</button>
    </div>
    {body}
    <TaskModal state={modal} onClose={()=>setModal(null)} onSave={saveTask} onDelete={del} onDuplicate={dup}/>
    <EventModal ev={evOpen} onClose={()=>setEvOpen(null)}/>
  </div>;
}

/* ================= GOALS ================= */
function GoalsPage(P){
  const [sub,setSub]=useState('goals');
  return <div>
    <div className="toolbar">
      <div className="seg">{[['goals','fa-mountain-sun','Goals'],['fun','fa-star','100 goals'],['budget','fa-piggy-bank','Budget']].map(t=><button key={t[0]} className={sub===t[0]?'on':''} onClick={()=>setSub(t[0])}><i className={'fas '+t[1]}/>{t[2]}</button>)}</div>
    </div>
    {sub==='goals'?<GoalsSub goals={P.goals} setGoals={P.setGoals}/>:null}
    {sub==='fun'?<FunSub funGoals={P.funGoals} setFunGoals={P.setFunGoals} cats={P.funCats} setCats={P.setFunCats}/>:null}
    {sub==='budget'?<BudgetSub savings={P.savings} setSavings={P.setSavings} budgets={P.budgets} setBudgets={P.setBudgets} income={P.income} setIncome={P.setIncome}/>:null}
  </div>;
}

function GoalsSub({goals,setGoals}){
  const [cat,setCat]=useState('All');
  const [modal,setModal]=useState(null);
  const [f,setF]=useState({title:'',description:'',category:GC[0]});
  const [stepTxt,setStepTxt]=useState({});
  const [stepMo,setStepMo]=useState({});
  const big=goals.filter(g=>!g.parentId&&(cat==='All'||g.category===cat));
  const openNew=()=>{setF({title:'',description:'',category:cat==='All'?GC[0]:cat});setModal({});};
  const openEdit=g=>{setF({title:g.title,description:g.description||'',category:g.category});setModal({id:g.id});};
  const save=()=>{if(!f.title.trim())return;if(modal.id)setGoals(goals.map(g=>g.id===modal.id?{...g,...f}:g));else setGoals([...goals,{id:uid(),...f,parentId:null,completed:false}]);setModal(null);};
  const delGoal=id=>setGoals(goals.filter(g=>g.id!==id&&g.parentId!==id));
  const addStep=g=>{const t=(stepTxt[g.id]||'').trim();if(!t)return;setGoals([...goals,{id:uid(),title:t,parentId:g.id,category:g.category,month:+(stepMo[g.id]||NOW.getMonth()+1),completed:false}]);setStepTxt({...stepTxt,[g.id]:''});};
  const tog=id=>setGoals(goals.map(g=>g.id===id?{...g,completed:!g.completed}:g));
  const completeAll=gid=>setGoals(goals.map(g=>g.parentId===gid?{...g,completed:true}:g));
  return <div>
    <div className="toolbar">
      <div className="chips">{['All',...GC].map(c=>{const n=goals.filter(g=>!g.parentId&&(c==='All'||g.category===c)).length;return <button key={c} className={'chip'+(cat===c?' on':'')} onClick={()=>setCat(c)}>{c!=='All'?<span style={{width:7,height:7,borderRadius:'50%',background:GCL[c]}}/>:null}{c}<small>{n}</small></button>;})}</div>
      <button className="bt bp" onClick={openNew}><i className="fas fa-plus"/> New goal</button>
    </div>
    {big.length===0?<div className="gc empty" style={{textAlign:'center',padding:40}}>Start with one big goal, then break it into monthly steps.<br/><button onClick={openNew}>Create a goal</button></div>:
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(330px,1fr))',gap:14}}>
      {big.map(g=>{const subs=goals.filter(s=>s.parentId===g.id).sort((a,b)=>(a.month||0)-(b.month||0));const p=goalPct(goals,g.id);const col=GCL[g.category]||'#3b82f6';
        return <div key={g.id} className="goal">
          <div style={{display:'flex',gap:16,alignItems:'flex-start'}}>
            <Ring s={76} w={6} p={p} color={col}><span className="big" style={{fontSize:'1.3rem'}}>{p}%</span></Ring>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:'flex',alignItems:'center'}}><span className="cat-dot" style={{color:col}}>{g.category}</span><button className="ib" style={{marginLeft:'auto'}} onClick={()=>openEdit(g)} aria-label="Edit goal"><i className="fas fa-pen"/></button></div>
              <div style={{fontSize:'1.2rem',fontWeight:700,lineHeight:1.25,marginTop:2}}>{g.title}</div>
              {g.description?<div className="mute" style={{fontSize:'.8rem',marginTop:4,lineHeight:1.5}}>{g.description}</div>:null}
            </div>
          </div>
          <div style={{marginTop:14}}>
            {subs.map(s=><div key={s.id} className="row">
              <Chk on={s.completed} onClick={()=>tog(s.id)}/>
              <span className={'tx'+(s.completed?' done':'')}>{s.title}</span>
              <span className="mute" style={{fontSize:'.68rem'}}>{MO[(s.month||1)-1]}</span>
              <button className="ib" onClick={()=>setGoals(goals.filter(x=>x.id!==s.id))} aria-label="Delete step"><i className="fas fa-xmark"/></button>
            </div>)}
          </div>
          <div className="step-in">
            <div className="addbar" style={{flex:1,marginBottom:0}}>
              <input value={stepTxt[g.id]||''} placeholder="Add a step" onChange={e=>setStepTxt({...stepTxt,[g.id]:e.target.value})} onKeyDown={e=>{if(e.key==='Enter')addStep(g);}}/>
              <select value={stepMo[g.id]||NOW.getMonth()+1} onChange={e=>setStepMo({...stepMo,[g.id]:e.target.value})} style={{background:'none',border:'none',color:'var(--mute)',fontSize:'.72rem',outline:'none'}}>{MO.map((m,i)=><option key={m} value={i+1} style={{background:'#0b1830'}}>{m}</option>)}</select>
              <button className="rnd" onClick={()=>addStep(g)} aria-label="Add step"><i className="fas fa-plus"/></button>
            </div>
          </div>
          {subs.length>0&&p<100?<div style={{display:'flex',justifyContent:'flex-end',marginTop:10}}><button className="bt ghost" onClick={()=>completeAll(g.id)}><i className="fas fa-check"/> Mark complete</button></div>:null}
        </div>;})}
    </div>}
    <Mod open={!!modal} onClose={()=>setModal(null)} title={modal&&modal.id?'Edit goal':'New goal'}>
      <div className="fld"><label>Goal</label><input className="inp" autoFocus value={f.title} placeholder="Run my first 10K" onChange={e=>setF({...f,title:e.target.value})}/></div>
      <div className="fld"><label>Why it matters</label><textarea className="inp" rows={2} value={f.description} placeholder="I want to feel strong and proud of my body." onChange={e=>setF({...f,description:e.target.value})}/></div>
      <div className="fld"><label>Area</label><select className="inp" value={f.category} onChange={e=>setF({...f,category:e.target.value})}>{GC.map(c=><option key={c}>{c}</option>)}</select></div>
      <button className="bt bp" style={{width:'100%'}} onClick={save}>{modal&&modal.id?'Save goal':'Create goal'}</button>
      {modal&&modal.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{delGoal(modal.id);setModal(null);}}>Delete goal</button>:null}
    </Mod>
  </div>;
}

function FunSub({funGoals,setFunGoals,cats,setCats}){
  const [adding,setAdding]=useState({});
  const [edit,setEdit]=useState(null);
  const [manage,setManage]=useState(false);
  const [newCat,setNewCat]=useState('');
  const [names,setNames]=useState({});
  const [filter,setFilter]=useState('All');
  const done=funGoals.filter(f=>f.completed).length;
  const catOf=f=>cats.indexOf(f.category)>=0?f.category:cats[cats.length-1];
  const add=c=>{const t=(adding[c]||'').trim();if(!t)return;if(funGoals.length>=100)return;setFunGoals([...funGoals,{id:uid(),title:t,category:c,completed:false}]);setAdding({...adding,[c]:''});};
  const openManage=()=>{const m={};cats.forEach(c=>m[c]=c);setNames(m);setManage(true);};
  const saveManage=()=>{
    const ren={};const next=cats.map(c=>{const n=(names[c]||'').trim()||c;ren[c]=n;return n;});
    const uniq=next.filter((c,i)=>next.indexOf(c)===i);
    setCats(uniq);setFunGoals(funGoals.map(f=>ren[f.category]?{...f,category:ren[f.category]}:f));setManage(false);
  };
  const delCat=c=>{if(cats.length<=1)return;const rest=cats.filter(x=>x!==c);setCats(rest);setFunGoals(funGoals.map(f=>f.category===c?{...f,category:rest[0]}:f));const m={...names};delete m[c];setNames(m);};
  const addCat=()=>{const n=newCat.trim();if(!n||cats.indexOf(n)>=0)return;setCats([...cats,n]);setNames({...names,[n]:n});setNewCat('');};
  const shown=cats.filter(c=>filter==='All'||filter===c);
  return <div>
    <div className="bento" style={{marginBottom:14}}>
      <section className="gc s4" style={{display:'flex',alignItems:'center',gap:18}}>
        <Ring s={104} w={9} p={done}><div><div className="big" style={{fontSize:'2rem'}}>{done}</div><div className="mute" style={{fontSize:'.6rem'}}>of 100</div></div></Ring>
        <div>
          <div style={{fontSize:'1.05rem',fontWeight:700}}>100 small adventures</div>
          <div className="mute" style={{fontSize:'.78rem',marginTop:4,lineHeight:1.5}}>{funGoals.length} of 100 written · {100-funGoals.length} slots left</div>
          <button className="bt bs" style={{marginTop:10}} onClick={openManage}><i className="fas fa-tags"/> Edit categories</button>
        </div>
      </section>
      <section className="gc s8">
        <CardHead icon="fa-layer-group" title="By category" meta={cats.length+' categories'}/>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:8}}>
          {cats.map((c,i)=>{const all=funGoals.filter(f=>catOf(f)===c);const d=all.filter(f=>f.completed).length;
            return <button key={c} onClick={()=>setFilter(filter===c?'All':c)} style={{textAlign:'left',padding:'10px 12px',borderRadius:14,border:'1px solid '+(filter===c?'var(--b4)':'var(--line)'),background:filter===c?'rgba(59,130,246,.14)':'rgba(13,25,52,.5)'}}>
              <div style={{fontSize:'.76rem',fontWeight:600,color:'var(--ink)'}}>{c}</div>
              <div style={{display:'flex',alignItems:'baseline',gap:4,marginTop:2}}><span className="big" style={{fontSize:'1.5rem',color:PIE[i%PIE.length]==='#1e40af'?'#60a5fa':PIE[i%PIE.length]}}>{all.length}</span><span className="mute" style={{fontSize:'.66rem'}}>goals · {d} done</span></div>
            </button>;})}
        </div>
      </section>
    </div>
    {filter!=='All'?<div style={{marginBottom:10}}><button className="chip" onClick={()=>setFilter('All')}><i className="fas fa-xmark"/> Showing {filter} only</button></div>:null}
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:14,alignItems:'start'}}>
      {shown.map(c=>{const items=funGoals.filter(f=>catOf(f)===c);const d=items.filter(f=>f.completed).length;
        return <section key={c} className="gc">
          <CardHead icon="fa-star" title={c} meta={d+'/'+items.length}/>
          <div className="pb" style={{marginBottom:8}}><div className="pf" style={{width:pct(d,items.length)+'%'}}/></div>
          {items.map(f=><div key={f.id} className="row">
            <span className="dim" style={{fontFamily:'var(--disp)',fontSize:'.9rem',width:22,textAlign:'right'}}>{funGoals.indexOf(f)+1}</span>
            <Chk on={f.completed} onClick={()=>setFunGoals(funGoals.map(x=>x.id===f.id?{...x,completed:!x.completed}:x))}/>
            <span className={'tx'+(f.completed?' done':'')} style={{cursor:'pointer'}} onClick={()=>setEdit({...f,category:catOf(f)})}>{f.title}</span>
          </div>)}
          <div className="addbar" style={{marginTop:8,marginBottom:0}}>
            <input value={adding[c]||''} placeholder={funGoals.length>=100?'All 100 slots are used':'Add to '+c} disabled={funGoals.length>=100} onChange={e=>setAdding({...adding,[c]:e.target.value})} onKeyDown={e=>{if(e.key==='Enter')add(c);}}/>
            <button className="rnd" onClick={()=>add(c)} aria-label="Add"><i className="fas fa-plus"/></button>
          </div>
        </section>;})}
    </div>
    <Mod open={!!edit} onClose={()=>setEdit(null)} title="Edit fun goal">
      {edit?<>
        <div className="fld"><label>Goal</label><input className="inp" value={edit.title} onChange={e=>setEdit({...edit,title:e.target.value})}/></div>
        <div className="fld"><label>Category</label><select className="inp" value={edit.category} onChange={e=>setEdit({...edit,category:e.target.value})}>{cats.map(c=><option key={c}>{c}</option>)}</select></div>
        <button className="bt bp" style={{width:'100%'}} onClick={()=>{setFunGoals(funGoals.map(x=>x.id===edit.id?{...x,title:edit.title,category:edit.category}:x));setEdit(null);}}>Save</button>
        <button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setFunGoals(funGoals.filter(x=>x.id!==edit.id));setEdit(null);}}>Delete</button>
      </>:null}
    </Mod>
    <Mod open={manage} onClose={()=>setManage(false)} title="Edit categories">
      <div className="mute" style={{fontSize:'.76rem',marginBottom:12,lineHeight:1.5}}>Rename, remove or add categories. Goals in a removed category move to the first one.</div>
      {cats.map(c=><div key={c} style={{display:'flex',gap:8,marginBottom:8}}>
        <input className="inp" value={names[c]!==undefined?names[c]:c} onChange={e=>setNames({...names,[c]:e.target.value})}/>
        <button className="ib" onClick={()=>delCat(c)} aria-label={'Remove '+c} disabled={cats.length<=1}><i className="fas fa-trash-can"/></button>
      </div>)}
      <div style={{display:'flex',gap:8,margin:'12px 0 16px'}}>
        <input className="inp" value={newCat} placeholder="New category" onChange={e=>setNewCat(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')addCat();}}/>
        <button className="bt bs" onClick={addCat}>Add</button>
      </div>
      <button className="bt bp" style={{width:'100%'}} onClick={saveManage}>Save categories</button>
    </Mod>
  </div>;
}

function BudgetSub({savings,setSavings,budgets,setBudgets,income,setIncome}){
  const [m,setM]=useState(null);
  const [f,setF]=useState({title:'',tgt:'',cur:''});
  const [addId,setAddId]=useState(null);const [amt,setAmt]=useState('');
  const [bm,setBm]=useState(null);const [bf,setBf]=useState({category:'',limit:''});
  const total=budgets.reduce((s,b)=>s+(+b.limit||0),0);
  const left=(+income||0)-total;
  const openS=g=>{setF(g?{title:g.title,tgt:String(g.tgt||''),cur:String(g.cur||'')}:{title:'',tgt:'',cur:''});setM(g?{id:g.id}:{});};
  const saveS=()=>{if(!f.title.trim()||!+f.tgt)return;const e={title:f.title.trim(),tgt:+f.tgt,cur:+f.cur||0};if(m.id)setSavings(savings.map(x=>x.id===m.id?{...x,...e}:x));else setSavings([...savings,{id:uid(),...e}]);setM(null);};
  const openB=b=>{setBf(b?{category:b.category,limit:String(b.limit)}:{category:'',limit:''});setBm(b?{id:b.id}:{});};
  const saveB=()=>{if(!bf.category.trim()||!+bf.limit)return;const e={category:bf.category.trim(),limit:+bf.limit};if(bm.id)setBudgets(budgets.map(x=>x.id===bm.id?{...x,...e}:x));else setBudgets([...budgets,{id:uid(),...e}]);setBm(null);};
  const R=78,C=2*Math.PI*R;let acc=0;
  return <div>
    <div className="toolbar"><div className="ptitle">Savings goals</div><button className="bt bp" onClick={()=>openS(null)}><i className="fas fa-plus"/> New goal</button></div>
    {savings.length===0?<div className="gc empty" style={{textAlign:'center',padding:30,marginBottom:24}}>Name something worth saving for.<br/><button onClick={()=>openS(null)}>Create a savings goal</button></div>:
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:14,marginBottom:28}}>
      {savings.map(g=>{const p=pct(g.cur,g.tgt);return <section key={g.id} className="gc">
        <div style={{display:'flex',alignItems:'center',gap:14}}>
          <Ring s={64} w={6} p={p}><span className="big" style={{fontSize:'1.05rem'}}>{p}%</span></Ring>
          <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:'.95rem'}}>{g.title}</div><div className="mute" style={{fontSize:'.76rem',marginTop:2}}>{peso(g.cur)} of {peso(g.tgt)}</div></div>
          <button className="ib" onClick={()=>openS(g)} aria-label="Edit"><i className="fas fa-pen"/></button>
        </div>
        <div className="pb" style={{marginTop:14}}><div className="pf" style={{width:Math.min(100,p)+'%'}}/></div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:12}}>
          <span className="mute" style={{fontSize:'.72rem'}}>{peso(Math.max(0,g.tgt-g.cur))} to go</span>
          <button className="bt bs" onClick={()=>{setAddId(g.id);setAmt('');}}><i className="fas fa-plus"/> Add funds</button>
        </div>
      </section>;})}
    </div>}

    <div className="toolbar"><div className="ptitle">Monthly budget</div><button className="bt bp" onClick={()=>openB(null)}><i className="fas fa-plus"/> Add category</button></div>
    <div className="bento">
      <section className="gc s5" style={{display:'flex',flexDirection:'column',alignItems:'center'}}>
        <div style={{position:'relative',width:200,height:200}}>
          <svg width="200" height="200" viewBox="0 0 200 200" style={{transform:'rotate(-90deg)'}}>
            <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(96,165,250,.08)" strokeWidth="26"/>
            {total>0?budgets.map((b,i)=>{const fr=(+b.limit||0)/total;const el=<circle key={b.id} cx="100" cy="100" r={R} fill="none" stroke={PIE[i%PIE.length]} strokeWidth="26" strokeDasharray={(fr*C)+' '+C} strokeDashoffset={-acc*C}/>;acc+=fr;return el;}):null}
          </svg>
          <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',textAlign:'center'}}><div><div className="big" style={{fontSize:'1.8rem'}}>{peso(total)}</div><div className="mute" style={{fontSize:'.66rem'}}>per month</div></div></div>
        </div>
        <div style={{width:'100%',marginTop:16}}>
          <label className="mute" style={{fontSize:'.7rem'}}>Monthly income</label>
          <input className="inp" type="number" inputMode="decimal" value={income||''} placeholder="₱0" onChange={e=>setIncome(+e.target.value||0)} style={{marginTop:5}}/>
          {+income?<div style={{fontSize:'.8rem',marginTop:8,color:left<0?'#f87171':'var(--b5)'}}>{left<0?peso(-left)+' over your income':peso(left)+' not yet assigned'}</div>:null}
        </div>
      </section>
      <section className="gc s7" style={{gridColumn:'span 7'}}>
        <CardHead icon="fa-wallet" title="Where it goes" meta={budgets.length+' categories'}/>
        {budgets.map((b,i)=><div key={b.id} className="row">
          <span style={{width:12,height:12,borderRadius:4,background:PIE[i%PIE.length],flexShrink:0}}/>
          <span className="tx">{b.category}</span>
          <span className="mute" style={{fontSize:'.74rem',width:40,textAlign:'right'}}>{pct(b.limit,total)}%</span>
          <span className="big" style={{fontSize:'1.15rem',width:96,textAlign:'right'}}>{peso(b.limit)}</span>
          <button className="ib" onClick={()=>openB(b)} aria-label="Edit"><i className="fas fa-pen"/></button>
        </div>)}
        {budgets.length===0?<div className="empty">Add categories like Food, Transport and Bills to see how your month splits.</div>:null}
      </section>
    </div>

    <Mod open={!!addId} onClose={()=>setAddId(null)} title="Add funds">
      <div className="fld"><label>Amount</label><input className="inp" type="number" inputMode="decimal" autoFocus value={amt} placeholder="₱" onChange={e=>setAmt(e.target.value)}/></div>
      <button className="bt bp" style={{width:'100%'}} onClick={()=>{if(+amt){setSavings(savings.map(x=>x.id===addId?{...x,cur:(+x.cur||0)+(+amt)}:x));}setAddId(null);}}>Add {peso(+amt||0)}</button>
    </Mod>
    <Mod open={!!m} onClose={()=>setM(null)} title={m&&m.id?'Edit savings goal':'New savings goal'}>
      <div className="fld"><label>Goal</label><input className="inp" autoFocus value={f.title} placeholder="Emergency fund" onChange={e=>setF({...f,title:e.target.value})}/></div>
      <div className="g2"><div className="fld"><label>Target</label><input className="inp" type="number" value={f.tgt} onChange={e=>setF({...f,tgt:e.target.value})}/></div><div className="fld"><label>Saved so far</label><input className="inp" type="number" value={f.cur} onChange={e=>setF({...f,cur:e.target.value})}/></div></div>
      <button className="bt bp" style={{width:'100%'}} onClick={saveS}>{m&&m.id?'Save goal':'Create goal'}</button>
      {m&&m.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setSavings(savings.filter(x=>x.id!==m.id));setM(null);}}>Delete goal</button>:null}
    </Mod>
    <Mod open={!!bm} onClose={()=>setBm(null)} title={bm&&bm.id?'Edit category':'New budget category'}>
      <div className="fld"><label>Category</label><input className="inp" autoFocus value={bf.category} placeholder="Food" onChange={e=>setBf({...bf,category:e.target.value})}/></div>
      <div className="fld"><label>Monthly amount</label><input className="inp" type="number" value={bf.limit} onChange={e=>setBf({...bf,limit:e.target.value})}/></div>
      <button className="bt bp" style={{width:'100%'}} onClick={saveB}>{bm&&bm.id?'Save category':'Add category'}</button>
      {bm&&bm.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setBudgets(budgets.filter(x=>x.id!==bm.id));setBm(null);}}>Delete category</button>:null}
    </Mod>
  </div>;
}

/* ================= PRODUCTIVITY ================= */
function Productivity(P){
  const [sub,setSub]=useState('journal');
  return <div>
    <div className="toolbar"><div className="seg">{[['journal','fa-feather','Journal'],['notes','fa-note-sticky','Notes'],['reading','fa-book-open','Reading'],['focus','fa-hourglass-half','Focus']].map(t=><button key={t[0]} className={sub===t[0]?'on':''} onClick={()=>setSub(t[0])}><i className={'fas '+t[1]}/>{t[2]}</button>)}</div></div>
    {sub==='journal'?<Journal journal={P.journal} setJournal={P.setJournal}/>:null}
    {sub==='notes'?<Notes notes={P.notes} setNotes={P.setNotes}/>:null}
    {sub==='reading'?<Reading books={P.books} setBooks={P.setBooks}/>:null}
    {sub==='focus'?<Focus focus={P.focus} setFocus={P.setFocus}/>:null}
  </div>;
}
function Journal({journal,setJournal}){
  const [m,setM]=useState(null);const [q,setQ]=useState('');
  const open=e=>setM(e?{...e}:{id:null,date:TODAY,title:'',content:'',mood:3});
  const save=()=>{if(!m.content.trim())return;if(m.id)setJournal(journal.map(j=>j.id===m.id?m:j));else setJournal([...journal,{...m,id:uid()}]);setM(null);};
  const list=journal.filter(j=>!q||((j.title||'')+' '+(j.content||'')).toLowerCase().indexOf(q.toLowerCase())>=0).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  return <div>
    <div className="toolbar"><input className="inp" style={{maxWidth:360}} placeholder="Search your journal" value={q} onChange={e=>setQ(e.target.value)}/><button className="bt bp" onClick={()=>open(null)}><i className="fas fa-feather"/> Write today</button></div>
    {list.length===0?<div className="gc empty" style={{textAlign:'center',padding:40}}>A few lines a day adds up to a year you can reread.<br/><button onClick={()=>open(null)}>Write the first entry</button></div>:
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:14}}>
      {list.map(j=><section key={j.id} className="gc" style={{cursor:'pointer'}} onClick={()=>open(j)}>
        <div style={{display:'flex',alignItems:'center',gap:8}}><span className="mute" style={{fontSize:'.72rem'}}>{fLong(j.date)}</span>{j.mood?<span style={{marginLeft:'auto',fontSize:'.66rem',padding:'3px 8px',borderRadius:999,background:MOODC[j.mood],color:j.mood>=4?'#0b1a3a':'#fff'}}>{MOODL[j.mood]}</span>:null}</div>
        {j.title?<div style={{fontWeight:600,marginTop:6}}>{j.title}</div>:null}
        <div className="mute" style={{fontSize:'.8rem',marginTop:6,lineHeight:1.6,display:'-webkit-box',WebkitLineClamp:4,WebkitBoxOrient:'vertical',overflow:'hidden',whiteSpace:'pre-wrap'}}>{j.content}</div>
      </section>)}
    </div>}
    <Mod open={!!m} onClose={()=>setM(null)} title={m&&m.id?'Edit entry':'New entry'}>
      {m?<>
        <div className="g2"><div className="fld"><label>Date</label><input type="date" className="inp" value={m.date} onChange={e=>setM({...m,date:e.target.value})}/></div><div className="fld"><label>Title</label><input className="inp" value={m.title||''} onChange={e=>setM({...m,title:e.target.value})}/></div></div>
        <div className="fld"><label>Entry</label><textarea className="inp" rows={8} autoFocus value={m.content} onChange={e=>setM({...m,content:e.target.value})} placeholder="What happened, what you felt, what you learned."/></div>
        <div className="fld"><label>Mood</label><div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6}}>{[1,2,3,4,5].map(v=><button key={v} onClick={()=>setM({...m,mood:v})} style={{padding:'8px 0',borderRadius:10,border:'1px solid '+(m.mood===v?MOODC[v]:'var(--line)'),background:m.mood===v?MOODC[v]:'transparent',color:m.mood===v&&v>=4?'#0b1a3a':'var(--ink)',fontSize:'.7rem'}}>{MOODL[v]}</button>)}</div></div>
        <button className="bt bp" style={{width:'100%'}} onClick={save}>Save entry</button>
        {m.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setJournal(journal.filter(j=>j.id!==m.id));setM(null);}}>Delete entry</button>:null}
      </>:null}
    </Mod>
  </div>;
}
function Notes({notes,setNotes}){
  const [m,setM]=useState(null);
  const save=()=>{if(!m.title.trim()&&!m.body.trim())return;const n={...m,updated:TODAY};if(m.id)setNotes(notes.map(x=>x.id===m.id?n:x));else setNotes([...notes,{...n,id:uid()}]);setM(null);};
  return <div>
    <div className="toolbar"><span className="mute" style={{fontSize:'.82rem'}}>Lists, ideas and anything you want to keep.</span><button className="bt bp" onClick={()=>setM({id:null,title:'',body:''})}><i className="fas fa-plus"/> New note</button></div>
    {notes.length===0?<div className="gc empty" style={{textAlign:'center',padding:40}}>Grocery lists, trip ideas, quarterly goals.<br/><button onClick={()=>setM({id:null,title:'',body:''})}>Write a note</button></div>:
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(240px,1fr))',gap:14}}>
      {notes.slice().reverse().map(n=><section key={n.id} className="gc" style={{cursor:'pointer',minHeight:140}} onClick={()=>setM({...n})}>
        <div style={{fontWeight:600}}>{n.title||'Untitled'}</div>
        <div className="mute" style={{fontSize:'.8rem',marginTop:8,lineHeight:1.6,whiteSpace:'pre-wrap',display:'-webkit-box',WebkitLineClamp:5,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{n.body}</div>
      </section>)}
    </div>}
    <Mod open={!!m} onClose={()=>setM(null)} title={m&&m.id?'Edit note':'New note'}>
      {m?<>
        <div className="fld"><label>Title</label><input className="inp" autoFocus value={m.title} onChange={e=>setM({...m,title:e.target.value})}/></div>
        <div className="fld"><label>Note</label><textarea className="inp" rows={9} value={m.body} onChange={e=>setM({...m,body:e.target.value})}/></div>
        <button className="bt bp" style={{width:'100%'}} onClick={save}>Save note</button>
        {m.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setNotes(notes.filter(x=>x.id!==m.id));setM(null);}}>Delete note</button>:null}
      </>:null}
    </Mod>
  </div>;
}
function Reading({books,setBooks}){
  const [m,setM]=useState(null);
  const save=()=>{if(!m.title.trim())return;const b={...m,pages:+m.pages||0,read:Math.min(+m.read||0,+m.pages||Infinity)};if(m.id)setBooks(books.map(x=>x.id===m.id?b:x));else setBooks([...books,{...b,id:uid()}]);setM(null);};
  const finished=books.filter(b=>b.pages&&b.read>=b.pages).length;
  return <div>
    <div className="toolbar"><span style={{fontSize:'.9rem'}}><span className="big" style={{fontSize:'1.6rem'}}>{finished}</span> <span className="mute">finished of {books.length} on your list</span></span><button className="bt bp" onClick={()=>setM({id:null,title:'',author:'',pages:'',read:''})}><i className="fas fa-plus"/> Add book</button></div>
    {books.length===0?<div className="gc empty" style={{textAlign:'center',padding:40}}>Track what you're reading and how far along you are.<br/><button onClick={()=>setM({id:null,title:'',author:'',pages:'',read:''})}>Add a book</button></div>:
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:14}}>
      {books.map(b=>{const p=pct(b.read,b.pages);return <section key={b.id} className="gc" style={{display:'flex',gap:16,cursor:'pointer'}} onClick={()=>setM({...b})}>
        <div style={{width:64,height:92,borderRadius:8,background:'linear-gradient(160deg,#3b82f6,#1e3a8a)',flexShrink:0,display:'grid',placeItems:'center',color:'#dbeafe'}}><i className="fas fa-book"/></div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:600}}>{b.title}</div><div className="mute" style={{fontSize:'.76rem'}}>{b.author}</div>
          <div className="pb" style={{marginTop:14}}><div className="pf" style={{width:p+'%'}}/></div>
          <div className="mute" style={{fontSize:'.72rem',marginTop:6}}>{b.read||0} of {b.pages||'?'} pages · {p}%</div>
        </div>
      </section>;})}
    </div>}
    <Mod open={!!m} onClose={()=>setM(null)} title={m&&m.id?'Update book':'Add a book'}>
      {m?<>
        <div className="fld"><label>Title</label><input className="inp" autoFocus value={m.title} onChange={e=>setM({...m,title:e.target.value})}/></div>
        <div className="fld"><label>Author</label><input className="inp" value={m.author} onChange={e=>setM({...m,author:e.target.value})}/></div>
        <div className="g2"><div className="fld"><label>Total pages</label><input className="inp" type="number" value={m.pages} onChange={e=>setM({...m,pages:e.target.value})}/></div><div className="fld"><label>Pages read</label><input className="inp" type="number" value={m.read} onChange={e=>setM({...m,read:e.target.value})}/></div></div>
        <button className="bt bp" style={{width:'100%'}} onClick={save}>Save</button>
        {m.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setBooks(books.filter(x=>x.id!==m.id));setM(null);}}>Remove book</button>:null}
      </>:null}
    </Mod>
  </div>;
}
function Focus({focus,setFocus}){
  const PRE=[['Focus',25],['Short break',5],['Long break',15]];
  const [preset,setPreset]=useState(0);
  const [left,setLeft]=useState(25*60);
  const [run,setRun]=useState(false);
  const endRef=useRef(0);
  const total=PRE[preset][1]*60;
  useEffect(()=>{
    if(!run)return;
    endRef.current=Date.now()+left*1000;
    const iv=setInterval(()=>{
      const l=Math.max(0,Math.round((endRef.current-Date.now())/1000));
      setLeft(l);
      if(l===0){clearInterval(iv);setRun(false);if(preset===0){const cur=focus[TODAY]||0;setFocus({...focus,[TODAY]:cur+PRE[0][1]});}}
    },500);
    return()=>clearInterval(iv);
  },[run]);
  const pick=i=>{setPreset(i);setRun(false);setLeft(PRE[i][1]*60);};
  const week=Array.from({length:7},(_,i)=>addDays(TODAY,i-6));
  const maxM=Math.max(25,...week.map(d=>focus[d]||0));
  return <div className="bento">
    <section className="gc s6" style={{display:'flex',flexDirection:'column',alignItems:'center',padding:28}}>
      <div className="seg" style={{marginBottom:24}}>{PRE.map((p,i)=><button key={p[0]} className={preset===i?'on':''} onClick={()=>pick(i)}>{p[0]}</button>)}</div>
      <Ring s={220} w={12} p={pct(total-left,total)}><div><div className="big" style={{fontSize:'3.6rem'}}>{pad(Math.floor(left/60))}:{pad(left%60)}</div><div className="mute" style={{fontSize:'.74rem'}}>{PRE[preset][0]}</div></div></Ring>
      <div style={{display:'flex',gap:10,marginTop:24}}>
        <button className="bt bp" style={{minWidth:120}} onClick={()=>setRun(!run)}><i className={'fas '+(run?'fa-pause':'fa-play')}/> {run?'Pause':left<total?'Resume':'Start'}</button>
        <button className="bt ghost" onClick={()=>{setRun(false);setLeft(total);}}><i className="fas fa-rotate-left"/> Reset</button>
      </div>
    </section>
    <section className="gc s6">
      <CardHead icon="fa-hourglass-half" title="Focused time" meta={(focus[TODAY]||0)+' min today'}/>
      <div style={{display:'flex',alignItems:'flex-end',gap:10,height:180,marginTop:10}}>
        {week.map(d=>{const v=focus[d]||0;return <div key={d} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:6}}>
          <span className="mute" style={{fontSize:'.66rem'}}>{v?v+'m':''}</span>
          <div style={{width:'100%',height:Math.max(6,v/maxM*130),borderRadius:8,background:d===TODAY?'linear-gradient(180deg,#60a5fa,#2563eb)':'rgba(96,165,250,.18)'}}/>
          <span className="mute" style={{fontSize:'.66rem'}}>{parseD(d).toLocaleDateString('en',{weekday:'narrow'})}</span>
        </div>;})}
      </div>
      <div className="mute" style={{fontSize:'.74rem',marginTop:14}}>Finished focus sessions are counted automatically.</div>
    </section>
  </div>;
}

/* ================= TRACKER ================= */
function Tracker(P){
  const [sub,setSub]=useState('habits');
  return <div>
    <div className="toolbar"><div className="seg">{[['habits','fa-repeat','Habits'],['mood','fa-face-smile','Mood']].map(t=><button key={t[0]} className={sub===t[0]?'on':''} onClick={()=>setSub(t[0])}><i className={'fas '+t[1]}/>{t[2]}</button>)}</div></div>
    {sub==='habits'?<HabitGrid habits={P.habits} setHabits={P.setHabits} habitLogs={P.habitLogs} setHabitLogs={P.setHabitLogs}/>:<MoodTrack moods={P.moods} setMoods={P.setMoods}/>}
  </div>;
}
function HabitGrid({habits,setHabits,habitLogs,setHabitLogs}){
  const [ym,setYm]=useState([NOW.getFullYear(),NOW.getMonth()]);
  const [m,setM]=useState(null);
  const y=ym[0],mo=ym[1];
  const dim=new Date(y,mo+1,0).getDate();
  const days=Array.from({length:dim},(_,i)=>toI(new Date(y,mo,i+1)));
  const logged=(h,d)=>habitLogs.some(l=>l.habitId===h&&l.date===d);
  const tog=(h,d)=>{if(d>TODAY)return;if(logged(h,d))setHabitLogs(habitLogs.filter(l=>!(l.habitId===h&&l.date===d)));else setHabitLogs([...habitLogs,{habitId:h,date:d}]);};
  const shift=n=>{const d=new Date(y,mo+n,1);setYm([d.getFullYear(),d.getMonth()]);};
  const past=days.filter(d=>d<=TODAY).length;
  const monthDone=habitLogs.filter(l=>days.indexOf(l.date)>=0&&habits.some(h=>h.id===l.habitId)).length;
  const best=h=>{let b=0,c=0;const ds=habitLogs.filter(l=>l.habitId===h).map(l=>l.date).sort();let prev=null;ds.forEach(d=>{c=prev&&addDays(prev,1)===d?c+1:1;b=Math.max(b,c);prev=d;});return b;};
  const save=()=>{if(!m.name.trim())return;if(m.id)setHabits(habits.map(h=>h.id===m.id?{...h,name:m.name.trim(),icon:m.icon,priority:!!m.priority}:h));else setHabits([...habits,{id:uid(),name:m.name.trim(),icon:m.icon,priority:!!m.priority}]);setM(null);};
  return <div>
    <div className="bento" style={{marginBottom:14}}>
      <section className="gc s4"><div className="mute" style={{fontSize:'.74rem'}}>Today</div><div className="big" style={{fontSize:'2.4rem',marginTop:4}}>{habits.filter(h=>logged(h.id,TODAY)).length}<span className="mute" style={{fontSize:'1.1rem'}}> / {habits.length}</span></div></section>
      <section className="gc s4"><div className="mute" style={{fontSize:'.74rem'}}>{MOF[mo]} completion</div><div className="big" style={{fontSize:'2.4rem',marginTop:4}}>{pct(monthDone,habits.length*past)}%</div></section>
      <section className="gc s4"><div className="mute" style={{fontSize:'.74rem'}}>Total check-ins</div><div className="big" style={{fontSize:'2.4rem',marginTop:4}}>{habitLogs.length}</div></section>
    </div>
    <section className="gc">
      <div className="toolbar" style={{marginBottom:10}}>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          <button className="ib" onClick={()=>shift(-1)} aria-label="Previous month"><i className="fas fa-chevron-left"/></button>
          <b style={{minWidth:150,textAlign:'center'}}>{MOF[mo]} {y}</b>
          <button className="ib" onClick={()=>shift(1)} aria-label="Next month"><i className="fas fa-chevron-right"/></button>
        </div>
        <span className="mute" style={{fontSize:'.74rem'}}>Tap any past day to fix a missed check-in.</span>
        <button className="bt bs" onClick={()=>setM({id:null,name:'',icon:'fa-circle-check'})}><i className="fas fa-plus"/> Add habit</button>
      </div>
      <div style={{overflowX:'auto'}}>
        <table className="hb"><thead><tr><th className="nm mute" style={{fontSize:'.7rem',fontWeight:500}}>Habit</th>
          {days.map(d=>{const dt=parseD(d);return <th key={d} style={{color:d===TODAY?'var(--b4)':'var(--dim)',fontWeight:600}}><div style={{fontSize:'.55rem'}}>{dt.toLocaleDateString('en',{weekday:'narrow'})}</div><div style={{fontSize:'.72rem'}}>{dt.getDate()}</div></th>;})}
          <th className="mute" style={{fontSize:'.62rem',paddingLeft:8}}>Best</th></tr></thead>
        <tbody>{habits.map(h=><tr key={h.id}>
          <td className="nm"><button style={{background:'none',border:'none',display:'flex',alignItems:'center',gap:8,fontSize:'.82rem',color:'var(--ink)'}} onClick={()=>setM({...h,icon:h.icon&&h.icon.indexOf('fa-')===0?h.icon:'fa-circle-check'})}><i className={'fas '+(h.icon&&h.icon.indexOf('fa-')===0?h.icon:'fa-circle-check')} style={{color:'var(--b4)',width:16}}/>{h.name}{h.priority?<i className="fas fa-star" style={{color:'var(--b5)',fontSize:'.6rem'}} title="Priority"/>:null}</button></td>
          {days.map(d=>{const on=logged(h.id,d);return <td key={d}><button className={'hc'+(on?' on':'')+(d===TODAY?' td':'')} disabled={d>TODAY} onClick={()=>tog(h.id,d)} aria-label={h.name+' '+d}>{on?<i className="fas fa-check"/>:null}</button></td>;})}
          <td className="big" style={{fontSize:'1rem',paddingLeft:8}}>{best(h.id)}d</td>
        </tr>)}</tbody></table>
      </div>
    </section>
    <Mod open={!!m} onClose={()=>setM(null)} title={m&&m.id?'Edit habit':'New habit'}>
      {m?<>
        <div className="fld"><label>Name</label><input className="inp" autoFocus value={m.name} onChange={e=>setM({...m,name:e.target.value})}/></div>
        <div className="fld"><label>Icon</label><div style={{display:'grid',gridTemplateColumns:'repeat(8,1fr)',gap:6}}>{HICONS.map(ic=><button key={ic} onClick={()=>setM({...m,icon:ic})} style={{height:38,borderRadius:10,border:'1px solid '+(m.icon===ic?'var(--b4)':'var(--line)'),background:m.icon===ic?'rgba(59,130,246,.18)':'transparent',color:'var(--b4)'}}><i className={'fas '+ic}/></button>)}</div></div>
        <label style={{display:'flex',alignItems:'center',gap:10,fontSize:'.82rem',margin:'2px 0 16px',cursor:'pointer'}}>
          <Chk on={!!m.priority} onClick={e=>{e.preventDefault();setM({...m,priority:!m.priority});}} label="Priority habit"/> Priority habit <span className="mute" style={{fontSize:'.72rem'}}>(own tile on Today, first 4 shown)</span>
        </label>
        <button className="bt bp" style={{width:'100%'}} onClick={save}>{m.id?'Save habit':'Add habit'}</button>
        {m.id?<button className="bt bd" style={{width:'100%',marginTop:10}} onClick={()=>{setHabits(habits.filter(h=>h.id!==m.id));setHabitLogs(habitLogs.filter(l=>l.habitId!==m.id));setM(null);}}>Delete habit and its history</button>:null}
      </>:null}
    </Mod>
  </div>;
}
function MoodTrack({moods,setMoods}){
  const [date,setDate]=useState(TODAY);
  const [yr,setYr]=useState(Math.max(2027,NOW.getFullYear()));
  const cur=moods.find(m=>m.date===date);
  const setMood=v=>{if(date>TODAY)return;if(cur)setMoods(moods.map(m=>m.date===date?{...m,mood:v}:m));else setMoods([...moods,{date,mood:v}]);};
  const clear=()=>setMoods(moods.filter(m=>m.date!==date));
  const start=new Date(yr,0,1);const n=daysInYear(yr);
  const cells=[];for(let i=0;i<start.getDay();i++)cells.push(null);for(let i=0;i<n;i++)cells.push(toI(new Date(yr,0,1+i)));
  const weeks=[];for(let i=0;i<cells.length;i+=7)weeks.push(cells.slice(i,i+7));
  const inYear=moods.filter(m=>m.date.slice(0,4)===String(yr));
  const avg=inYear.length?(inYear.reduce((s,m)=>s+m.mood,0)/inYear.length):0;
  return <div className="bento">
    <section className="gc s4">
      <CardHead icon="fa-calendar-check" title="Log a day"/>
      <div className="fld"><label>Date</label><input type="date" className="inp" value={date} max={TODAY} onChange={e=>setDate(e.target.value)}/></div>
      <div style={{fontSize:'.86rem',margin:'4px 0 10px'}}>{fLong(date)}</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6}}>
        {[1,2,3,4,5].map(v=><button key={v} onClick={()=>setMood(v)} style={{padding:'12px 0',borderRadius:12,border:'1px solid '+(cur&&cur.mood===v?MOODC[v]:'var(--line)'),background:cur&&cur.mood===v?MOODC[v]:'rgba(13,25,52,.6)',color:cur&&cur.mood===v&&v>=4?'#0b1a3a':'var(--ink)',fontSize:'.74rem',fontWeight:600}}>{MOODL[v]}</button>)}
      </div>
      {cur?<button className="bt ghost" style={{marginTop:12}} onClick={clear}><i className="fas fa-eraser"/> Clear this day</button>:null}
    </section>
    <section className="gc s8">
      <div className="toolbar" style={{marginBottom:10}}>
        <div style={{display:'flex',alignItems:'center',gap:10}}><button className="ib" onClick={()=>setYr(yr-1)} aria-label="Previous year"><i className="fas fa-chevron-left"/></button><b className="big" style={{fontSize:'1.5rem'}}>{yr}</b><button className="ib" onClick={()=>setYr(yr+1)} aria-label="Next year"><i className="fas fa-chevron-right"/></button></div>
        <span className="mute" style={{fontSize:'.76rem'}}>{inYear.length} days logged{avg?', average '+MOODL[Math.round(avg)].toLowerCase():''}</span>
      </div>
      <div style={{overflowX:'auto',paddingBottom:6}}>
        <div style={{display:'flex',gap:3}}>{weeks.map((w,wi)=><div key={wi} style={{display:'flex',flexDirection:'column',gap:3}}>{w.map((d,di)=>{if(!d)return <span key={di} style={{width:12,height:12}}/>;const m=moods.find(x=>x.date===d);
          return <button key={di} title={fShort(d)+(m?': '+MOODL[m.mood]:'')} onClick={()=>setDate(d)} style={{width:12,height:12,padding:0,borderRadius:3,border:'none',background:m?MOODC[m.mood]:'rgba(96,165,250,.07)',outline:d===date?'2px solid #e8effb':'none',outlineOffset:1}}/>;})}</div>)}</div>
      </div>
      <div style={{display:'flex',gap:14,marginTop:12,flexWrap:'wrap'}}>{[1,2,3,4,5].map(v=><span key={v} style={{display:'flex',alignItems:'center',gap:6,fontSize:'.72rem'}} className="mute"><span style={{width:11,height:11,borderRadius:3,background:MOODC[v]}}/>{MOODL[v]}</span>)}</div>
      <div className="mute" style={{fontSize:'.72rem',marginTop:10}}>Tap a square to open that day on the left.</div>
    </section>
  </div>;
}

/* ================= SETTINGS ================= */
function AccountCard({status,user}){
  const [email,setEmail]=useState('');
  const [code,setCode]=useState('');
  const [stage,setStage]=useState('start');
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState('');
  const run=async(fn,next)=>{setBusy(true);setMsg('');try{const r=await fn();if(r&&r.error)throw r.error;if(next)setStage(next);}catch(e){setMsg(e.message||'Something went wrong. Try again.');}setBusy(false);};
  const label={synced:'Synced',syncing:'Syncing…',error:'Sync paused',signedout:'Not signed in',checking:'Checking…'}[status]||'';
  if(status==='nocfg')return <section className="gc s6">
    <CardHead icon="fa-arrows-rotate" title="Account and sync"/>
    <div className="mute" style={{fontSize:'.8rem',lineHeight:1.7}}>Sync isn't set up yet. Add your Supabase URL and anon key to <b>config.js</b>, then redeploy. Until then everything is saved on this device.</div>
  </section>;
  if(user){
    const name=(user.user_metadata&&(user.user_metadata.full_name||user.user_metadata.name))||'';
    return <section className="gc s6">
      <CardHead icon="fa-arrows-rotate" title="Account and sync" meta={label}/>
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <span className="logo-ic" style={{width:42,height:42,borderRadius:'50%',fontSize:16}}>{(name||user.email||'?').charAt(0).toUpperCase()}</span>
        <div style={{minWidth:0}}>{name?<div style={{fontWeight:600}}>{name}</div>:null}<div className="mute" style={{fontSize:'.8rem',overflow:'hidden',textOverflow:'ellipsis'}}>{user.email}</div></div>
      </div>
      <div className="mute" style={{fontSize:'.78rem',lineHeight:1.6,marginTop:12}}>{status==='error'?<>Changes are kept on this device.<br/><b style={{color:'#f87171'}}>{Sync.lastError||'Sync failed.'}</b></>:'Sign in with this same account on your iPhone and iPad and everything stays in step.'}</div>
      <div style={{display:'flex',gap:8,marginTop:14,flexWrap:'wrap'}}>
        <button className="bt bs" onClick={()=>pullAll()}><i className="fas fa-rotate"/> Sync now</button>
        <button className="bt ghost" onClick={()=>Auth.signOut()}><i className="fas fa-right-from-bracket"/> Sign out</button>
      </div>
    </section>;
  }
  return <section className="gc s6">
    <CardHead icon="fa-arrows-rotate" title="Sign in to sync" meta={label}/>
    <div className="mute" style={{fontSize:'.78rem',lineHeight:1.6,marginBottom:14}}>Use the same Gmail on your iPhone and iPad. What's already on this device is kept and uploaded.</div>
    <button className="bt" style={{width:'100%',background:'#fff',color:'#1f2937',padding:'11px 15px'}} disabled={busy} onClick={()=>run(()=>Auth.google())}><i className="fab fa-google" style={{color:'#4285f4'}}/> Continue with Google</button>
    <div className="mute" style={{textAlign:'center',fontSize:'.7rem',margin:'12px 0'}}>or get a code by email</div>
    {stage==='start'?<div style={{display:'flex',gap:8}}>
      <input className="inp" type="email" inputMode="email" autoComplete="email" placeholder="you@gmail.com" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&email)run(()=>Auth.sendCode(email.trim()),'code');}}/>
      <button className="bt bs" disabled={busy||!email} onClick={()=>run(()=>Auth.sendCode(email.trim()),'code')}>Send code</button>
    </div>:<div>
      <div style={{fontSize:'.78rem',marginBottom:8}}>Enter the 6-digit code sent to <b>{email}</b>.</div>
      <div style={{display:'flex',gap:8}}>
        <input className="inp" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="123456" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))} onKeyDown={e=>{if(e.key==='Enter'&&code)run(()=>Auth.verify(email.trim(),code));}}/>
        <button className="bt bp" disabled={busy||code.length<6} onClick={()=>run(()=>Auth.verify(email.trim(),code))}>Sign in</button>
      </div>
      <button className="more-btn" onClick={()=>{setStage('start');setCode('');}}>Use a different email</button>
    </div>}
    {msg?<div style={{color:'#f87171',fontSize:'.76rem',marginTop:10}}>{msg}</div>:null}
  </section>;
}
function ConnectedCalendars({user,feeds,setFeeds,cache,refresh,busy}){
  const [name,setName]=useState('');
  const [url,setUrl]=useState('');
  const [color,setColor]=useState(FEED_COLORS[0]);
  const [err,setErr]=useState('');
  const [help,setHelp]=useState(false);
  const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' h ago';};
  const add=()=>{
    const u=url.trim();
    if(!/^(https|webcal):\/\//i.test(u)){setErr('Paste a link that starts with https:// or webcal://');return;}
    if(feeds.some(f=>normFeedUrl(f.url)===normFeedUrl(u))){setErr('That calendar is already connected.');return;}
    const n=name.trim()||(/google/i.test(u)?'Google':/icloud/i.test(u)?'iCloud':'Calendar');
    setFeeds([...feeds,{id:uid(),name:n,url:u,color,on:true}]);
    setName('');setUrl('');setErr('');setColor(FEED_COLORS[(feeds.length+1)%FEED_COLORS.length]);
  };
  return <section className="gc s12">
    <CardHead icon="fa-calendar-plus" title="Connected calendars" meta={feeds.length?(busy?'Refreshing…':'Refresh'):undefined} onMeta={feeds.length&&!busy?()=>refresh(true):undefined}/>
    {!user?<div className="mute" style={{fontSize:'.8rem',lineHeight:1.6}}>Sign in above to show your Google and iOS calendars here.</div>:<>
      {feeds.map(f=>{const c=cache[f.id]||{};return <div key={f.id} className="row">
        <span style={{width:12,height:12,borderRadius:4,background:f.color,flexShrink:0}}/>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:'.86rem',fontWeight:600}}>{f.name}</div>
          <div style={{fontSize:'.7rem',color:c.err?'#f87171':'var(--mute)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.err?c.err:c.at?(c.events||[]).length+' events · updated '+ago(c.at):'Loading…'}</div>
        </div>
        <div style={{display:'flex',gap:4}}>{FEED_COLORS.map(col=><button key={col} onClick={()=>setFeeds(feeds.map(x=>x.id===f.id?{...x,color:col}:x))} aria-label="Color" style={{width:16,height:16,borderRadius:5,border:f.color===col?'2px solid #fff':'none',background:col,padding:0}}/>)}</div>
        <Chk on={f.on!==false} onClick={()=>setFeeds(feeds.map(x=>x.id===f.id?{...x,on:x.on===false}:x))} label={'Show '+f.name}/>
        <button className="ib" onClick={()=>setFeeds(feeds.filter(x=>x.id!==f.id))} aria-label={'Remove '+f.name}><i className="fas fa-trash-can"/></button>
      </div>;})}
      <div style={{display:'grid',gridTemplateColumns:'160px minmax(0,1fr) auto auto',gap:8,alignItems:'center',marginTop:feeds.length?14:0}} className="feed-add">
        <input className="inp" placeholder="Name (e.g. Google)" value={name} onChange={e=>setName(e.target.value)}/>
        <input className="inp" placeholder="Paste the private iCal / webcal link" value={url} onChange={e=>{setUrl(e.target.value);setErr('');}} onKeyDown={e=>{if(e.key==='Enter')add();}}/>
        <div style={{display:'flex',gap:4}}>{FEED_COLORS.map(col=><button key={col} onClick={()=>setColor(col)} aria-label="Pick color" style={{width:20,height:20,borderRadius:6,border:color===col?'2px solid #fff':'none',background:col,padding:0}}/>)}</div>
        <button className="bt bp" onClick={add}><i className="fas fa-plus"/> Connect</button>
      </div>
      {err?<div style={{color:'#f87171',fontSize:'.76rem',marginTop:8}}>{err}</div>:null}
      <button className="more-btn" style={{marginTop:8}} onClick={()=>setHelp(!help)}><i className={'fas '+(help?'fa-chevron-up':'fa-circle-question')}/> Where do I find the link?</button>
      {help?<div className="g2" style={{marginTop:8,fontSize:'.78rem',lineHeight:1.7}}>
        <div style={{padding:12,borderRadius:12,background:'rgba(13,25,52,.55)',border:'1px solid var(--line)'}}>
          <b>Google Calendar</b> (on a computer)<br/>
          Settings (gear) → click your calendar on the left → <b>Integrate calendar</b> → copy <b>Secret address in iCal format</b>.<br/>
          <span className="mute">Do this for each Google calendar you want, e.g. Work and Personal.</span>
        </div>
        <div style={{padding:12,borderRadius:12,background:'rgba(13,25,52,.55)',border:'1px solid var(--line)'}}>
          <b>iPhone / iCloud Calendar</b><br/>
          Calendar app → <b>Calendars</b> → tap ⓘ next to a calendar → turn on <b>Public Calendar</b> → <b>Share Link…</b> → Copy.<br/>
          <span className="mute">If your iPhone calendars are Google ones, use the Google link instead.</span>
        </div>
      </div>:null}
      <div className="mute" style={{fontSize:'.72rem',marginTop:10}}>Read-only: events show in your calendar and today's plan. Edit them in Google or iOS Calendar. Updates every 15 minutes while the app is open.</div>
    </>}
  </section>;
}

function Settings({userName,setUserName,status,user,all,setters,feeds,setFeeds,calCache,refreshCals,calBusy}){
  const fileRef=useRef();
  const exportData=()=>{const b=new Blob([JSON.stringify(all,null,2)],{type:'application/json'});const u=URL.createObjectURL(b);const a=document.createElement('a');a.href=u;a.download='2027-backup-'+TODAY+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);};
  const importData=e=>{const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=ev=>{try{const d=JSON.parse(ev.target.result);Object.keys(d).forEach(k=>{if(setters[k])setters[k](d[k]);});alert('Backup restored.');}catch(err){alert('That file is not a 2027 backup.');}};r.readAsText(file);e.target.value='';};
  const [confirmClear,setConfirmClear]=useState(false);
  return <div className="bento">
    <section className="gc s6">
      <CardHead icon="fa-user" title="Profile"/>
      <div className="fld"><label>Your name</label><input className="inp" value={userName} placeholder="Lloyd" onChange={e=>setUserName(e.target.value)}/></div>
      <div className="mute" style={{fontSize:'.74rem'}}>Used on the opening screen and in your daily greeting.</div>
    </section>
    <AccountCard status={status} user={user}/>
    <ConnectedCalendars user={user} feeds={feeds} setFeeds={setFeeds} cache={calCache} refresh={refreshCals} busy={calBusy}/>
    <section className="gc s6">
      <CardHead icon="fa-mobile-screen-button" title="Use it like an app"/>
      <div className="mute" style={{fontSize:'.8rem',lineHeight:1.7}}>On iPhone or iPad, open this site in Safari, tap Share, then Add to Home Screen. Sign in from the home-screen app itself, since iOS keeps it separate from Safari.</div>
    </section>
    <section className="gc s6">
      <CardHead icon="fa-database" title="Your data"/>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        <button className="bt bs" onClick={exportData}><i className="fas fa-download"/> Export backup</button>
        <button className="bt bs" onClick={()=>fileRef.current&&fileRef.current.click()}><i className="fas fa-upload"/> Restore backup</button>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{display:'none'}} onChange={importData}/>
        {!confirmClear?<button className="bt bd" onClick={()=>setConfirmClear(true)}><i className="fas fa-trash-can"/> Clear everything</button>:
        <button className="bt bd" onClick={()=>{Object.keys(setters).forEach(k=>setters[k](DEFAULTS[k]));setConfirmClear(false);}}><i className="fas fa-triangle-exclamation"/> Tap again to erase all data</button>}
      </div>
      <div className="mute" style={{fontSize:'.72rem',marginTop:10}}>Clearing while signed in also clears your synced copy.</div>
    </section>
  </div>;
}

/* ================= APP ================= */
const DEFAULTS={userName:'',goals:[],tasks:[],habits:DH,habitLogs:[],funGoals:[],funCats:DEF_FUNCATS,journal:[],notes:[],books:[],moods:[],savingsGoals:[],budgets:[],income:0,focus:{},calFeeds:[]};
function App(){
  const [page,setPage]=useState('today');
  const [splash,setSplash]=useState(true);
  const [status,setStatus]=useState('checking');
  const [user,setUser]=useState(null);
  const [calCache,setCalCache]=useState(()=>CalCache.get());
  const [calBusy,setCalBusy]=useState(false);
  const S={};KEYS.forEach(k=>{S[k]=useStore(k,DEFAULTS[k]);});
  const v=k=>S[k][0], st=k=>S[k][1];
  useEffect(()=>{Sync.defaults=DEFAULTS;startSync(setStatus,setUser);},[]);
  const feedsRef=useRef([]);feedsRef.current=Array.isArray(S.calFeeds[0])?S.calFeeds[0]:[];
  const refreshCals=async force=>{
    if(!Sync.uid)return;
    const feeds=feedsRef.current,cache=CalCache.get();
    setCalBusy(true);
    for(const f of feeds){
      const c=cache[f.id];
      if(!force&&c&&c.url===f.url&&c.at&&Date.now()-c.at<15*60e3)continue;
      try{cache[f.id]={at:Date.now(),url:f.url,events:await fetchFeed(f),err:''};}
      catch(e){cache[f.id]={at:Date.now(),url:f.url,events:(c&&c.url===f.url&&c.events)||[],err:e.message||'Could not load this calendar.'};}
      CalCache.set(cache);setCalCache({...cache});
    }
    Object.keys(cache).forEach(id=>{if(!feeds.some(f=>f.id===id))delete cache[id];});
    CalCache.set(cache);setCalCache({...cache});setCalBusy(false);
  };
  const feedSig=feedsRef.current.map(f=>f.id+'|'+f.url).join(',');
  useEffect(()=>{if(user)refreshCals(false);},[user&&user.id,feedSig]);
  useEffect(()=>{
    const iv=setInterval(()=>refreshCals(false),15*60e3);
    const vis=()=>{if(document.visibilityState==='visible')refreshCals(false);};
    document.addEventListener('visibilitychange',vis);
    return()=>{clearInterval(iv);document.removeEventListener('visibilitychange',vis);};
  },[]);
  useEffect(()=>{
    if(LS.get('migr_ph'))return;
    const hs=Array.isArray(S.habits[0])?S.habits[0]:[];
    if(hs.some(h=>h.priority)){LS.set('migr_ph',1);return;}
    const want=[['Exercise','fa-dumbbell',['exercise']],['Drink meds','fa-pills',['drink meds','meds','medicine']],['Hair care','fa-scissors',['hair care','haircare']],['Skin care','fa-spa',['skin care','skincare']]];
    let next=hs.map(h=>({...h}));
    want.forEach(w=>{const i=next.findIndex(h=>w[2].indexOf(String(h.name).toLowerCase())>=0);if(i>=0)next[i]={...next[i],name:w[0],icon:w[1],priority:true};else next.push({id:uid(),name:w[0],icon:w[1],priority:true});});
    const ord=n=>want.findIndex(w=>w[0]===n);next=next.filter(h=>h.priority).sort((a,b)=>ord(a.name)-ord(b.name)).concat(next.filter(h=>!h.priority));
    LS.set('migr_ph',1);S.habits[1](next);
  },[]);
  const savings=(Array.isArray(v('savingsGoals'))?v('savingsGoals'):[]).map(g=>({...g,tgt:g.tgt!=null?g.tgt:(g.targetAmount||0),cur:g.cur!=null?g.cur:(g.currentAmount||0)}));
  const habits=(v('habits')||[]).map(h=>({...h,icon:h.icon&&String(h.icon).indexOf('fa-')===0?h.icon:'fa-circle-check'}));
  const nav=p=>{setPage(p);setSplash(false);window.scrollTo(0,0);};
  const events=[];feedsRef.current.forEach(f=>{if(f.on===false)return;const c=calCache[f.id];if(c&&c.url===f.url&&Array.isArray(c.events))c.events.forEach(e=>events.push({...e,color:f.color,cal:f.name}));});
  const goals=v('goals'),funGoals=v('funGoals'),habitLogs=v('habitLogs'),moods=v('moods');
  const big=goals.filter(g=>!g.parentId);
  const doneBig=big.filter(g=>goalPct(goals,g.id)===100).length;
  const tm=moods.find(m=>m.date===TODAY);
  const stats=[
    {value:(NOW.getFullYear()<2027?Math.ceil((new Date(2027,0,1)-NOW)/864e5)+'d':pct(doy(NOW),365)+'%'),label:NOW.getFullYear()<2027?'until 2027':'of the year',color:'#93c5fd'},
    {value:doneBig+'/'+big.length,label:'goals done',color:'#60a5fa'},
    {value:funGoals.filter(f=>f.completed).length+'/100',label:'fun goals',color:'#3b82f6'},
    {value:habits.filter(h=>habitLogs.some(l=>l.habitId===h.id&&l.date===TODAY)).length+'/'+habits.length,label:'habits today',color:'#93c5fd'},
    {value:peso(savings.reduce((s,g)=>s+(+g.cur||0),0)),label:'saved',color:'#60a5fa'},
    {value:tm?MOODL[tm.mood]:'—',label:'mood today',color:'#3b82f6'},
    {value:String(v('journal').length),label:'journal entries',color:'#93c5fd'},
    {value:String(habitLogs.length),label:'check-ins',color:'#60a5fa'}];
  const all={};KEYS.forEach(k=>all[k]=v(k));
  const setters={};KEYS.forEach(k=>setters[k]=st(k));
  return <div>
    {splash?<Splash onNav={nav} stats={stats} userName={v('userName')}/>:null}
    <header className="tn"><div className="tn-in">
      <button className="logo" onClick={()=>setSplash(true)} aria-label="Show overview"><span className="logo-ic"><i className="fas fa-star"/></span><b>2027</b></button>
      <nav className="pills">{TABS.map(t=><button key={t.id} className={'pill-t'+(page===t.id?' on':'')} onClick={()=>nav(t.id)}><i className={'fas '+t.ic}/>{t.l}</button>)}</nav>
      <div className="clock"><b>{NOW.toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'}).toLowerCase()}</b><small>{NOW.toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric'})}</small></div>
      {status!=='nocfg'?<button className={'acct'+(user?' in':'')} onClick={()=>nav('settings')} aria-label={user?'Account':'Sign in'} title={user?(user.email+' · '+status):'Sign in to sync'}>
        {user?<><span>{((user.user_metadata&&user.user_metadata.full_name)||user.email||'?').charAt(0).toUpperCase()}</span>{status==='error'?<i className="fas fa-circle acct-dot err"/>:status==='syncing'?<i className="fas fa-circle acct-dot"/>:null}</>:<><i className="fab fa-google"/><b>Sign in</b></>}
      </button>:null}
    </div></header>
    <main className="pg">
      {page==='today'?<Today tasks={v('tasks')} setTasks={st('tasks')} habits={habits} habitLogs={habitLogs} setHabitLogs={st('habitLogs')} goals={goals} funGoals={funGoals} notes={v('notes')} journal={v('journal')} moods={moods} setMoods={st('moods')} savings={savings} focus={v('focus')} events={events} nav={nav} userName={v('userName')}/>:null}
      {page==='calendar'?<Calendar tasks={v('tasks')} setTasks={st('tasks')} events={events} feeds={feedsRef.current} setFeeds={st('calFeeds')} nav={nav}/>:null}
      {page==='goals'?<GoalsPage goals={goals} setGoals={st('goals')} funGoals={funGoals} setFunGoals={st('funGoals')} funCats={v('funCats')} setFunCats={st('funCats')} savings={savings} setSavings={st('savingsGoals')} budgets={v('budgets')} setBudgets={st('budgets')} income={v('income')} setIncome={st('income')}/>:null}
      {page==='productivity'?<Productivity journal={v('journal')} setJournal={st('journal')} notes={v('notes')} setNotes={st('notes')} books={v('books')} setBooks={st('books')} focus={v('focus')} setFocus={st('focus')}/>:null}
      {page==='tracker'?<Tracker habits={habits} setHabits={st('habits')} habitLogs={habitLogs} setHabitLogs={st('habitLogs')} moods={moods} setMoods={st('moods')}/>:null}
      {page==='settings'?<Settings userName={v('userName')} setUserName={st('userName')} status={status} user={user} all={all} setters={setters} feeds={feedsRef.current} setFeeds={st('calFeeds')} calCache={calCache} refreshCals={refreshCals} calBusy={calBusy}/>:null}
    </main>
  </div>;
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
