(() => {
  'use strict';
  const data = window.TRAINER_DATA;
  const practicalData = window.PRACTICAL_DATA;
  const practicalEngine = window.PracticalEngine;
  if (!data) { document.querySelector('#main').textContent = '题库未能加载，请保持 data.js 与 index.html 在同一文件夹后重新打开。'; return; }
  const questions = data.questions;
  const byId = new Map(questions.map(q => [q.id, q]));
  const typeNames = {single:'单选题', multiple:'多选题', judge:'判断题'};
  const KEY = 'zhilian-ai-trainer-v1';
  const fresh = () => ({version:1, records:{}, favorites:[], practical:{}, session:null, reading:null});
  let store = fresh(), storageAvailable = true, storageMessage = '', listPage = 1, query = '', listType = 'all', taskCategory = 'all';
  let toastTimer;
  const paths = {
    home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
    book:'M3 4h6a4 4 0 0 1 3 1.5A4 4 0 0 1 15 4h6v16h-6a4 4 0 0 0-3 1.5A4 4 0 0 0 9 20H3Zm9 2v15',
    error:'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h3',
    star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z',
    code:'m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16',
    arrow:'M4 12h15m-5-5 5 5-5 5', back:'M20 12H5m5-5-5 5 5 5',
    check:'m5 12 4 4L19 6', grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    circle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M12 8v4l3 2',
    target:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z M12 11v2',
    download:'M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5',
    file:'M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6 M9 16h6',
    single:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    multiple:'M3 4h6v6H3z M3 14h6v6H3z M13 7h8 M13 17h8',
    judge:'m4 12 5 5L20 6', brain:'M9 4a3 3 0 0 0-5 3 4 4 0 0 0-1 7 4 4 0 0 0 6 5V4Zm6 0a3 3 0 0 1 5 3 4 4 0 0 1 1 7 4 4 0 0 1-6 5V4ZM9 9H6m9 5h3',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.book}"/></svg>`;
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const size = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1,Math.round(n / 1024)) + ' KB';
  const same = (a, b) => [...a].sort().join('') === [...b].sort().join('');
  const shuffle = items => { const a = [...items]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = n => n.toLocaleString('zh-CN');
  const answerText = q => q.answer.map(key => q.type === 'judge' ? q.options.find(o => o.key === key).text : key).join('、');
  const localDay = () => new Date().toLocaleDateString('sv-SE');

  function validSelections(id, selected) {
    const q = byId.get(id);
    return q && Array.isArray(selected) && selected.length <= q.options.length && new Set(selected).size === selected.length && selected.every(k => q.options.some(o => o.key === k)) && (q.type === 'multiple' || selected.length <= 1);
  }
  function validateState(raw) {
    if (!raw || raw.version !== 1 || typeof raw.records !== 'object' || !raw.records || !Array.isArray(raw.favorites) || !raw.practical || typeof raw.practical !== 'object') throw new Error('记录格式不正确');
    const s = fresh();
    for (const [id, r] of Object.entries(raw.records)) {
      if (!byId.has(id)) continue;
      if (!r || !validSelections(id, r.selected) || !r.selected.length || !Number.isInteger(r.attempts) || r.attempts < 1 || !Number.isInteger(r.correctAttempts) || r.correctAttempts < 0 || r.correctAttempts > r.attempts) throw new Error('答题记录不完整');
      s.records[id] = {selected:r.selected, correct:same(r.selected,byId.get(id).answer), attempts:r.attempts, correctAttempts:r.correctAttempts, lastAt:Number(r.lastAt)||0, day:String(r.day||'')};
    }
    s.favorites = [...new Set(raw.favorites.filter(id => byId.has(id)))];
    for (const t of data.practical) if (raw.practical[t.id]) { const v = raw.practical[t.id]; s.practical[t.id] = {done:v.done===true, note:String(v.note || '').slice(0,30000)};if(v.exercise&&practicalData?.tasks[t.id]&&practicalEngine)s.practical[t.id].exercise=practicalEngine.sanitize(v.exercise,practicalData.tasks[t.id].fields,practicalData.tasks[t.id].legacyFields); }
    const session = raw.session;
    if (session && ['practice','random','wrong','favorites','exam'].includes(session.mode) && Array.isArray(session.ids) && session.ids.length && session.ids.length <= 900 && new Set(session.ids).size === session.ids.length && session.ids.every(id => byId.has(id))) {
      const answers = {}, submitted = {};
      for (const id of session.ids) {
        if (validSelections(id, session.answers?.[id])) answers[id] = session.answers[id];
        if (session.submitted?.[id] === true && answers[id]?.length) submitted[id] = true;
      }
      const start = Number(session.start) || Date.now();
      s.session = {mode:session.mode, type:['single','multiple','judge','all'].includes(session.type)?session.type:'all', ids:session.ids,
        index:Math.max(0,Math.min(session.ids.length-1,Math.floor(Number(session.index)||0))),answers,submitted,start,
        deadline:Number(session.deadline)||start+30*60000,finished:session.finished===true, finishedAt:Number(session.finishedAt)||null};
    }
    const reading = raw.reading;
    if (reading && ['single','multiple','judge','all'].includes(reading.type) && ['sequential','random'].includes(reading.order) && Array.isArray(reading.ids)) {
      const expected = questions.filter(q => reading.type === 'all' || q.type === reading.type).map(q => q.id);
      if (reading.ids.length === expected.length && new Set(reading.ids).size === expected.length && expected.every(id => reading.ids.includes(id))) {
        s.reading = {type:reading.type, order:reading.order, ids:reading.ids,
          index:Math.max(0,Math.min(reading.ids.length-1,Math.floor(Number(reading.index)||0))),
          seen:reading.ids.filter(id => Array.isArray(reading.seen) && reading.seen.includes(id)), hidden:reading.hidden===true};
      }
    }
    return s;
  }
  try { const raw = localStorage.getItem(KEY); if (raw) store = validateState(JSON.parse(raw)); }
  catch (e) { storageMessage = '已有学习记录暂时无法读取，本次记录保存在页面中。请先导出备份，避免覆盖旧记录。'; storageAvailable = false; }
  function persist() {
    if (!storageAvailable) return false;
    try { localStorage.setItem(KEY,JSON.stringify(store)); return true; }
    catch (e) { storageAvailable = false; storageMessage = '浏览器无法保存学习进度，请在关闭页面前导出学习记录。'; toast(storageMessage); return false; }
  }
  function toast(message) { const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'),3500); }
  const wrongIds = () => Object.keys(store.records).filter(id => !store.records[id].correct);
  const stats = () => { const records=Object.values(store.records); return {done:records.length,correct:records.filter(r=>r.correct).length,attempts:records.reduce((a,r)=>a+r.attempts,0),right:records.reduce((a,r)=>a+r.correctAttempts,0),today:records.filter(r=>r.day===localDay()).length}; };
  const route = () => (location.hash.slice(1) || 'home').split('/');
  function go(hash) { if (location.hash === '#' + hash) render(); else location.hash = hash; }
  function nav(active) {
    const links = [['home','home','学习概览'],['practice','book','理论练习'],['wrong','error','我的错题'],['favorites','star','收藏题目'],['practical','code','操作技能']];
    document.querySelector('#navigation').innerHTML = links.map(([id,ic,title])=>`<a class="nav-item ${active===id?'active':''}" href="#${id}" ${active===id?'aria-current="page"':''}>${icon(ic)}<span>${title}</span>${id==='wrong'?`<span class="nav-count">${wrongIds().length}</span>`:''}</a>`).join('');
    document.querySelector('#page-label').textContent = links.find(x=>x[0]===active)?.[2] || '学习概览';
  }
  const heading = (eyebrow,title,subtitle,right='') => `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div>${right}</div>`;
  const empty = (title,text,action='开始练习',hash='practice') => `<div class="empty-state">${icon('book')}<h2>${title}</h2><p>${text}</p><a class="btn primary" href="#${hash}">${action}${icon('arrow')}</a></div>`;
  function home() {
    const st=stats(), rate=st.attempts?Math.round(st.right/st.attempts*100):0, percent=Math.round(st.done/questions.length*100), session=store.session;
    const date=new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'});
    const cards=[['single','01','每题一个正确答案，逐题打牢基础'],['multiple','02','多个选项需要选全，梳理知识细节'],['judge','03','辨析概念与表述，检验理解程度']];
    return heading('YOUR LEARNING SPACE','每一次练习，都更进一步。','从一道题开始，积累属于你的学习进度。',`<span class="date-chip">${date}</span>`)+
      `<section class="hero"><div class="hero-copy"><div class="eyebrow">人工智能训练师 · 三级</div><h2>${st.done?'保持节奏，继续你的学习。':'今天，开始你的第一轮练习。'}</h2><p>900 道理论题，40 个操作技能题目。<br>练习、回顾、再巩固，让每一个知识点更加清晰。</p><div class="hero-actions"><button class="btn lime" data-action="${session?'resume':'quick'}">${session?'继续上次练习':'开始顺序练习'}${icon('arrow')}</button><button class="btn ghost-light" data-action="exam">随机小测 ${icon('circle')}</button><a class="btn ghost-light" href="#memorize">背题模式 ${icon('book')}</a></div></div><div class="hero-art" aria-hidden="true"><span class="orbit"></span><span class="orbit two"></span><span class="orbit three"></span><span class="orbit-dot"></span><div class="art-core">${icon('brain')}</div><span class="art-caption">LEARN · PRACTICE · GROW</span></div></section>`+
      `<div class="stats">${[['book','理论题库',questions.length,'题','三种题型，各 300 道'],['check','已练习题目',st.done,'题',`今日练习 ${st.today} 道题`],['target','答题正确率',rate,'%',st.attempts?`累计提交 ${st.attempts} 次`:'完成答题后开始统计'],['error','待巩固错题',wrongIds().length,'题','复习答对后自动移出']].map(([ic,label,num,unit,note])=>`<div class="stat"><div class="stat-label">${icon(ic)}${label}</div><div class="stat-number">${fmt(num)}<small>${unit}</small></div><div class="stat-note">${note}</div></div>`).join('')}</div>`+
      `<div class="section-heading"><h2>理论专项练习<small>找到适合你的练习节奏</small></h2><a href="#library">浏览全部题目 →</a></div><div class="theory-cards">${cards.map(([type,num,desc])=>{const done=questions.filter(q=>q.type===type&&store.records[q.id]).length;return `<article class="theory-card"><div class="card-top"><span class="type-icon ${type}">${icon(type)}</span><span class="card-num">${num}</span></div><h3>${typeNames[type]}练习</h3><p>${desc}</p><div class="bar"><span style="width:${done/3}%"></span></div><div class="card-footer"><span>已练 ${done} / 300 题</span><a href="#start/${type}">开始练习 →</a></div></article>`;}).join('')}</div>`+
      `<div class="bottom-grid"><section class="panel"><div class="section-heading"><h2>把知识，带到实操中。</h2><span class="tag">40 个题目</span></div><div class="practical-banner"><div class="practical-illustration">${icon('code')}</div><div><h3>操作技能练习</h3><p>业务数据处理、模型开发、数据标注与培训指导。<br>结合原题、参考答案和素材，完成一次完整练习。</p></div></div><div class="mini-tags"><span class="tag">原题与评分标准</span><span class="tag">配套数据集</span><span class="tag">Notebook 模板</span></div><a class="text-button" href="#practical">进入操作技能 ${icon('arrow')}</a></section><section class="panel"><div class="section-heading"><h2>我的题库进度</h2><span class="muted">${st.done} / 900</span></div><div class="progress-content"><div class="donut" style="--progress:${percent}%"><div>${percent}%<small>已练习</small></div></div><div class="progress-meta"><div><span>最近一次答对</span><strong>${st.correct} 题</strong></div><div><span>待巩固</span><strong>${wrongIds().length} 题</strong></div><div><span>尚未练习</span><strong>${questions.length-st.done} 题</strong></div></div></div><div class="tip">循序渐进，比一次刷完更重要。</div></section></div>`+
      `<details class="details"><summary>题库整理说明与学习记录</summary><p>按表格实际题型导入，合并 550 条重复记录并跳过 350 个空行，得到 900 道题。保留原始标准答案和解析；缺少解析的题目会明确提示。原始资料未修改。</p><p>进度保存在当前浏览器中。更换浏览器、移动目录或清理浏览器数据前，建议导出备份。导入会替换当前学习记录。</p><div class="toolbar"><button class="btn small" data-action="export">导出学习记录</button><button class="btn small" data-action="import">导入学习记录</button></div></details>`;
  }

  function record(q, selected) {
    if (!selected.length) return;
    const old=store.records[q.id],correct=same(selected,q.answer);
    store.records[q.id]={selected:[...selected],correct,attempts:(old?.attempts||0)+1,correctAttempts:(old?.correctAttempts||0)+(correct?1:0),lastAt:Date.now(),day:localDay()};
  }
  function startSession(mode,type='all',ids=null) {
    if (mode === 'memorize') { startReading(type); return; }
    if (store.session?.mode==='exam'&&!store.session.finished&&!confirm('小测尚未交卷。开始新的练习会结束这次未交卷的小测，是否继续？')) return;
    let chosen=ids||questions.filter(q=>type==='all'||q.type===type).map(q=>q.id);
    if (mode==='wrong') chosen=wrongIds().filter(id=>type==='all'||byId.get(id).type===type);
    if (mode==='favorites') chosen=store.favorites.filter(id=>type==='all'||byId.get(id).type===type);
    if (mode==='exam') chosen=shuffle(Object.keys(typeNames).flatMap(t=>shuffle(questions.filter(q=>q.type===t).map(q=>q.id)).slice(0,10)));
    if (mode==='random') chosen=shuffle(chosen);
    if (!chosen.length) { toast('当前没有可练习的题目'); return; }
    store.session={mode,type,ids:chosen,index:0,answers:{},submitted:{},start:Date.now(),deadline:Date.now()+30*60000,finished:false,finishedAt:null};
    persist(); go('practice');
  }
  function setup() {
    return heading('THEORY PRACTICE','选择一组题，开始练习。','顺序熟悉知识，随机检验掌握程度。')+`<section class="panel"><h2>本次练习</h2><p style="margin:8px 0 22px;font-size:12px">共 900 道有效理论题，答题后可查看原始答案与解析。</p>${practiceToolbar()}<div class="mini-tags"><span class="tag">单选 300</span><span class="tag">多选 300</span><span class="tag">判断 300</span></div></section><section class="panel" style="margin-top:20px"><h3>来一次随机小测</h3><p style="margin:10px 0 18px;font-size:12px">每种题型随机抽取 10 道，共 30 道，限时 30 分钟。交卷后统一显示答案。多选题须全部选对，每题等权计分；这是自测规则。</p><button class="btn primary" data-action="exam">开始随机小测 ${icon('arrow')}</button></section>`;
  }
  function practiceToolbar() {
    const type=store.session?.type||'all';
    return `<form id="practice-form" class="toolbar"><label class="screen-reader" for="practice-type">练习题型</label><select id="practice-type" class="field"><option value="all">全部题型</option>${Object.entries(typeNames).map(([k,v])=>`<option value="${k}" ${type===k?'selected':''}>${v}</option>`).join('')}</select><label class="screen-reader" for="practice-order">学习模式</label><select id="practice-order" class="field"><option value="practice">顺序练习</option><option value="random" ${store.session?.mode==='random'?'selected':''}>随机练习</option><option value="memorize">背题模式</option></select><button class="btn primary" type="submit">开始新一轮 ${icon('arrow')}</button><a class="btn" href="#memorize">背题模式 ${icon('book')}</a><a class="btn" href="#library">搜索题目 ${icon('search')}</a></form>`;
  }
  function newReading(type='all',order='sequential') {
    const ids = questions.filter(q => type === 'all' || q.type === type).map(q => q.id);
    return {type,order,ids:order==='random'?shuffle(ids):ids,index:0,seen:[],hidden:false};
  }
  function startReading(type='all',order='sequential') {
    store.reading = newReading(type,order);
    persist();go('memorize');
  }
  function moveReading(index) {
    const r=store.reading;if(!r)return;
    r.index=Math.max(0,Math.min(r.ids.length-1,index));persist();render();
  }
  function memorize() {
    if(!store.reading){store.reading=newReading();persist();}
    const r=store.reading,q=byId.get(r.ids[r.index]),visible=!r.hidden,fav=store.favorites.includes(q.id);
    if(visible&&!r.seen.includes(q.id)){r.seen.push(q.id);persist();}
    const start=Math.floor(r.index/40)*40;
    return heading('READ & REMEMBER','背题模式','先看答案理解要点，再遮住答案回忆；阅读位置自动保存。')+
      `<form id="memorize-form" class="toolbar">
        <label class="screen-reader" for="memorize-type">背题题型</label>
        <select id="memorize-type" class="field"><option value="all">全部题型</option>${Object.entries(typeNames).map(([key,name])=>`<option value="${key}" ${r.type===key?'selected':''}>${name}</option>`).join('')}</select>
        <label class="screen-reader" for="memorize-order">背题顺序</label>
        <select id="memorize-order" class="field"><option value="sequential">顺序背题</option><option value="random" ${r.order==='random'?'selected':''}>随机背题</option></select>
        <button type="submit" class="btn primary">开始新一轮 ${icon('arrow')}</button>
        <a class="btn" href="#practice">返回理论练习 ${icon('book')}</a>
      </form>
      <div class="study-guide">${icon('book')}<span>阅读进度独立保存。浏览答案不计入答题次数、正确率或错题记录。</span></div>
      <div class="practice-layout">
        <section class="panel question-panel">
          <div class="question-top"><div class="question-badges"><span class="badge ${q.type}">${typeNames[q.type]}</span><span class="q-number">第 ${r.index+1} / ${r.ids.length} 题</span></div><button class="icon-button ${fav?'selected':''}" data-action="favorite" data-id="${q.id}" aria-pressed="${fav}">${icon('star')}${fav?'已收藏':'收藏'}</button></div>
          <h2 class="question-stem">${esc(q.stem)}</h2>
          <p class="question-hint">${visible?'绿色标记为正确选项，可结合下方解析记忆。':'答案已遮住，先在心中回忆，再点击“查看答案”。'}</p>
          <div class="options" role="group" aria-label="背题选项">${q.options.map(o=>`<div class="option ${visible&&q.answer.includes(o.key)?'correct':''}"><span class="option-letter">${o.key}</span><span>${esc(o.text)}</span>${visible&&q.answer.includes(o.key)?'<span class="option-end">正确选项</span>':''}</div>`).join('')}</div>
          ${visible?`<div class="answer-box study-answer" id="study-answer"><div class="answer-title"><strong>标准答案</strong><span>${answerText(q)}</span></div><p>${q.answer.map(key=>{const o=q.options.find(x=>x.key===key);return esc(o.key+'. '+o.text);}).join('<br>')}</p><h4>原题解析</h4><p>${esc(q.explanation||'原题库未提供解析，可结合标准答案复习。')}</p></div>`:`<div class="study-hidden" id="study-answer">答案与解析已遮住，回忆后再核对。</div>`}
          <div class="question-actions"><button class="btn" data-action="reading-prev" ${r.index===0?'disabled':''}>${icon('back')}上一题</button><div><button class="btn" data-action="reading-toggle" aria-controls="study-answer" aria-expanded="${visible}">${visible?'遮住答案':'查看答案'}</button><button class="btn primary" data-action="reading-next" ${r.index===r.ids.length-1?'disabled':''}>下一题 ${icon('arrow')}</button></div></div>
          <div class="source-note">题库编号 ${q.number.toString().padStart(3,'0')} · ${esc(q.source)} · 第 ${q.row} 行</div>
        </section>
        <aside class="panel question-map">
          <div class="map-title"><strong>本轮阅读进度</strong><span>${r.seen.length} / ${r.ids.length}</span></div>
          <div class="map-grid">${r.ids.slice(start,start+40).map((id,i)=>`<button class="map-cell ${r.seen.includes(id)?'answered':''} ${start+i===r.index?'current':''}" data-action="reading-jump" data-index="${start+i}" aria-label="阅读第 ${start+i+1} 题${r.seen.includes(id)?'，已看答案':''}" ${start+i===r.index?'aria-current="step"':''}>${start+i+1}</button>`).join('')}</div>
          <div class="map-legend"><span><i></i>已看答案</span><span>空白：未看答案</span></div>
          <form class="jump" id="reading-jump-form"><label class="screen-reader" for="reading-number">跳转背题题号</label><input class="field" id="reading-number" type="number" min="1" max="${r.ids.length}" placeholder="题号 1–${r.ids.length}" required><button class="btn small" style="width:auto;margin:0" type="submit">跳转</button></form>
          <p class="map-note">可随时收藏重点题目。遮住答案后，后续题目也会保持遮挡，直到再次点击“查看答案”。</p>
          <a class="btn small" href="#home">返回学习概览</a>
        </aside>
      </div>`;
  }
  function practice() {
    const s=store.session;
    if (!s) return setup();
    const q=byId.get(s.ids[s.index]),selected=s.answers[q.id]||[],exam=s.mode==='exam', revealed=exam?s.finished:!!s.submitted[q.id],correct=same(selected,q.answer),fav=store.favorites.includes(q.id);
    const labels={practice:'顺序练习',random:'随机练习',wrong:'错题巩固',favorites:'收藏练习',exam:'随机小测'};
    let result='';
    if (exam&&s.finished) {const right=s.ids.filter(id=>same(s.answers[id]||[],byId.get(id).answer)).length;const answered=s.ids.filter(id=>s.answers[id]?.length).length;result=`<div class="exam-result"><div class="exam-score">${Math.round(right/s.ids.length*100)}<small>分</small></div><div><h2>本次小测已完成</h2><p>答对 ${right} / ${s.ids.length} 题 · 未答 ${s.ids.length-answered} 题 · 用时 ${Math.ceil((s.finishedAt-s.start)/60000)} 分钟</p></div><button class="btn" data-action="exam">再测一次 ${icon('arrow')}</button></div>`;}
    const mapStart=Math.floor(s.index/40)*40,visible=s.ids.slice(mapStart,mapStart+40);
    const title=heading('THEORY PRACTICE',labels[s.mode],exam?'30 题 · 30 分钟 · 三种题型各 10 题 · 交卷后统一判分':'保持自己的节奏，提交答案后查看解析。',exam&&!s.finished?'<span class="timer" id="timer" aria-label="剩余时间"></span>':'');
    return title+(!exam?practiceToolbar():'')+result+`<div class="practice-layout"><section class="panel question-panel"><div class="question-top"><div class="question-badges"><span class="badge ${q.type}">${typeNames[q.type]}</span><span class="q-number">第 ${s.index+1} / ${s.ids.length} 题</span></div><button class="icon-button ${fav?'selected':''}" data-action="favorite" data-id="${q.id}" aria-pressed="${fav}">${icon('star')}${fav?'已收藏':'收藏'}</button></div><h2 class="question-stem">${esc(q.stem)}</h2><p class="question-hint">${q.type==='multiple'?'请选择所有正确选项；漏选或多选均判为错误。':q.type==='judge'?'请选择正确或错误。':'请选择一个正确答案。'}</p><div class="options" role="group" aria-label="答案选项">${q.options.map(o=>{const chosen=selected.includes(o.key),right=q.answer.includes(o.key);return `<button class="option ${chosen?'chosen':''} ${revealed&&right?'correct':''} ${revealed&&chosen&&!right?'wrong':''}" data-action="choose" data-key="${o.key}" aria-pressed="${chosen}" ${revealed?'disabled':''}><span class="option-letter">${o.key}</span><span>${esc(o.text)}</span>${revealed&&right?'<span class="option-end">正确选项</span>':''}${revealed&&chosen&&!right?'<span class="option-end">你的选择</span>':''}</button>`;}).join('')}</div>${revealed?`<div class="answer-box ${correct?'':'incorrect'}" role="status"><div class="answer-title"><strong>${correct?'✓ 回答正确':selected.length?'再巩固一下这道题':'本题未作答'}</strong><span>正确答案：${answerText(q)}</span></div><p>你的答案：${selected.length?selected.map(k=>q.type==='judge'?q.options.find(o=>o.key===k).text:k).join('、'):'未作答'}</p><h4>原题解析</h4><p>${esc(q.explanation||'原题库未提供解析，可结合标准答案复习。')}</p></div>`:''}<div class="question-actions"><button class="btn" data-action="prev" ${s.index===0?'disabled':''}>${icon('back')}上一题</button><div>${!revealed&&!exam?`<button class="btn primary" data-action="submit" ${selected.length?'':'disabled'}>提交答案</button>`:''}<button class="btn ${revealed||exam?'primary':''}" data-action="next" ${s.index===s.ids.length-1?'disabled':''}>下一题 ${icon('arrow')}</button>${exam&&!s.finished?'<button class="btn" data-action="finish">交卷</button>':''}</div></div><div class="source-note">题库编号 ${q.number.toString().padStart(3,'0')} · ${esc(q.source)} · 第 ${q.row} 行</div></section><aside class="panel question-map"><div class="map-title"><strong>本轮答题卡</strong><span>${Object.keys(exam?s.answers:s.submitted).filter(id=>exam?s.answers[id]?.length:s.submitted[id]).length} / ${s.ids.length}</span></div><div class="map-grid">${visible.map((id,i)=>{const done=exam?s.finished||s.answers[id]?.length:s.submitted[id],wrong=(exam?s.finished:s.submitted[id])&&!same(s.answers[id]||[],byId.get(id).answer);return `<button class="map-cell ${done?'answered':''} ${wrong?'incorrect':''} ${mapStart+i===s.index?'current':''}" data-action="jump" data-index="${mapStart+i}" aria-label="跳转第 ${mapStart+i+1} 题${wrong?'，回答错误':''}" ${mapStart+i===s.index?'aria-current="step"':''}>${mapStart+i+1}</button>`;}).join('')}</div><div class="map-legend"><span><i></i>${exam&&!s.finished?'已选择':'已答'}</span><span><i class="bad"></i>待巩固</span></div><form class="jump" id="jump-form"><label class="screen-reader" for="jump-number">跳转题号</label><input class="field" id="jump-number" type="number" min="1" max="${s.ids.length}" placeholder="题号 1–${s.ids.length}" required><button class="btn small" style="width:auto;margin:0" type="submit">跳转</button></form><p class="map-note">${exam?'小测以实际截止时间计时，离开页面不会暂停。未答题计入总题数。':'选择和提交记录会自动保存。答对错题后，会从错题本中自动移出。'}</p><a class="btn small" href="#home">返回学习概览</a></aside></div>`;
  }
  function submitAnswer() {
    const s=store.session;if(!s||s.mode==='exam') return;
    const q=byId.get(s.ids[s.index]), selected=s.answers[q.id]||[];
    if(!selected.length||s.submitted[q.id]) return;
    record(q,selected);s.submitted[q.id]=true;persist();render();
  }
  function finishExam(auto=false) {
    const s=store.session;if(!s||s.mode!=='exam'||s.finished)return;
    const unanswered=s.ids.filter(id=>!s.answers[id]?.length).length;
    if(!auto&&!confirm(`确认交卷？${unanswered?`还有 ${unanswered} 道题未作答，未答题按错误计分。`:'交卷后将显示本次成绩和解析。'}`))return;
    for(const id of s.ids) { const selected=s.answers[id]||[];if(selected.length)record(byId.get(id),selected); }
    s.finished=true;s.finishedAt=auto?Math.min(Date.now(),s.deadline):Date.now();persist();render();if(auto)toast('小测时间到，已自动交卷');
  }
  function tick() {
    const s=store.session;if(!s||s.mode!=='exam'||s.finished)return;
    const left=Math.max(0,Math.ceil((s.deadline-Date.now())/1000));
    if(!left){finishExam(true);return;}
    const el=document.querySelector('#timer');if(el)el.textContent=`${Math.floor(left/60).toString().padStart(2,'0')}:${(left%60).toString().padStart(2,'0')}`;
  }

  function filteredQuestions(view) {
    const needle=query.trim().toLowerCase();
    return questions.filter(q=>(view!=='wrong'||store.records[q.id]?.correct===false)&&(view!=='favorites'||store.favorites.includes(q.id))&&(listType==='all'||q.type===listType)&&(!needle||[q.stem,...q.options.map(o=>o.text),q.id].join(' ').toLowerCase().includes(needle)));
  }
  function questionList(view) {
    const titles={wrong:['REVIEW & IMPROVE','我的错题','把不熟悉的知识点，再认真过一遍。答对后自动移出。'],favorites:['YOUR COLLECTION','收藏题目','把值得回顾的题目，留在这里。'],library:['QUESTION LIBRARY','浏览题库','900 道有效题目，支持按题干和选项搜索。']};
    const [eyebrow,title,subtitle]=titles[view];
    return heading(eyebrow,title,subtitle)+`<div class="toolbar"><label class="screen-reader" for="question-search">搜索题干或选项</label><input class="field search" id="question-search" placeholder="搜索题干、选项或题库编号…" value="${esc(query)}"><label class="screen-reader" for="list-type">筛选题型</label><select id="list-type" class="field"><option value="all">全部题型</option>${Object.entries(typeNames).map(([k,v])=>`<option value="${k}" ${listType===k?'selected':''}>${v}</option>`).join('')}</select>${view!=='library'?`<button class="btn primary" data-action="list-practice" data-mode="${view}">开始${view==='wrong'?'错题':'收藏'}练习 ${icon('arrow')}</button>`:''}</div><div id="list-results">${listResults(view)}</div>`;
  }
  function listResults(view) {
    const found=filteredQuestions(view);listPage=Math.min(listPage,Math.max(1,Math.ceil(found.length/20)));
    if(!found.length)return empty(view==='wrong'&&!query&&listType==='all'?'暂时没有待巩固错题':view==='favorites'&&!query&&listType==='all'?'收藏你想再看一遍的题目':'没有找到符合条件的题目',view==='wrong'?'提交答案后，答错的题目会自动收集到这里。':view==='favorites'?'练习时点击右上角的收藏按钮，即可随时回顾。':'试试其他关键词或题型。');
    return `<p class="muted" style="margin-bottom:15px">共 ${found.length} 道题</p><div class="list">${found.slice((listPage-1)*20,listPage*20).map(q=>`<article class="question-row"><span class="badge ${q.type}">${q.number.toString().padStart(3,'0')}</span><div class="row-body"><div class="row-title">${esc(q.stem)}</div><div class="row-meta"><span class="badge ${q.type}">${typeNames[q.type]}</span><span>${store.records[q.id]?`累计练习 ${store.records[q.id].attempts} 次 · 最近${store.records[q.id].correct?'答对':'答错'}`:'尚未练习'}</span></div></div><button class="icon-button ${store.favorites.includes(q.id)?'selected':''}" data-action="favorite" data-id="${q.id}" aria-label="${store.favorites.includes(q.id)?'取消收藏':'收藏题目'}" aria-pressed="${store.favorites.includes(q.id)}">${icon('star')}</button><button class="btn small" data-action="open-question" data-id="${q.id}">练习 ${icon('arrow')}</button></article>`).join('')}</div><div class="pagination"><button class="btn small" data-action="list-prev" ${listPage===1?'disabled':''}>上一页</button><span>${listPage} / ${Math.ceil(found.length/20)}</span><button class="btn small" data-action="list-next" ${listPage*20>=found.length?'disabled':''}>下一页</button></div>`;
  }
  function practical() {
    const done=Object.values(store.practical).filter(t=>t.done).length;
    return heading('PRACTICAL WORKSPACE','让知识，在实践中落地。',`40 个操作技能题目 · 8 个模块 · 已自主完成 ${done} 个`)+`<div class="toolbar"><label class="screen-reader" for="task-search">搜索实操题目</label><input id="task-search" class="field search" placeholder="搜索题号或题目名称…" value="${esc(query)}"><label class="screen-reader" for="task-category">实操模块</label><select id="task-category" class="field"><option value="all">全部模块</option>${[...new Set(data.practical.map(t=>t.category))].map(c=>`<option ${taskCategory===c?'selected':''}>${c}</option>`).join('')}</select><a class="btn" href="${encodeURI(data.pdf)}" target="_blank" rel="noopener">完整复习资料 ${icon('file')}</a></div><div id="task-results">${taskResults()}</div>`;
  }
  function taskResults() {
    const tasks=data.practical.filter(t=>(taskCategory==='all'||t.category===taskCategory)&&(!query||`${t.id} ${t.title}`.toLowerCase().includes(query.toLowerCase())));
    if(!tasks.length)return empty('没有找到实操题目','试试输入题号或更短的关键词。','全部实操题目','practical');
    return `<div class="practical-grid">${tasks.map(t=>`<article class="task-card"><div class="task-head"><span class="task-code">${t.id}</span>${store.practical[t.id]?.done?'<span class="completed">✓ 已完成</span>':`<span class="tag">${t.category}</span>`}</div><h3>${esc(t.title)}</h3><div class="task-foot"><span>${t.minutes||'—'} 分钟 · ${practicalData?.tasks[t.id]?.fields.length||0} 项填写练习</span><a href="#task/${t.id}">进入练习 →</a></div></article>`).join('')}</div>`;
  }
  function taskDetail(id) {
    const t=data.practical.find(x=>x.id===id);if(!t)return empty('没有找到这个实操题目','请返回操作技能页面选择题目。','返回题目列表','practical');
    const progress=store.practical[id]||{done:false,note:''};
    return `<a class="back-link" href="#practical">${icon('back')}返回操作技能</a><div class="task-detail"><section class="panel"><div class="task-head"><span class="task-code">${t.id} · ${t.category}</span><span class="tag">建议练习 ${t.minutes||'—'} 分钟</span></div><h1>${esc(t.title)}</h1><div class="toolbar"><a class="btn small" href="${encodeURI(data.pdf)}#page=${t.page}" target="_blank" rel="noopener">题目原文 · PDF 第 ${t.page} 页 ${icon('file')}</a><a class="btn small" href="assets/markdown/${t.id}.md" download data-action="download-markdown" data-task="${t.id}">下载本题 Markdown ${icon('download')}</a><button class="btn small ${progress.done?'':'primary'}" data-action="task-done" data-id="${id}">${progress.done?'✓ 已完成 · 取消标记':'标记为已完成'}</button></div><details class="details task-requirements"><summary>查看完整任务要求</summary><div class="task-text">${esc(t.text)}</div><p class="source-note">表格、图片及完整排版请查看 PDF 原文。</p></details>${window.PracticalView?window.PracticalView.render(t,progress,data.pdf):'<p class="storage-warning">填写模块未加载，请刷新页面。</p>'}<details class="details"><summary>查看评分标准与参考答案</summary><p>完成练习后，对照原始评分表与参考答案自查。评分表从 PDF 第 ${t.answerPage} 页开始，本题参考答案截至第 ${practicalData?.tasks[id]?.referenceEndPage||t.endPage} 页。</p><a class="btn small" href="${encodeURI(data.pdf)}#page=${t.answerPage}" target="_blank" rel="noopener">打开评分与答案 ${icon('arrow')}</a></details>${t.notebooks.map(n=>`<details class="details"><summary>配套 Notebook 原代码 · ${esc(n.name)}</summary><p>素材中包含部分已填写内容，请以 PDF 参考答案为准。完整程序需下载后在本机 Jupyter 中运行。</p><pre class="code"><code>${esc(n.code)}</code></pre></details>`).join('')}</section><aside class="task-side"><section class="panel"><h3>配套素材</h3><p style="font-size:11px">题目对应的数据、模板与模型文件。</p><ul class="file-list">${t.files.map(f=>`<li>${esc(f.name)}<small>${size(f.size)}</small></li>`).join('')}</ul><a class="btn primary" href="${encodeURI(t.archive)}" download>${icon('download')}下载本题素材 · ${size(t.archiveSize)}</a><p class="source-note">解压素材后按原题要求操作。页面可直接填写并检查答案；完整 Python 程序仍在本机运行。</p></section><section class="panel"><h3>我的练习笔记</h3><label class="screen-reader" for="task-note">本题练习笔记</label><textarea id="task-note" class="task-note" maxlength="30000" data-id="${id}" placeholder="记下思路、遇到的问题和复习要点…">${esc(progress.note)}</textarea><div class="note-status" id="note-status">随输入自动保存到当前浏览器</div></section></aside></div>`;
  }
  function exerciseState(taskId){
    const task=practicalData?.tasks[taskId];if(!task||!practicalEngine)return null;
    const progress=store.practical[taskId]||(store.practical[taskId]={done:false,note:''});
    if(!progress.exercise)progress.exercise=practicalEngine.sanitize(null,task.fields,task.legacyFields);
    return progress.exercise;
  }
  function focusFill(fieldId){
    const el=document.getElementById('fill-'+fieldId);if(!el)return;
    (el.querySelector('[data-fill]')||el).focus({preventScroll:true});el.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function render() {
    const [view,id]=route();
    if(view==='start'&&typeNames[id]){startSession('practice',id);return;}
    nav(view==='task'?'practical':['library','memorize'].includes(view)?'practice':view);
    if(view==='memorize')document.querySelector('#page-label').textContent='背题模式';
    const content=view==='home'?home():view==='practice'?practice():view==='memorize'?memorize():['wrong','favorites','library'].includes(view)?questionList(view):view==='practical'?practical():view==='task'?taskDetail(id):home();
    document.querySelector('#main').innerHTML=(storageMessage?`<div class="storage-warning" role="alert">${esc(storageMessage)}</div>`:'')+content;
    window.PracticalView?.hydrate();
    tick();
  }
  function move(index) { const s=store.session;if(!s)return;s.index=Math.max(0,Math.min(s.ids.length-1,index));persist();render(); }
  function refreshList() {const target=document.querySelector('#list-results');if(target)target.innerHTML=listResults(route()[0]);}
  function exportProgress() {
    const blob=new Blob([JSON.stringify({...store,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`知练学习记录-${localDay()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('学习记录已导出');
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
    const action=el.dataset.action,s=store.session;
    if(action.startsWith('fill-'))e.preventDefault();
    if(action==='quick')startSession('practice','single');
    else if(action==='resume')go('practice');
    else if(action==='exam')startSession('exam');
    else if(action==='choose') {if(!s||s.finished||s.submitted[s.ids[s.index]])return;const id=s.ids[s.index],q=byId.get(id),key=el.dataset.key,selected=s.answers[id]||[];s.answers[id]=q.type==='multiple'?(selected.includes(key)?selected.filter(k=>k!==key):[...selected,key]):[key];persist();render();document.querySelector(`[data-action="choose"][data-key="${key}"]`)?.focus({preventScroll:true});}
    else if(action==='submit')submitAnswer();
    else if(action==='prev')move(s.index-1);
    else if(action==='next')move(s.index+1);
    else if(action==='jump')move(Number(el.dataset.index));
    else if(action==='finish')finishExam();
    else if(action==='reading-prev')moveReading(store.reading.index-1);
    else if(action==='reading-next')moveReading(store.reading.index+1);
    else if(action==='reading-jump')moveReading(Number(el.dataset.index));
    else if(action==='reading-toggle'){store.reading.hidden=!store.reading.hidden;persist();render();document.querySelector('[data-action="reading-toggle"]')?.focus({preventScroll:true});}
    else if(action==='favorite'){const id=el.dataset.id;if(!byId.has(id))return;store.favorites=store.favorites.includes(id)?store.favorites.filter(x=>x!==id):[...store.favorites,id];persist();if(document.querySelector('#list-results'))refreshList();else render();}
    else if(action==='list-practice')startSession(el.dataset.mode,listType);
    else if(action==='open-question'){const found=filteredQuestions(route()[0]).map(q=>q.id);const old=store.session;startSession('practice','all',found);if(store.session!==old){store.session.index=Math.max(0,found.indexOf(el.dataset.id));persist();render();}}
    else if(action==='list-prev'||action==='list-next'){listPage+=action==='list-prev'?-1:1;refreshList();window.scrollTo({top:0,behavior:'smooth'});}
    else if(action==='task-done'){const id=el.dataset.id;const task=store.practical[id]||{done:false,note:''};task.done=!task.done;store.practical[id]=task;persist();render();}
    else if(action==='export')exportProgress();
    else if(action==='import')document.querySelector('#import-file').click();
    else if(action==='download-markdown'){
      e.preventDefault();const task=practicalData?.tasks[el.dataset.task];if(!task?.markdownText)return;
      const url=URL.createObjectURL(new Blob([task.markdownText],{type:'text/markdown;charset=utf-8'})),a=document.createElement('a');
      a.href=url;a.download=task.id+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    else if(action==='fill-jump')focusFill(el.dataset.field);
    else if(action==='fill-top')document.querySelector('#exercise-fields')?.scrollIntoView({behavior:'smooth',block:'start'});
    else if(action==='fill-reading-toggle'){
      const exercise=exerciseState(el.dataset.task);if(!exercise)return;
      exercise.showAnswers=!exercise.showAnswers;
      if(!exercise.showAnswers)exercise.feedbackHidden=true;
      persist();render();document.querySelector('#practical-reading-toggle')?.focus({preventScroll:true});
      document.querySelector('#practical-mode-bar')?.scrollIntoView({behavior:'smooth',block:'start'});
    }
    else if(action==='fill-clear'){
      const id=el.dataset.task;if(!practicalData?.tasks[id])return;
      if(confirm('清空本题的填写内容和检查结果？本题笔记及其他学习记录会保留。')){store.practical[id]={...(store.practical[id]||{done:false,note:''}),exercise:{...practicalEngine.sanitize(null,practicalData.tasks[id].fields),...(store.practical[id]?.exercise?.legacy?{legacy:store.practical[id].exercise.legacy}:{})}};persist();render();document.querySelector('#exercise-summary')?.scrollIntoView({block:'start'});}
    }
    else if(action==='fill-next-error'){
      const id=route()[1],bank=practicalData?.tasks[id],exercise=exerciseState(id);if(!bank||!exercise)return;
      const candidates=bank.fields.filter(f=>['mismatch','empty','changed'].includes(window.PracticalView.status(f,exercise).status)||!(exercise.values[f.id]||'').trim());
      const next=candidates.find(f=>(document.getElementById('fill-'+f.id)?.getBoundingClientRect().top||0)>120)||candidates[0];
      if(next)focusFill(next.id);else toast('自动核对项已匹配；开放题请对照参考内容自查。');
    }
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='practice-form'){e.preventDefault();startSession(document.querySelector('#practice-order').value,document.querySelector('#practice-type').value);}
    if(e.target.id==='jump-form'){e.preventDefault();move(Number(document.querySelector('#jump-number').value)-1);}
    if(e.target.id==='memorize-form'){e.preventDefault();startReading(document.querySelector('#memorize-type').value,document.querySelector('#memorize-order').value);}
    if(e.target.id==='reading-jump-form'){e.preventDefault();moveReading(Number(document.querySelector('#reading-number').value)-1);}
    if(e.target.id==='practical-form'){
      e.preventDefault();const id=e.target.dataset.task,exercise=exerciseState(id);if(!exercise||exercise.showAnswers)return;
      exercise.feedbackHidden=false;
      exercise.submission={values:{...exercise.values},at:Date.now()};persist();render();
      const summary=document.querySelector('#exercise-summary');summary?.focus({preventScroll:true});summary?.scrollIntoView({behavior:'smooth',block:'start'});
    }
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='question-search'){query=e.target.value;listPage=1;refreshList();}
    if(e.target.id==='task-search'){query=e.target.value;document.querySelector('#task-results').innerHTML=taskResults();}
    if(e.target.id==='task-note'){const id=e.target.dataset.id;store.practical[id]={...(store.practical[id]||{done:false}),note:e.target.value};document.querySelector('#note-status').textContent=persist()?'已自动保存':'暂存于页面，请导出备份后再关闭';}
    if(e.target.dataset.fill){
      const id=e.target.dataset.task,exercise=exerciseState(id),bank=practicalData?.tasks[id],field=bank?.fields.find(f=>f.id===e.target.dataset.fill);if(!exercise||!field)return;
      exercise.values[field.id]=e.target.value;
      document.querySelector('#exercise-save-status').textContent=persist()?'填写内容已保存':'暂存于页面，请导出备份后再关闭';
      window.PracticalView.refreshField(field,exercise,data.pdf);
      document.querySelector('#exercise-summary').outerHTML=window.PracticalView.summary(bank.fields,exercise);
    }
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='list-type'){listType=e.target.value;listPage=1;refreshList();}
    if(e.target.id==='task-category'){taskCategory=e.target.value;document.querySelector('#task-results').innerHTML=taskResults();}
  });
  document.querySelector('#export-progress').addEventListener('click',exportProgress);
  document.querySelector('#import-progress').addEventListener('click',()=>document.querySelector('#import-file').click());
  document.querySelector('#import-file').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    try {if(file.size>5*1024*1024)throw new Error('文件过大');const next=validateState(JSON.parse(await file.text()));if(confirm('导入会替换当前浏览器中的全部学习记录，是否继续？')){store=next;storageAvailable=true;storageMessage='';persist();render();toast('学习记录已导入');}}
    catch(err){toast('无法导入：'+err.message+'。当前记录未被修改。');}
    finally{e.target.value='';}
  });
  window.addEventListener('hashchange',()=>{query='';listPage=1;render();window.scrollTo(0,0);});
  window.addEventListener('storage',e=>{if(e.key!==KEY)return;try{store=e.newValue?validateState(JSON.parse(e.newValue)):fresh();render();}catch(err){toast('其他窗口的学习记录无法读取，请导出当前备份。');}});
  window.addEventListener('beforeunload',()=>persist());
  render();setInterval(tick,1000);
})();
