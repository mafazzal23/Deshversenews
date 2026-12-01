try{document.getElementById('date').textContent=new Date().toLocaleDateString('bn-BD',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(e){}
(function(){
var r=document.documentElement,d=document.getElementById('drawer'),o=document.getElementById('ov'),mb=document.getElementById('mb'),mc=document.getElementById('mc'),tg=document.getElementById('tg');
function th(m,save){if(m==='dark')r.setAttribute('data-theme','dark');else r.removeAttribute('data-theme');tg.innerHTML=m==='dark'?'☀ <span>হোয়াইট</span>':'☾ <span>ডার্ক</span>';tg.setAttribute('aria-pressed',m==='dark');if(save){try{localStorage.setItem('dv-theme',m)}catch(e){}}}
var s='light';try{s=localStorage.getItem('dv-theme')||'light'}catch(e){}
th(s,false);
tg.addEventListener('click',function(){th(r.getAttribute('data-theme')==='dark'?'light':'dark',true)});
function op(v){d.classList.toggle('open',v);o.classList.toggle('open',v);mb.setAttribute('aria-expanded',String(v));d.setAttribute('aria-hidden',String(!v));(v?mc:mb).focus()}
mb.addEventListener('click',function(){op(true)});
mc.addEventListener('click',function(){op(false)});
o.addEventListener('click',function(){op(false)});
d.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){op(false)})});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&d.classList.contains('open'))op(false)});
})();
(function(){
var C={bd:'বাংলাদেশ',politics:'রাজনীতি',world:'বিশ্ব',economy:'অর্থনীতি',sports:'খেলা',tech:'প্রযুক্তি',ent:'বিনোদন',opinion:'মতামত',video:'ভিডিও',weather:'আবহাওয়া'};
var A=[],byId={},ready=false,viewed={},q='';
var homeEl=document.getElementById('home'),vid=document.getElementById('vid'),view=document.getElementById('view');
var H2='style="margin:0 0 16px;font-size:22px;border-top:4px solid var(--ink);padding-top:10px"';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function bn(n){return String(n).replace(/\d/g,function(d){return '০১২৩৪৫৬৭৮৯'[d]})}
function ago(ts){var m=Math.floor((Date.now()/1000-ts)/60);if(m<1)return 'এইমাত্র';if(m<60)return bn(m)+' মিনিট আগে';var h=Math.floor(m/60);if(h<24)return bn(h)+' ঘণ্টা আগে';var d=Math.floor(h/24);if(d<30)return bn(d)+' দিন আগে';return new Date(ts*1000).toLocaleDateString('bn-BD')}
function pc(a){return '<span class="pic">'+(a.image?'<img src="'+esc(a.image)+'" alt="">':'')+(a.cat==='video'||a.video?'<span class="play">▶</span>':'')+'</span>'}
function media(a){if(!a.video)return pc(a);if(/^https?:/.test(a.video))return '<div class="vbox"><iframe src="'+esc(a.video)+'" title="ভিডিও" allowfullscreen loading="lazy"></iframe></div>';return '<div class="vbox"><video controls playsinline preload="metadata"'+(a.image?' poster="'+esc(a.image)+'"':'')+' src="'+esc(a.video)+'"></video></div>'}
function card(a){return '<a href="#story-'+a.id+'">'+pc(a)+'<h3 class="t">'+esc(a.title)+'</h3><p class="sum">'+esc(a.summary)+'</p><div class="meta"><span>'+ago(a.created_at)+'</span><b>'+C[a.cat]+'</b></div></a>'}
function cards(l){return l.map(card).join('')}
function byCat(k){return A.filter(function(a){return a.cat===k})}
function setSec(id,html){var e=document.getElementById(id);e.hidden=!html;e.innerHTML=html}
function secHtml(title,k,list){return list.length?'<h2>'+title+' <a href="#cat-'+k+'">আরও</a></h2><div class="g4">'+cards(list)+'</div>':''}
function renderHome(){
var top=document.getElementById('h-top');
if(!A.length){top.innerHTML='<p class="empty">এখনো কোনো খবর নেই। অ্যাডমিন প্যানেল থেকে খবর যোগ করুন।</p>';['h-bd','h-world','h-sports'].forEach(function(i){setSec(i,'')});document.getElementById('h-vid').innerHTML='';vid.classList.add('nov');return}
var lead=A.filter(function(a){return a.featured})[0]||A[0];
var side=A.filter(function(a){return a!==lead&&a.cat!=='video'}).slice(0,4);
top.innerHTML='<a class="big" href="#story-'+lead.id+'">'+pc(lead)+'<h2 class="t">'+(lead.breaking?'<span class="live">লাইভ</span>':'')+esc(lead.title)+'</h2><p class="sum">'+esc(lead.summary)+'</p><div class="meta"><span>'+ago(lead.created_at)+'</span><b>'+C[lead.cat]+'</b></div></a>'+side.map(function(a){return '<a class="c" href="#story-'+a.id+'">'+pc(a)+'<h3 class="t">'+esc(a.title)+'</h3><p class="sum">'+esc(a.summary)+'</p><div class="meta"><span>'+ago(a.created_at)+'</span><b>'+C[a.cat]+'</b></div></a>'}).join('');
setSec('h-bd',secHtml('বাংলাদেশ','bd',byCat('bd').slice(0,4)));
var w=byCat('world').slice(0,3),mr=A.slice().sort(function(a,b){return b.views-a.views||b.created_at-a.created_at}).slice(0,5);
setSec('h-world','<div>'+(w.length?'<h2 '+H2+'>বিশ্ব</h2><div class="g4" style="grid-template-columns:repeat(3,1fr)">'+cards(w)+'</div>':'')+'</div><aside><h2 '+H2+'>সর্বাধিক পঠিত</h2><ol class="read">'+mr.map(function(a){return '<li><a href="#story-'+a.id+'">'+esc(a.title)+'</a></li>'}).join('')+'</ol></aside>');
setSec('h-sports',secHtml('খেলা','sports',byCat('sports').slice(0,4)));
var v=byCat('video').slice(0,4);document.getElementById('h-vid').innerHTML=cards(v);vid.classList.toggle('nov',!v.length);
var br=A.filter(function(a){return a.breaking}).slice(0,8);if(!br.length)br=A.slice(0,5);
document.querySelector('.brk .run div').innerHTML=br.map(function(a){return '<span><a href="#story-'+a.id+'">'+esc(a.title)+'</a></span>'}).join('')}
function show(h,t){view.innerHTML=h;document.title=t+' | DeshVerse News'}
function paras(b){return String(b||'').split(/\n\s*\n/).filter(function(x){return x.trim()}).map(function(x){return '<p>'+esc(x.trim()).replace(/\n/g,'<br>')+'</p>'}).join('')}
var P={about:['আমাদের কথা',['DeshVerse News বাংলাদেশ ও বিশ্বের সর্বশেষ খবর নিয়ে একটি অনলাইন সংবাদমাধ্যম।','এখানে আপনার প্রতিষ্ঠানের পরিচিতি ও সম্পাদকীয় নীতি লেখা যাবে (নমুনা লেখা)।']],contact:['যোগাযোগ',['সংবাদ পাঠানো বা বিজ্ঞাপনের জন্য ইমেইল: info@deshverse.example (নমুনা)।','ঠিকানা ও ফোন নম্বর এখানে যোগ হবে।']],privacy:['গোপনীয়তা নীতি ও শর্তাবলী',['আপনার তথ্য কীভাবে ব্যবহার হয়, তা এখানে বলা থাকবে (নমুনা লেখা)।','ব্যবহারের শর্তাবলীও এই পৃষ্ঠায় থাকবে।']]};
function story(id){var a=byId[id];if(!a){location.hash='home';return null}
var rel=A.filter(function(x){return x.cat===a.cat&&x.id!==a.id}).concat(A.filter(function(x){return x.cat!==a.cat&&x.id!==a.id})).slice(0,4);
show('<article class="art"><div class="crumb"><a href="#home">হোম</a> › <a href="#cat-'+a.cat+'">'+C[a.cat]+'</a></div><span class="tag">'+C[a.cat]+'</span><h1>'+esc(a.title)+'</h1><p class="lede">'+esc(a.summary)+'</p><div class="meta"><span>ডেস্ক রিপোর্ট</span><span>'+ago(a.created_at)+'</span><span>'+bn(a.views)+' বার পড়া হয়েছে</span></div>'+media(a)+'<div class="body"></div></article><section class="sec"><h2>আরও পড়ুন</h2><div class="g4">'+cards(rel)+'</div></section>',a.title);
fetch('/api/stories/'+id).then(function(r){return r.json()}).then(function(d){if(location.hash!=='#story-'+id)return;var b=document.querySelector('.art .body');if(b)b.innerHTML=paras(d.body)||'<p class="hint">এই খবরের বিস্তারিত এখনো যোগ করা হয়নি।</p>'}).catch(function(){});
if(!viewed[id]){viewed[id]=1;a.views++;fetch('/api/stories/'+id+'/view',{method:'POST'}).catch(function(){})}
return 'cat-'+a.cat}
function route(){
if(!ready)return;
var h=(location.hash||'#home').slice(1),key=h,m;
var isHome=!(/^(cat-|story-|about$|contact$|privacy$|search$|live$)/.test(h));
if(isHome){key='home';document.title='DeshVerse News - সর্বশেষ খবর'}
homeEl.hidden=!isHome;vid.hidden=!isHome;view.hidden=isHome;
if(!isHome){
if(m=h.match(/^cat-(\w+)$/)){var k=m[1];if(!C[k]){location.hash='home';return}var l=byCat(k);show('<div class="vh"><h1>'+C[k]+'</h1></div><section class="sec">'+(l.length?'<div class="g4">'+cards(l)+'</div>':'<p>এই বিভাগে এখনো কোনো খবর নেই।</p>')+'</section>',C[k])}
else if(m=h.match(/^story-(\d+)$/)){var r=story(m[1]);if(!r)return;key=r}
else if(h==='live'){show('<div class="vh"><h1><span class="live">লাইভ</span> DeshVerse লাইভ টিভি</h1></div><div class="player"><div><span class="big">▶</span><p>এখানে লাইভ সম্প্রচার চলবে</p></div></div><div class="lbtns"><a href="https://www.youtube.com/" target="_blank" rel="noopener">YouTube-এ লাইভ দেখুন</a><a href="https://www.facebook.com/" target="_blank" rel="noopener">Facebook-এ লাইভ দেখুন</a></div><ul class="sched"><li><b>সকাল ৮টা</b><span>সকালের খবর</span></li><li><b>দুপুর ১টা</b><span>দিনের শিরোনাম</span></li><li><b>রাত ৯টা</b><span>প্রধান সংবাদ</span></li></ul>','লাইভ টিভি');key='live'}
else if(h==='search'){var rs=A.filter(function(a){return (a.title+a.summary).indexOf(q)>-1});show('<div class="vh"><h1>খোঁজার ফলাফল: '+esc(q)+'</h1></div><section class="sec">'+(rs.length?'<div class="g4">'+cards(rs)+'</div>':'<p>কোনো খবর পাওয়া যায়নি। অন্য শব্দে খুঁজুন।</p>')+'</section>','খোঁজা')}
else if(P[h]){show('<div class="page"><h1>'+P[h][0]+'</h1>'+P[h][1].map(function(t){return '<p>'+t+'</p>'}).join('')+'</div>',P[h][0])}
}
document.querySelectorAll('.subnav a').forEach(function(x){x.classList.toggle('on',x.getAttribute('href')==='#'+key)});
window.scrollTo(0,0)}
var M={'প্রচ্ছদ':'home','হোম':'home','খবর':'home','বাংলাদেশ':'cat-bd','রাজনীতি':'cat-politics','বিশ্ব':'cat-world','অর্থনীতি':'cat-economy','খেলা':'cat-sports','প্রযুক্তি':'cat-tech','বিনোদন':'cat-ent','মতামত':'cat-opinion','ভিডিও':'cat-video','আবহাওয়া':'cat-weather','আমাদের কথা':'about','সম্পাদকীয় নীতি':'about','যোগাযোগ':'contact','বিজ্ঞাপন':'contact','কর্মসংস্থান':'contact','গোপনীয়তা নীতি':'privacy','ব্যবহারের শর্ত':'privacy'};
document.querySelectorAll('a').forEach(function(a){var t=a.textContent.trim(),x=M[t];if(!x&&(a.getAttribute('aria-label')||'').indexOf('হোম')>-1)x='home';if(x)a.setAttribute('href','#'+x)});
var si=document.querySelector('.bar input');
si.addEventListener('keydown',function(e){if(e.key==='Enter'){q=si.value.trim();if(q){if(location.hash==='#search')route();else location.hash='search'}}});
var ck=document.getElementById('clock'),fmt=null;try{fmt=new Intl.DateTimeFormat('bn-BD',{timeZone:'Asia/Dhaka',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true})}catch(e){}
function tick(){if(ck)ck.textContent=fmt?fmt.format(new Date()):new Date().toLocaleTimeString()}
tick();setInterval(tick,1000);
function load(quiet){return fetch('/api/stories',{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){A=d;byId={};d.forEach(function(a){byId[a.id]=a});if(quiet){if(!homeEl.hidden)renderHome();return}ready=true;renderHome();route()}).catch(function(){if(!ready){homeEl.hidden=true;vid.hidden=true;view.hidden=false;view.innerHTML='<div class="page"><h1>সার্ভারের সঙ্গে সংযোগ হয়নি</h1><p>এই সাইট চালাতে server.py চালু থাকতে হয়। কমান্ড লাইনে <b>python server.py</b> লিখে চালান, তারপর browser-এ <b>http://localhost:8000</b> খুলুন।</p></div>'}})}
window.addEventListener('hashchange',route);
load();setInterval(function(){load(true)},60000);
})();
