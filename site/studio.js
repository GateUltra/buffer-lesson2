import { ScientistRig } from './art/scientist-rig.js';
import { captionClock } from './caption-clock.js';

const lesson = window.LESSON;
const el = id => document.getElementById(id);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const formatTime = n => [Math.floor(n / 60), String(Math.floor(n % 60)).padStart(2, '0')].join(':');
const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
const query = new URLSearchParams(location.search);
const copy = {
  watch:['Watch','讲解'],practice:['Practice','动手练习'],notes:['Notes & sources','讲稿与来源'],apply:['Workbench','实验台'],
  designChallenge:['Design challenge','设计挑战'], startChallenge:['Open challenge','进入挑战'],script:['Read the narration','阅读逐段讲稿'],
  sources:['Course sources','课程资料'],credits:['Illustration credits','角色素材来源'], chapters:['Chapters','章节'],
  castNotes:['Meet the scientists','认识本课科学家'],biography:['Historical source','历史资料'],
  castError:['The scientist illustration could not be loaded. The lesson and its experiments are still available.','科学家插画未能载入，你可以继续听讲和操作实验。'],
  film:['Download the English film · MP4','下载英语成片 · MP4'],voice:['Voice','配音'],captions:['Captions','字幕'],speed:['Speed','倍速'],
  present:['Presentation film · English captions on screen','放映版 · 画面内含英文字幕'],selectable:['Film · switchable English / Chinese subtitles','可切换中英字幕版'],
  follow:['Follow page language','跟随页面语言'],captionError:['Captions could not be loaded. Select a caption language to retry.','字幕暂时未能载入，可重新选择字幕语言。'],
  modelStep:['Ask for a one-step demo','请导师演示一步'],hideStep:['Back to my result','收起演示'],
  gb:['British English','英式英语'],us:['American English','美式英语'],in:['Indian English','印度英语'],zh:['Mandarin','普通话'],
  off:['Off','关'],enCapt:['English','英文'],zhCapt:['中文','中文'],lesson:['Narrated scene','讲解现场'],lab:['Live experiment','动手实验'],zoom:['Enlarge diagram','放大示意图'],
  play:['Play','播放'],pause:['Pause','暂停'],take:['Try this scene','我来试试'],resume:['Resume lesson','回到原处续讲'],back:['Return to scene','返回原画面'],
  mute:['Mute','静音'],unmute:['Unmute','取消静音'],guide:['Studio scientist','工作室科学家'], feedback:['Scientist','科学家'],
  read:['Replay comment','重听点评'],check:['Test my design','检验我的设计'],success:['Design meets the brief.','你的方案满足要求。'], retry:['Try another setting.','试试另一种设置。'],
  correct:['Correct.','正确。'],incorrect:['Try again.','再试一次。'], timeline:['Lesson timeline','讲解进度'],
  mediaError:['Could not load the local narration. Open this lesson with START_PREVIEW.cmd and reload.','未能载入本地配音。请运行 START_PREVIEW.cmd 打开本课后刷新。'],
  speechError:['This device has no matching feedback voice. The full comment is shown above.','此设备未提供对应的点评音色，完整点评已显示在上方。']
};
let lang = query.get('lang') === 'zh' ? 'zh' : 'en';
const t = key => copy[key]?.[lang === 'zh' ? 1 : 0] ?? key;
const tr = value => typeof value === 'string' ? value : value?.[lang] ?? '';
const seriesText = () => tr(lesson.series);
document.documentElement.dataset.course = lesson.id;
const cues = lesson.cues;
const chapters = cues.flatMap((cue, i) => i === 0 || cue.chapter.en !== cues[i - 1].chapter.en ? [{i, title:cue.chapter}] : []);
const chapterIndex = i => chapters.findLastIndex(ch => ch.i <= i);
const poseNames = ['wave','point','count','balance','point','think','spread'];
const rig = (i,p,exploring=false) => ScientistRig({pose:exploring?'think':poseNames[i % poseNames.length],fromPose:exploring?null:poseNames[(i+poseNames.length-1)%poseNames.length],t:p*20,progress:exploring?1:clamp(p*18,0,1),mouth:Math.sin(p*180)**2,look:'left'});
let cast, castLoadError;
if (lesson.castSource) {
  try {
    await import(lesson.castSource);
    cast = window.COURSE_CAST;
    if (!cast?.people || !cast.scene || !cast.lab) throw Error('Invalid scientist cast in '+lesson.castSource);
    document.documentElement.dataset.cast = 'true';
  } catch (error) {
    cast = null;
    castLoadError = error;
    console.error(error);
  }
}
const portraits = new Map();
const artJobs = new WeakMap();
const poseNamesCast = ['ask','explain','observe','warn','confirm'];
function loadPortrait(person,pose) {
  const file = 'art/portraits/'+person+'-'+pose+'.webp';
  if (!portraits.has(file)) {
    const image = new Image();
    image.alt = '';
    image.src = file;
    portraits.set(file,image.decode().then(()=>image).catch(()=>{
      throw Error('Could not decode '+file);
    }));
  }
  return portraits.get(file);
}
function showPortrait(target,person,pose) {
  const key = person+'-'+pose;
  const last = artJobs.get(target);
  if (last?.key === key) return last.ready;
  const job = {key};
  artJobs.set(target,job);
  job.ready = loadPortrait(person,pose).then(image=>{
    if (artJobs.get(target)!==job) return;
    // Swap only once the next pose is decoded. This also works when scrubbing backwards.
    target.replaceChildren(image.cloneNode());
    target.hidden=false;
    target.dataset.person=person;
    target.dataset.pose=pose;
  }).catch(error=>{
    if (artJobs.get(target)===job) {
      target.replaceChildren();
      target.hidden=true;
      delete target.dataset.person;
      delete target.dataset.pose;
    }
    throw error;
  });
  return job.ready;
}
function castFailure(error) {
  console.error(error);
  el('castError').textContent=t('castError');
  el('castError').hidden=false;
}
function writeCastBios() {
  if (!cast) return;
  el('castNotes').hidden=false;
  el('castBios').replaceChildren(...Object.values(cast.people).map(person=>{
    const article=document.createElement('article'),name=document.createElement('h3'),
      role=document.createElement('div'),bio=document.createElement('p'),source=document.createElement('a');
    name.textContent=tr(person.name);
    role.className='eyebrow';role.textContent=tr(person.role);
    bio.textContent=tr(person.bio);source.href=person.source;source.textContent=t('biography');
    article.append(role,name,bio,source);return article;
  }));
}
function firstThought(cue) {
  if (cue.note?.[lang]) return cue.note[lang];
  return cue[lang].match(lang === 'zh' ? /^.*?[。！？]/ : /^.*?[.!?](?=\s|$)/)?.[0] || tr(cue.title);
}
function setWords() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = tr(lesson.title) + ' · Silicon Studio';
}

function drawBoard(board, focusLabel, model, context, geometryContext=context, illustration=null) {
  const geometry=lesson.draw(model,geometryContext);
  const focus=illustration||cast?.focus?.(model,context);
  board.innerHTML='<g data-course-geometry>'+geometry+'</g>'+
    (focus?'<g data-focus-mark aria-hidden="true" pointer-events="none">'+focus.svg+'</g>':'');
  focusLabel.textContent=focus?.label||'';
}

let filmManifest;
async function filmText(voice,language) {
  filmManifest ??= fetch('media/manifest.json').then(r=>{if(!r.ok)throw Error('Missing film manifest');return r.json();});
  const {tracks}=await filmManifest;
  const track=tracks.find(t=>t.id===voice);
  if(!track)throw Error('Unknown film voice '+voice);
  return Promise.all([captionClock(track,track.lang),captionClock(track,language)]);
}

// Film capture and the interactive player share the model, the chalk marks and the timed text.
window.renderLessonFrame = async ({cueIndex=0,progress=0,lang:frameLang='en',voice=frameLang==='zh'?'zh':'gb',showCaptions=true}) => {
  const [speech,subtitles]=await filmText(voice,frameLang);
  lang = frameLang;
  setWords();
  const i = clamp(cueIndex,0,cues.length-1), p = clamp(progress,0,1), cue = cues[i];
  el('filmSeries').textContent = seriesText();
  el('filmChapter').textContent = String(chapterIndex(i)+1).padStart(2,'0') + ' / ' + tr(cue.chapter);
  el('filmTitle').textContent = tr(cue.title);
  el('filmCourse').textContent = tr(lesson.title);
  const context={lang,cueIndex:i,progress:p,lab:false,sentenceIndex:speech.at(i,p).index};
  drawBoard(el('filmBoard'),el('filmFocus'),lesson.initial(i,p),context);
  el('filmCaption').textContent=showCaptions?subtitles.at(i,p).text:'';
  el('filmNote').textContent = firstThought(cue);
  el('filmProgress').style.width = ((i+p)/cues.length*100)+'%';
  el('filmPosition').textContent = String(i+1).padStart(2,'0')+' / '+cues.length;
  if (castLoadError) throw castLoadError;
  if (cast) {
    const {person,pose}=cast.scene(i,p),record=cast.people[person];
    el('filmKicker').textContent=tr(record.eyebrow)||t('guide');
    el('filmRole').textContent=tr(record.role);
    el('filmName').textContent=tr(record.name);
    el('filmName').parentElement.hidden=false;
    await showPortrait(el('filmArt'),person,pose);
  } else {
    el('filmPortrait').innerHTML=rig(i,p);
  }
};
if (query.has('render')) window.renderLessonFrame({}).catch(console.error);
else startStudio();

function startStudio() {
  const audio = new Audio();
  const commentary = document.createElement('audio');
  audio.preload='auto';
  let tracks=[], track, offsets=[], total=0, lab=null, point=null, pendingTime=0, switching=false, generation=0, committed=false;
  let selectedCaption='auto', speechClock=null, displayClock=null, captionRequest=0, captionFailure=false;
  let scheduledPlay=false, sliderPointer=null, controlKey=null, spokenComment=null;
  let demonstrating=false;
  const captionLanguage=()=>selectedCaption==='auto'?lang:selectedCaption;
  let lastScene='', lastPortrait='', lastChapter=-1, lastChoice='gb', lastFeedback='', designResult=null;
  let frameTime=0;
  const answers=new Map();
  const locationAt = sec => {
    if (!track) return {i:0,p:0};
    const i = clamp(offsets.findLastIndex(n=>n<=sec+.000001),0,cues.length-1);
    return {i,p:clamp((sec-offsets[i])/track.durations[i],0,1)};
  };
  const currentTime = () => switching ? pendingTime : audio.currentTime || 0;
  const isPlaying = () => switching ? scheduledPlay : !audio.paused && !audio.ended;
  const technicalError = () => {el('mediaError').hidden=false;el('mediaError').textContent=t('mediaError');};
  function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
  function setButton(id,key,svg=''){el(id).innerHTML=(svg?icon(svg):'')+'<span></span>';el(id).lastElementChild.textContent=t(key);}
  function renderLabels() {
    setWords();
    document.querySelectorAll('[data-t]').forEach(n=>n.textContent=t(n.dataset.t));
    el('series').textContent=seriesText(); el('courseTitle').textContent=tr(lesson.title);el('subtitle').textContent=tr(lesson.subtitle);
    el('footerName').textContent=seriesText();el('english').setAttribute('aria-pressed',lang==='en'); el('chinese').setAttribute('aria-pressed',lang==='zh');
    el('guideKicker').textContent=t('guide');el('mentorLabel').textContent=t('feedback');el('readFeedback').textContent=t('read');el('checkModel').textContent=t('check');
    el('timeline').setAttribute('aria-label',t('timeline'));el('board').setAttribute('aria-label',tr(lesson.title));el('zoomBoard').setAttribute('aria-label',t('zoom'));
    el('filmLink').textContent=t(cast?.focus?'selectable':'film');
    el('presentLink').hidden=!cast?.focus;el('presentLink').textContent=t('present');
    el('practicePrompt').textContent=tr(lesson.challenge?.prompt||lesson.subtitle);el('startChallenge').textContent=t('startChallenge');
    el('challengeText').textContent=tr(lesson.challenge?.prompt); el('checkModel').parentElement.hidden=!lesson.challenge;
    el('mute').textContent=t(audio.muted?'unmute':'mute');el('mute').setAttribute('aria-pressed',String(audio.muted));
    el('voice').replaceChildren(...tracks.map(v=>option(v.id,copy[v.id]?t(v.id):tr(v.label)||v.id)));if(track)el('voice').value=track.id;
    el('captions').replaceChildren(option('auto',t('follow')),option('off',t('off')),...Object.keys(track?.captions||{}).map(k=>option(k,k==='en'?t('enCapt'):k==='zh'?t('zhCapt'):k)));
    el('captions').value=selectedCaption;
    el('modelNote').textContent=tr(lesson.modelNote);el('sourceList').replaceChildren(...lesson.sources.map(s=>{let li=document.createElement('li'),a=document.createElement('a');a.href=s.url;a.textContent=tr(s.label);li.append(a);return li;}));
    writeCastBios();
    if(castLoadError||!el('castError').hidden)el('castError').textContent=t('castError');
    if(castLoadError)el('castError').hidden=false;
    renderChapters();renderPractice();renderTranscript();renderButtons();lastScene='';lastPortrait='';lastChapter=-1;
    if(lab)renderControls();
    paint(true);
  }
  function renderChapters(){
    el('chapterList').replaceChildren(...chapters.map((ch,n)=>{
      const b=document.createElement('button');b.className='chapter';b.dataset.index=n;
      let num=document.createElement('span'),label=document.createElement('strong'),time=document.createElement('time');
      num.textContent=String(n+1).padStart(2,'0');label.textContent=tr(ch.title);time.textContent=track?formatTime(offsets[ch.i]):'–';
      b.append(num,label,time);b.onclick=()=>goTo(ch.i);return b;
    }));lastChapter=-1;
  }
  function renderTranscript(){
    el('transcript').replaceChildren(...cues.map((c,i)=>{
      let p=document.createElement('p'),b=document.createElement('button');b.textContent=track?formatTime(offsets[i]):String(i+1);b.onclick=()=>{goTo(i);el('watch').scrollIntoView();};p.append(b,document.createTextNode(c[lang]));return p;
    }));
  }
  function renderPractice(){
    el('questions').replaceChildren(...lesson.quiz.map((q,i)=>{
      const card=document.createElement('article');card.className='qcard';const h=document.createElement('h3');h.textContent=tr(q.q);card.append(h);
      const result=document.createElement('p');result.setAttribute('role','status');
      const show=()=>{const k=answers.get(i);[...card.querySelectorAll('button')].forEach((b,j)=>b.setAttribute('aria-pressed',String(k===j)));result.textContent=k==null?'':k===q.answer?t('correct')+' '+tr(q.why):t('incorrect');};
      q.options.forEach((o,j)=>{const b=document.createElement('button');b.textContent=tr(o);b.onclick=()=>{answers.set(i,j);show();};card.append(b);});card.append(result);show();return card;
    }));
  }
  function renderButtons(){
    const playing=isPlaying();
    setButton('play',playing?'pause':'play',playing?'pause':'play');el('play').disabled=Boolean(lab)||!track;
    setButton('take',lab?(lab.book.play?'resume':'back'):'take',lab?'return':'hand');
    el('modeTag').textContent=t(lab?'lab':'lesson');el('labPanel').hidden=!lab;
    el('guideFeedback').hidden=!lab;el('captionBox').hidden=Boolean(lab)||selectedCaption==='off';
  }
  function paint(force=false){
    const sec=currentTime(), {i,p}=lab?lab.view:locationAt(sec),cue=cues[i];
    const dragging=Boolean(point)||sliderPointer!==null;
    const sentenceIndex=speechClock?.at(i,p).index??null;
    const context={lang,cueIndex:i,progress:p,lab:!!lab,dragging,controlKey,challengeResult:designResult,designResult,sentenceIndex,
      phase:dragging?'drag':designResult!==null?'check':'explore'};
    const key=[i,lab?'lab':Math.round(p*10000),lang,sentenceIndex,dragging,controlKey,designResult,demonstrating].join('|');
    if(force||key!==lastScene){
      lastScene=key;
      const model=lab?lab.model:lesson.initial(i,p);
      const example=lab&&cast?.demonstrate?cast.demonstrate(model,context):null;
      demonstrating=Boolean(demonstrating&&example);
      drawBoard(el('board'),el('guideFocus'),model,context,{...context,lab:lab?.edited||false},demonstrating?example:null);
      const step=el('mentorStep');step.hidden=!example;
      step.setAttribute('aria-pressed',String(demonstrating));step.textContent=t(demonstrating?'hideStep':'modelStep');
      if(demonstrating){
        el('feedbackText').lang=lang;el('feedbackText').textContent=example.text;
        el('readFeedback').hidden=true;
      }
      el('sceneChapter').textContent=String(chapterIndex(i)+1).padStart(2,'0')+' / '+tr(cue.chapter);
      el('sceneTitle').textContent=tr(cue.title);el('guideLine').textContent=lab?lastFeedback:firstThought(cue);
    }
    if(cast){
      const {person,pose}=lab?cast.lab(lab.model,context):cast.scene(i,p);
      const activePose=!lab?pose:demonstrating?'explain':dragging?'observe':designResult===true?'confirm':designResult===false?'warn':pose;
      const portraitKey=[person,activePose,lang,Boolean(lab)].join('|');
      if(lastPortrait!==portraitKey){
        lastPortrait=portraitKey;
        const record=cast.people[person];
        el('guideKicker').textContent=tr(record.eyebrow)||t('guide');
        el('guideName').textContent=tr(record.name);
        el('guideRole').textContent=tr(record.role);
        el('mentorLabel').textContent=tr(record.name);
        showPortrait(el('studioArt'),person,activePose).catch(castFailure);
      }
    }else{
      const portraitKey=[i,!!lab,lang,Math.min(8,Math.floor(p*140)),isPlaying() && Math.floor(p*50)%2].join('|');
      if(force||lastPortrait!==portraitKey){lastPortrait=portraitKey;el('portrait').innerHTML=rig(i,p,!!lab);}
    }
    const ch=chapterIndex(i);if(ch!==lastChapter){lastChapter=ch;[...el('chapterList').children].forEach((b,k)=>{b.classList.toggle('active',k===ch);if(k===ch)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});}
    el('timeline').value=sec;el('clock').textContent=formatTime(sec)+' / '+formatTime(total);el('clock').title=tr(cue.title);
    const cc=selectedCaption==='off'||lab?'':captionFailure?t('captionError'):displayClock?.at(i,p).text||'';
    el('captionBox').lang=captionLanguage()==='zh'?'zh-CN':'en';
    if(el('captionBox').textContent!==cc)el('captionBox').textContent=cc;
  }
  function loop(now){if(now-frameTime>45 && isPlaying() && !lab){frameTime=now;paint();}requestAnimationFrame(loop);}
  function play(){if(!track||lab)return;if(switching){scheduledPlay=true;renderButtons();return;}if(audio.ended)audio.currentTime=0;audio.play().catch(e=>{if(e.name!=='AbortError')technicalError();});}
  function seek(sec){if(!track)return;if(switching){pendingTime=clamp(sec,0,total);}else{audio.currentTime=clamp(sec,0,total);}paint(true);}
  function goTo(i){if(!track)return;const resume=lab?.book.play;dropLab();seek(offsets[i]);if(resume)play();}
  function showFeedback(){
    if(!lab||demonstrating)return;
    const words=spokenComment?.[captionLanguage()]||lastFeedback;
    el('feedbackText').textContent=words;
    el('feedbackText').lang=(spokenComment?.[captionLanguage()]?captionLanguage():lang)==='zh'?'zh-CN':'en';
  }
  function stopSpeech(){spokenComment=null;commentary.pause();window.speechSynthesis?.cancel();showFeedback();}
  commentary.onended=()=>{spokenComment=null;showFeedback();};
  function speakFeedback(){
    if(!lab||audio.muted)return;
    stopSpeech();
    const key=window.MENTOR?.choose(lab.model);
    if(key&&window.MENTOR.lines[key]&&track){
      commentary.src='media/mentor/'+track.id+'-'+key+'.mp3';
      commentary.playbackRate=audio.playbackRate;
      spokenComment=window.MENTOR.lines[key];showFeedback();
      commentary.play().catch(err=>{if(err.name!=='AbortError'&&lab)readWithDevice();});
    }else readWithDevice();
  }
  function dropLab(){demonstrating=false;stopSpeech();lab=null;point=null;sliderPointer=null;controlKey=null;el('board').classList.remove('dragging');designResult=null;el('challengeResult').textContent='';renderButtons();}
  function enterLab(){
    if(lab||!track)return;const sec=currentTime(),{i,p}=locationAt(sec),playing=isPlaying();
    lab={book:{i,p,sec,play:playing},view:{i,p},model:structuredClone(lesson.initial(i,p)),edited:false};scheduledPlay=false;audio.pause();designResult=null;
    renderControls();renderButtons();paint(true);
  }
  function leaveLab(){if(!lab)return;const book=lab.book;dropLab();seek(offsets[book.i]+book.p*track.durations[book.i]);if(book.play)play();}
  function updateFeedback(){
    if(!lab)return;
    lastFeedback=lesson.feedback(lab.model,lang);
    showFeedback();
    el('readFeedback').hidden=!window.MENTOR&&!window.speechSynthesis;
    el('challengeResult').textContent=designResult==null?'':designResult?t('success')+' '+tr(lesson.challenge.why):t('retry');
  }
  function applyChange(model, rebuild=true){
    if(!lab||!model)return;
    demonstrating=false;lab.model=model;lab.edited=true;designResult=null;
    if(rebuild)renderControls();else updateFeedback();
    paint(true);
  }
  function renderControls(){
    if(!lab)return;
    el('controlList').replaceChildren(...lesson.controls(lab.model,lang).map(c=>{
      const label=document.createElement('label'),name=document.createElement('span');name.textContent=tr(c.label);label.append(name);
      if(c.type==='range'){
        const inp=document.createElement('input'),num=document.createElement('output');inp.type='range';Object.assign(inp,{min:c.min,max:c.max,step:c.step??1,value:c.value});inp.dataset.control=c.key;
        const read=()=>num.textContent=Number(inp.value).toLocaleString(lang,{maximumFractionDigits:4})+(c.unit?' '+c.unit:'');
        inp.onpointerdown=e=>{if(e.isPrimary&&e.button===0){sliderPointer=e.pointerId;controlKey=c.key;stopSpeech();paint();}};
        read();inp.oninput=()=>{controlKey=c.key;stopSpeech();read();applyChange(lesson.change(lab.model,c.key,Number(inp.value)),false);};
        inp.onchange=()=>{renderControls();el('controlList').querySelector('[data-control="'+CSS.escape(c.key)+'"]')?.focus({preventScroll:true});speakFeedback();};
        label.append(inp,num);
      }else{const sel=document.createElement('select');sel.dataset.control=c.key;sel.replaceChildren(...c.options.map(o=>option(o.value,tr(o.label))));sel.value=c.value;sel.onchange=()=>{controlKey=c.key;stopSpeech();applyChange(lesson.change(lab.model,c.key,c.options.find(o=>String(o.value)===sel.value)?.value??sel.value));el('controlList').querySelector('[data-control="'+CSS.escape(c.key)+'"]')?.focus({preventScroll:true});speakFeedback();};label.append(sel);}
      return label;
    }));
    updateFeedback();
  }
  function switchTrack(id){
    const next=tracks.find(v=>v.id===id);if(!next||track===next)return;
    const here=lab?lab.book:locationAt(currentTime()),wasPlaying=isPlaying()&&!lab;const ticket=++generation;
    track=next;speechClock=null;displayClock=null;captionFailure=false;if(next.lang==='en')lastChoice=id;
    total=0;offsets=next.durations.map(d=>{const start=total;total+=d;return start;});
    pendingTime=offsets[here.i]+here.p*next.durations[here.i];if(lab)lab.book.sec=pendingTime;
    switching=true;scheduledPlay=wasPlaying;committed=false;audio.pause();audio.src=next.src;audio.playbackRate=parseFloat(el('speed').value);
    el('timeline').max=total;el('mediaError').hidden=true;el('voice').value=id;
    audio.onloadedmetadata=()=>{if(ticket!==generation)return;committed=true;audio.currentTime=clamp(pendingTime,0,Math.min(total,audio.duration));switching=false;paint(true);if(scheduledPlay)play();renderButtons();};
    audio.load();renderLabels();loadCaptions();
  }
  async function loadCaptions(){
    const ticket=++captionRequest;
    displayClock=null;captionFailure=false;renderButtons();showFeedback();paint();
    if(!track)return;
    try{
      const clocks=await Promise.all([captionClock(track,track.lang),
        selectedCaption==='off'?null:captionClock(track,captionLanguage())]);
      if(ticket!==captionRequest)return;
      [speechClock,displayClock]=clocks;
    }catch{if(ticket!==captionRequest)return;captionFailure=true;}
    paint(true);
  }
  function changeLanguage(v){
    if(lang===v)return;lang=v;stopSpeech();const next=v==='zh'?'zh':lastChoice;
    if(tracks.some(x=>x.id===next)&&track?.id!==next)switchTrack(next);else {renderLabels();loadCaptions();}
  }
  el('english').onclick=()=>changeLanguage('en');el('chinese').onclick=()=>changeLanguage('zh');
  el('voice').onchange=e=>{stopSpeech();switchTrack(e.target.value);};
  el('captions').onchange=e=>{selectedCaption=e.target.value;loadCaptions();};
  el('speed').onchange=e=>audio.playbackRate=parseFloat(e.target.value);
  el('mute').onclick=()=>{audio.muted=!audio.muted;if(audio.muted)stopSpeech();el('mute').textContent=t(audio.muted?'unmute':'mute');el('mute').setAttribute('aria-pressed',String(audio.muted));};
  el('play').onclick=()=>{if(isPlaying()){scheduledPlay=false;audio.pause();renderButtons();}else play();};
  el('timeline').oninput=e=>{const sec=Number(e.target.value),resume=lab?.book.play;if(lab)dropLab();seek(sec);if(resume)play();};
  el('take').onclick=()=>lab?leaveLab():enterLab();
  el('checkModel').onclick=()=>{if(lab&&lesson.challenge){demonstrating=false;stopSpeech();designResult=lesson.challenge.test(lab.model);updateFeedback();paint(true);}};
  el('mentorStep').onclick=()=>{
    if(!lab)return;
    stopSpeech();demonstrating=!demonstrating;updateFeedback();paint(true);
  };
  el('startChallenge').onclick=()=>{
    if(!track)return;if(!lab)enterLab();const i=lesson.challenge?.startCue??0,p=lesson.challenge?.startProgress??0;
    controlKey=null;stopSpeech();lab.view={i,p};applyChange(structuredClone(lesson.initial(i,p)));el('sceneTitle').scrollIntoView({block:'start'});
  };
  const board=el('board');
  el('zoomBoard').onclick=()=>{el('zoomBoard').setAttribute('aria-pressed',String(board.classList.toggle('enlarged')));};
  function pointEvent(e,phase){
    if(!lesson.pointer||!track)return;
    if(phase==='down'){
      if(point||e.button!==0)return;
      const hit=e.target.closest('[data-hit]')?.getAttribute('data-hit');if(!hit)return;
      if(!lab)enterLab();stopSpeech();controlKey=hit;point={id:e.pointerId,hit};board.setPointerCapture(e.pointerId);board.classList.add('dragging');
    }
    if(!point||point.id!==e.pointerId||!lab)return;e.preventDefault();
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
    const state=lesson.pointer(lab.model,{x:p.x,y:p.y,hit:point.hit,phase},lang);if(state)applyChange(state);
    if(phase==='down')paint();
    if(phase==='up'){point=null;board.classList.remove('dragging');if(board.hasPointerCapture(e.pointerId))board.releasePointerCapture(e.pointerId);paint();speakFeedback();}
  }
  board.onpointerdown=e=>pointEvent(e,'down');board.onpointermove=e=>pointEvent(e,'move');board.onpointerup=e=>pointEvent(e,'up');
  board.onpointercancel=board.onlostpointercapture=e=>{if(point?.id===e.pointerId){point=null;board.classList.remove('dragging');paint();}};
  function releaseSlider(e){if(sliderPointer!==null&&sliderPointer===e.pointerId){sliderPointer=null;paint();}}
  window.addEventListener('pointerup',releaseSlider,true);
  window.addEventListener('pointercancel',releaseSlider,true);
  function readWithDevice(){
    if(!lab||audio.muted||!window.speechSynthesis)return;stopSpeech();const utterance=new SpeechSynthesisUtterance(lastFeedback);
    const locales={gb:'en-GB',us:'en-US',in:'en-IN',zh:'zh-CN'};utterance.lang=lang==='zh'?'zh-CN':(track.lang==='en'?locales[track.id]:'en-GB');
    const available=speechSynthesis.getVoices();const v=available.find(x=>x.lang.replace('_','-')===utterance.lang)||available.find(x=>x.lang.startsWith(lang));if(v)utterance.voice=v;
    utterance.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))el('feedbackText').textContent=lastFeedback+' '+t('speechError');};speechSynthesis.speak(utterance);
  }
  el('readFeedback').onclick=speakFeedback;
  for(const e of ['play','pause','ended','seeked','timeupdate'])audio.addEventListener(e,()=>{renderButtons();if(!switching)paint();});
  audio.onerror=()=>{if(committed||audio.error){switching=false;technicalError();renderButtons();}};
  renderLabels();requestAnimationFrame(loop);
  if(cast) {
    // A single course has two scientists. Warm their poses after the initial portrait request,
    // so even short pen and touch gestures can display their feedback immediately.
    for(const person of Object.keys(cast.people))
      for(const pose of poseNamesCast)loadPortrait(person,pose).catch(()=>{});
  }
  fetch('media/manifest.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(m=>{
    tracks=m.tracks.filter(v=>v.durations?.length===cues.length&&v.durations.every(d=>Number.isFinite(d)&&d>0));if(!tracks.length)throw Error();
    switchTrack((lang==='zh'?tracks.find(v=>v.lang==='zh'):tracks.find(v=>v.id==='gb'))?.id||tracks[0].id);
  }).catch(technicalError);
}
