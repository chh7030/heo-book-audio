(function(){
'use strict';
var D=window.BOOK_DATA, SECS=D.sections, CHS=D.chapters;
var $=function(s){return document.querySelector(s)};
var view=$('#view'), au=$('#au');
var LS={get:function(k,d){try{var v=localStorage.getItem('hkj_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set:function(k,v){try{localStorage.setItem('hkj_'+k,JSON.stringify(v))}catch(e){}}};
var st={tab:'listen',cur:-1,view:null,speed:LS.get('speed',1),auto:LS.get('auto',true),scroll:LS.get('scroll',true),fs:LS.get('fs',17),theme:LS.get('theme','auto'),done:LS.get('done',{}),mode:'audio',tts:{idx:0,run:false,voice:LS.get('voice','')},sentIdx:-1};
var idxById={};SECS.forEach(function(s,i){idxById[s.id]=i});
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(t){t=Math.max(0,Math.round(t||0));var m=Math.floor(t/60),s=t%60;return m+':'+(s<10?'0':'')+s}
function dur(s){return D.timing[s.id]?D.timing[s.id].dur:0}
function applyPrefs(){document.documentElement.style.setProperty('--fs',st.fs+'px');if(st.theme==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',st.theme)}
applyPrefs();

/* ---------- 목록(홈) ---------- */
function totalDur(){return SECS.reduce(function(a,s){return a+dur(s)},0)}
function renderHome(){
  var h='';
  var last=LS.get('pos',null);
  h+='<div class="hero"><div class="k">책 한 권 요약 낭독</div><h2>'+esc(D.book.title)+'</h2><p>저자 '+esc(D.book.author)+' · 총 '+SECS.length+'개 섹션 · 약 '+Math.round(totalDur()/60)+'분</p><div class="btns"><button class="btn" id="hPlay">▶ 처음부터 이어 듣기</button>'+(last&&idxById[last.id]!==undefined?'<button class="btn ghost" id="hResume">이어 듣기 · '+esc(SECS[idxById[last.id]].title.slice(0,14))+' '+fmt(last.t)+'</button>':'')+'</div></div>';
  h+='<div class="notice">'+esc(D.book.disclaimer)+'</div>';
  CHS.forEach(function(c){
    var list=SECS.filter(function(s){return s.ch===c.key});if(!list.length)return;
    var n=0;
    h+='<div class="ch"><h3>'+esc(c.title)+'</h3><div class="t">'+esc(c.pages)+(c.pages?' · ':'')+esc(c.tag)+'</div></div>';
    list.forEach(function(s,i){
      var gi=idxById[s.id];
      h+='<button class="sec'+(gi===st.cur?' now':'')+'" data-go="'+s.id+'"><span class="no">'+(gi+1)+'</span><span class="b"><b>'+esc(s.title)+'</b><span>'+esc(s.hook)+'</span></span><span class="dur">'+(st.done[s.id]?'<span class="done">✓ </span>':'')+fmt(dur(s))+'</span></button>';
    });
  });
  view.innerHTML=h;
  var a=$('#hPlay');if(a)a.onclick=function(){openSection(0,true)};
  var b=$('#hResume');if(b)b.onclick=function(){var l=LS.get('pos');openSection(idxById[l.id],true,l.t)};
  view.querySelectorAll('[data-go]').forEach(function(el){el.onclick=function(){location.hash='#/s/'+el.getAttribute('data-go')}});
}

/* ---------- 섹션 상세 ---------- */
function renderDetail(i){
  var s=SECS[i],h='';
  h+='<button class="back" id="bk">← 목차</button><div class="dh"><div class="pg">'+esc(chTitle(s.ch))+(s.pages?' · '+esc(s.pages):'')+' · 낭독 '+fmt(dur(s))+'</div><h2>'+esc(s.title)+'</h2></div>';
  h+='<div class="hook">'+esc(s.hook)+'</div>';
  h+='<div class="btns"><button class="btn" id="dPlay">▶ 이 섹션 듣기</button></div>';
  h+='<h4 class="sh">핵심 카드</h4><div class="cards">'+s.points.map(function(p,k){return'<div class="card"><i>'+(k+1)+'</i><span>'+esc(p)+'</span></div>'}).join('')+'</div>';
  h+='<h4 class="sh">낭독 대본 <span class="small">(문장을 누르면 그 지점부터 재생)</span></h4><div class="script" id="script">'+D.timing[s.id].sents.map(function(x,k){return'<span class="s" data-k="'+k+'">'+esc(x.x)+'</span> '}).join('')+'</div>';
  if(s.quotes&&s.quotes.length){h+='<h4 class="sh">책 속 한 줄 (저자 원문 인용, 쪽수 표기)</h4>'+s.quotes.map(function(q){return'<div class="q">“'+esc(q.t)+'”<cite>— 저자, '+esc(q.p)+'</cite></div>'}).join('')}
  if(s.check&&s.check.length){h+='<h4 class="sh">확인 포인트 · 제작 전 검증</h4>'+s.check.map(function(c){return'<div class="chk">⚠ '+esc(c)+'</div>'}).join('')}
  h+='<div class="nav2">'+(i>0?'<button id="pv">← '+esc(short(SECS[i-1].title))+'</button>':'')+(i<SECS.length-1?'<button id="nx">'+esc(short(SECS[i+1].title))+' →</button>':'')+'</div>';
  view.innerHTML=h;window.scrollTo(0,0);
  $('#bk').onclick=function(){location.hash='#/'};
  $('#dPlay').onclick=function(){openSection(i,true)};
  var p=$('#pv');if(p)p.onclick=function(){location.hash='#/s/'+SECS[i-1].id};
  var n=$('#nx');if(n)n.onclick=function(){location.hash='#/s/'+SECS[i+1].id};
  view.querySelectorAll('.script .s').forEach(function(el){el.onclick=function(){var k=+el.getAttribute('data-k');if(st.cur!==i)openSection(i,true,D.timing[s.id].sents[k].t);else seekSent(k,true)}});
  st.view=i;updateHighlight(true);
}
function short(t){return t.length>14?t.slice(0,13)+'…':t}
function chTitle(k){for(var i=0;i<CHS.length;i++)if(CHS[i].key===k)return CHS[i].title;return ''}

/* ---------- 한눈에 / 용어·인용 ---------- */
function renderGlance(){
  var h='<div class="notice">저자가 책에서 제시한 방안을 한 표로 정리했습니다. 모두 저자의 주장입니다.</div><h4 class="sh">저자 방안 한눈에</h4><table><tr><th>분야</th><th>저자 제안</th><th>쪽</th></tr>';
  D.policy.forEach(function(r){h+='<tr><td><b>'+esc(r[0])+'</b></td><td>'+esc(r[1])+'</td><td class="p">'+esc(r[2])+'</td></tr>'});
  h+='</table><h4 class="sh">현실 진단 수치 (저자 서술)</h4><table><tr><th>항목</th><th>수치</th><th>쪽</th></tr>';
  D.facts.forEach(function(r){h+='<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td class="p">'+esc(r[2])+'</td></tr>'});
  h+='</table>';
  view.innerHTML=h;window.scrollTo(0,0);
}
function renderWords(){
  var h='<input class="search" id="q" placeholder="용어·인용 검색 (예: 중산주의, 허파)"><div id="wl"></div>';
  view.innerHTML=h;window.scrollTo(0,0);
  function draw(q){
    q=(q||'').trim();var o='<h4 class="sh">핵심 용어</h4><table><tr><th>용어</th><th>뜻 (책 기준)</th><th>쪽</th></tr>';
    D.terms.filter(function(r){return !q||(r[0]+r[1]).indexOf(q)>=0}).forEach(function(r){o+='<tr><td><b>'+esc(r[0])+'</b></td><td>'+esc(r[1])+'</td><td class="p">'+esc(r[2])+'</td></tr>'});
    o+='</table><h4 class="sh">책 속 한 줄 모음</h4>';
    var any=false;
    SECS.forEach(function(s){(s.quotes||[]).forEach(function(qq){if(!q||qq.t.indexOf(q)>=0||s.title.indexOf(q)>=0){any=true;o+='<div class="q">“'+esc(qq.t)+'”<cite>— '+esc(s.title)+' · '+esc(qq.p)+'</cite></div>'}})});
    if(!any)o+='<div class="small">검색 결과가 없습니다.</div>';
    $('#wl').innerHTML=o;
  }
  draw('');$('#q').oninput=function(){draw(this.value)};
}

/* ---------- 라우팅 ---------- */
function route(){
  var hsh=location.hash||'#/';var m=hsh.match(/^#\/s\/(.+)$/);
  document.querySelectorAll('.tab').forEach(function(t){t.classList.toggle('on',t.getAttribute('data-tab')===st.tab)});
  if(m&&idxById[m[1]]!==undefined){renderDetail(idxById[m[1]]);return}
  st.view=null;
  if(st.tab==='glance')renderGlance();else if(st.tab==='words')renderWords();else renderHome();
}
window.addEventListener('hashchange',route);
document.querySelectorAll('.tab').forEach(function(t){t.onclick=function(){st.tab=t.getAttribute('data-tab');if(location.hash!=='#/')location.hash='#/';else route()}});

/* ---------- 재생 ---------- */
function sents(){return D.timing[SECS[st.cur].id].sents}
function curTime(){
  if(st.mode==='audio')return au.currentTime||0;
  var s=sents();return st.tts.idx<s.length?s[st.tts.idx].t:dur(SECS[st.cur]);
}
function sentAt(t){var s=sents(),k=0;for(var i=0;i<s.length;i++){if(s[i].t<=t+0.05)k=i;else break}return k}
function openSection(i,play,t){
  if(i<0||i>=SECS.length)return;
  stopTTS();
  st.cur=i;st.mode='audio';var s=SECS[i];
  au.src='audio/'+s.id+'.mp3';au.playbackRate=st.speed;
  try{au.preservesPitch=true;au.webkitPreservesPitch=true;au.mozPreservesPitch=true}catch(e){}
  $('#ptT').textContent=(i+1)+'. '+s.title;
  st.sentIdx=-1;
  au.onloadedmetadata=function(){if(t){try{au.currentTime=t}catch(e){}}};
  if(t){try{au.currentTime=t}catch(e){}}
  setMeta();
  if(play)doPlay();
  updateUI();
  if(st.view!==null&&st.view!==i&&location.hash.indexOf('#/s/')===0)location.hash='#/s/'+s.id;
  else if(st.view===null&&!location.hash.match(/^#\/s\//)&&st.tab==='listen')renderHome();
  updateHighlight(true);
}
function doPlay(){
  if(st.mode==='tts'){playTTS(st.tts.idx);return}
  var p=au.play();
  if(p&&p.catch)p.catch(function(e){if(e&&e.name==='NotSupportedError')fallbackTTS();});
  updateUI();
}
function doPause(){if(st.mode==='tts'){stopTTS();st.tts.run=false}else au.pause();updateUI()}
function toggle(){
  if(st.cur<0){openSection(0,true);return}
  var playing=st.mode==='tts'?st.tts.run:!au.paused;
  if(playing)doPause();else doPlay();
}
function seekSent(k,play){
  var s=sents();k=Math.max(0,Math.min(k,s.length-1));
  if(st.mode==='tts'){st.tts.idx=k;if(st.tts.run||play)playTTS(k);else updateUI();updateHighlight();return}
  au.currentTime=s[k].t+0.01;if(play)doPlay();updateHighlight();updateUI();
}
function curSent(){return st.mode==='tts'?st.tts.idx:sentAt(au.currentTime)}
$('#bPlay').onclick=toggle;
$('#bPrevT').onclick=function(){if(st.cur<0)return;var k=curSent();var s=sents();if(st.mode==='audio'&&au.currentTime-s[k].t>1.5)seekSent(k,false);else seekSent(k-1,false)};
$('#bNextT').onclick=function(){if(st.cur<0)return;seekSent(curSent()+1,false)};
$('#bPrevS').onclick=function(){if(st.cur<0)return;if(st.mode==='audio'&&au.currentTime>4){au.currentTime=0}else openSection(Math.max(0,st.cur-1),isPlaying())};
$('#bNextS').onclick=function(){if(st.cur<0){openSection(0,true);return}if(st.cur<SECS.length-1)openSection(st.cur+1,isPlaying())};
function isPlaying(){return st.mode==='tts'?st.tts.run:!au.paused}
var seekEl=$('#seek'),dragging=false;
seekEl.oninput=function(){dragging=true;if(st.cur<0)return;var d=totalOf();$('#ptC').textContent=fmt(seekEl.value/1000*d)+' / '+fmt(d)};
seekEl.onchange=function(){dragging=false;if(st.cur<0)return;var f=seekEl.value/1000;if(st.mode==='audio')au.currentTime=f*(au.duration||dur(SECS[st.cur]));else{var s=sents();seekSent(Math.floor(f*s.length),st.tts.run)}};
function totalOf(){return st.mode==='audio'&&au.duration&&isFinite(au.duration)?au.duration:dur(SECS[st.cur])}
var speeds=[0.8,0.9,1,1.1,1.25,1.5,1.75,2];
$('#bSpeed').onclick=function(){var i=speeds.indexOf(st.speed);st.speed=speeds[(i+1)%speeds.length];setSpeed()};
function setSpeed(){au.playbackRate=st.speed;LS.set('speed',st.speed);$('#bSpeed').textContent=(st.speed%1?String(st.speed):st.speed+'.0')+'x';if(st.mode==='tts'&&st.tts.run)playTTS(st.tts.idx)}
setSpeed();
au.onplay=updateUI;au.onpause=updateUI;
au.onended=function(){
  st.done[SECS[st.cur].id]=1;LS.set('done',st.done);
  if(st.auto&&st.cur<SECS.length-1)openSection(st.cur+1,true);else updateUI();
};
var lastSave=0;
au.ontimeupdate=function(){
  if(st.cur<0)return;
  var now=Date.now();if(now-lastSave>2000){lastSave=now;LS.set('pos',{id:SECS[st.cur].id,t:au.currentTime})}
  updateUI();updateHighlight();
};
au.onerror=function(){fallbackTTS()};
function updateUI(){
  if(st.cur<0)return;
  var playing=isPlaying();$('#bPlay').textContent=playing?'⏸':'▶';
  var d=totalOf(),t=st.mode==='audio'?au.currentTime:curTime();
  if(!dragging){$('#ptC').textContent=fmt(t)+' / '+fmt(d);seekEl.value=d?Math.round(t/d*1000):0}
  if('mediaSession' in navigator){try{navigator.mediaSession.playbackState=playing?'playing':'paused'}catch(e){}}
}
function updateHighlight(force){
  if(st.view===null||st.view!==st.cur){ if(st.view!==null){document.querySelectorAll('.script .s').forEach(function(e){e.classList.remove('on','past')})} return}
  var k=curSent();if(k===st.sentIdx&&!force)return;st.sentIdx=k;
  var els=document.querySelectorAll('.script .s');
  els.forEach(function(e,i){e.classList.toggle('on',i===k);e.classList.toggle('past',i<k)});
  if(st.scroll&&els[k]&&isPlaying()){var r=els[k].getBoundingClientRect();if(r.top<120||r.bottom>window.innerHeight-190){els[k].scrollIntoView({block:'center',behavior:'smooth'})}}
}
function setMeta(){
  if(!('mediaSession' in navigator))return;
  try{
    var s=SECS[st.cur];
    navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:'허경영 『난세의 영웅, 허경영을 아십니까?』 요약',album:chTitle(s.ch)});
    navigator.mediaSession.setActionHandler('play',doPlay);
    navigator.mediaSession.setActionHandler('pause',doPause);
    navigator.mediaSession.setActionHandler('previoustrack',function(){$('#bPrevS').onclick()});
    navigator.mediaSession.setActionHandler('nexttrack',function(){$('#bNextS').onclick()});
    navigator.mediaSession.setActionHandler('seekbackward',function(){au.currentTime=Math.max(0,au.currentTime-10)});
    navigator.mediaSession.setActionHandler('seekforward',function(){au.currentTime=Math.min(au.duration||1e9,au.currentTime+10)});
  }catch(e){}
}

/* ---------- 대체 음성: 브라우저 TTS (오디오 파일이 없을 때) ---------- */
var voices=[];
function loadVoices(){if(window.speechSynthesis)voices=speechSynthesis.getVoices().filter(function(v){return /^ko/i.test(v.lang.replace('_','-'))})}
if(window.speechSynthesis){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}
function pickVoice(){
  if(st.tts.voice){for(var i=0;i<voices.length;i++)if(voices[i].voiceURI===st.tts.voice)return voices[i]}
  var re=/male|남|injoon|hyunsu|minjun|jinho|man\b/i,fe=/female|여|sunhi|heami|yuna|sora/i;
  for(var i=0;i<voices.length;i++){if(re.test(voices[i].name)&&!fe.test(voices[i].name))return voices[i]}
  return voices[0]||null;
}
function fallbackTTS(){
  if(!window.speechSynthesis){alert('이 브라우저에서는 오디오 파일을 재생할 수 없고, 대체 음성도 지원하지 않습니다. Chrome 등에서 열어 주세요.');return}
  if(st.mode==='tts')return;
  var k=Math.max(0,au.currentTime?sentAt(au.currentTime):0);
  st.mode='tts';st.tts.idx=k;loadVoices();
  playTTS(k);
}
function playTTS(k){
  try{speechSynthesis.cancel()}catch(e){}
  var s=sents();if(k>=s.length){st.tts.run=false;onTTSEnd();return}
  st.tts.idx=k;st.tts.run=true;
  var u=new SpeechSynthesisUtterance(s[k].tts||s[k].x);u.lang='ko-KR';u.rate=Math.min(2,st.speed);
  var v=pickVoice();if(v)u.voice=v;
  u.onend=function(){if(!st.tts.run||st.tts.idx!==k)return;playTTS(k+1)};
  u.onerror=function(){};
  speechSynthesis.speak(u);updateUI();updateHighlight();
}
function stopTTS(){st.tts.run=false;if(window.speechSynthesis){try{speechSynthesis.cancel()}catch(e){}}}
function onTTSEnd(){st.done[SECS[st.cur].id]=1;LS.set('done',st.done);if(st.auto&&st.cur<SECS.length-1){st.mode='tts';var n=st.cur+1;st.cur=n;st.tts.idx=0;$('#ptT').textContent=(n+1)+'. '+SECS[n].title;if(st.view!==null)location.hash='#/s/'+SECS[n].id;playTTS(0)}else updateUI()}

/* ---------- 설정 ---------- */
function openSettings(){
  var h='<h3>설정</h3>';
  h+='<div class="opt"><span>글자 크기</span><span class="seg" id="sFs"><button data-v="15">작게</button><button data-v="17">보통</button><button data-v="20">크게</button><button data-v="23">아주 크게</button></span></div>';
  h+='<div class="opt"><span>화면 테마</span><span class="seg" id="sTh"><button data-v="auto">자동</button><button data-v="dark">어둡게</button><button data-v="light">밝게</button></span></div>';
  h+='<div class="opt"><span>다음 섹션 자동 재생</span><span class="seg" id="sAu"><button data-v="1">켜기</button><button data-v="0">끄기</button></span></div>';
  h+='<div class="opt"><span>읽는 문장 따라 스크롤</span><span class="seg" id="sSc"><button data-v="1">켜기</button><button data-v="0">끄기</button></span></div>';
  h+='<div class="opt"><span>재생 속도</span><span class="seg" id="sSp">'+speeds.map(function(x){return'<button data-v="'+x+'">'+x+'x</button>'}).join('')+'</span></div>';
  h+='<div class="opt"><span>예비 음성 선택<br><span class="small">오디오 파일이 없을 때만 사용 (브라우저 음성)</span></span><select id="sVo"><option value="">자동(남성 우선)</option></select></div>';
  h+='<p class="small">낭독 음성: Microsoft Edge 신경망 TTS ko-KR-InJoonNeural(남성)로 미리 생성한 오디오입니다. 책 전문이 아니라 요약 대본을 읽어 줍니다.</p>';
  h+='<div class="btns"><button class="btn" id="sClose">닫기</button><button class="btn ghost" id="sReset">진행 기록 지우기</button></div>';
  $('#sheet').innerHTML=h;$('#modal').classList.add('on');
  function mark(id,val){document.querySelectorAll('#'+id+' button').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-v')===String(val))})}
  mark('sFs',st.fs);mark('sTh',st.theme);mark('sAu',st.auto?1:0);mark('sSc',st.scroll?1:0);mark('sSp',st.speed);
  function bind(id,fn){document.querySelectorAll('#'+id+' button').forEach(function(b){b.onclick=function(){fn(b.getAttribute('data-v'))}})}
  bind('sFs',function(v){st.fs=+v;LS.set('fs',st.fs);applyPrefs();mark('sFs',v)});
  bind('sTh',function(v){st.theme=v;LS.set('theme',v);applyPrefs();mark('sTh',v)});
  bind('sAu',function(v){st.auto=v==='1';LS.set('auto',st.auto);mark('sAu',v)});
  bind('sSc',function(v){st.scroll=v==='1';LS.set('scroll',st.scroll);mark('sSc',v)});
  bind('sSp',function(v){st.speed=+v;setSpeed();mark('sSp',v)});
  loadVoices();var sel=$('#sVo');voices.forEach(function(v){var o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name;if(v.voiceURI===st.tts.voice)o.selected=true;sel.appendChild(o)});
  sel.onchange=function(){st.tts.voice=sel.value;LS.set('voice',sel.value)};
  $('#sClose').onclick=function(){$('#modal').classList.remove('on')};
  $('#sReset').onclick=function(){st.done={};LS.set('done',{});LS.set('pos',null);$('#modal').classList.remove('on');route()};
}
$('#btnSet').onclick=openSettings;
$('#modal').onclick=function(e){if(e.target===$('#modal'))$('#modal').classList.remove('on')};
document.addEventListener('keydown',function(e){if(e.target.tagName==='INPUT')return;if(e.code==='Space'){e.preventDefault();toggle()}});
route();
window.__app={st:st,openSection:openSection};
})();
