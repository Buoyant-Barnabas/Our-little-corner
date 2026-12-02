/* Our Little Corner v2. Needs config.js (Supabase) for accounts; games work offline too. */
(() => {
const cfg = window.OLC_CONFIG || {};
if(!cfg.PARTNER_NAME||/^jesufolakunmi$/i.test(cfg.PARTNER_NAME)) cfg.PARTNER_NAME="Firdaus";
const fixName=n=>/^jesufolakunmi$/i.test(n||"")?"Firdaus":n;
const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR-PROJECT") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE");
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const S = { sb:null, user:null, profile:null, space:null, partner:null, role:null, tasks:[], mode:"signin", page:"home", demo:false, loadedFor:null, channel:null };
const pick = a => a[Math.floor(Math.random()*a.length)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = { get(k,d){try{return JSON.parse(localStorage.getItem("olc."+k))??d}catch{return d}}, set(k,v){try{localStorage.setItem("olc."+k,JSON.stringify(v))}catch{}} };
const toast = m => { const e=document.createElement("div"); e.className="toast"; e.textContent=/failed to fetch|networkerror|load failed/i.test(m)?"Cannot reach the server right now. Check your internet and try again. If it keeps happening, open check.html on your site and send me the result.":/permission denied|schema cache|could not find the (table|function)/i.test(m)?m+" — run the latest supabase/schema.sql in Supabase.":m; $("#toast-region").append(e); setTimeout(()=>e.remove(),4200); };
const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const _my = () => S.demo ? cfg.OWNER_NAME||"You" : S.profile?.display_name || S.user?.email?.split("@")[0] || "friend";
const _her = () => S.partner?.display_name || (S.isAdmin ? (S.space?.guest_name || cfg.PARTNER_NAME) : S.hostName) || (S.demo ? cfg.PARTNER_NAME : null) || "your friend";

const myName=()=>fixName(_my()), herName=()=>fixName(_her());
const ring=(p,t)=>`<svg viewBox="0 0 36 36" width="42" height="42" role="img" aria-label="${p}%"><circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--line)" stroke-width="3.2"/><circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--blue)" stroke-width="3.2" stroke-linecap="round" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 18 18)"/><text x="18" y="21.3" text-anchor="middle" font-size="${String(t??p).length>3?7:9}" font-weight="800" fill="currentColor">${t??p+"%"}</text></svg>`;
const featOn=k=>!((S.space&&S.space.features&&S.space.features.off)||[]).includes(k);
const NAV = [["home","⌂","Home","HOME"],["chat","💬","Chat","CHAT"],["journal","📖","Journal & Jar","JOURNAL"],["polls","🗳️","Polls","POLLS"],["playroom","✧","Playroom","PLAYROOM"],["conversation","☷","Conversation Room","CONVERSATION ROOM"],["surprises","✦","Little Surprises","LITTLE SURPRISES"],["challenges","✳","Challenge Board","CHALLENGE BOARD"],["thinktank","⌘","Think Tank","THINK TANK"],["capsule","◷","Time Capsule","TIME CAPSULE"],["archive","▧","Our Archive","OUR ARCHIVE"],["rooms","🗝️","Rooms","ROOMS"]];
const Q0 = ["What is something small that made you smile recently?","What skill would you love to become unexpectedly good at?","Which place would you revisit just to experience it again?","What is one opinion you have changed your mind about?","What does a genuinely restful day look like to you?","If you could preserve one ordinary moment, what would it be?","What is something you wish more people were curious about?","What was the best meal you ever had, and who was there?","What song instantly changes your mood?","What is a tiny habit that makes your day better?","When did you last laugh until it hurt?","What would you do with a free day and no phone?","What is something you are proud of that nobody noticed?","Which year of your life would you replay, and why?","What is one thing you want us to do together this year?"];
const WYR = [["Travel to the past","Travel to the future"],["Always be 10 minutes early","Always be 10 minutes late"],["Live by the ocean","Live in the mountains"],["Never use social media again","Never watch a movie again"],["Be able to fly","Be able to read minds"],["Have unlimited books","Have unlimited music"],["Eat your favourite meal every day","Try a new meal every day"],["Have a rooftop garden","Have a home library"],["Know how you'll die","Know when you'll die"],["Speak every language","Play every instrument"]];
const FORTUNES = ["A pleasant surprise is waiting for you this week.","Someone is thinking of you right now.","Small steps today become big stories later.","Your next good idea will arrive during a walk.","Kindness shared is joy doubled.","The best chapter is the one you are writing now.","Say the nice thing out loud today."];
const ACTIVITIES = ["Send a voice note","Share a song you love","Describe your day in 3 emojis","Plan an imaginary trip","Share a photo of something blue","Teach the other a new word","Write a two-line poem","Tell a favourite childhood memory"];
const CHALLENGES = [["Compliment Day","Give the other person three genuine compliments."],["Gratitude Duo","Each name 3 things you are grateful for today."],["Blue Hour","Share a photo of something blue you see today."],["New Word","Learn a new word and use it in a message."],["Memory Lane","Send a favourite memory from last year."]];
const WORDS = ["MOONLIGHT","SAPPHIRE","ADVENTURE","FRIENDSHIP","LANTERN","HORIZON","MEMORY","LAUGHTER","COMPASS","BLUEBIRD","SUNSET","GARDEN","MELODY","JOURNEY","FIREFLY"];
const SOON = { thinktank:["The Think Tank","Two minds, one mystery.","Escape rooms, detective cases, crosswords and story-building."], capsule:["The Time Capsule","A message for a future day.","Write a private letter, choose a reveal date, and have it emailed. Needs the Resend setup in the README before it can be trusted."], archive:["Our Archive","A home for things worth keeping.","Save shared moments, photos, songs, quotes and little firsts."] };


/* ---------- big question banks + non-repeating random picks ---------- */
const shuffle=a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
function nextOf(key,arr){ let st=store.get("bag."+key,null); if(!st||st.n!==arr.length||!st.o.length) st={n:arr.length,o:shuffle(arr.map((_,i)=>i))}; const i=st.o.pop(); store.set("bag."+key,st); return arr[i]; }
const L=x=>x.split("|"), cap=x=>x[0].toUpperCase()+x.slice(1);
const FAV=L("childhood memory|dream holiday|comfort food|song right now|proudest moment|biggest dream|smell in the world|season|gift you ever received|place to relax|movie of all time|way to spend a Sunday|childhood game|thing about your hometown|late-night snack|compliment to receive|book or story|memory of us|app on your phone|word in the world");
const DOS=L("cook a new dish together|watch the sunrise|take a road trip|build a blanket fort|learn a dance|write each other letters|visit a night market|have a picnic in the rain|try a new sport|stay up all night talking|adopt a pet|plant a garden|go to a concert|take a train somewhere random|swap playlists for a week|visit the ocean|bake something silly|go stargazing|try a pottery class|do a no-phone weekend");
const LAST=L("laughed until you cried|felt truly proud of yourself|did something brave|felt completely at peace|surprised yourself|cried happy tears|learned something new|helped a stranger|felt homesick|danced like nobody was watching|woke up excited|felt grateful for me");
const WHOM=L("your future self|your younger self|a stranger on a train|your favourite teacher|your best friend");
const QBANK=[...FAV.flatMap(a=>[`What is your favourite ${a}, and why?`,`What does your favourite ${a} say about you?`]),...DOS.flatMap(a=>[`If we could ${a} tomorrow, how would you plan it?`,`Who would you most want to ${a} with, besides me?`]),...LAST.map(a=>`When did you last feel like you ${a}? What happened?`),...L("morning|birthday|weekend|dinner|rainy day|first date|road trip|celebration|lazy evening|adventure").map(a=>`Describe your perfect ${a}.`),...WHOM.flatMap(w=>[`What would you ask ${w}?`,`What would you thank ${w} for?`,`What would you tell ${w}?`])];
const QUESTIONS=[...Q0,...QBANK];
const TRQ=[...L("What is your most embarrassing moment?|What is something you have never told anyone?|What is your biggest fear?|Who was your first crush?|What is a habit you wish you could drop?|What do you secretly love that others find odd?|What is the best compliment you ever got?|What is one thing you would change about your past?|What is your guilty-pleasure song?|What made you smile about me this week?|What lie did you tell most recently?|What is your most irrational fear?|What is the silliest thing you cried about?|What do you do when you are alone that nobody knows?|What is a dream you gave up on?"),...L("embarrassing|silly|brave|kind|reckless|romantic|nervous|proud|weird|funny|sneaky|generous").map(a=>`What is the most ${a} thing you have ever done?`),...LAST.map(a=>`Be honest: when did you last feel like you ${a}?`),...FAV.slice(0,10).map(a=>`Tell the truth: what is your real favourite ${a}?`)];
const WP=L("live by the sea|live in the mountains|have a rooftop garden|have a home library|travel the world|have a cozy cabin|be able to fly|read minds|talk to animals|never feel cold|pause time|teleport anywhere|always know the right words|speak every language|play any instrument|have a personal chef|have unlimited books|have unlimited music|live in a treehouse|live on a boat|see the future|relive any day|be famous|be anonymous|have a pet dragon|have a time machine|never need sleep|own a bakery|own a café|have endless summer|have endless winter|sing beautifully|dance beautifully|cook like a chef|paint like a master|run a marathon|have a movie night every day|live in a tiny house|live in a castle|never lose your keys");
function wyrPair(){ const [a,b]=shuffle(WP); return [cap(a),cap(b)]; }
const WORDLIST=L("river|stone|window|garden|silver|market|bridge|summer|candle|ocean|forest|pillow|button|rocket|jacket|orange|pencil|mirror|blanket|island|thunder|puzzle|ribbon|saddle|basket|cherry|dolphin|feather|harvest|lantern|meadow|nectar|pebble|quiet|rabbit|shadow|temple|velvet|wander|yellow|zipper|anchor|breeze|cactus|dancer|ember|flame|glimmer|harbor|ivory|jungle|kitten|lemon|marble|noodle|orchid|pepper|quartz|robin|sunset|tulip|umbrella|violet|willow|walnut|cookie|dragon|engine|fiddle|guitar|hammer|iceberg|jigsaw|kettle|ladder|magnet|napkin|oyster|parrot|pocket|quilt|radio|spoon|tunnel|unicorn|voyage|whistle|yogurt|zebra|bright|gentle|happy|clever|brave|calm|swift|warm");
const NOUNS=L("apple|house|tree|sun|moon|star|cat|dog|fish|bird|flower|car|boat|plane|train|bike|umbrella|key|clock|book|cup|pizza|cake|ice cream|heart|rainbow|cloud|mountain|beach|castle|crown|guitar|piano|camera|phone|laptop|shoe|hat|glasses|ring|balloon|candle|gift|snowman|robot|rocket|dragon|butterfly|bee|turtle|elephant|giraffe|lion|monkey|penguin|owl|rabbit|horse|cow|pig|strawberry|banana|watermelon|carrot|burger|coffee|tea|bread|egg|lantern|bridge|tent|campfire|island|volcano|lighthouse|windmill|kite|drum|violin|microphone|trophy|medal|diamond|mirror|ladder|bed|chair|lamp|door|window|bottle|bucket|scissors|pencil|paintbrush|snowflake|lightning|waterfall");
const CHARW=[...NOUNS,...L("dancing|sleeping|swimming|cooking|singing|running|reading|painting|laughing|flying|climbing|fishing|first kiss|birthday party|road trip|rainy day|movie night")];
const WORD5=L("BLUES|NIGHT|HEART|SMILE|DREAM|LIGHT|MUSIC|SWEET|PEACE|BRAVE|OCEAN|STARS|LAUGH|TRUST|DANCE|HAPPY|MAGIC|CLOUD|FLAME|GRACE|BEACH|BREAD|CANDY|CHAIR|CLOCK|DAISY|EARTH|FAIRY|FRUIT|GLASS|GREEN|HONEY|JOLLY|LEMON|LUCKY|MANGO|MAPLE|NOBLE|PAINT|PEARL|PIANO|PLANT|QUEEN|RIVER|ROBIN|ROSES|SHINE|SKATE|SLEEP|SOUND|SPARK|STORY|SUNNY|TIGER|TOAST|TULIP|UNITY|VOICE|WATER|WHALE|WORLD|YOUTH|ZEBRA|AMBER|BLOOM|CHARM|CORAL|CRISP|EAGLE|FLORA|GLOWS|HOUSE|IVORY|JEWEL|KITES|LILAC|MOUSE|OLIVE|PANDA|QUIET|RADIO|SALAD|TEARS|UMBRA|VIVID|WALTZ");
const WORDS2=L("MOUNTAIN|BUTTERFLY|CHOCOLATE|SUNFLOWER|RAINBOW|STARLIGHT|TREASURE|ELEPHANT|PINEAPPLE|WATERFALL|FIREWORKS|BLUEBERRY|MIDNIGHT|SNOWFLAKE|STRAWBERRY|KALEIDOSCOPE|SERENADE|CHAMPAGNE|ADVENTURE|HAPPINESS|LAUGHTER|COMPANION|DESTINATION|HOLIDAY|MARSHMALLOW|PARADISE|SYMPHONY|TELESCOPE|UNIVERSE|VOLCANO|WONDERFUL|XYLOPHONE|YESTERDAY|ZEPPELIN|BIRTHDAY|CARNIVAL|DAYDREAM|EVERGREEN|FRIENDSHIP|GINGERBREAD");
const KNOW=[...FAV.map(a=>"favourite "+a),...L("biggest fear|hidden talent|dream job|pet peeve|first thought in the morning|go-to karaoke song|lucky number|celebrity crush|weirdest food you like|superpower you want")];
const WHO=L("a sleepy fox|two lost travellers|a shy dragon|a retired astronaut|a girl with a lantern|a boy and his robot|a talking cat|a lighthouse keeper|a street musician|a tiny cloud|a clumsy wizard|a runaway balloon"), DID=L("found a map|heard a strange song|opened a tiny door|missed the last train|baked a magic cake|discovered a secret garden|lost a golden key|met a stranger|followed a glowing path|woke up on the moon|received a mysterious letter|learned to fly"), WHERE=L("in an old library|beside a silver river|on top of a hill|inside a snow globe|at midnight|under a purple sky|in a quiet village|at the edge of the sea|inside a giant clock|in a hot-air balloon|behind the market|on a floating island");
const opener=()=>`${cap(pick(WHO))} ${pick(DID)} ${pick(WHERE)}.`;
const TQ0=[["Largest planet?",["Mars","Jupiter","Venus","Earth"],1],["How many continents?",["5","6","7","8"],2],["Capital of Nigeria?",["Lagos","Abuja","Kano","Ibadan"],1],["Chemical symbol for water?",["H2O","CO2","O2","NaCl"],0],["Fastest land animal?",["Lion","Horse","Cheetah","Leopard"],2],["Days in a leap year?",["365","366","364","367"],1],["Blue + yellow makes?",["Green","Purple","Orange","Brown"],0],["Smallest prime number?",["0","1","2","3"],2],["Capital of France?",["Rome","Paris","Madrid","Berlin"],1],["Capital of Ghana?",["Accra","Lagos","Nairobi","Dakar"],0],["Capital of Japan?",["Seoul","Beijing","Tokyo","Osaka"],2],["Largest ocean?",["Atlantic","Indian","Arctic","Pacific"],3],["How many sides has a hexagon?",["5","6","7","8"],1],["Which planet is the Red Planet?",["Venus","Mars","Saturn","Mercury"],1],["How many minutes in two hours?",["100","120","140","90"],1],["Which gas do plants absorb?",["Oxygen","Nitrogen","Carbon dioxide","Helium"],2],["Tallest animal?",["Elephant","Giraffe","Horse","Camel"],1],["How many strings on a standard guitar?",["4","5","6","7"],2],["What is the hardest natural material?",["Gold","Iron","Diamond","Quartz"],2],["Which is the largest mammal?",["Blue whale","Elephant","Shark","Hippo"],0],["Capital of Egypt?",["Cairo","Luxor","Giza","Alexandria"],0],["How many colours in a rainbow?",["5","6","7","8"],2],["Which month has 28 days?",["Only February","All of them","None","Only January"],1],["What do bees make?",["Silk","Honey","Milk","Wax only"],1],["Which planet has rings?",["Mars","Saturn","Earth","Mercury"],1],["Opposite of north?",["East","West","South","Up"],2],["How many hours in a day?",["12","20","24","48"],2],["Which fruit is yellow and curved?",["Apple","Banana","Grape","Plum"],1],["What is frozen water called?",["Steam","Ice","Fog","Dew"],1],["Capital of Kenya?",["Nairobi","Mombasa","Kampala","Addis Ababa"],0],["How many legs does a spider have?",["6","8","10","4"],1]];
function mathQ(){ const t=Math.floor(Math.random()*3), a=2+Math.floor(Math.random()*19), b=2+Math.floor(Math.random()*12), [txt,ans]=t===0?[`${a} × ${b}`,a*b]:t===1?[`${a*b} ÷ ${b}`,a]:[`${a+b*3} − ${b}`,a+b*2], o=new Set([ans]); while(o.size<4){ const d=Math.floor(Math.random()*13)-6; if(d) o.add(ans+d); } const arr=shuffle([...o]); return [`What is ${txt}?`,arr.map(String),arr.indexOf(ans)]; }
function genTrivia(n){ return Array.from({length:n},(_,k)=>k%3===2?mathQ():nextOf("trivia",TQ0)); }
const IDX=()=>Math.floor(Date.now()/864e5);

/* ---------- boot ---------- */
function init(){
  const now=new Date(); $("#today-label").textContent=now.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{}); document.documentElement.dataset.theme=store.get("theme","dark"); document.addEventListener("click", onClick); document.addEventListener("submit", onSubmit); { const last=store.get("last",null); if(last){ S.authTheme=last.theme; applyRoomTheme(); if(last.names) $("#auth-names").innerHTML=`${esc(last.names[0])} <i>&</i><br>${esc(last.names[1])}`; } }
  $("#auth-form").addEventListener("submit", authSubmit);
  $("#create-space-form").addEventListener("submit", createSpace);
  $("#join-space-form").addEventListener("submit", joinSpace);
  if(!configured){ toast("Supabase isn't connected yet. Check config.js."); return; }
  S.sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  S.sb.auth.getSession().then(({data})=>handleSession(data.session)); $("#invite-code-signup").addEventListener("blur",e=>previewInvite(e.target.value)); inviteFromUrl();
  S.sb.auth.onAuthStateChange((ev,session)=>{ if(ev==="TOKEN_REFRESHED"||ev==="INITIAL_SESSION") return; handleSession(session); });
}
function onClick(e){
  const t=e.target.closest("[data-page],[data-act]"); if(!t) return;
  if(t.dataset.page){ e.preventDefault(); return showPage(t.dataset.page); }
  const a=t.dataset.act, v=t.dataset.v; if(a==="msg"&&e.target.closest("audio")) return;
  if(a==="tab-signin"||a==="tab-signup") return setMode(a.slice(4));
  const fn={ demo:startDemo, signout:signOut, menu:()=>$("#sidebar").classList.toggle("open"), game:()=>showGame(v), question:()=>{$("#daily-q").textContent=nextOf("q",QUESTIONS)}, deltask:()=>delTask(v), copy:copyCode, roomedit:()=>roomEdit(v), swatch:()=>setSwatch(v), roomopen:()=>switchRoom(v), roomcopy:()=>roomCopy(v), roomremove:()=>roomRemove(v), roomdel:()=>roomDel(v), jdel:()=>jDel(v), jarpull:jarPull, vote:()=>vote(v), pdel:()=>pDel(v), msg:()=>openSheet(v), chclose:closeSheet, chreply:()=>setReply(v), chedit:()=>startEdit(v), chdel:()=>delMsg(v), chpin:()=>pinMsg(v), cemoji:()=>{const i=$("#cin"); i.value+=v; i.focus()}, cemo:()=>$("#emoji").classList.toggle("hidden"), cphoto:()=>$("#cfile").click(), cmic:toggleMic, creplyx:clearReply, rename:renameMe, mode:()=>{const [g,m]=v.split("|"); showGame(g,m)}, capopen:()=>capsulePage(v), capsave:()=>capWrite(false), capseal:()=>capWrite(true), react:()=>react(v), napnew:napNew, ping:()=>ping(v), riddle:()=>riddle(+t.dataset.v), listdone:()=>listDone(v), listdel:()=>listDel(v), theme:()=>{const t=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=t;store.set("theme",t);applyRoomTheme()}, delevt:()=>delEvent(v),
    "q-next":()=>{$("#deck-q").textContent=nextOf("q",QUESTIONS)}, fortune:()=>{$("#fxout").textContent="🥠 "+pick(FORTUNES)}, wheel:()=>{$("#fxout").textContent="🎡 "+pick(ACTIVITIES)}, secret:()=>{$("#fxout").textContent="🎁 "+pick(["Do something kind for the other person today, anonymously.","Hide a note somewhere they'll find it.","Send them your favourite photo of the two of you."])}, chal:()=>{const c=pick(CHALLENGES);$("#fxout").innerHTML=`<b>${c[0]}</b><br>${c[1]}`} }[a];
  if(fn) fn(t);
}
function setMode(m){ S.mode=m; $$("[data-act^=tab-]").forEach(b=>b.classList.toggle("active",b.dataset.act==="tab-"+m)); $("#display-name-wrap").classList.toggle("hidden",m!=="signup"); $("#invite-wrap").classList.toggle("hidden",m!=="signup"); $("#invite-code-signup").required=m==="signup"; $("#auth-password").autocomplete=m==="signup"?"new-password":"current-password"; $("#auth-submit").textContent=m==="signup"?"Create account →":"Sign in →"; }
function screen(which){ $("#auth-screen").classList.toggle("hidden",which!=="auth"); $("#setup-screen").classList.toggle("hidden",which!=="setup"); $("#app-shell").classList.toggle("hidden",which!=="app"); }
function startDemo(){ S.demo=true; S.user={id:"me"}; S.tasks=store.get("demo-tasks",[]); enterApp(); toast("Preview mode: nothing is saved to an account."); }

/* ---------- auth & space ---------- */
async function authSubmit(e){
  e.preventDefault(); if(!S.sb) return toast("Supabase is not connected yet.");
  const email=$("#auth-email").value.trim(), password=$("#auth-password").value, btn=$("#auth-submit"); btn.disabled=true;
  try{
    if(S.mode==="signup"){ const code=$("#invite-code-signup").value.trim().toUpperCase(); const chk=await S.sb.rpc("check_invite",{code}); if(chk.error||!(chk.data&&chk.data[0])) throw new Error("That invitation code is not valid or has already been used."); store.set("pending",code); const {data,error}=await S.sb.auth.signUp({email,password,options:{data:{display_name:$("#display-name").value.trim(),invite_code:code}}}); if(error) throw error;
      if(data.session) return; toast("Account created. Check your email to confirm, then sign in."); setMode("signin"); }
    else { const {error}=await S.sb.auth.signInWithPassword({email,password}); if(error) throw error; }
  }catch(err){ toast(err.message||"Something went wrong."); } finally{ btn.disabled=false; }
}
async function handleSession(session){
  if(!S.sb) return;
  if(!session){ S.user=null; S.loadedFor=null; if(S.channel){S.sb.removeChannel(S.channel);S.channel=null} return screen("auth"); }
  if(S.loadedFor===session.user.id||S.loading===session.user.id) return; S.user=session.user; S.loading=session.user.id;
  try{ await loadSpace(); S.loadedFor=session.user.id; }catch(err){ console.error(err); toast(err.message||"Could not load your space."); } finally{ S.loading=null; }
}
const SPQ="space_id,role,shared_spaces(id,name,invite_code,guest_name,kind,theme,features)";
async function loadSpace(){
  const sb=S.sb; let {data:p,error}=await sb.from("profiles").select("*").eq("id",S.user.id).maybeSingle(); if(error) throw error;
  if(!p){ const r=await sb.from("profiles").upsert({id:S.user.id,display_name:S.user.user_metadata?.display_name||S.user.email.split("@")[0]}).select().single(); if(r.error) throw r.error; p=r.data; }
  S.profile=p; S.isAdmin=!!p.is_admin;
  let m=await sb.from("space_members").select(SPQ).eq("user_id",S.user.id); if(m.error) throw m.error; let rows=m.data||[];
  if(!rows.length){ const pend=store.get("pending",null); if(pend){ store.set("pending",null); const j=await sb.rpc("join_space_with_code",{invite:pend}); if(j.error) toast(j.error.message); else { m=await sb.from("space_members").select(SPQ).eq("user_id",S.user.id); rows=m.data||[]; } } }
  if(!rows.length){ $("#create-space-form").classList.toggle("hidden",!S.isAdmin); return screen("setup"); }
  S.rooms=rows.map(r=>r.shared_spaces); const want=store.get("room",null), row=rows.find(r=>r.shared_spaces.id===want)||rows[0];
  S.space=row.shared_spaces; S.role=row.role; store.set("room",S.space.id);
  await loadRoomData(); enterApp();
}
async function loadRoomData(){
  S.partner=null; S.partnerId=null; S.hostName=null; S.tasks=[]; S.cm=[]; S.rx=[]; S.urls={};
  const mem=await S.sb.from("space_members").select("user_id").eq("space_id",S.space.id).neq("user_id",S.user.id).maybeSingle(); S.partnerId=mem.data?.user_id||null;
  if(S.partnerId){ const pr=await S.sb.from("profiles").select("*").eq("id",S.partnerId).maybeSingle(); S.partner=pr.data||null; }
  if(!S.isAdmin) S.hostName=S.partner?.display_name||null;
  await loadTasks(); subscribe();
}
async function createSpace(e){
  e.preventDefault(); if(!S.sb) return toast("Connect Supabase first.");
  const {error}=await S.sb.rpc("create_shared_space",{space_name:$("#space-name").value.trim()}); if(error) return toast(error.message+" (Did you run the latest supabase/schema.sql?)");
  S.loadedFor=null; await loadSpace(); S.loadedFor=S.user.id; toast(`Space created. Invitation code: ${S.space.invite_code}`);
}
async function joinSpace(e){ e.preventDefault(); const {error}=await S.sb.rpc("join_space_with_code",{invite:$("#invite-code").value.trim()}); if(error) return toast(error.message); S.loadedFor=null; await loadSpace(); S.loadedFor=S.user.id; }
async function signOut(){ if(S.sb) await S.sb.auth.signOut(); S.demo=false; S.user=null; S.tasks=[]; S.loadedFor=null; S.space=null; S.isAdmin=false; applyRoomTheme(); screen("auth"); }
function copyCode(){ navigator.clipboard?.writeText(S.space.invite_code).then(()=>toast("Invitation code copied."),()=>toast("Select the code and copy it.")); }

/* ---------- tasks ---------- */
async function loadTasks(){
  const {data,error}=await S.sb.from("daily_tasks").select("*").eq("space_id",S.space.id).eq("task_date",today()).order("created_at");
  if(error) return toast(error.message); S.tasks=data||[]; if(S.page==="home") renderTasks();
}
function subscribe(){
  if(S.channel) S.sb.removeChannel(S.channel);
  S.channel=S.sb.channel("space-"+S.space.id).on("postgres_changes",{event:"*",schema:"public",table:"daily_tasks",filter:`space_id=eq.${S.space.id}`},loadTasks).on("postgres_changes",{event:"*",schema:"public",table:"messages",filter:`space_id=eq.${S.space.id}`},onMsg).on("postgres_changes",{event:"INSERT",schema:"public",table:"pings",filter:`space_id=eq.${S.space.id}`},p=>{ if(p.new.sender_id!==S.user.id){ toast(`${herName()} ${p.new.msg}`); const m=p.new.msg.match(/feeling (\S+)/); if(m) $("#av-b").textContent=m[1]; } }).on("broadcast",{event:"typing"},p=>onTyping(p.payload)).subscribe();
}
async function addTask(e){
  e.preventDefault(); const input=$("#task-input"), title=input.value.trim(); if(!title) return;
  if(S.demo){ S.tasks.push({id:"d"+Date.now(),owner_id:"me",title,is_done:false,visibility:"shared"}); store.set("demo-tasks",S.tasks); input.value=""; return renderTasks(); }
  const {error}=await S.sb.from("daily_tasks").insert({space_id:S.space.id,owner_id:S.user.id,title,task_date:today(),visibility:"shared"}); if(error) return toast(error.message); input.value=""; await loadTasks();
}
async function toggleTask(id,checked){
  if(S.demo){ const t=S.tasks.find(x=>x.id===id); if(t) t.is_done=checked; store.set("demo-tasks",S.tasks); return renderTasks(); }
  const {error}=await S.sb.from("daily_tasks").update({is_done:checked,completed_at:checked?new Date().toISOString():null}).eq("id",id).eq("owner_id",S.user.id); if(error) toast(error.message); await loadTasks();
}
async function delTask(id){
  if(S.demo){ S.tasks=S.tasks.filter(x=>x.id!==id); store.set("demo-tasks",S.tasks); return renderTasks(); }
  const {error}=await S.sb.from("daily_tasks").delete().eq("id",id).eq("owner_id",S.user.id); if(error) toast(error.message); await loadTasks();
}
function taskRows(list,mine){
  if(!list.length) return `<div class="empty">${mine?"Your list is waiting for its first task.":"Their shared plans will appear here."}</div>`;
  return list.map(t=>`<div class="task-row ${t.is_done?"done":""}"><input type="checkbox" data-task="${esc(t.id)}" ${t.is_done?"checked":""} ${mine?"":"disabled"} aria-label="${esc(t.title)}"><span class="t">${esc(t.title)}</span>${mine?`<button class="del" data-act="deltask" data-v="${esc(t.id)}" aria-label="Delete task">×</button>`:""}</div>`).join("");
}
function renderTasks(){
  if(!$("#my-tasks")) return;
  const mine=S.tasks.filter(t=>t.owner_id===S.user.id), theirs=S.tasks.filter(t=>t.owner_id!==S.user.id&&t.visibility==="shared");
  const d=l=>l.filter(t=>t.is_done).length, pct=l=>Math.round(d(l)/l.length*100);
  $("#my-tasks").innerHTML=taskRows(mine,true); $("#her-tasks").innerHTML=taskRows(theirs,false);
  $("#my-prog").textContent=`${d(mine)} / ${mine.length} done`; $("#her-prog").textContent=`${d(theirs)} / ${theirs.length} done`;
  $("#my-sum").textContent=mine.length?`${pct(mine)}% of today's list complete`:"A fresh page today.";
  $("#her-sum").textContent=theirs.length?`${pct(theirs)}% of today's list complete`:"Cheering each other on.";
  $("#cheer").textContent=theirs.length&&d(theirs)===theirs.length?`✦ ${herName()} finished everything. Send some love!`:theirs.length?`♡ A kind nudge to ${herName()} could make today lighter.`:"♡ Progress comes in small steps. Keep cheering each other on.";
  $("#stat-tasks").textContent=d(S.tasks); loadStreak();
  [["#my-ring",mine],["#her-ring",theirs]].forEach(([q,l])=>{ const e=$(q); if(e) e.innerHTML=ring(l.length?pct(l):0); });
  if(mine.length&&d(mine)===mine.length){ if(!S.allDone){ S.allDone=1; window.OLC_FX?.confetti(); } } else S.allDone=0;
  $$("#my-tasks input[data-task]").forEach(i=>i.addEventListener("change",()=>toggleTask(i.dataset.task,i.checked)));
}

/* ---------- pages ---------- */
function enterApp(){
  screen("app"); applyRoomTheme(); if(!S.isAdmin&&S.space&&!S.demo) store.set("last",{theme:S.space.theme,names:[herName(),myName()]}); const a=myName(), b=herName();
  $("#brand-names").textContent=`${a} & ${b}`; $("#av-a").textContent=a[0].toUpperCase(); $("#av-b").textContent=b[0].toUpperCase();
  $("#main-nav").innerHTML=NAV.filter(n=>(n[0]!=="rooms"||S.isAdmin)&&featOn(n[0])).map(n=>`<button class="nav-link" data-page="${n[0]}"><span>${n[1]}</span> ${n[2]}${n[0]==="chat"?`<b class="badge" id="chat-badge" style="display:none"></b>`:""}</button>`).join("");
  showPage("home"); updateBadge();
}
function showPage(p){
  if(p!=="home"&&p!=="rooms"&&S.space&&!featOn(p)){ toast("This is not available in this room."); p="home"; }
  applyRoomTheme();
  clearInterval(S.napTimer); clearInterval(S.napTick); if(S.arcStop){ S.arcStop(); S.arcStop=null; } S.page=p; $("#page-content").classList.remove("chatmode"); $("#sidebar").classList.remove("open");
  $$(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===p)); $("#page-label").textContent=NAV.find(n=>n[0]===p)?.[3]||"HOME";
  const el=$("#page-content"); window.scrollTo(0,0);
  if(p==="home"){ el.innerHTML=homeHTML(); $("#task-form").addEventListener("submit",addTask); renderTasks(); loadEvents(); loadStreak(); return; }
  if(p==="playroom") return showGame(null);
  if(p==="chat") return chatPage();
  if(p==="rooms") return roomsPage();
  if(p==="journal") return journalPage();
  if(p==="polls") return pollsPage();
  if(p==="conversation"){ el.innerHTML=head("The Conversation Room","Good questions make room for good conversations.")+`<div class="card" id="dailyq" style="margin-bottom:18px"></div><div class="card game-box"><span class="eyebrow">QUESTION DECK</span><div class="big" id="deck-q">${esc(nextOf("q",QUESTIONS))}</div><button class="btn btn-primary" data-act="q-next">Draw another ↻</button></div><div class="grid2" style="margin-top:20px">${featOn("g_wyr")?`<button class="game-tile" data-act="game" data-v="wyr"><span class="ic">⚖️</span><strong>Would You Rather</strong><small>Pick a side, then compare notes.</small></button>`:""}${featOn("g_truth")?`<button class="game-tile" data-act="game" data-v="truth"><span class="ic">🎭</span><strong>Truth or Skip</strong><small>Answer honestly, or use one of your 2 skips.</small></button>`:""}</div>${featOn("chat")?`<button class="game-tile" data-page="chat" style="margin-top:20px"><span class="ic">💬</span><strong>Open our Chat</strong><small>Photos, voice notes, replies and more.</small></button>`:""}`; if(!S.demo) loadDaily(); return; }
  if(p==="surprises") return el.innerHTML=head("Little Surprises","A small detour from the ordinary.")+`<div class="card game-box"><div class="big" id="fxout">Tap something below ✨</div><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="btn btn-primary" data-act="fortune">🥠 Fortune</button><button class="btn btn-outline" data-act="wheel">🎡 Activity wheel</button><button class="btn btn-outline" data-act="secret">🎁 Mystery box</button></div></div>`;
  if(p==="challenges") return el.innerHTML=head("The Challenge Board","Small invitations to do something different.")+`<div class="card game-box"><div class="big" id="fxout">Ready for a little challenge?</div><button class="btn btn-primary" data-act="chal">Give me a challenge →</button><p class="scoreline">Do it together, then tell each other how it went.</p></div>`;
  if(p==="capsule") return capsulePage();
  if(p==="archive") return archivePage();
  if(p==="thinktank") return thinkPage();
  const i=SOON[p]; el.innerHTML=head(i[0],i[1])+`<div class="coming"><div class="card"><h3>${i[0]}</h3><p class="muted">${i[2]}</p></div><div class="card"><h3>Coming next</h3><p class="muted">This module is planned for the next build. Tell me which one you want first!</p></div></div>`;
}
const head=(t,s)=>`<section class="welcome-row"><div><span class="eyebrow">OUR LITTLE CORNER</span><h1>${t}</h1><p class="muted">${s}</p></div></section>`;
function homeHTML(){
  const solo=!S.demo&&S.role==="owner"&&!S.partner;
  const hr=new Date().getHours(), greet=hr<12?"Good morning":hr<18?"Good afternoon":"Good evening";
  return `<section class="welcome-row"><div><span class="eyebrow">A PLACE TO LAND</span><h1>${greet}, ${esc(myName())}.</h1><p class="muted hand">A little corner for the things worth sharing.</p></div><div class="date-chip"><span>✦</span><div><small>TODAY</small><strong>${new Date().toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"})}</strong></div></div></section>
  ${solo?`<div class="invite">Invite ${esc(herName())} with this code: <b>${esc(S.space.invite_code)}</b> <button class="text-link" data-act="copy">Copy</button></div>`:""}
  <section class="hero-panel"><div class="hero-copy"><span class="eyebrow">YOUR SHARED SPACE</span><h2>Small moments.<br><em>Good memories.</em></h2><p>Make room for a game, a new idea, or one more thing to remember.</p>${featOn("playroom")?`<button class="btn btn-light" data-page="playroom">Open the Playroom ↗</button>`:""}</div><div class="hero-art"><div class="sun"></div><div class="arch"></div><div class="star sa">✦</div><div class="star sb">✳</div></div></section>
  <section class="section-heading"><span class="eyebrow">A LITTLE STRUCTURE</span><h2>Today's to-do list</h2><p class="muted">Your plans, your pace.</p></section>
  <section class="grid2"><article class="card"><div class="todo-head"><div class="mark">${esc(myName()[0].toUpperCase())}</div><div><strong>${esc(myName())}</strong><small>Today's intentions</small></div><span class="ring" id="my-ring"></span><span class="pill" id="my-prog">0 / 0 done</span></div>
  <form id="task-form" class="add-task"><input id="task-input" maxlength="180" placeholder="Add something you want to do…" required><button aria-label="Add task">+</button></form><div id="my-tasks"><div class="skel"></div><div class="skel"></div></div><div class="todo-foot" id="my-sum"></div></article>
  <article class="card"><div class="todo-head"><div class="mark pk">${esc(herName()[0].toUpperCase())}</div><div><strong>${esc(herName())}</strong><small>Today's intentions</small></div><span class="ring" id="her-ring"></span><span class="pill" id="her-prog">0 / 0 done</span></div><div id="her-tasks"><div class="skel"></div><div class="skel"></div></div><div class="cheer" id="cheer"></div><div class="todo-foot" id="her-sum"></div></article></section>
  <section class="grid3">${featOn("playroom")?`<article class="fc c-blue"><span class="eyebrow">PLAY</span><h3>Playroom</h3><p>Tic-Tac-Toe, Hangman, Memory Match and more.</p><button class="text-link" data-page="playroom">Play now →</button></article>`:""}
  ${featOn("conversation")?`<article class="fc c-vio"><span class="eyebrow">TODAY'S CONVERSATION</span><h3 id="daily-q">${esc(nextOf("q",QUESTIONS))}</h3><button class="text-link" data-act="question">Another question ↻</button></article>`:""}
  <article class="fc c-pink"><span class="eyebrow">YOUR CORNER, SO FAR</span><h3>Little by little</h3><div class="stats"><div><strong id="stat-tasks">0</strong><small>Tasks done</small></div><div><strong>${store.get("wins",0)}</strong><small>Game wins</small></div><div><strong id="stat-streak">0</strong><small>Day streak</small></div></div></article></section>
  <section class="card" style="margin-top:18px"><span class="eyebrow">CHECK IN</span><h3 style="margin:6px 0 12px">How are you feeling?</h3><div style="display:flex;gap:8px;flex-wrap:wrap">${["😊","😴","🥰","😤","😢","🤩"].map(m=>`<button class="btn btn-ghost" style="width:auto;margin:0" data-act="ping" data-v="is feeling ${m} right now">${m}</button>`).join("")}<button class="btn btn-primary" data-act="ping" data-v="${S.space?.kind==='friends'?'is saying hi 👋':'is thinking of you 💙'}">${S.space?.kind==='friends'?"👋 Saying hi":"💙 Thinking of you"}</button></div></section>
  <section class="card" style="margin-top:18px"><span class="eyebrow">COUNTDOWNS</span><h3 style="margin:6px 0 12px">Things we're looking forward to</h3><div id="events"><div class="skel"></div></div><form id="event-form" class="add-task" style="margin-top:12px"><input id="event-title" maxlength="80" placeholder="Event (e.g. Our trip)" required><input id="event-date" type="date" required style="max-width:160px"><button aria-label="Add event">+</button></form></section>
  <footer class="page-footer">Made with intention ✦ Our Little Corner</footer>`;
}

/* ---------- games ---------- */
async function showGame(g,mode){ if(g&&!featOn("g_"+g)){ toast("This game is not available in this room."); g=null; } clearInterval(S.napTimer); clearInterval(S.napTick); if(S.arcStop){ S.arcStop(); S.arcStop=null; }
  const el=$("#page-content"); S.page="playroom"; $$(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page==="playroom")); $("#page-label").textContent="PLAYROOM";
  if(g&&!S.demo&&S.sb&&S.space&&!S.partnerId) await refreshPartner();
  if(!g){ el.innerHTML=head("The Playroom","A little friendly competition, a lot of fun.")+`<div class="grid3" style="margin-top:0">${GAMEDEF.filter(x=>featOn("g_"+x[0])).map(x=>`<button class="game-tile" data-act="game" data-v="${x[0]}"><span class="ic">${x[1]}</span><strong>${S.space?.kind==="friends"&&x[0]==="run"?"Team Runner":x[2]}</strong><small>${x[3]}</small></button>`).join("")}</div><div class="card" id="score" style="margin-top:18px"></div>`; loadScore(); return; }
  el.innerHTML=`<button class="text-button back" data-act="game" data-v="">← All games</button><div class="card game-box" id="game"></div>`; const liveOnly={c4:lc4,rps:lrps,know:lknow,draw:ldraw,story:lstory,charades:lchar,num:lnum,race:lrace,fire:()=>arcade("FIREFLY NIGHT",fireflyGame),run:()=>arcade("LOVE RUNNER",runnerGame),star:()=>arcade("STAR CATCHER",starGame)};
  if(liveOnly[g]){ if(!S.partnerId){ $("#game").innerHTML=`<div class="big">This game is for two.</div><p class="muted">It unlocks as soon as ${esc(herName())} joins your space.</p>`; return; } return liveOnly[g](); }
  const solo={ttt,hangman,memory,wyr,trivia,word:wordle,nap,truth:truthskip}, live={ttt:lttt,hangman:lhang,memory:lmem,wyr:lwyr,trivia:ltriv,truth:ltruth};
  if(live[g]){ if(S.partnerId&&!S.demo&&!mode){ const w=herName(); $("#game").innerHTML=`<div class="big">How do you want to play?</div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary" data-act="mode" data-v="${g}|live">👫 Live with ${esc(w)}</button><button class="btn btn-outline" data-act="mode" data-v="${g}|solo">${g==="ttt"?"🤖 Vs computer":"On this phone"}</button></div><p class="scoreline">Live: you each play on your own phone.</p>`; return; }
    if(mode==="live") return live[g](); }
  solo[g]();
}
const win=()=>{ store.set("wins",store.get("wins",0)+1); window.OLC_FX?.confetti(); };
function ttt(){
  const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]; let b=Array(9).fill(""),over=false;
  const winner=bd=>{for(const l of L) if(bd[l[0]]&&bd[l[0]]===bd[l[1]]&&bd[l[0]]===bd[l[2]]) return l; return null};
  const mm=(bd,p)=>{const w=winner(bd); if(w) return bd[w[0]]==="O"?1:-1; if(bd.every(Boolean)) return 0; let best=p==="O"?-2:2;
    bd.forEach((c,i)=>{ if(c) return; bd[i]=p; const s=mm(bd,p==="O"?"X":"O"); bd[i]=""; best=p==="O"?Math.max(best,s):Math.min(best,s); }); return best; };
  const best=()=>{ const free=b.map((c,i)=>c?-1:i).filter(i=>i>=0); if(Math.random()<.2) return pick(free); let bs=-2,mv=[]; free.forEach(i=>{ b[i]="O"; const sc=mm(b,"X"); b[i]=""; if(sc>bs){ bs=sc; mv=[i]; } else if(sc===bs) mv.push(i); }); return pick(mv); };
  const draw=msg=>{ const w=winner(b); $("#game").innerHTML=`<span class="eyebrow">TIC-TAC-TOE</span><div class="big">${msg}</div><div class="ttt">${b.map((c,i)=>`<button class="cell ${c.toLowerCase()} ${w&&w.includes(i)?"win":""}" data-i="${i}" ${c||over?"disabled":""} aria-label="Square ${i+1}">${c}</button>`).join("")}</div><button class="btn btn-outline" id="again">New game</button><p class="scoreline">You are X (blue). The computer plays perfectly, so a draw is a good result!</p>`;
    $("#again").onclick=ttt; $$(".cell").forEach(c=>c.onclick=()=>{ const i=+c.dataset.i; b[i]="X"; if(winner(b)){over=true;win();return draw("You won! 🎉")} if(b.every(Boolean)){over=true;return draw("A draw. Well played.")} b[best()]="O"; if(winner(b)){over=true;return draw("The computer won this one.")} if(b.every(Boolean)){over=true;return draw("A draw. Well played.")} draw("Your move."); }); };
  draw("Your move.");
}
function hangman(){
  const w=nextOf("hang",WORDS.concat(WORDS2)); const got=new Set(); let lives=6;
  const draw=()=>{ const done=[...w].every(c=>got.has(c)), dead=lives<=0;
    $("#game").innerHTML=`<span class="eyebrow">HANGMAN</span><div class="word">${[...w].map(c=>got.has(c)||dead?c:"_").join(" ")}</div><div>${"💙".repeat(lives)}${"🖤".repeat(6-lives)}</div><div class="big">${done?"You got it! 🎉":dead?"Out of hearts. Try again!":"Pick a letter"}</div>
    <div class="keys">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(c=>`<button class="key ${got.has(c)&&w.includes(c)?"hit":""}" data-k="${c}" ${got.has(c)||done||dead?"disabled":""}>${c}</button>`).join("")}</div><button class="btn btn-outline" id="again">New word</button>`;
    $("#again").onclick=hangman; $$(".key").forEach(k=>k.onclick=()=>{ const c=k.dataset.k; got.add(c); if(!w.includes(c)) lives--; if([...w].every(x=>got.has(x))) win(); draw(); }); };
  draw();
}
function memory(){
  const e=shuffle(EMO).slice(0,8); const deck=[...e,...e].sort(()=>Math.random()-.5); let open=[],matched=new Set(),moves=0,lock=false;
  const draw=()=>{ const done=matched.size===16;
    $("#game").innerHTML=`<span class="eyebrow">MEMORY MATCH</span><div class="big">${done?`All matched in ${moves} moves! 🎉`:`Moves: ${moves}`}</div><div class="mem">${deck.map((c,i)=>`<button class="mc ${open.includes(i)||matched.has(i)?"open":""} ${matched.has(i)?"matched":""}" data-i="${i}" aria-label="Card ${i+1}">${open.includes(i)||matched.has(i)?c:"?"}</button>`).join("")}</div><button class="btn btn-outline" id="again">Shuffle</button>`;
    $("#again").onclick=memory; $$(".mc").forEach(c=>c.onclick=()=>{ const i=+c.dataset.i; if(lock||open.includes(i)||matched.has(i)) return; open.push(i);
      if(open.length===2){ moves++; if(deck[open[0]]===deck[open[1]]){ open.forEach(x=>matched.add(x)); open=[]; if(matched.size===16) win(); draw(); } else { lock=true; draw(); setTimeout(()=>{open=[];lock=false;draw()},800); } } else draw(); }); };
  draw();
}
function wyr(){
  const q=wyrPair();
  $("#game").innerHTML=`<span class="eyebrow">WOULD YOU RATHER</span><div class="wyr"><button data-c="0">${esc(q[0])}</button><div class="muted">or</div><button data-c="1">${esc(q[1])}</button></div><p class="scoreline" id="wyr-msg">Both pick, then tell each other why.</p><button class="btn btn-outline" id="again">Next one</button>`;
  $("#again").onclick=wyr; $$(".wyr button").forEach(b=>b.onclick=()=>{ $("#wyr-msg").textContent=`You picked: ${q[b.dataset.c]}. Now guess what ${herName()} chose!`; });
}

/* ---------- countdowns ---------- */
async function loadEvents(){
  if(S.demo) S.events=store.get("demo-events",[]);
  else { const {data,error}=await S.sb.from("events").select("*").eq("space_id",S.space.id).order("event_date"); if(error) return toast(error.message); S.events=data||[]; }
  const el=$("#events"); if(!el) return;
  const ms=new Date(new Date().toDateString()).getTime();
  el.innerHTML=S.events.length?S.events.map(e=>{const d=Math.round((new Date(e.event_date+"T00:00:00")-ms)/864e5);
    return `<div class="task-row"><span class="t"><b>${esc(e.title)}</b></span><span class="ring">${ring(d>0?Math.max(0,Math.min(100,100-d)):100,d>0?d:"🎉")}</span><span class="pill">${d>0?d+" days to go":d===0?"Today! 🎉":Math.abs(d)+" days ago"}</span><button class="del" data-act="delevt" data-v="${esc(e.id)}" aria-label="Delete event">×</button></div>`}).join(""):`<div class="empty">Add a date and the countdown begins.</div>`;
}
async function delEvent(id){ if(S.demo){S.events=S.events.filter(e=>e.id!==id);store.set("demo-events",S.events)} else { const {error}=await S.sb.from("events").delete().eq("id",id); if(error) toast(error.message); } loadEvents(); }
/* ---------- forms ---------- */
async function onSubmit(e){
  const id=e.target.id;
  if(id==="event-form"){ e.preventDefault(); const title=$("#event-title").value.trim(), date=$("#event-date").value;
    if(S.demo){ S.events=[...(S.events||[]),{id:"e"+Date.now(),title,event_date:date}].sort((a,b)=>a.event_date.localeCompare(b.event_date)); store.set("demo-events",S.events); }
    else { const {error}=await S.sb.from("events").insert({space_id:S.space.id,created_by:S.user.id,title,event_date:date}); if(error) return toast(error.message); }
    $("#event-title").value=""; loadEvents(); }
  if(id==="chat-form"){ e.preventDefault(); const i=$("#chat-input"), body=i.value.trim(); if(!body) return;
    const {error}=await S.sb.from("messages").insert({space_id:S.space.id,sender_id:S.user.id,body}); if(error) return toast(error.message); i.value=""; loadChat(); }
  if(id.startsWith("list-form-")){ e.preventDefault(); const k=id.slice(10), i=$("#"+id+" input"); const {error}=await S.sb.from("shared_lists").insert({space_id:S.space.id,created_by:S.user.id,kind:k,title:i.value.trim()}); if(error) return toast(error.message); archivePage(); }
  if(id==="archive-form"){ e.preventDefault(); const f=$("#mem-file").files[0]; let path=null;
    if(f){ if(f.size>5e6) return toast("Photo must be under 5 MB."); path=`${S.space.id}/${crypto.randomUUID()}.${f.name.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"")}`; const up=await S.sb.storage.from("memories").upload(path,f); if(up.error) return toast(up.error.message); }
    const {error}=await S.sb.from("memories").insert({space_id:S.space.id,created_by:S.user.id,title:$("#mem-title").value.trim(),description:$("#mem-desc").value.trim(),image_url:path,happened_on:$("#mem-date").value||today()}); if(error) return toast(error.message); toast("Memory saved 📸"); archivePage(); }
  if(id==="daily-form"){ e.preventDefault(); const {error}=await S.sb.from("conversation_responses").insert({space_id:S.space.id,user_id:S.user.id,question:dailyQ(),answer:$("#daily-a").value.trim(),day:today()}); if(error) return toast(error.message); loadDaily(); }
  if(id==="room-edit"){ e.preventDefault(); const E=S.edit2, off=[...document.querySelectorAll("[data-f]")].filter(c=>!c.checked).map(c=>c.dataset.f), guest=$("#re-name").value.trim(), kind=$("#re-kind").value;
    const {error}=await S.sb.rpc("admin_update_room",{sid:E.id,guest,room_kind:kind,room_theme:E.theme,room_features:{off}}); if(error) return toast(error.message);
    if(E.id===S.space.id){ S.space={...S.space,guest_name:guest,kind,theme:E.theme,features:{off}}; applyRoomTheme(); toast("Saved."); return enterApp(); } toast("Saved."); return roomsPage(); }
  if(id==="room-form"){ e.preventDefault(); const {error}=await S.sb.rpc("admin_create_room",{guest:$("#rg").value.trim(),room_kind:$("#rk").value}); if(error) return toast(error.message); toast("Room created. Copy the invite link below and send it."); roomsPage(); }
  if(id==="journal-form"||id==="jar-form"){ e.preventDefault(); const j=id==="journal-form", i=$(j?"#jt":"#jari"); const {error}=await S.sb.from("journal_entries").insert({space_id:S.space.id,author_id:S.user.id,kind:j?"journal":"gratitude",body:i.value.trim()}); if(error) return toast(error.message); journalPage(); }
  if(id==="poll-form"){ e.preventDefault(); const o=[...document.querySelectorAll(".po")].map(x=>x.value.trim()).filter(Boolean); if(o.length<2) return toast("Add at least two options."); const {error}=await S.sb.from("polls").insert({space_id:S.space.id,created_by:S.user.id,question:$("#pq").value.trim(),options:o}); if(error) return toast(error.message); pollsPage(); }
  if(id==="capsule-form"){ e.preventDefault(); const d=new Date($("#cap-date").value+"T00:00:00");
    const {data,error}=await S.sb.rpc("create_capsule",{capsule_title:$("#cap-title").value.trim(),reveal:d.toISOString(),sid:S.space.id}); if(error) return toast(error.message); toast("Capsule created 🕰️ Now each of you writes a letter."); capsulePage(data); }
}
async function loadChat(){
  const {data,error}=await S.sb.from("messages").select("*").eq("space_id",S.space.id).order("created_at",{ascending:false}).limit(50); if(error) return toast(error.message); await loadReactions();
  const el=$("#chat"); if(!el) return;
  el.innerHTML=(data||[]).reverse().map(m=>`<div class="bubble ${m.sender_id===S.user.id?"me":""}">${esc(m.body)}${rb("message",m.id)}</div>`).join("")||`<div class="empty">No messages yet. Say hi 💙</div>`; el.scrollTop=el.scrollHeight;
}
async function capsulePage(openId){
  clearInterval(S.napTick); const el=$("#page-content");
  if(S.demo) return el.innerHTML=head("The Time Capsule","Written together, opened together.")+`<div class="card"><span class="eyebrow">PREVIEW</span><h3>How it works</h3><p class="muted">1. One of you creates a capsule with a title and an open date.<br>2. Each of you writes a letter (drafts can be edited).<br>3. When you seal it, nobody can read it, not even you, until the open date.<br>4. On that day, both letters appear for both of you.<br><br>Capsules are saved online, so this works once you sign in with your own accounts.</p></div>`;
  const {data:caps,error}=await S.sb.from("time_capsules").select("*").eq("space_id",S.space.id).order("reveal_at"); if(error) return toast(error.message);
  const left=c=>{const ms=new Date(c.reveal_at)-new Date(); if(ms<=0) return "Open now 🎉"; const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4); return `${d}d ${h}h ${m}m to go`;};
  let detail="";
  const c=(caps||[]).find(x=>x.id===openId); S.capId=openId;
  if(c){ const revealed=new Date(c.reveal_at)<=new Date();
    const {data:prog}=await S.sb.rpc("capsule_progress",{cid:c.id}), mySealed=(prog||[]).some(p=>p.author_id===S.user.id), herSealed=(prog||[]).some(p=>p.author_id!==S.user.id);
    if(revealed){ const {data:notes}=await S.sb.from("capsule_notes").select("*").eq("capsule_id",c.id);
      detail=`<div class="card" style="margin-bottom:18px"><span class="eyebrow">OPENED · ${esc(c.title)}</span>${(notes||[]).map(n=>`<div class="card" style="margin-top:12px;background:var(--s2)"><b>${esc(n.author_id===S.user.id?myName():herName())}</b><p style="white-space:pre-wrap">${esc(n.body)}</p></div>`).join("")||`<div class="empty">Nobody sealed a letter this time.</div>`}</div>`; }
    else if(mySealed){ detail=`<div class="card" style="margin-bottom:18px"><span class="eyebrow">${esc(c.title)} · SEALED 🔒</span><div class="big" id="cap-cd">${left(c)}</div><p class="muted">Your letter is locked. Neither of you can read anything until ${new Date(c.reveal_at).toLocaleDateString()}. ${herSealed?`${esc(herName())} has sealed hers too. 💙`:`Waiting for ${esc(herName())} to seal hers.`}</p></div>`; S.napTick=setInterval(()=>{const n=$("#cap-cd"); if(n) n.textContent=left(c)},30000); }
    else { const {data:dr}=await S.sb.from("capsule_notes").select("body").eq("capsule_id",c.id).eq("author_id",S.user.id).maybeSingle();
      detail=`<div class="card stack" style="margin-bottom:18px"><span class="eyebrow">${esc(c.title)} · OPENS ${new Date(c.reveal_at).toLocaleDateString()}</span><label>Your letter<textarea id="cap-body" rows="9" maxlength="12000" placeholder="Write to both of you, to the future…">${esc(dr?.body||"")}</textarea></label><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-outline" data-act="capsave">Save draft</button><button class="btn btn-primary" data-act="capseal">Seal forever 🔒</button></div><p class="fine-print">Drafts can be edited. Once sealed, you will not be able to read or change it until the capsule opens. ${herSealed?`${esc(herName())} has already sealed hers.`:""}</p></div>`; } }
  el.innerHTML=head("The Time Capsule","Written together, opened together.")+detail+`<div class="grid2"><form id="capsule-form" class="card stack"><span class="eyebrow">NEW CAPSULE</span><label>Title<input id="cap-title" required maxlength="80" placeholder="e.g. Us in one year"></label><label>Opens on<input id="cap-date" type="date" required></label><button class="btn btn-primary">Create capsule</button><p class="fine-print">Both of you write a letter. Both are revealed to both of you on the date.</p></form><div class="card"><span class="eyebrow">OUR CAPSULES</span>${(caps||[]).map(x=>`<div class="task-row"><span class="t"><b>${esc(x.title)}</b><br><small class="muted">${new Date(x.reveal_at).toLocaleDateString()} · ${left(x)}</small></span><button class="btn btn-ghost" style="width:auto;margin:0" data-act="capopen" data-v="${x.id}">Open</button></div>`).join("")||`<div class="empty">No capsules yet.</div>`}</div></div>`;
}
async function capWrite(seal){
  const body=($("#cap-body")?.value||"").trim(); if(seal&&!body) return toast("Write something first.");
  if(seal&&!confirm("Seal this letter? You will NOT be able to read or edit it until the capsule opens.")) return;
  const {error}=await S.sb.rpc("write_capsule_note",{cid:S.capId,note:body,seal}); if(error) return toast(error.message);
  toast(seal?"Sealed 🔒":"Draft saved."); capsulePage(S.capId);
}
/* ---------- more games ---------- */
function truthskip(){
  const Q=TRQ;
  const P=[myName(),herName()]; let turn=0,skips=[2,2],n=0;
  const draw=(q)=>{ $("#game").innerHTML=`<span class="eyebrow">TRUTH OR SKIP</span><div class="big">${esc(P[turn])}, your truth:</div><div class="big" style="color:var(--sky)">${esc(q)}</div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary" id="ans">I answered ✓</button><button class="btn btn-outline" id="skp" ${skips[turn]?"":"disabled"}>Skip (${skips[turn]} left)</button></div><p class="scoreline">${esc(P[0])}: ${skips[0]} skips left · ${esc(P[1])}: ${skips[1]} skips left · Round ${n+1}</p>`;
    $("#ans").onclick=()=>{n++;turn=1-turn;draw(nextOf("truth",Q))}; $("#skp").onclick=()=>{skips[turn]--;n++;turn=1-turn;draw(nextOf("truth",Q))}; };
  draw(nextOf("truth",Q));
}
function trivia(){
  const Q=genTrivia(8);
  const P=[myName(),herName()]; let i=0,sc=[0,0];
  const draw=()=>{ if(i>=Q.length){ const w=sc[0]===sc[1]?"It's a tie! 🤝":`${P[sc[0]>sc[1]?0:1]} wins! 🎉`; if(sc[0]>sc[1]) win(); $("#game").innerHTML=`<span class="eyebrow">BRAIN BATTLE</span><div class="big">${w}</div><p class="scoreline">${esc(P[0])} ${sc[0]} — ${sc[1]} ${esc(P[1])}</p><button class="btn btn-outline" id="again">Rematch</button>`; $("#again").onclick=trivia; return; }
    const t=i%2, q=Q[i]; $("#game").innerHTML=`<span class="eyebrow">BRAIN BATTLE · ${esc(P[t])}'s turn</span><div class="big">${esc(q[0])}</div><div class="wyr">${q[1].map((o,k)=>`<button data-k="${k}">${esc(o)}</button>`).join("")}</div><p class="scoreline">${esc(P[0])} ${sc[0]} — ${sc[1]} ${esc(P[1])} · Pass the phone each turn</p>`;
    $$(".wyr button").forEach(b=>b.onclick=()=>{ if(+b.dataset.k===q[2]) sc[t]++; i++; draw(); }); };
  draw();
}

async function renameMe(){ if(S.demo) return toast("Sign in first."); const n=(prompt("Your display name:",myName())||"").trim().slice(0,40); if(!n) return; const {error}=await S.sb.from("profiles").update({display_name:n}).eq("id",S.user.id); if(error) return toast(error.message); S.profile.display_name=n; enterApp(); toast("Name updated ✓"); }
async function ping(msg){ if(S.demo) return toast("Sign in to send this."); const {error}=await S.sb.from("pings").insert({space_id:S.space.id,sender_id:S.user.id,msg}); toast(error?error.message:"Sent 💙"); if(!error){ const m=msg.match(/feeling (\S+)/); if(m) $("#av-a").textContent=m[1]; } }
async function listDone(id){ const l=S.lists.find(x=>x.id===id); await S.sb.from("shared_lists").update({is_done:!l.is_done}).eq("id",id); archivePage(); }
async function listDel(id){ await S.sb.from("shared_lists").delete().eq("id",id).eq("created_by",S.user.id); archivePage(); }
async function archivePage(){
  const el=$("#page-content"); if(S.demo) return el.innerHTML=head("Our Archive","A home for things worth keeping.")+`<div class="card"><span class="eyebrow">PREVIEW</span><h3>What lives here</h3><p class="muted">Photo memories with a title, date and note · your shared bucket list · songs for each other · emoji reactions.<br><br>These are saved online, so they work once you sign in with your own accounts.</p></div>`;
  const a=await S.sb.from("memories").select("*").eq("space_id",S.space.id).order("created_at",{ascending:false}), mem=a.data||[];
  const paths=mem.filter(m=>m.image_url).map(m=>m.image_url);
  if(paths.length){ const {data}=await S.sb.storage.from("memories").createSignedUrls(paths,3600); (data||[]).forEach(d=>{const m=mem.find(x=>x.image_url===d.path); if(m) m.url=d.signedUrl}); }
  await loadReactions(); const l=await S.sb.from("shared_lists").select("*").eq("space_id",S.space.id).order("created_at"); S.lists=l.data||[];
  const box=(k,t,ph)=>`<div class="card"><span class="eyebrow">${t}</span>${S.lists.filter(x=>x.kind===k).map(x=>`<div class="task-row ${x.is_done?"done":""}"><input type="checkbox" ${x.is_done?"checked":""} data-act="listdone" data-v="${x.id}" aria-label="Done"><span class="t">${esc(x.title)}</span>${x.created_by===S.user.id?`<button class="del" data-act="listdel" data-v="${x.id}" aria-label="Remove">×</button>`:""}</div>`).join("")||`<div class="empty">Nothing yet.</div>`}<form id="list-form-${k}" class="add-task" style="margin-top:10px"><input maxlength="120" placeholder="${ph}" required><button aria-label="Add">+</button></form></div>`;
  el.innerHTML=head("Our Archive","A home for things worth keeping.")+`<form id="archive-form" class="card stack"><span class="eyebrow">NEW MEMORY</span><label>Title<input id="mem-title" required maxlength="80"></label><label>What happened?<input id="mem-desc" maxlength="300"></label><label>Date<input id="mem-date" type="date"></label><label>Photo (max 5 MB)<input id="mem-file" type="file" accept="image/*"></label><button class="btn btn-primary">Save memory 📸</button></form><div class="gal">${mem.map(m=>`<figure class="card">${m.url?`<img src="${esc(m.url)}" alt="${esc(m.title)}" loading="lazy">`:""}<strong>${esc(m.title)}</strong><small class="muted">${esc(m.happened_on||"")} ${esc(m.description||"")}</small>${rb("memory",m.id)}</figure>`).join("")}</div><div class="grid2" style="margin-top:18px">${box("bucket","OUR BUCKET LIST","A place or goal…")}${box("song","SONGS FOR EACH OTHER","Song – artist")}</div>`;
}
const RIDDLES=[["I have keys but no locks. What am I?","keyboard"],["The more you take, the more you leave behind. What am I?","footsteps"],["What has hands but cannot clap?","clock"],["What gets wetter the more it dries?","towel"],["I speak without a mouth and hear without ears. What am I?","echo"],["What can travel the world while staying in a corner?","stamp"],["What has a head and a tail but no body?","coin"],["What has to be broken before you can use it?","egg"],["I have cities but no houses. What am I?","map"],["What can you catch but not throw?","cold"],["What has teeth but cannot bite?","comb"],["What runs but never walks?","river"],["What has one eye but cannot see?","needle"],["The more of me there is, the less you see. What am I?","darkness"],["What is full of holes but still holds water?","sponge"],["What can fill a room but takes no space?","light"],["What has a thumb and four fingers but is not alive?","glove"],["What gets bigger the more you take away?","hole"],["What belongs to you but others use more than you?","name"],["What flies without wings?","time"],["What has words but never speaks?","book"],["What has a neck but no head?","bottle"],["What goes around the world but stays in a corner?","stamp"],["What is always in front of you but cannot be seen?","future"]];
function thinkPage(){
  const done=store.get("riddles",{}), all=RIDDLES.map((_,i)=>i), idx=[...shuffle(all.filter(i=>!done[i])),...shuffle(all.filter(i=>done[i]))].slice(0,6);
  $("#page-content").innerHTML=head("The Think Tank","Two minds, one mystery. New riddles every visit.")+`<div class="grid2">${idx.map(i=>{ const r=RIDDLES[i]; return `<div class="card"><span class="eyebrow">RIDDLE ${done[i]?"· SOLVED ✓":""}</span><div class="big" style="font-size:19px">${r[0]}</div><div class="add-task"><input id="r${i}" placeholder="Your answer" ${done[i]?`disabled value="${r[1]}"`:""}><button data-act="riddle" data-v="${i}" aria-label="Check">✓</button></div></div>`; }).join("")}</div><p class="scoreline" style="text-align:center">${RIDDLES.length} riddles in the bank. ${Object.keys(done).length} solved.</p>`;
}
function riddle(i){ const v=$("#r"+i).value.trim().toLowerCase(); if(!v) return; if(v.includes(RIDDLES[i][1])){ const d=store.get("riddles",{}); d[i]=1; store.set("riddles",d); win(); toast("Correct! 🎉"); thinkPage(); } else toast("Not quite. Think together!"); }
function wordle(){
  const W=WORD5, ans=W[(IDX()*31)%W.length]; const G=[];
  const score=g=>{ const r=Array(5).fill("a"), left=[...ans]; [...g].forEach((c,i)=>{if(c===ans[i]){r[i]="c";left[i]=null}}); [...g].forEach((c,i)=>{if(r[i]==="a"&&left.includes(c)){r[i]="p";left[left.indexOf(c)]=null}}); return r; };
  const col={c:"background:var(--mint);color:#04060c",p:"background:var(--gold);color:#04060c",a:"background:var(--s2)"};
  const draw=()=>{ const won=G.includes(ans), over=won||G.length>=6;
    $("#game").innerHTML=`<span class="eyebrow">WORD DETECTIVE · TODAY'S WORD</span><div style="display:grid;gap:6px;margin:16px auto;max-width:280px">${Array.from({length:6},(_,r)=>`<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${Array.from({length:5},(_,c)=>{const g=G[r];return `<div style="aspect-ratio:1;border:1px solid var(--line);border-radius:10px;display:grid;place-items:center;font:800 22px var(--serif);${g?col[score(g)[c]]:""}">${g?g[c]:""}</div>`}).join("")}</div>`).join("")}</div>${over?`<div class="big">${won?"Got it! 🎉":"The word was "+ans}</div><div id="wrace" class="scoreline"></div>`:`<div class="add-task"><input id="wg" maxlength="5" placeholder="5-letter guess" autocomplete="off"><button id="wgo" aria-label="Guess">→</button></div>`}<p class="scoreline">Green = right spot · Gold = wrong spot. Same word for both of you today!</p>`;
    if(won&&!G.won){ win(); G.won=1; } if(over&&!G.rep&&S.partnerId&&!S.demo){ G.rep=1; wordRace(G.length,won); } const b=$("#wgo"); if(b) b.onclick=()=>{ const v=$("#wg").value.trim().toUpperCase(); if(!/^[A-Z]{5}$/.test(v)) return toast("Enter exactly 5 letters."); G.push(v); draw(); }; };
  draw();
}

const dailyQ=()=>QUESTIONS[(IDX()*7919)%QUESTIONS.length];
async function loadDaily(){
  const el=$("#dailyq"); if(!el) return;
  const {data,error}=await S.sb.from("conversation_responses").select("*").eq("space_id",S.space.id).eq("day",today()); if(error) return toast(error.message);
  const mine=(data||[]).find(r=>r.user_id===S.user.id), her=(data||[]).find(r=>r.user_id!==S.user.id);
  el.innerHTML=`<span class="eyebrow">TODAY'S QUESTION · ANSWERS REVEAL WHEN BOTH OF YOU REPLY</span><div class="big">${esc(dailyQ())}</div>`+(mine?`<div class="bubble me">${esc(mine.answer)}</div>`+(her?`<div class="bubble" style="margin-top:8px"><b>${esc(herName())}:</b> ${esc(her.answer)}</div>`:`<p class="scoreline">Waiting for ${esc(herName())} to answer… 💙</p>`):`<form id="daily-form" class="add-task"><input id="daily-a" maxlength="400" placeholder="Your answer" required><button aria-label="Submit answer">✓</button></form>`);
}
async function loadStreak(){
  const el=$("#stat-streak"); if(!el||S.demo||!S.sb) return;
  const {data}=await S.sb.from("daily_tasks").select("task_date").eq("owner_id",S.user.id).eq("is_done",true).order("task_date",{ascending:false}).limit(400);
  const days=new Set((data||[]).map(r=>r.task_date)), f=x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; let n=0,d=new Date();
  if(!days.has(f(d))) d.setDate(d.getDate()-1); while(days.has(f(d))){n++;d.setDate(d.getDate()-1)} el.textContent=n;
}

/* ---------- reactions ---------- */
async function loadReactions(){ const {data}=await S.sb.from("reactions").select("*").eq("space_id",S.space.id); S.rx=data||[]; }
const rb=(type,id)=>`<div class="rx">${["❤️","😂","👍"].map(e=>{const l=(S.rx||[]).filter(r=>r.target_id===id&&r.emoji===e), mine=l.some(r=>r.user_id===S.user.id); return `<button class="${mine?"on":""}" data-act="react" data-v="${type}|${id}|${e}" aria-label="React ${e}">${e}${l.length?" "+l.length:""}</button>`}).join("")}</div>`;
async function react(v){
  const [type,id,emoji]=v.split("|"), mine=(S.rx||[]).find(r=>r.target_id===id&&r.emoji===emoji&&r.user_id===S.user.id);
  const {error}=mine?await S.sb.from("reactions").delete().eq("id",mine.id):await S.sb.from("reactions").insert({space_id:S.space.id,user_id:S.user.id,target_type:type,target_id:id,emoji});
  if(error) return toast(error.message); type==="message"?(S.page==="chat"?(closeSheet(),loadChatPage()):loadChat()):archivePage();
}
/* ---------- live Name / Animal / Place / Thing ---------- */
const CATS=["name","animal","place","thing"];
async function napNew(){ const letter=pick([..."ABCDEFGHIJKLMNOPRSTW"]); const {error}=await S.sb.from("nap_rounds").insert({space_id:S.space.id,created_by:S.user.id,letter}); if(error) return toast(error.message); $("#game").dataset.form=""; nap(); }
async function nap(){
  const g=$("#game"); clearInterval(S.napTimer); clearInterval(S.napTick); if(S.arcStop){ S.arcStop(); S.arcStop=null; }
  if(S.demo) return g.innerHTML=`<span class="eyebrow">NAME · ANIMAL · PLACE · THING</span><div class="big">Sign in so you and ${esc(herName())} can play live.</div>`;
  const draw=async()=>{
    const el=$("#game"); if(!el) return clearInterval(S.napTimer);
    const {data:rs}=await S.sb.from("nap_rounds").select("*").eq("space_id",S.space.id).order("created_at",{ascending:false}).limit(1), r=rs?.[0];
    if(!r){ el.dataset.form=""; el.innerHTML=`<span class="eyebrow">NAME · ANIMAL · PLACE · THING</span><div class="big">Ready when you are. Both of you open this game, then start.</div><button class="btn btn-primary" data-act="napnew">Start a round</button>`; return; }
    const {data:ans}=await S.sb.from("nap_answers").select("*").eq("round_id",r.id), mine=(ans||[]).find(a=>a.user_id===S.user.id), her=(ans||[]).find(a=>a.user_id!==S.user.id);
    if(!mine){ if(el.dataset.form===r.id) return; el.dataset.form=r.id; let t=60;
      el.innerHTML=`<span class="eyebrow">LETTER</span><div class="word" style="font-size:64px;margin:6px 0">${r.letter}</div><div class="pill" id="napt">60s</div><form id="nap-form" class="stack" style="text-align:left;margin-top:14px">${CATS.map(c=>`<label>${c[0].toUpperCase()+c.slice(1)} starting with ${r.letter}<input id="n-${c}" maxlength="40" autocomplete="off"></label>`).join("")}<button class="btn btn-primary">Submit</button></form>`;
      const send=async()=>{ clearInterval(S.napTick); const row={round_id:r.id,space_id:S.space.id,user_id:S.user.id}; CATS.forEach(c=>row[c]=($("#n-"+c)?.value||"").trim()); const {error}=await S.sb.from("nap_answers").insert(row); if(error&&!/duplicate/i.test(error.message)) toast(error.message); el.dataset.form=""; draw(); };
      $("#nap-form").onsubmit=ev=>{ev.preventDefault();send()}; S.napTick=setInterval(()=>{t--; const n=$("#napt"); if(n) n.textContent=t+"s"; if(t<=0) send();},1000); return; }
    const L=r.letter.toLowerCase(), sc=(a,b)=>CATS.reduce((n,c)=>{const v=(a[c]||"").trim().toLowerCase(); return n+(!v||v[0]!==L?0:b&&(b[c]||"").trim().toLowerCase()===v?5:10)},0);
    const row=c=>`<tr><td>${c}</td><td>${esc(mine[c]||"–")}</td><td>${her?esc(her[c]||"–"):"…"}</td></tr>`;
    if(her&&!el.dataset.won){ el.dataset.won=r.id; if(sc(mine,her)>sc(her,mine)) win(); }
    el.innerHTML=`<span class="eyebrow">LETTER ${r.letter}</span><table class="nap-t"><tr><th></th><th>${esc(myName())}</th><th>${esc(herName())}</th></tr>${CATS.map(row).join("")}<tr><th>Score</th><th>${sc(mine,her)}</th><th>${her?sc(her,mine):"…"}</th></tr></table><p class="scoreline">${her?"10 points for a valid answer, 5 if you both wrote the same one.":`Waiting for ${esc(herName())} to finish… 💙`}</p><button class="btn btn-outline" data-act="napnew">New round</button>`;
  };
  await draw(); S.napTimer=setInterval(draw,3000);
}

/* ---------- live two-player engine (both phones share one saved game state) ---------- */
async function refreshPartner(){ const m=await S.sb.from("space_members").select("user_id").eq("space_id",S.space.id).neq("user_id",S.user.id).maybeSingle(); if(m.data){ S.partnerId=m.data.user_id; const r=await S.sb.from("profiles").select("*").eq("id",S.partnerId).maybeSingle(); if(r.data) S.partner=r.data; } }
const nm=id=>id===S.user.id?myName():herName();
async function liveOpen(game,init,render){
  clearInterval(S.napTimer); const L=S.live={game,row:null,render};
  const get=async()=>{ const {data,error}=await S.sb.from("live_games").select("*").eq("space_id",S.space.id).eq("game",game).maybeSingle(); if(error) toast(error.message); return data; };
  let row=await get(); if(!row){ await S.sb.from("live_games").insert({space_id:S.space.id,game,state:init(),updated_by:S.user.id}); row=await get(); }
  if(!row) return; L.row=row; render(row.state);
  S.napTimer=setInterval(async()=>{ if(S.live!==L) return clearInterval(S.napTimer); const r=await get(); if(r&&r.version!==L.row.version){ L.row=r; render(r.state); } },1500);
}
async function liveMove(fn){
  const L=S.live; if(!L||!L.row) return; const ns=fn(JSON.parse(JSON.stringify(L.row.state))); if(!ns) return;
  const {data,error}=await S.sb.from("live_games").update({state:ns,version:L.row.version+1,updated_by:S.user.id,updated_at:new Date().toISOString()}).eq("id",L.row.id).eq("version",L.row.version).select();
  if(error) return toast(error.message);
  if(data&&data[0]){ L.row=data[0]; L.render(ns); } else { const {data:r}=await S.sb.from("live_games").select("*").eq("id",L.row.id).single(); if(r){ L.row=r; L.render(r.state); } }
}
const TTTL=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], tw=b=>TTTL.find(l=>b[l[0]]&&b[l[0]]===b[l[1]]&&b[l[0]]===b[l[2]]);
function lttt(){
  const ids=[S.user.id,S.partnerId].sort(), mk=["X","O"], fresh=()=>({b:Array(9).fill(""),t:0,w:null,s0:0,sc:{}});
  const render=s=>{ const w=tw(s.b), my=s.w===null&&ids[s.t]===S.user.id;
    const msg=s.w===null?(my?"Your move":`Waiting for ${esc(nm(ids[s.t]))}…`):s.w===2?"A draw. Well played.":`${esc(nm(ids[s.w]))} won! 🎉`;
    $("#game").innerHTML=`<span class="eyebrow">TIC-TAC-TOE · LIVE</span><div class="big">${msg}</div><div class="ttt">${s.b.map((c,i)=>`<button class="cell ${c.toLowerCase()} ${w&&w.includes(i)?"win":""}" data-i="${i}" ${c||!my?"disabled":""} aria-label="Square ${i+1}">${c}</button>`).join("")}</div>${s.w!==null?`<button class="btn btn-outline" id="again">Play again</button>`:""}<p class="scoreline">You are ${mk[ids.indexOf(S.user.id)]} · ${esc(myName())} ${s.sc[S.user.id]||0} — ${s.sc[S.partnerId]||0} ${esc(herName())}</p>`;
    $$(".cell").forEach(c=>c.onclick=()=>liveMove(st=>{ const i=+c.dataset.i; if(st.w!==null||st.b[i]||ids[st.t]!==S.user.id) return null; st.b[i]=mk[st.t]; if(tw(st.b)){ st.w=st.t; st.sc[ids[st.t]]=(st.sc[ids[st.t]]||0)+1; recordWin("tic-tac-toe",ids[st.t]); } else if(st.b.every(Boolean)) st.w=2; else st.t=1-st.t; return st; }));
    const a=$("#again"); if(a) a.onclick=()=>liveMove(st=>{ st.s0=1-st.s0; st.b=Array(9).fill(""); st.t=st.s0; st.w=null; return st; }); };
  liveOpen("ttt",fresh,render);
}
function lhang(){
  const both=[S.user.id,S.partnerId], fresh=()=>({ph:"set",word:"",setter:null,g:[],next:null});
  const render=s=>{ const g=$("#game");
    if(s.ph==="set"){ const can=!s.next||s.next===S.user.id;
      g.innerHTML=`<span class="eyebrow">HANGMAN · LIVE</span>`+(can?`<div class="big">Pick a secret word for ${esc(herName())}</div><form id="hw" class="add-task"><input id="hwi" maxlength="20" placeholder="Letters only" autocomplete="off" required><button aria-label="Set word">✓</button></form>`:`<div class="big">Waiting for ${esc(herName())} to pick a word… 💙</div>`);
      const f=$("#hw"); if(f) f.onsubmit=e=>{ e.preventDefault(); const w=$("#hwi").value.trim().toUpperCase(); if(!/^[A-Z]{3,20}$/.test(w)) return toast("Use 3 to 20 letters, no spaces."); liveMove(st=>{ if(st.ph!=="set") return null; st.word=w; st.setter=S.user.id; st.ph="play"; st.g=[]; return st; }); }; return; }
    const wrong=s.g.filter(c=>!s.word.includes(c)).length, lives=6-wrong, won=[...s.word].every(c=>s.g.includes(c)), over=won||lives<=0, setter=s.setter===S.user.id;
    g.innerHTML=`<span class="eyebrow">HANGMAN · LIVE</span><div class="word">${[...s.word].map(c=>s.g.includes(c)||over||setter?c:"_").join(" ")}</div><div>${"💙".repeat(Math.max(lives,0))}${"🖤".repeat(Math.min(wrong,6))}</div><div class="big">${over?(won?"Word found! 🎉":"Out of hearts!"):setter?`${esc(herName())} is guessing…`:"Pick a letter"}</div><div class="keys">${"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(c=>`<button class="key ${s.g.includes(c)&&s.word.includes(c)?"hit":""}" data-k="${c}" ${s.g.includes(c)||over||setter?"disabled":""}>${c}</button>`).join("")}</div>${over?`<button class="btn btn-outline" id="again">Swap roles</button>`:""}`;
    $$(".key").forEach(k=>k.onclick=()=>liveMove(st=>{ const c=k.dataset.k; if(st.setter===S.user.id||st.g.includes(c)) return null; st.g.push(c); return st; }));
    const a=$("#again"); if(a) a.onclick=()=>liveMove(st=>{ st.next=both.find(x=>x!==st.setter); st.ph="set"; st.word=""; st.setter=null; st.g=[]; return st; }); };
  liveOpen("hangman",fresh,render);
}
function lmem(){
  const E=["💙","⭐","🌙","🔥","🎧","🌊","🦋","🍀"], ids=[S.user.id,S.partnerId].sort(), fresh=()=>{ const E2=shuffle(EMO).slice(0,8); return {deck:shuffle([...E2,...E2]),open:[],done:{},t:0,sc:{},pend:false}; };
  const render=s=>{ const n=Object.keys(s.done).length, my=ids[s.t]===S.user.id&&!s.pend, a=s.sc[S.user.id]||0, b=s.sc[S.partnerId]||0;
    $("#game").innerHTML=`<span class="eyebrow">MEMORY MATCH · LIVE</span><div class="big">${n===16?(a===b?"A tie! 🤝":`${esc(nm(a>b?S.user.id:S.partnerId))} wins! 🎉`):ids[s.t]===S.user.id?"Your turn":`${esc(nm(ids[s.t]))}'s turn`}</div><div class="mem">${s.deck.map((c,i)=>{ const sh=s.open.includes(i)||s.done[i]!==undefined; return `<button class="mc ${sh?"open":""} ${s.done[i]!==undefined?"matched":""}" data-i="${i}" aria-label="Card ${i+1}">${sh?c:"?"}</button>`; }).join("")}</div><p class="scoreline">${esc(myName())} ${a} — ${b} ${esc(herName())}</p>${n===16?`<button class="btn btn-outline" id="again">New game</button>`:""}`;
    $$(".mc").forEach(c=>c.onclick=()=>{ if(!my) return; const i=+c.dataset.i;
      liveMove(st=>{ if(ids[st.t]!==S.user.id||st.pend||st.open.includes(i)||st.done[i]!==undefined) return null; st.open.push(i);
        if(st.open.length===2){ const [x,y]=st.open; if(st.deck[x]===st.deck[y]){ st.done[x]=st.done[y]=S.user.id; st.sc[S.user.id]=(st.sc[S.user.id]||0)+1; st.open=[]; if(Object.keys(st.done).length===16){ const a=st.sc[ids[0]]||0,b=st.sc[ids[1]]||0; if(a!==b) recordWin("memory",a>b?ids[0]:ids[1]); } } else st.pend=true; } return st; })
      .then(()=>{ const r=S.live?.row?.state; if(r&&r.pend&&ids[r.t]===S.user.id) setTimeout(()=>liveMove(st=>{ if(!st.pend) return null; st.open=[]; st.pend=false; st.t=1-st.t; return st; }),1200); }); });
    const a2=$("#again"); if(a2) a2.onclick=()=>liveMove(()=>fresh()); };
  liveOpen("memory",fresh,render);
}
function lwyr(){
  const fresh=()=>({q:wyrPair(),p:{}});
  const render=s=>{ const q=s.q, me=s.p[S.user.id], her=s.p[S.partnerId], both=me!==undefined&&her!==undefined;
    $("#game").innerHTML=`<span class="eyebrow">WOULD YOU RATHER · LIVE</span><div class="wyr">${q.map((o,k)=>`<button data-k="${k}" ${me!==undefined?"disabled":""} style="${me===k?"border-color:var(--blue)":""}">${esc(o)}${both?`<br><small>${me===k?"You":""}${me===k&&her===k?" + ":""}${her===k?esc(herName()):""}</small>`:me===k?"<br><small>Your pick</small>":""}</button>`).join("")}</div><p class="scoreline">${both?(me===her?"You picked the same! 💙":"Different picks. Ask each other why!"):me!==undefined?`Waiting for ${esc(herName())}…`:"Pick one. Picks are revealed when you both choose."}</p>${both?`<button class="btn btn-outline" id="again">Next one</button>`:""}`;
    $$(".wyr button").forEach(b=>b.onclick=()=>liveMove(st=>{ if(st.p[S.user.id]!==undefined) return null; st.p[S.user.id]=+b.dataset.k; return st; }));
    const a=$("#again"); if(a) a.onclick=()=>liveMove(st=>{ if(st.p[S.user.id]===undefined||st.p[S.partnerId]===undefined) return null; return fresh(); }); };
  liveOpen("wyr",fresh,render);
}
const TQ=[["Largest planet?",["Mars","Jupiter","Venus","Earth"],1],["How many continents?",["5","6","7","8"],2],["Capital of Nigeria?",["Lagos","Abuja","Kano","Ibadan"],1],["Chemical symbol for water?",["H2O","CO2","O2","NaCl"],0],["Fastest land animal?",["Lion","Horse","Cheetah","Leopard"],2],["Days in a leap year?",["365","366","364","367"],1],["Blue + yellow makes?",["Green","Purple","Orange","Brown"],0],["Smallest prime number?",["0","1","2","3"],2]];
function ltriv(){
  const fresh=()=>({qs:genTrivia(8),i:0,p:{},sc:{}});
  const render=s=>{ const a=s.sc[S.user.id]||0, b=s.sc[S.partnerId]||0, g=$("#game");
    if(s.i>=s.qs.length){ g.innerHTML=`<span class="eyebrow">BRAIN BATTLE · LIVE</span><div class="big">${a===b?"It's a tie! 🤝":`${esc(nm(a>b?S.user.id:S.partnerId))} wins! 🎉`}</div><p class="scoreline">${esc(myName())} ${a} — ${b} ${esc(herName())}</p><button class="btn btn-outline" id="again">Rematch</button>`; $("#again").onclick=()=>liveMove(()=>fresh()); return; }
    const q=s.qs[s.i], me=s.p[S.user.id], her=s.p[S.partnerId], both=me!==undefined&&her!==undefined;
    g.innerHTML=`<span class="eyebrow">BRAIN BATTLE · LIVE · ${s.i+1}/${s.qs.length}</span><div class="big">${esc(q[0])}</div><div class="wyr">${q[1].map((o,k)=>`<button data-k="${k}" ${me!==undefined?"disabled":""} style="${both&&q[2]===k?"border-color:var(--mint)":me===k?"border-color:var(--blue)":""}">${esc(o)}${both?`<br><small>${me===k?"You":""}${me===k&&her===k?" + ":""}${her===k?esc(herName()):""}</small>`:""}</button>`).join("")}</div><p class="scoreline">${esc(myName())} ${a} — ${b} ${esc(herName())} · ${both?"Both answered":me!==undefined?`Waiting for ${esc(herName())}…`:"Your answer stays hidden until you both reply."}</p>${both?`<button class="btn btn-outline" id="next">Next →</button>`:""}`;
    $$(".wyr button").forEach(x=>x.onclick=()=>liveMove(st=>{ if(st.p[S.user.id]!==undefined) return null; st.p[S.user.id]=+x.dataset.k; if(st.p[S.partnerId]!==undefined) for(const id of [S.user.id,S.partnerId]) if(st.p[id]===st.qs[st.i][2]) st.sc[id]=(st.sc[id]||0)+1; return st; }));
    const n=$("#next"); if(n) n.onclick=()=>liveMove(st=>{ if(st.p[S.user.id]===undefined||st.p[S.partnerId]===undefined) return null; st.i++; st.p={}; if(st.i>=st.qs.length){ const a=st.sc[S.user.id]||0,b=st.sc[S.partnerId]||0; if(a!==b) recordWin("brain battle",a>b?S.user.id:S.partnerId); } return st; }); };
  liveOpen("trivia",fresh,render);
}
function ltruth(){
  const ids=[S.user.id,S.partnerId].sort(), fresh=()=>({t:0,q:nextOf("truth",TRQ),sk:{},n:0});
  const render=s=>{ const cur=ids[s.t], my=cur===S.user.id, left=2-(s.sk[S.user.id]||0);
    $("#game").innerHTML=`<span class="eyebrow">TRUTH OR SKIP · LIVE</span><div class="big">${my?"Your truth:":`${esc(nm(cur))}'s truth:`}</div><div class="big" style="color:var(--sky)">${esc(s.q)}</div>${my?`<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn btn-primary" id="ans">I answered ✓</button><button class="btn btn-outline" id="skp" ${left>0?"":"disabled"}>Skip (${Math.max(left,0)} left)</button></div>`:`<p class="muted">Waiting for ${esc(nm(cur))} to answer or skip…</p>`}<p class="scoreline">${esc(myName())}: ${Math.max(2-(s.sk[S.user.id]||0),0)} skips left · ${esc(herName())}: ${Math.max(2-(s.sk[S.partnerId]||0),0)} skips left · Round ${s.n+1}</p>`;
    const adv=skip=>liveMove(st=>{ if(ids[st.t]!==S.user.id) return null; if(skip){ if((st.sk[S.user.id]||0)>=2) return null; st.sk[S.user.id]=(st.sk[S.user.id]||0)+1; } st.t=1-st.t; st.q=nextOf("truth",TRQ); st.n++; return st; });
    const a=$("#ans"), k=$("#skp"); if(a) a.onclick=()=>adv(false); if(k) k.onclick=()=>adv(true); };
  liveOpen("truth",fresh,render);
}
async function wordRace(n,won){
  const render=s=>{ const el=$("#wrace"); if(!el) return; const r=s.day===today()?s.res:{}, f=id=>r[id]?(r[id].w?`solved in ${r[id].n}`:"did not solve it"):"hasn't finished yet"; el.innerHTML=`${esc(myName())}: ${f(S.user.id)} · ${esc(herName())}: ${f(S.partnerId)}`; };
  await liveOpen("word",()=>({day:today(),res:{}}),render);
  liveMove(st=>{ if(st.day!==today()){ st.day=today(); st.res={}; } st.res[S.user.id]={n,w:won}; return st; });
}

/* ---------- chat room ---------- */
const EMOJI=["😀","😂","🥰","😍","😘","😭","🥺","😎","🤗","😴","😡","🤔","👍","👏","🙏","🔥","❤️","💙","💖","✨","🎉","🌹","🍕","☕"];
S.cm=[]; S.urls={}; S.rx=S.rx||[];
async function updateBadge(){ if(S.demo||!S.sb||!S.space) return; const {count}=await S.sb.from("messages").select("id",{count:"exact",head:true}).eq("space_id",S.space.id).neq("sender_id",S.user.id).is("seen_at",null).eq("deleted",false); const b=$("#chat-badge"); if(b){ b.textContent=count>9?"9+":(count||""); b.style.display=count&&S.page!=="chat"?"inline-grid":"none"; } }
async function onMsg(){ if(S.page==="chat") await loadChatPage(); updateBadge(); }
function onTyping(p){ if(!p||p.uid===S.user.id||S.page!=="chat") return; const e=$("#typing"); if(!e) return; e.textContent=`${herName()} is typing…`; clearTimeout(S.tyT); S.tyT=setTimeout(()=>{ const x=$("#typing"); if(x) x.textContent="Private chat"; },3000); }
function typing(){ const n=Date.now(); if(n-(S.lastType||0)<2000) return; S.lastType=n; try{ S.channel?.send({type:"broadcast",event:"typing",payload:{uid:S.user.id}}); }catch{} }
async function chatPage(){
  const el=$("#page-content"); el.classList.add("chatmode");
  if(S.demo) return el.innerHTML=`<div class="card"><span class="eyebrow">PREVIEW</span><h3>Our Chat</h3><p class="muted">Sign in with your accounts to chat with photos, voice notes, replies, pins and seen ticks.</p></div>`;
  S.reply=null; S.edit=null; S.cm=[];
  el.innerHTML=`<div class="chat-wrap"><div class="chat-head"><div class="avatar-pair"><span>${esc(myName()[0].toUpperCase())}</span><span>${esc(herName()[0].toUpperCase())}</span></div><div><strong>${esc(herName())}</strong><small id="typing" class="muted">Private chat</small></div></div><div id="pins" class="pins"></div><div id="msgs" class="msgs"><div class="skel"></div><div class="skel"></div></div><div id="replybar" class="replybar hidden"></div><div id="emoji" class="emoji hidden">${EMOJI.map(e=>`<button type="button" data-act="cemoji" data-v="${e}">${e}</button>`).join("")}</div><form id="chat-send" class="composer"><button type="button" class="ib" data-act="cemo" aria-label="Emoji">😊</button><input id="cin" maxlength="1000" autocomplete="off" placeholder="Message…"><button type="button" class="ib" data-act="cphoto" aria-label="Send photo">📷</button><input id="cfile" type="file" accept="image/*" hidden><button type="button" class="ib" id="cmic" data-act="cmic" aria-label="Record voice note">🎤</button><button class="ib send" aria-label="Send">➤</button></form><div id="sheet" class="sheet hidden" data-act="chclose"></div></div>`;
  $("#chat-send").onsubmit=sendText; $("#cin").oninput=typing;
  $("#cfile").onchange=async e=>{ const f=e.target.files[0]; e.target.value=""; if(!f) return; if(f.size>5e6) return toast("Photo must be under 5 MB."); await sendMedia(f,(f.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg","image","📷 Photo",f.type); };
  await loadChatPage(true);
}
async function loadChatPage(bottom){
  const {data,error}=await S.sb.from("messages").select("*").eq("space_id",S.space.id).order("created_at",{ascending:false}).limit(120); if(error) return toast(error.message);
  S.cm=(data||[]).reverse(); await loadReactions();
  const need=S.cm.filter(m=>m.media_path&&!m.deleted&&!S.urls[m.media_path]).map(m=>m.media_path);
  if(need.length){ const {data:u}=await S.sb.storage.from("chat").createSignedUrls(need,3600); (u||[]).forEach(x=>{ if(x.signedUrl) S.urls[x.path]=x.signedUrl; }); }
  S.cm.forEach(m=>{ if(m.media_path) m.url=S.urls[m.media_path]; });
  const box=$("#msgs"); if(!box) return; const atEnd=bottom||box.scrollHeight-box.scrollTop-box.clientHeight<140;
  box.innerHTML=renderMsgs()||`<div class="empty" style="text-align:center">No messages yet. Say hi 💙</div>`;
  const pins=S.cm.filter(m=>m.pinned&&!m.deleted), pe=$("#pins"); if(pe) pe.innerHTML=pins.length?`📌 ${pins.length>1?pins.length+" pinned · ":""}${esc((pins[pins.length-1].kind==="text"?pins[pins.length-1].body:pins[pins.length-1].body).slice(0,70))}`:"";
  if(atEnd) box.scrollTop=box.scrollHeight;
  if(document.visibilityState==="visible"&&S.cm.some(m=>m.sender_id!==S.user.id&&!m.seen_at&&!m.deleted)){ await S.sb.rpc("chat_mark_seen",{sid:S.space.id}); updateBadge(); }
}
function dayLabel(d){ const t=new Date(), y=new Date(Date.now()-864e5), same=(a,b)=>a.toDateString()===b.toDateString(); return same(d,t)?"Today":same(d,y)?"Yesterday":d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"}); }
function renderMsgs(){
  let last="";
  return S.cm.map(m=>{
    const d=new Date(m.created_at), dk=d.toDateString(), sep=dk!==last?`<div class="dsep">${esc(dayLabel(d))}</div>`:""; last=dk;
    const mine=m.sender_id===S.user.id, t=d.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
    const body=m.deleted?`<i class="muted">Message deleted</i>`:m.kind==="image"?(m.url?`<img class="cimg" src="${esc(m.url)}" alt="Photo" loading="lazy">`:"📷 Photo"):m.kind==="voice"?(m.url?`<audio controls preload="none" src="${esc(m.url)}"></audio>`:"🎤 Voice note"):esc(m.body).replace(/\n/g,"<br>");
    const rp=m.reply_to&&S.cm.find(x=>x.id===m.reply_to), quote=rp?`<div class="quote">${esc(rp.deleted?"Message deleted":rp.kind==="text"?rp.body.slice(0,80):rp.body)}</div>`:"";
    const cnt={}; S.rx.filter(r=>r.target_id===m.id&&!m.deleted).forEach(r=>cnt[r.emoji]=(cnt[r.emoji]||0)+1);
    const chips=Object.keys(cnt).length?`<div class="chips">${Object.entries(cnt).map(([e,n])=>`<span>${e}${n>1?" "+n:""}</span>`).join("")}</div>`:"";
    const tick=mine&&!m.deleted?(m.seen_at?`<span class="tick seen">✓✓</span>`:`<span class="tick">✓</span>`):"";
    return `${sep}<div class="msgrow ${mine?"me":""}"><div class="bub ${mine?"me":""}" data-act="msg" data-v="${m.id}">${m.pinned&&!m.deleted?`<span class="pinmark">📌</span>`:""}${quote}${body}<div class="meta">${m.edited_at&&!m.deleted?"edited · ":""}${t} ${tick}</div>${chips}</div></div>`;
  }).join("");
}
function showBar(t){ const b=$("#replybar"); if(!b) return; b.innerHTML=`<span>${esc(t)}</span><button type="button" class="text-button" data-act="creplyx" aria-label="Cancel">✕</button>`; b.classList.remove("hidden"); }
function clearReply(){ S.reply=null; S.edit=null; $("#replybar")?.classList.add("hidden"); const i=$("#cin"); if(i&&S.editing){ i.value=""; S.editing=false; } }
function closeSheet(){ $("#sheet")?.classList.add("hidden"); }
function openSheet(id){
  const m=S.cm.find(x=>x.id===id); if(!m||m.deleted) return; const mine=m.sender_id===S.user.id, sh=$("#sheet"); if(!sh) return;
  sh.innerHTML=`<div data-act="x"><div class="rxrow">${["❤️","😂","👍","😮","😢"].map(e=>`<button type="button" data-act="react" data-v="message|${m.id}|${e}" style="background:none;font-size:26px;padding:4px">${e}</button>`).join("")}</div><button type="button" data-act="chreply" data-v="${m.id}">↩ Reply</button><button type="button" data-act="chpin" data-v="${m.id}">${m.pinned?"📌 Unpin":"📌 Pin"}</button>${mine&&m.kind==="text"?`<button type="button" data-act="chedit" data-v="${m.id}">✎ Edit</button>`:""}${mine?`<button type="button" data-act="chdel" data-v="${m.id}">🗑 Delete</button>`:""}<button type="button" data-act="chclose">Close</button></div>`;
  sh.classList.remove("hidden");
}
function setReply(id){ const m=S.cm.find(x=>x.id===id); if(!m) return; S.reply=id; S.edit=null; closeSheet(); showBar("Replying to: "+(m.kind==="text"?m.body.slice(0,60):m.body)); $("#cin")?.focus(); }
function startEdit(id){ const m=S.cm.find(x=>x.id===id); if(!m) return; S.edit=id; S.reply=null; S.editing=true; closeSheet(); $("#cin").value=m.body; $("#cin").focus(); showBar("Editing message"); }
async function delMsg(id){ closeSheet(); if(!confirm("Delete this message for both of you?")) return; const {error}=await S.sb.rpc("chat_delete",{mid:id}); if(error) toast(error.message); loadChatPage(); }
async function pinMsg(id){ closeSheet(); const m=S.cm.find(x=>x.id===id); const {error}=await S.sb.rpc("chat_pin",{mid:id,pin:!m.pinned}); if(error) toast(error.message); loadChatPage(); }
async function sendText(e){
  e.preventDefault(); const i=$("#cin"), body=i.value.trim(); if(!body) return;
  if(S.edit){ const id=S.edit; S.editing=false; clearReply(); i.value=""; const {error}=await S.sb.rpc("chat_edit",{mid:id,new_body:body}); if(error) toast(error.message); return loadChatPage(); }
  i.value=""; const {error}=await S.sb.from("messages").insert({space_id:S.space.id,sender_id:S.user.id,body,reply_to:S.reply||null}); if(error){ i.value=body; return toast(error.message); }
  clearReply(); loadChatPage(true);
}
async function sendMedia(file,ext,kind,label,type){
  const path=`${S.space.id}/${crypto.randomUUID()}.${ext}`; const up=await S.sb.storage.from("chat").upload(path,file,{contentType:type||file.type}); if(up.error) return toast(up.error.message);
  const {error}=await S.sb.from("messages").insert({space_id:S.space.id,sender_id:S.user.id,body:label,kind,media_path:path,reply_to:S.reply||null}); if(error) return toast(error.message); clearReply(); loadChatPage(true);
}
async function toggleMic(){
  const b=$("#cmic"); if(S.rec){ S.rec.stop(); return; }
  try{
    const st=await navigator.mediaDevices.getUserMedia({audio:true}), mt=["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t))||"", rec=new MediaRecorder(st,mt?{mimeType:mt}:{}), chunks=[], t0=Date.now();
    rec.ondataavailable=e=>chunks.push(e.data);
    rec.onstop=async()=>{ st.getTracks().forEach(t=>t.stop()); clearTimeout(S.recT); S.rec=null; if(b){ b.textContent="🎤"; b.classList.remove("rec"); } if(Date.now()-t0<700) return toast("Too short. Hold the mic a little longer.");
      const type=rec.mimeType||mt||"audio/webm", blob=new Blob(chunks,{type}); if(blob.size>3e6) return toast("Voice note is too long."); await sendMedia(blob,type.includes("mp4")?"m4a":"webm","voice","🎤 Voice note",type); };
    rec.start(); S.rec=rec; b.textContent="⏹"; b.classList.add("rec"); S.recT=setTimeout(()=>{ if(rec.state==="recording") rec.stop(); },60000); toast("Recording… tap ⏹ to send.");
  }catch(err){ toast("The microphone is blocked. Allow it in your browser settings."); }
}

/* ---------- scoreboard, new live games, journal, polls ---------- */
const EMO=L("💙|⭐|🌙|🔥|🎧|🌊|🦋|🍀|🌸|🍓|🐱|🎈|🍕|🌈|🦄|🍩|🎸|🚀|🌻|🐼|🍉|🎁|⚡|🐬|🍒|🌴|🎨|🧁|🦊|🪁");
function recordWin(game,uid){ try{ S.sb.from("game_wins").insert({space_id:S.space.id,user_id:uid,game}).then(()=>{}); }catch{} }
async function loadScore(){
  const el=$("#score"); if(!el||!S.sb||!S.space||S.demo) return; const {data}=await S.sb.from("game_wins").select("user_id,game").eq("space_id",S.space.id), w=data||[], me=w.filter(r=>r.user_id===S.user.id).length, by={};
  w.forEach(r=>{ by[r.game]=by[r.game]||{m:0,h:0}; if(r.user_id===S.user.id) by[r.game].m++; else by[r.game].h++; });
  el.innerHTML=`<span class="eyebrow">LIFETIME SCOREBOARD</span><div class="big">${esc(myName())} ${me} — ${w.length-me} ${esc(herName())}</div>${Object.entries(by).map(([g,v])=>`<span class="pill" style="margin:2px">${esc(g)} ${v.m}–${v.h}</span>`).join("")||`<p class="muted">Win a live game and it appears here.</p>`}`;
}
function lc4(){
  const ids=[S.user.id,S.partnerId].sort(), C=7, R=6, fresh=()=>({b:Array(42).fill(-1),t:0,w:null,s0:0,sc:{}});
  const four=(b,p)=>{ for(let r=0;r<R;r++) for(let c=0;c<C;c++) for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){ let k=0; for(;k<4;k++){ const rr=r+dr*k, cc=c+dc*k; if(rr<0||rr>=R||cc<0||cc>=C||b[rr*C+cc]!==p) break; } if(k===4) return true; } return false; };
  const render=s=>{ const my=s.w===null&&ids[s.t]===S.user.id, msg=s.w===null?(my?"Your move":`Waiting for ${esc(nm(ids[s.t]))}…`):s.w===2?"A draw!":`${esc(nm(ids[s.w]))} won! 🎉`;
    $("#game").innerHTML=`<span class="eyebrow">CONNECT FOUR · LIVE</span><div class="big">${msg}</div><div class="c4">${Array.from({length:C},(_,c)=>`<div class="c4c" data-c="${c}" role="button" aria-label="Column ${c+1}">${Array.from({length:R},(_,r)=>{ const v=s.b[r*C+c]; return `<i class="${v<0?"e":"p"+v}"></i>`; }).join("")}</div>`).join("")}</div>${s.w!==null?`<button class="btn btn-outline" id="again">Play again</button>`:""}<p class="scoreline">You are ${ids.indexOf(S.user.id)?"gold":"blue"} · ${esc(myName())} ${s.sc[S.user.id]||0} — ${s.sc[S.partnerId]||0} ${esc(herName())}</p>`;
    $$(".c4c").forEach(el=>el.onclick=()=>liveMove(st=>{ const c=+el.dataset.c; if(st.w!==null||ids[st.t]!==S.user.id) return null; let r=R-1; while(r>=0&&st.b[r*C+c]!==-1) r--; if(r<0) return null; st.b[r*C+c]=st.t; if(four(st.b,st.t)){ st.w=st.t; st.sc[ids[st.t]]=(st.sc[ids[st.t]]||0)+1; recordWin("connect four",ids[st.t]); } else if(st.b.every(v=>v>=0)) st.w=2; else st.t=1-st.t; return st; }));
    const a=$("#again"); if(a) a.onclick=()=>liveMove(st=>{ st.s0=1-st.s0; st.b=Array(42).fill(-1); st.t=st.s0; st.w=null; return st; }); };
  liveOpen("c4",fresh,render);
}
function lrps(){
  const E={r:"🪨",p:"📄",s:"✂️"}, beat={r:"s",p:"r",s:"p"}, fresh=()=>({p:{},sc:{},w:null});
  const render=s=>{ const U=S.user.id, H=S.partnerId, me=s.p[U], her=s.p[H], both=me!==undefined&&her!==undefined;
    const res=both?(me===her?"A tie. Go again!":beat[me]===her?"You win this round! 🎉":`${esc(herName())} wins this round.`):me!==undefined?`Waiting for ${esc(herName())}…`:"Choose your move";
    $("#game").innerHTML=`<span class="eyebrow">ROCK PAPER SCISSORS · FIRST TO 3</span><div class="big">${s.w?`${esc(nm(s.w))} wins the match! 🏆`:res}</div>${both?`<div class="big">${E[me]} vs ${E[her]}</div>`:""}<div style="display:flex;gap:10px;justify-content:center">${["r","p","s"].map(k=>`<button class="btn btn-ghost" style="font-size:30px;width:auto;margin:0" data-k="${k}" ${me!==undefined||s.w?"disabled":""}>${E[k]}</button>`).join("")}</div><p class="scoreline">${esc(myName())} ${s.sc[U]||0} — ${s.sc[H]||0} ${esc(herName())}</p>${s.w?`<button class="btn btn-outline" id="again">New match</button>`:both?`<button class="btn btn-outline" id="next">Next round</button>`:""}`;
    $$("[data-k]").forEach(b=>b.onclick=()=>liveMove(st=>{ const k=b.dataset.k; if(st.p[U]!==undefined||st.w) return null; st.p[U]=k; const o=st.p[H]; if(o!==undefined&&o!==k){ const w=beat[k]===o?U:H; st.sc[w]=(st.sc[w]||0)+1; if(st.sc[w]>=3){ st.w=w; recordWin("rock paper scissors",w); } } return st; }));
    const n=$("#next"); if(n) n.onclick=()=>liveMove(st=>{ if(st.p[U]===undefined||st.p[H]===undefined) return null; st.p={}; return st; });
    const a=$("#again"); if(a) a.onclick=()=>liveMove(()=>fresh()); };
  liveOpen("rps",fresh,render);
}
function lknow(){
  const fresh=sc=>({q:nextOf("know",KNOW),a:{},g:{},ok:{},sc:sc||{}});
  const render=s=>{ const U=S.user.id, H=S.partnerId, done=s.a[U]!==undefined, bothDone=done&&s.a[H]!==undefined, myOk=s.ok[U]!==undefined, bothOk=myOk&&s.ok[H]!==undefined, sl=`Points: ${esc(myName())} ${s.sc[U]||0} — ${s.sc[H]||0} ${esc(herName())}`;
    if(!done&&$("#kf")){ const x=$("#kscore"); if(x) x.innerHTML=sl; return; }
    let body;
    if(!done) body=`<form id="kf" class="stack" style="text-align:left"><label>Your ${esc(s.q)}<input id="ka" maxlength="80" required></label><label>Guess ${esc(herName())}'s ${esc(s.q)}<input id="kg" maxlength="80" required></label><button class="btn btn-primary">Lock in</button></form>`;
    else if(!bothDone) body=`<p class="muted">Locked in. Waiting for ${esc(herName())}… 💙</p>`;
    else body=`<div class="card" style="text-align:left;margin:10px 0"><p><b>${esc(myName())}</b> said: ${esc(s.a[U])}<br>and guessed ${esc(herName())}: <i>${esc(s.g[U])}</i></p><p><b>${esc(herName())}</b> said: ${esc(s.a[H])}<br>and guessed you: <i>${esc(s.g[H])}</i></p></div>`+(myOk?`<p class="muted">${bothOk?"":`Waiting for ${esc(herName())} to mark…`}</p>`:`<p>Was your guess about ${esc(herName())} right?</p><div style="display:flex;gap:10px;justify-content:center"><button class="btn btn-primary" id="yes">Yes ✓</button><button class="btn btn-outline" id="no">Not quite</button></div>`)+(bothOk?`<button class="btn btn-outline" id="next" style="margin-top:10px">Next question</button>`:"");
    $("#game").innerHTML=`<span class="eyebrow">HOW WELL DO YOU KNOW ME · LIVE</span>${body}<p class="scoreline" id="kscore">${sl}</p>`;
    const f=$("#kf"); if(f) f.onsubmit=e=>{ e.preventDefault(); liveMove(st=>{ if(st.a[U]!==undefined) return null; st.a[U]=$("#ka").value.trim(); st.g[U]=$("#kg").value.trim(); return st; }); };
    const mark=ok=>liveMove(st=>{ if(st.ok[U]!==undefined) return null; st.ok[U]=ok; if(ok) st.sc[U]=(st.sc[U]||0)+1; return st; });
    const y=$("#yes"), n=$("#no"), nx=$("#next"); if(y) y.onclick=()=>mark(true); if(n) n.onclick=()=>mark(false);
    if(nx) nx.onclick=()=>liveMove(st=>{ if(st.ok[U]===undefined||st.ok[H]===undefined) return null; return fresh(st.sc); }); };
  liveOpen("know",()=>fresh(),render);
}
function lstory(){
  const ids=[S.user.id,S.partnerId].sort(), fresh=()=>({lines:[{u:null,t:opener()}],t:0});
  const render=s=>{ const my=ids[s.t]===S.user.id;
    $("#game").innerHTML=`<span class="eyebrow">STORY CHAIN · LIVE</span><div class="storybox">${s.lines.map(l=>`<span style="color:${l.u===null?"var(--gold)":l.u===S.user.id?"var(--sky)":"var(--pink)"}">${esc(l.t)}</span>`).join(" ")}</div>${my?`<form id="sf" class="add-task"><input id="si" maxlength="160" placeholder="Add the next sentence…" autocomplete="off" required><button aria-label="Add">+</button></form>`:`<p class="muted">Waiting for ${esc(nm(ids[s.t]))} to add a sentence…</p>`}<button class="btn btn-outline" id="again">Start a new story</button><p class="scoreline">${s.lines.length} sentences so far. Blue is yours, pink is ${esc(herName())}'s.</p>`;
    const f=$("#sf"); if(f) f.onsubmit=e=>{ e.preventDefault(); const t=$("#si").value.trim(); liveMove(st=>{ if(!t||ids[st.t]!==S.user.id||st.lines.length>80) return null; st.lines.push({u:S.user.id,t}); st.t=1-st.t; return st; }); };
    $("#again").onclick=()=>liveMove(()=>fresh()); };
  liveOpen("story",fresh,render);
}
function lchar(){
  const ids=[S.user.id,S.partnerId].sort(), fresh=sp=>({sp:sp||ids[0],word:nextOf("char",CHARW),clue:"",g:[],solved:false}); S.csig=null;
  const render=s=>{ const sig=[s.sp,s.word,s.clue,s.g.length,s.solved].join("|"); if(sig===S.csig) return; S.csig=sig; const setter=s.sp===S.user.id;
    $("#game").innerHTML=`<span class="eyebrow">EMOJI CHARADES · LIVE</span>`+(setter?`<div class="big">Act out: <b style="color:var(--gold)">${esc(s.word)}</b></div><p class="muted">Use only emojis. ${esc(herName())} will guess.</p><div class="big">${esc(s.clue)||"…"}</div>${s.solved?"":`<form id="cf" class="add-task"><input id="ci" maxlength="40" placeholder="Type emojis 🎬🍿" autocomplete="off" value="${esc(s.clue)}"><button aria-label="Send">➤</button></form>`}`:`<p class="muted">${esc(nm(s.sp))} is acting it out with emojis:</p><div class="big" style="font-size:40px">${esc(s.clue)||"…waiting for a clue"}</div>${s.solved?"":`<form id="cg" class="add-task"><input id="cgi" maxlength="40" placeholder="Your guess" autocomplete="off" required><button aria-label="Guess">✓</button></form>`}`)+`<p class="scoreline">${s.g.length?"Guesses: "+s.g.map(esc).join(", "):"No guesses yet."}</p>${s.solved?`<div class="big">Solved! It was ${esc(s.word)} 🎉</div><button class="btn btn-outline" id="next">Next round (swap)</button>`:""}`;
    const cf=$("#cf"); if(cf) cf.onsubmit=e=>{ e.preventDefault(); const v=$("#ci").value.trim(); liveMove(st=>{ if(st.sp!==S.user.id) return null; st.clue=v; return st; }); };
    const cg=$("#cg"); if(cg) cg.onsubmit=e=>{ e.preventDefault(); const t=$("#cgi").value.trim(); liveMove(st=>{ if(!t||st.solved||st.sp===S.user.id) return null; st.g.push(t); if(t.toLowerCase()===st.word.toLowerCase()){ st.solved=true; recordWin("emoji charades",S.user.id); } return st; }); };
    const nx=$("#next"); if(nx) nx.onclick=()=>liveMove(st=>{ if(!st.solved) return null; return fresh(ids.find(x=>x!==st.sp)); }); };
  liveOpen("charades",()=>fresh(),render);
}
function lnum(){
  const ids=[S.user.id,S.partnerId].sort(), fresh=(t0,sc)=>({t:1+Math.floor(Math.random()*100),turn:t0||0,gs:[],w:null,s0:t0||0,sc:sc||{}});
  const render=s=>{ const my=s.w===null&&ids[s.turn]===S.user.id;
    $("#game").innerHTML=`<span class="eyebrow">NUMBER DUEL · 1 TO 100</span><div class="big">${s.w!==null?`${esc(nm(s.w))} found it: ${s.t}! 🎉`:my?"Your guess":`Waiting for ${esc(nm(ids[s.turn]))}…`}</div>${my?`<form id="nf" class="add-task"><input id="ng" type="number" min="1" max="100" placeholder="1–100" required><button aria-label="Guess">✓</button></form>`:""}<div style="text-align:left">${s.gs.slice().reverse().map(g=>`<div class="task-row"><span class="t">${esc(nm(g.u))}: <b>${g.n}</b></span><span class="pill">${g.n===s.t?"✓ correct":g.n<s.t?"↑ higher":"↓ lower"}</span></div>`).join("")}</div>${s.w!==null?`<button class="btn btn-outline" id="again" style="margin-top:10px">New number</button>`:""}<p class="scoreline">${esc(myName())} ${s.sc[S.user.id]||0} — ${s.sc[S.partnerId]||0} ${esc(herName())}</p>`;
    const f=$("#nf"); if(f) f.onsubmit=e=>{ e.preventDefault(); const n=+$("#ng").value; liveMove(st=>{ if(st.w!==null||ids[st.turn]!==S.user.id||!(n>=1&&n<=100)) return null; st.gs.push({u:S.user.id,n}); if(n===st.t){ st.w=S.user.id; st.sc[S.user.id]=(st.sc[S.user.id]||0)+1; recordWin("number duel",S.user.id); } else st.turn=1-st.turn; return st; }); };
    const a=$("#again"); if(a) a.onclick=()=>liveMove(st=>fresh(1-st.s0,st.sc)); };
  liveOpen("num",()=>fresh(),render);
}
function lrace(){
  const fresh=()=>({txt:shuffle(WORDLIST).slice(0,8).join(" "),res:{}});
  const render=s=>{ const U=S.user.id, H=S.partnerId, mine=s.res[U], her=s.res[H], both=mine&&her, t=ms=>(ms/1000).toFixed(1)+"s";
    const info=both?`${mine.ms<her.ms?esc(myName()):esc(herName())} wins! ${esc(myName())} ${t(mine.ms)} · ${esc(herName())} ${t(her.ms)}`:mine?`You finished in ${t(mine.ms)}. Waiting for ${esc(herName())}…`:her?`${esc(herName())} already finished in ${t(her.ms)}. Catch up!`:"Type the sentence exactly. The timer starts when you type.";
    const ta=$("#rt"); if(!mine&&ta&&ta.dataset.txt===s.txt){ $("#rstat").innerHTML=info; return; }
    $("#game").innerHTML=`<span class="eyebrow">TYPING RACE · LIVE</span><div class="storybox">${esc(s.txt)}</div>${mine?"":`<textarea id="rt" data-txt="${esc(s.txt)}" rows="3" placeholder="Type here…" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>`}<p id="rstat" class="scoreline">${info}</p>${both?`<button class="btn btn-outline" id="next">Next sentence</button>`:""}`;
    const t0={v:0}, x=$("#rt"); if(x) x.oninput=()=>{ if(!t0.v) t0.v=Date.now(); if(x.value.trim()===s.txt){ const ms=Date.now()-t0.v; x.disabled=true; liveMove(st=>{ if(st.res[U]) return null; st.res[U]={ms}; if(st.res[H]) recordWin("typing race",st.res[H].ms<ms?H:U); return st; }); } };
    const n=$("#next"); if(n) n.onclick=()=>liveMove(st=>{ if(!(st.res[U]&&st.res[H])) return null; return fresh(); }); };
  liveOpen("race",fresh,render);
}
function ldraw(){
  const ids=[S.user.id,S.partnerId].sort(), COL=["#111111","#e5484d","#2f7bff","#2fb36b","#f5a623"], fresh=dr=>({dr:dr||ids[0],word:nextOf("draw",NOUNS),strokes:[],g:[],solved:false}); S.dsig=null; S.dcol=0;
  let cur=null, drawing=false, cx=null;
  const paint=st=>{ cx.clearRect(0,0,300,300); cx.lineCap="round"; cx.lineJoin="round"; cx.lineWidth=4; for(const k of st){ cx.strokeStyle=COL[k[0]]||COL[0]; cx.beginPath(); cx.moveTo(k[1]*3,k[2]*3); if(k.length<=3) cx.lineTo(k[1]*3+.1,k[2]*3); for(let i=3;i<k.length;i+=2) cx.lineTo(k[i]*3,k[i+1]*3); cx.stroke(); } };
  const pt=(e,cv)=>{ const r=cv.getBoundingClientRect(); return [Math.max(0,Math.min(100,Math.round((e.clientX-r.left)/r.width*100))),Math.max(0,Math.min(100,Math.round((e.clientY-r.top)/r.height*100)))]; };
  const render=s=>{ const g=$("#game"), drawer=s.dr===S.user.id;
    if(!$("#dcv")){ g.innerHTML=`<span class="eyebrow">DRAW & GUESS · LIVE</span><div class="big" id="dinfo" style="font-size:20px"></div><canvas id="dcv" class="dcv" width="300" height="300"></canvas><div id="dtools"></div><div id="dguess"></div>`; const cv=$("#dcv"); cx=cv.getContext("2d");
      cv.onpointerdown=e=>{ const st=S.live.row.state; if(st.dr!==S.user.id||st.solved) return; drawing=true; cv.setPointerCapture&&cv.setPointerCapture(e.pointerId); const p=pt(e,cv); cur=[S.dcol,p[0],p[1]]; cx.strokeStyle=COL[S.dcol]; cx.lineWidth=4; cx.lineCap="round"; cx.beginPath(); cx.moveTo(p[0]*3,p[1]*3); cx.lineTo(p[0]*3+.1,p[1]*3); cx.stroke(); e.preventDefault(); };
      cv.onpointermove=e=>{ if(!drawing) return; const p=pt(e,cv), n=cur.length; if(p[0]===cur[n-2]&&p[1]===cur[n-1]) return; cur.push(p[0],p[1]); cx.lineTo(p[0]*3,p[1]*3); cx.stroke(); };
      const end=()=>{ if(!drawing) return; drawing=false; const k=cur; cur=null; liveMove(st=>{ if(st.dr!==S.user.id||st.solved||st.strokes.reduce((n,x)=>n+x.length,0)+k.length>3000) return null; st.strokes.push(k); return st; }); };
      cv.onpointerup=end; cv.onpointercancel=end; }
    if(!drawing) paint(s.strokes);
    const sig=[s.dr,s.solved,s.g.length,s.word].join("|"); if(sig===S.dsig) return; S.dsig=sig;
    $("#dinfo").innerHTML=drawer?`Draw: <b style="color:var(--gold)">${esc(s.word)}</b>`:s.solved?`Solved! It was <b>${esc(s.word)}</b> 🎉`:`Guess what ${esc(nm(s.dr))} is drawing`;
    $("#dtools").innerHTML=drawer&&!s.solved?`<div style="display:flex;gap:8px;justify-content:center;margin:10px 0">${COL.map((c,i)=>`<button class="ib" data-c="${i}" style="background:${c};width:34px;height:34px" aria-label="Colour ${i+1}"></button>`).join("")}<button class="btn btn-ghost" id="dclr" style="width:auto;margin:0">Clear</button></div>`:"";
    $("#dguess").innerHTML=s.solved?`<button class="btn btn-outline" id="dnext">Next round (swap)</button>`:!drawer?`<form id="dgf" class="add-task"><input id="dgi" maxlength="40" placeholder="Your guess" autocomplete="off" required><button aria-label="Guess">✓</button></form><p class="scoreline">${s.g.length?"Guesses: "+s.g.map(esc).join(", "):""}</p>`:`<p class="scoreline">${s.g.length?esc(herName())+" guessed: "+s.g.map(esc).join(", "):"Waiting for guesses…"}</p>`;
    $$("[data-c]").forEach(b=>b.onclick=()=>{ S.dcol=+b.dataset.c; });
    const c=$("#dclr"); if(c) c.onclick=()=>liveMove(st=>{ st.strokes=[]; return st; });
    const f=$("#dgf"); if(f) f.onsubmit=e=>{ e.preventDefault(); const t=$("#dgi").value.trim(); liveMove(st=>{ if(!t||st.solved||st.dr===S.user.id) return null; st.g.push(t); if(t.toLowerCase()===st.word.toLowerCase()){ st.solved=true; recordWin("draw & guess",S.user.id); } return st; }); };
    const nx=$("#dnext"); if(nx) nx.onclick=()=>liveMove(st=>{ if(!st.solved) return null; return fresh(ids.find(x=>x!==st.dr)); }); };
  liveOpen("draw",()=>fresh(),render);
}
async function journalPage(){
  const el=$("#page-content"); if(S.demo||!S.sb) return; el.innerHTML=head("Journal & Gratitude Jar","Private to the two of you.")+`<div class="skel"></div>`;
  const [j,pi]=await Promise.all([S.sb.from("journal_entries").select("*").eq("space_id",S.space.id).order("created_at",{ascending:false}).limit(80),S.sb.from("pings").select("*").eq("space_id",S.space.id).gte("created_at",new Date(Date.now()-7*864e5).toISOString()).order("created_at")]);
  const E=S.jr=j.data||[], pg=pi.data||[], days=[...Array(7)].map((_,i)=>new Date(Date.now()-(6-i)*864e5));
  const mood=(uid,d)=>{ const r=pg.filter(p=>p.sender_id===uid&&/feeling/.test(p.msg)&&new Date(p.created_at).toDateString()===d.toDateString()).pop(), m=r&&r.msg.match(/feeling (\S+)/); return m?m[1]:"·"; };
  const row=(uid,n)=>`<tr><th>${esc(n)}</th>${days.map(d=>`<td>${mood(uid,d)}</td>`).join("")}</tr>`;
  const ent=k=>E.filter(e=>e.kind===k).map(e=>`<div class="task-row"><span class="t"><b>${esc(e.author_id===S.user.id?myName():herName())}</b> · <small class="muted">${new Date(e.created_at).toLocaleDateString()}</small><br>${esc(e.body)}</span>${e.author_id===S.user.id?`<button class="del" data-act="jdel" data-v="${e.id}" aria-label="Delete">×</button>`:""}</div>`).join("")||`<div class="empty">Nothing yet.</div>`;
  el.innerHTML=head("Journal & Gratitude Jar","Private to the two of you.")+`<div class="card" style="margin-bottom:18px"><span class="eyebrow">THIS WEEK'S MOODS</span><div style="overflow-x:auto"><table class="nap-t"><tr><th></th>${days.map(d=>`<th>${d.toLocaleDateString(undefined,{weekday:"short"})}</th>`).join("")}</tr>${row(S.user.id,myName())}${row(S.partnerId,herName())}</table></div><p class="fine-print">Tap a mood on the Home page to fill this in.</p></div><div class="grid2"><div class="card"><span class="eyebrow">SHARED JOURNAL</span><form id="journal-form" class="stack" style="margin:10px 0"><textarea id="jt" rows="4" maxlength="2000" placeholder="Write about your day…" required></textarea><button class="btn btn-primary">Add entry</button></form>${ent("journal")}</div><div class="card"><span class="eyebrow">GRATITUDE JAR 🫙</span><div class="big" id="jarout" style="font-size:18px">${E.filter(e=>e.kind==="gratitude").length} notes in the jar</div><button class="btn btn-outline" data-act="jarpull" style="margin-bottom:10px">Pull a random note</button><form id="jar-form" class="add-task"><input id="jari" maxlength="200" placeholder="Something you are grateful for…" required><button aria-label="Add">+</button></form>${ent("gratitude")}</div></div>`;
}
function jarPull(){ const g=(S.jr||[]).filter(e=>e.kind==="gratitude"); if(!g.length) return toast("The jar is empty."); const e=pick(g); $("#jarout").textContent="🫙 "+e.body+" — "+(e.author_id===S.user.id?myName():herName()); window.OLC_FX?.confetti(); }
async function jDel(id){ await S.sb.from("journal_entries").delete().eq("id",id).eq("author_id",S.user.id); journalPage(); }
async function pollsPage(){
  const el=$("#page-content"); if(S.demo||!S.sb) return;
  const [p,v]=await Promise.all([S.sb.from("polls").select("*").eq("space_id",S.space.id).order("created_at",{ascending:false}).limit(30),S.sb.from("poll_votes").select("*").eq("space_id",S.space.id)]), P=p.data||[], V=v.data||[];
  el.innerHTML=head("Polls","Decide things together.")+`<form id="poll-form" class="card stack" style="margin-bottom:18px"><span class="eyebrow">NEW POLL</span><label>Question<input id="pq" maxlength="200" required placeholder="Where should we eat tonight?"></label>${[1,2,3,4].map(i=>`<label>Option ${i}${i>2?" (optional)":""}<input class="po" maxlength="80" ${i<3?"required":""}></label>`).join("")}<button class="btn btn-primary">Create poll</button></form>`+(P.map(q=>{ const mine=V.find(x=>x.poll_id===q.id&&x.user_id===S.user.id), vs=V.filter(x=>x.poll_id===q.id); return `<div class="card" style="margin-bottom:14px"><b>${esc(q.question)}</b><div class="wyr">${q.options.map((o,i)=>{ const w=vs.filter(x=>x.choice===i); return `<button data-act="vote" data-v="${q.id}|${i}" style="${mine&&mine.choice===i?"border-color:var(--blue)":""}">${esc(o)}<br><small>${w.length} vote${w.length===1?"":"s"}${w.map(x=>" · "+(x.user_id===S.user.id?myName():herName())).join("")}</small></button>`; }).join("")}</div>${q.created_by===S.user.id?`<button class="text-button" data-act="pdel" data-v="${q.id}">Delete poll</button>`:""}</div>`; }).join("")||`<div class="empty">No polls yet.</div>`);
}
async function vote(v){ const [pid,c]=v.split("|"); const {error}=await S.sb.from("poll_votes").upsert({poll_id:pid,space_id:S.space.id,user_id:S.user.id,choice:+c},{onConflict:"poll_id,user_id"}); if(error) return toast(error.message); pollsPage(); }
async function pDel(id){ if(!confirm("Delete this poll?")) return; await S.sb.from("polls").delete().eq("id",id).eq("created_by",S.user.id); pollsPage(); }

/* ---------- arcade games: each phone runs the game, small events travel over a fast live channel ---------- */
const mulberry=a=>()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
function arcade(title,build){
  const g=$("#game"); g.innerHTML=`<span class="eyebrow">${title} · LIVE</span><canvas id="acv" class="acv" width="360" height="520"></canvas><div id="astat" class="scoreline">Both of you open this game, then press Start.</div><button class="btn btn-primary" id="astart">Start together</button>`;
  const cv=$("#acv"), cx=cv.getContext("2d"); let raf=0, game=null, alive=true;
  const ch=S.sb.channel("arc-"+S.space.id,{config:{broadcast:{self:false}}});
  const send=(e,p)=>{ try{ ch.send({type:"broadcast",event:e,payload:{...p,u:S.user.id}}); }catch{} }, stat=t=>{ const s=$("#astat"); if(s) s.textContent=t; };
  const begin=seed=>{ if(game&&!game.over) return; $("#astart").classList.add("hidden"); game=build({cx,cv,rng:mulberry(seed),send}); let n=3; stat("Get ready… 3");
    const cd=setInterval(()=>{ if(!alive) return clearInterval(cd); n--; if(n>0) return stat("Get ready… "+n); clearInterval(cd); stat("Go!"); let last=performance.now();
      const loop=ts=>{ if(!alive) return; const dt=Math.min(.05,(ts-last)/1000); last=ts; game.update(dt); game.draw(); if(game.over){ stat(game.result()); const b=$("#astart"); if(b){ b.textContent="Play again"; b.classList.remove("hidden"); } window.OLC_FX?.confetti(); } else raf=requestAnimationFrame(loop); };
      raf=requestAnimationFrame(loop); },1000); };
  ch.on("broadcast",{event:"go"},p=>begin(p.payload.seed)).on("broadcast",{event:"ev"},p=>game&&game.onEv&&game.onEv(p.payload)).subscribe();
  $("#astart").onclick=()=>{ const seed=Math.floor(Math.random()*2147483647); send("go",{seed}); begin(seed); };
  S.arcStop=()=>{ alive=false; cancelAnimationFrame(raf); try{ S.sb.removeChannel(ch); }catch{} };
}
function fireflyGame({cx,cv,rng,send}){
  const FL=Array.from({length:60},(_,i)=>({id:i,t:i*.5+rng()*.4,x:30+rng()*300,y:70+rng()*390,ph:rng()*6.28,sp:20+rng()*30,life:5+rng()*3,got:0})), DUR=32; let time=0, mine=0, her=0, rings=[];
  const pos=f=>{ const a=time-f.t; return [f.x+Math.sin(a*1.2+f.ph)*f.sp, f.y+Math.cos(a*.9+f.ph)*f.sp*.7]; };
  cv.onpointerdown=e=>{ if(G.over) return; const r=cv.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*360, y=(e.clientY-r.top)/r.height*520; let b=null, bd=1e9;
    for(const f of FL){ if(f.got||time<f.t||time>f.t+f.life) continue; const [px,py]=pos(f), d=Math.hypot(px-x,py-y); if(d<bd){ bd=d; b=f; } }
    if(b&&bd<42){ b.got=1; mine++; const [px,py]=pos(b); rings.push({x:px,y:py,a:1}); send("ev",{k:"c",id:b.id,s:mine}); window.OLC_FX?.beep(880,.07); } };
  const G={over:false,
    update(dt){ time+=dt; if(time>=DUR&&!G.over){ G.over=true; if(mine>her) recordWin("firefly night",S.user.id); } },
    onEv(p){ if(p.k==="c"){ const f=FL[p.id]; if(f) f.got=1; her=p.s; } },
    draw(){ const g=cx.createLinearGradient(0,0,0,520); g.addColorStop(0,"#050a1f"); g.addColorStop(1,"#0b2a3a"); cx.fillStyle=g; cx.fillRect(0,0,360,520);
      for(const f of FL){ if(f.got||time<f.t||time>f.t+f.life) continue; const [x,y]=pos(f), a=.5+.5*Math.sin(time*5+f.ph), r=cx.createRadialGradient(x,y,0,x,y,22); r.addColorStop(0,`rgba(230,255,140,${.5+a*.5})`); r.addColorStop(1,"rgba(230,255,140,0)"); cx.fillStyle=r; cx.beginPath(); cx.arc(x,y,22,0,6.28); cx.fill(); cx.fillStyle="#fff"; cx.beginPath(); cx.arc(x,y,2.5,0,6.28); cx.fill(); }
      rings=rings.filter(s=>(s.a-=.04)>0); for(const s of rings){ cx.strokeStyle=`rgba(255,230,120,${s.a})`; cx.beginPath(); cx.arc(s.x,s.y,(1-s.a)*40,0,6.28); cx.stroke(); }
      cx.fillStyle="#fff"; cx.font="bold 16px sans-serif"; cx.textAlign="left"; cx.fillText(`You ${mine}`,12,24); cx.textAlign="right"; cx.fillText(`${her} ${herName()}`,348,24); cx.textAlign="center"; cx.fillText(Math.max(0,Math.ceil(DUR-time))+"s",180,24); cx.textAlign="left"; },
    result(){ return mine===her?`A tie! ${mine} – ${her}`:mine>her?`You win! ${mine} – ${her} 🎉`:`${herName()} wins ${her} – ${mine}`; } };
  return G;
}
function runnerGame({cx,cv,rng,send}){
  const OB=[]; let ox=520; for(let i=0;i<300;i++){ OB.push({id:i,x:ox}); ox+=240+rng()*180; }
  const A={y:0,vy:0}, B={y:0,vy:0}, hit=new Set(); let dist=0, time=0, hearts=3, flash=0; const GR=400;
  const jump=c=>{ if(c.y>=0) c.vy=-660; }, step=(c,dt)=>{ c.vy+=1750*dt; c.y=Math.min(0,c.y+c.vy*dt); if(c.y>=0){ c.y=0; c.vy=0; } };
  const lose=id=>{ if(hit.has(id)) return; hit.add(id); hearts--; flash=.4; };
  cv.onpointerdown=()=>{ if(G.over) return; jump(A); send("ev",{k:"j"}); window.OLC_FX?.beep(660,.04); };
  const G={over:false,
    update(dt){ time+=dt; dist+=Math.min(520,230+time*7)*dt; step(A,dt); step(B,dt); flash=Math.max(0,flash-dt);
      for(const o of OB){ const sx=o.x-dist; if(sx>-40&&sx<420&&Math.abs(sx-100)<20&&A.y>-34&&!hit.has(o.id)){ lose(o.id); send("ev",{k:"h",id:o.id}); } }
      if(hearts<=0) G.over=true; },
    onEv(p){ if(p.k==="j") jump(B); if(p.k==="h") lose(p.id); },
    draw(){ const g=cx.createLinearGradient(0,0,0,520); g.addColorStop(0,"#1b2a6b"); g.addColorStop(1,"#ff9a8b"); cx.fillStyle=g; cx.fillRect(0,0,360,520);
      cx.fillStyle="rgba(255,255,255,.7)"; for(let i=0;i<6;i++){ const x=((i*130-dist*.15)%520+520)%520-80; cx.beginPath(); cx.arc(x,90+i%3*40,24,0,6.28); cx.arc(x+26,96+i%3*40,20,0,6.28); cx.fill(); }
      cx.fillStyle="#2a1b4a"; cx.fillRect(0,GR,360,120); cx.font="30px sans-serif"; cx.textAlign="center";
      for(const o of OB){ const sx=o.x-dist; if(sx>-40&&sx<400) cx.fillText(hit.has(o.id)?"💥":"🪨",sx,GR+2); }
      const dot=(x,c,col,l)=>{ cx.fillStyle=col; cx.beginPath(); cx.arc(x,GR+c.y-16,15,0,6.28); cx.fill(); cx.fillStyle="#fff"; cx.font="bold 13px sans-serif"; cx.fillText(l,x,GR+c.y-11); };
      dot(100,A,"#2f7bff",myName()[0].toUpperCase()); dot(160,B,"#ff7ab8",herName()[0].toUpperCase());
      cx.font="22px sans-serif"; cx.fillText("❤️".repeat(Math.max(0,hearts))+"🖤".repeat(3-Math.max(0,hearts)),180,34); cx.font="bold 16px sans-serif"; cx.fillText(Math.floor(dist/10)+" m",180,60);
      if(flash>0){ cx.fillStyle=`rgba(255,0,0,${flash})`; cx.fillRect(0,0,360,520); } cx.textAlign="left"; },
    result(){ return `You ran ${Math.floor(dist/10)} m together! 🏆 Tap to jump over rocks: if one of you misses, you both lose a heart.`; } };
  return G;
}
function starGame({cx,cv,rng,send}){
  const ST=[]; let tt=0; for(let i=0;i<110;i++){ tt+=.3+rng()*.3; ST.push({id:i,x:25+rng()*310,t:tt,v:110+rng()*70,cloud:rng()<.22,got:0}); }
  let time=0, bx=180, hx=180, mine=0, her=0, total=0, last=0; const DUR=40, BY=480;
  cv.onpointerdown=cv.onpointermove=e=>{ const r=cv.getBoundingClientRect(); bx=Math.max(30,Math.min(330,(e.clientX-r.left)/r.width*360)); };
  const G={over:false,
    update(dt){ time+=dt; if(time-last>.1){ last=time; send("ev",{k:"b",x:Math.round(bx)}); }
      for(const s of ST){ if(s.got||time<s.t) continue; const y=(time-s.t)*s.v; if(y>570){ s.got=1; continue; }
        if(Math.abs(s.x-bx)<44&&y>BY-28&&y<BY+16){ s.got=1; if(s.cloud){ total=Math.max(0,total-2); send("ev",{k:"x",id:s.id}); } else { mine++; total++; send("ev",{k:"s",id:s.id}); window.OLC_FX?.beep(980,.05); } } }
      if(time>=DUR) G.over=true; },
    onEv(p){ if(p.k==="b") hx=p.x; if(p.k==="s"&&ST[p.id]){ ST[p.id].got=1; her++; total++; } if(p.k==="x"&&ST[p.id]){ ST[p.id].got=1; total=Math.max(0,total-2); } },
    draw(){ const g=cx.createLinearGradient(0,0,0,520); g.addColorStop(0,"#0a0f3a"); g.addColorStop(1,"#3a1b6b"); cx.fillStyle=g; cx.fillRect(0,0,360,520); cx.textAlign="center";
      for(const s of ST){ if(s.got||time<s.t) continue; cx.font=s.cloud?"34px sans-serif":"28px sans-serif"; cx.fillText(s.cloud?"☁️":"⭐",s.x,(time-s.t)*s.v); }
      cx.font="34px sans-serif"; cx.globalAlpha=.65; cx.fillText("🧺",hx,BY+20); cx.globalAlpha=1; cx.fillText("🧺",bx,BY+20);
      cx.fillStyle="#fff"; cx.font="bold 16px sans-serif"; cx.fillText(`Together: ${total} ⭐`,180,26); cx.fillText(Math.max(0,Math.ceil(DUR-time))+"s",180,50); cx.textAlign="left"; },
    result(){ return `Together you scored ${total}! You caught ${mine}, ${herName()} caught ${her}. 🌟`; } };
  return G;
}

/* ---------- invite links, rooms (admin only) ---------- */
async function previewInvite(code){
  code=(code||"").trim(); if(!S.sb||code.length<6) return;
  const {data}=await S.sb.rpc("check_invite",{code}), r=data&&data[0];
  if(!r){ $("#auth-names").innerHTML=`Our Little<br><i>Corner</i>`; return toast("That invitation code is not valid or has already been used."); }
  $("#auth-names").innerHTML=`${esc(fixName(r.host_name))} <i>&</i><br>${esc(r.guest_name||"you")}`; S.authTheme=r.theme; applyRoomTheme(); const dn=$("#display-name"); if(dn&&!dn.value) dn.value=r.guest_name||"";
}
function inviteFromUrl(){ const c=new URLSearchParams(location.search).get("invite"); if(!c) return; $("#invite-code-signup").value=c.toUpperCase(); setMode("signup"); previewInvite(c); }
const inviteLink=c=>location.origin+location.pathname.replace(/index\.html$/,"")+"?invite="+c;
async function switchRoom(id){
  const r=(S.roomList||[]).find(x=>x.space_id===id); if(!r) return;
  S.space={id:r.space_id,name:r.name,invite_code:r.invite_code,guest_name:r.guest_name,kind:r.kind,theme:r.theme,features:r.features}; S.role="owner"; store.set("room",id);
  clearInterval(S.napTimer); clearInterval(S.napTick); S.live=null; await loadRoomData(); enterApp(); toast("Now in: "+myName()+" & "+herName());
}
async function roomsPage(){
  const el=$("#page-content"); if(!S.isAdmin) return;
  const {data,error}=await S.sb.rpc("admin_list_rooms"); if(error) return toast(error.message); const R=S.roomList=data||[];
  el.innerHTML=head("Rooms","Only you can see this page. Each room is invisible to the others.")+`<form id="room-form" class="card stack" style="margin-bottom:18px"><span class="eyebrow">NEW ROOM</span><label>Your friend's name<input id="rg" maxlength="40" required placeholder="e.g. Ellen"></label><label>Room type<select id="rk"><option value="friends">Friends</option><option value="couple">Couple</option></select></label><button class="btn btn-primary">Create room and invite link</button></form>`+(R.map(r=>{
    const name=r.friend_name||r.guest_name||"?", cur=r.space_id===S.space.id;
    return `<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>${esc(myName())} & ${esc(name)}</b><span><span class="tag">${esc(r.kind)}</span>${cur?`<span class="tag">you are here</span>`:""}${r.unread?`<span class="tag" style="background:#e5484d;color:#fff">${r.unread} unread</span>`:""}</span></div>
    <p class="muted" style="margin:8px 0">${r.members>=2?"Joined ✓":`Waiting for ${esc(name)}. Invitation code: <b style="letter-spacing:2px;color:var(--gold)">${esc(r.invite_code)}</b>`}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${cur?"":`<button class="btn btn-primary" style="width:auto" data-act="roomopen" data-v="${r.space_id}">Open</button>`}${r.members<2?`<button class="btn btn-outline" style="width:auto" data-act="roomcopy" data-v="${esc(r.invite_code)}">Copy invite link</button>`:`<button class="btn btn-ghost" style="width:auto;margin:0" data-act="roomremove" data-v="${r.space_id}">Remove ${esc(name)}</button>`}<button class="btn btn-outline" style="width:auto" data-act="roomedit" data-v="${r.space_id}">Customise</button><button class="btn btn-ghost" style="width:auto;margin:0;color:#ff8a8a" data-act="roomdel" data-v="${r.space_id}">Delete room</button></div></div>`; }).join("")||`<div class="empty">No rooms yet.</div>`);
}
function roomCopy(c){ const l=inviteLink(c); (navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast("Invite link copied. Send it to your friend."),()=>prompt("Copy this invite link:",l)); }
async function roomRemove(id){ if(!confirm("Remove this friend from the room? Their messages stay. A new invitation code will be made.")) return; const {data,error}=await S.sb.rpc("admin_remove_guest",{sid:id}); if(error) return toast(error.message); toast("Removed. New code: "+data); roomsPage(); }
async function roomDel(id){
  if((S.roomList||[]).length<2) return toast("Create another room first. You need at least one.");
  if(prompt("This permanently deletes the room and everything in it. Type DELETE to confirm.")!=="DELETE") return;
  const {error}=await S.sb.rpc("admin_delete_room",{sid:id}); if(error) return toast(error.message); toast("Room deleted.");
  if(id===S.space.id){ store.set("room",null); S.loadedFor=null; await loadSpace(); S.loadedFor=S.user.id; } else roomsPage();
}

/* ---------- room colours & feature switches ---------- */
const GAMEDEF=[["ttt","⭕","Tic-Tac-Toe","Play her, or the computer"],["hangman","🔤","Hangman","Guess the word"],["memory","🃏","Memory Match","Find all the pairs"],["trivia","🧠","Brain Battle","Two players, one phone"],["word","🔎","Word Detective","Daily 5-letter word"],["nap","✍️","Name Animal Place Thing","Live, you vs her"],["c4","🔴","Connect Four","Live, take turns"],["rps","✂️","Rock Paper Scissors","First to 3"],["know","💭","How Well Do You Know Me","Answer and guess"],["draw","🎨","Draw & Guess","One draws, one guesses"],["story","📜","Story Chain","Build a story together"],["charades","🎭","Emoji Charades","Act with emojis"],["num","🔢","Number Duel","Find the hidden number"],["race","⌨️","Typing Race","Who is faster?"],["fire","✨","Firefly Night","Catch fireflies together"],["run","🏃","Love Runner","Run and jump as a team"],["star","⭐","Star Catcher","Catch stars, dodge clouds"],["truth","🎭","Truth or Skip","2 skips each"],["wyr","⚖️","Would You Rather","Pick a side"]];
const PRESETS={blue:{n:"Blue",c:null},burgundy:{n:"Burgundy",c:"#b02347"},black:{n:"Black",c:"#d3d8e8",neutral:1},rose:{n:"Rose gold",c:"#e07a9a"},emerald:{n:"Emerald",c:"#12a77a"},purple:{n:"Purple",c:"#8b5cf6"},teal:{n:"Teal",c:"#14b8c4"},orange:{n:"Orange",c:"#f08a24"}};
const THEME_PROPS=["--bg","--s1","--s2","--line","--text","--muted","--blue","--blue2","--rgb","--sky","--h1","--h2","--h3","--a1","--a2","--onblue","--glow"];
function toHsl(hex){ const r=parseInt(hex.slice(1,3),16)/255, g=parseInt(hex.slice(3,5),16)/255, b=parseInt(hex.slice(5,7),16)/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn, l=(mx+mn)/2, s=d?d/(1-Math.abs(2*l-1)):0; let h=0; if(d){ h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; h*=60; if(h<0) h+=360; } return [h,s*100,l*100,Math.round(r*255),Math.round(g*255),Math.round(b*255)]; }
function applyTheme(t){
  const R=document.documentElement; THEME_PROPS.forEach(p=>R.style.removeProperty(p)); R.removeAttribute("data-room");
  const pr=t&&t.preset&&t.preset!=="blue"?PRESETS[t.preset]:null, hex=t&&t.preset==="custom"?t.color:pr&&pr.c; if(!hex||!/^#[0-9a-f]{6}$/i.test(hex)) return;
  const [h,s,l,r,g,b]=toHsl(hex), nu=!!(pr&&pr.neutral), S0=nu?0:Math.min(s,70), light=R.dataset.theme==="light", set=(k,v)=>R.style.setProperty(k,v), H=(a,c,d)=>`hsl(${Math.round(a)} ${Math.round(c)}% ${Math.round(d)}%)`;
  set("--blue",hex); set("--blue2",nu?"#9aa3bd":H((h+22)%360,s,Math.max(l*.85,30))); set("--rgb",`${r},${g},${b}`);
  set("--sky",nu?(light?"#333333":"#e6e9f5"):H(h,Math.max(s,50),light?Math.max(l-18,28):Math.min(l+28,82)));
  set("--onblue",(0.299*r+0.587*g+0.114*b)/255>.62?"#0a0a0a":"#ffffff"); set("--glow",`0 0 40px rgba(${r},${g},${b},.35)`);
  if(!light){ set("--bg",nu?"#000000":H(h,S0*.4,3.5)); set("--s1",nu?"#0c0c0c":H(h,S0*.38,7.5)); set("--s2",nu?"#161616":H(h,S0*.35,11.5)); set("--line",nu?"#2b2b2b":H(h,S0*.4,19)); set("--muted",nu?"#a8a8a8":H(h,S0*.3,70));
    set("--h1",nu?"#1c1c1c":H(h,S0,20)); set("--h2",nu?"#101010":H(h,S0*.8,13)); set("--h3",nu?"#2a2a2a":H((h+40)%360,S0*.7,25)); set("--a1",nu?"#1a1a1a":H(h,S0*.9,22)); set("--a2",nu?"#050505":H(h,S0*.9,8)); }
  else { set("--bg",nu?"#f4f4f4":H(h,S0*.8,97)); set("--s1","#ffffff"); set("--s2",nu?"#ececec":H(h,S0*.7,93)); set("--line",nu?"#d6d6d6":H(h,S0*.5,84)); set("--text",nu?"#111111":H(h,S0*.5,12)); set("--muted",nu?"#555555":H(h,S0*.25,35));
    set("--h1",nu?"#e2e2e2":H(h,S0,86)); set("--h2",nu?"#f0f0f0":H(h,S0*.9,92)); set("--h3",nu?"#e8e8e8":H((h+40)%360,S0*.9,89)); set("--a1",nu?"#e6e6e6":H(h,S0,86)); set("--a2",nu?"#f7f7f7":H(h,S0,95)); }
  R.setAttribute("data-room","1");
}
const applyRoomTheme=()=>applyTheme((S.space&&S.space.theme)||S.authTheme||null);
const FEATS=[["chat","Chat"],["conversation","Conversation Room"],["playroom","Playroom (all games)"],["surprises","Little Surprises"],["challenges","Challenge Board"],["thinktank","Think Tank"],["capsule","Time Capsule"],["archive","Our Archive"],["journal","Journal & Gratitude Jar"],["polls","Polls"]];
function roomEdit(id){
  const r=(S.roomList||[]).find(x=>x.space_id===id); if(!r) return; S.edit2={id,theme:{...(r.theme||{})}}; const off=(r.features&&r.features.off)||[], cur=r.theme&&r.theme.preset||"blue", chk=(k,l)=>`<label class="chk"><input type="checkbox" data-f="${k}" ${off.includes(k)?"":"checked"}> ${esc(l)}</label>`;
  $("#page-content").innerHTML=head("Customise this room",`${myName()} & ${r.friend_name||r.guest_name}`)+`<form id="room-edit" class="card stack"><label>Friend's name<input id="re-name" value="${esc(r.guest_name||"")}" maxlength="40" required></label><label>Room type<select id="re-kind"><option value="friends" ${r.kind==="friends"?"selected":""}>Friends</option><option value="couple" ${r.kind==="couple"?"selected":""}>Couple</option></select></label><div><span class="eyebrow">COLOUR</span><div style="margin-top:6px">${Object.entries(PRESETS).map(([k,v])=>`<button type="button" class="sw ${cur===k?"on":""}" data-act="swatch" data-v="${k}" style="background:${v.c||"#2f7bff"}" aria-label="${esc(v.n)}" title="${esc(v.n)}"></button>`).join("")}<label style="display:inline-flex;align-items:center;gap:8px;margin-left:8px">Custom <input type="color" id="re-color" value="${esc(r.theme&&r.theme.color||"#8e1b3a")}" style="width:46px;height:38px;padding:2px"></label></div><p class="fine-print">The page previews your choice straight away. Press Save to keep it.</p></div><div><span class="eyebrow">PAGES IN THIS ROOM</span><div class="featgrid" style="margin-top:6px">${FEATS.map(f=>chk(f[0],f[1])).join("")}</div></div><div><span class="eyebrow">GAMES IN THIS ROOM</span><div class="featgrid" style="margin-top:6px">${GAMEDEF.map(g=>chk("g_"+g[0],g[2])).join("")}</div></div><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary">Save</button><button type="button" class="btn btn-ghost" style="width:auto;margin:0" data-page="rooms">Cancel</button></div></form>`;
  $("#re-color").oninput=e=>{ S.edit2.theme={preset:"custom",color:e.target.value}; $$(".sw").forEach(b=>b.classList.remove("on")); applyTheme(S.edit2.theme); };
}
function setSwatch(k){ S.edit2.theme={preset:k}; $$(".sw").forEach(b=>b.classList.toggle("on",b.dataset.v===k)); applyTheme(S.edit2.theme); }
document.addEventListener("DOMContentLoaded", init);
})();
