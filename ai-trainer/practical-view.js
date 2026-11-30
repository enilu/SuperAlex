(function(){
  'use strict';
  const E=window.PracticalEngine;
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={code:'代码填空',number:'数值填空',text:'名称填空',set:'多项填空',open:'开放题'};
  const statuses={correct:'与参考一致',mismatch:'待修改／核对',empty:'未填写',review:'需自查',pending:'未提交',changed:'已修改'};
  const pageLabel=f=>f.endPage&&f.endPage!==f.page?`${f.page}–${f.endPage}`:f.page;
  const referenceNote=f=>f.referenceNote?`<p class="reference-note">${esc(f.referenceNote)}</p>`:'';
  function feedback(field,result,pdf){
    if(!result||result.status==='changed'||result.status==='pending')return result?.status==='changed'?'<p class="fill-pending">已修改，请重新提交检查。</p>':'';
    return `<div class="fill-feedback ${result.status}"><p>${esc(result.message)}</p>${result.matched?.length?`<p class="fill-keywords">已提及：${result.matched.map(esc).join('、')}</p>`:''}${result.missing?.length?`<p class="fill-keywords">${field.kind==='open'?'可再检查是否需要补充':'缺少'}：${result.missing.map(esc).join('、')}</p>`:''}${result.extra?.length?`<p class="fill-keywords">多余或不匹配：${result.extra.map(esc).join('、')}</p>`:''}<details class="fill-reference" ${result.status==='mismatch'?'open':''}><summary>${field.kind==='open'?'参考要点':'参考答案'} · PDF 第 ${pageLabel(field)} 页</summary>${referenceNote(field)}<pre>${esc(field.answer)}</pre><a href="${encodeURI(pdf)}#page=${field.page}" target="_blank" rel="noopener">查看原文依据 ↗</a></details></div>`;
  }
  function status(field,exercise){
    if(!exercise.submission||exercise.feedbackHidden)return {status:'pending'};
    if((exercise.values[field.id]||'')!==(exercise.submission.values[field.id]||''))return {status:'changed'};
    return E.grade(field,exercise.values[field.id]);
  }
  function summary(fields,exercise){
    if(exercise.showAnswers)return `<div class="exercise-summary reading-summary" id="exercise-summary" tabindex="-1" role="status"><strong>背题中 · 参考答案已显示</strong><span>阅读后可隐藏答案，回到原题空位练习。自己的填写和提交记录会保留，查看答案不计入检查结果。</span></div>`;
    if(!exercise.submission||exercise.feedbackHidden)return `<div class="exercise-summary" id="exercise-summary" tabindex="-1" role="status"><strong>填写后提交，逐项查看反馈</strong><span>${fields.filter(f=>f.kind!=='open').length} 项可自动核对 · ${fields.filter(f=>f.kind==='open').length} 项需对照参考自查${exercise.feedbackHidden?' · 答案与上次反馈已隐藏，自己的填写已恢复':''}</span></div>`;
    const changed=fields.some(f=>(exercise.values[f.id]||'')!==(exercise.submission.values[f.id]||''));
    const report=E.report(fields,exercise.submission.values);
    return `<div class="exercise-summary ${changed?'stale':''}" id="exercise-summary" tabindex="-1" role="status"><strong>${changed?'填写已修改，请重新提交检查':report.objective?`自动核对：${report.correct} / ${report.objective} 项与参考一致`:'开放题已提交，请逐项对照参考自查'}</strong><span>${report.mismatch} 项待修改／核对 · ${report.empty} 项未填写${report.open?` · ${report.open} 项开放题需自查`:''}${changed?'（以上为上次提交结果）':''}</span><div class="exercise-summary-actions"><button class="btn small" type="button" data-action="fill-next-error">定位待修改项</button><a class="btn small" href="#exercise-fields" data-action="fill-top">返回填写区域</a></div></div>`;
  }
  function codeDocument(task,bank,exercise,pdf){
    const lookup=new Map(bank.fields.map((f,i)=>[f.id,{field:f,index:i+1}]));
    const rows=bank.codeDocument.template.trimEnd().split('\n').map((line,lineNumber)=>{
      const entries=[];
      const content=line.split(/(\{\{code-[a-f0-9]+\}\})/).map(part=>{
        const match=/^\{\{(code-[a-f0-9]+)\}\}$/.exec(part);
        if(!match)return `<span class="code-text ${line.trimStart().startsWith('#')?'code-comment':''}">${esc(part)}</span>`;
        const entry=lookup.get(match[1]),f=entry.field;
        if(exercise.showAnswers)return `<mark class="code-reading-answer" id="fill-${f.id}" data-reading-answer="${f.id}" tabindex="-1" title="原题空 ${entry.index} · 参考答案">${esc(f.answer)}</mark>`;
        const value=exercise.values[f.id]||'',checked=status(f,exercise);entries.push(entry);
        return `<span class="code-slot fill-item ${checked.status}" id="fill-${f.id}" data-field="${f.id}" tabindex="-1"><label class="inline-blank-label" for="value-${f.id}" title="${esc(f.prompt)}">${entry.index}</label><textarea id="value-${f.id}" data-fill="${f.id}" data-task="${task.id}" class="fill-input inline-code-input" rows="1" maxlength="2000" spellcheck="false" aria-label="空 ${entry.index}：${esc(f.prompt)}" aria-describedby="feedback-${f.id}" placeholder="填写">${esc(value)}</textarea><span class="fill-status" data-status="${checked.status}" title="${statuses[checked.status]}">${checked.status==='correct'?'✓':['empty','mismatch'].includes(checked.status)?'!':checked.status==='changed'?'↻':''}</span></span>`;
      }).join('');
      return `<div class="code-line"><span class="code-line-number" aria-hidden="true">${lineNumber+1}</span><div class="code-source">${content||' '}</div>${entries.length?`<div class="code-row-feedback">${entries.map(({field:f,index})=>`<div class="field-feedback" id="feedback-${f.id}" data-blank-number="${index}">${inlineFeedback(f,index,status(f,exercise),pdf)}</div>`).join('')}</div>`:''}</div>`;
    }).join('');
    return `<div class="code-document${exercise.showAnswers?' reading-code-document':''}"><div class="code-document-bar"><strong>Python <span>· ${exercise.showAnswers?'完整参考答案':'原题空位'}</span></strong><a href="${encodeURI(pdf)}#page=${bank.codeDocument.startPage}" target="_blank" rel="noopener">PDF 第 ${bank.codeDocument.startPage}–${bank.codeDocument.endPage} 页 ↗</a></div><p class="code-document-tip">${exercise.showAnswers?'原题空位的参考答案已用绿色标亮，可连同完整代码一起阅读。点击“隐藏答案，自己练习”恢复原题空位。':'仅填写 PDF 灰底标记的部分，括号、参数和周围代码按原题显示。同一行各空独立检查，Tab 可切换空位。'}</p><div class="code-lines" role="group" aria-label="${exercise.showAnswers?'完整代码参考答案':'完整代码填写区域'}">${rows}</div></div>`;
  }
  function readingCard(field,index,pdf){
    return `<article class="practical-reading-item" id="fill-${field.id}" tabindex="-1"><div class="fill-heading"><span class="fill-index">${esc(field.questionNumber||String(index+1).padStart(2,'0'))}</span><span class="badge">${labels[field.kind]}</span><span class="tag">${field.kind==='open'?'参考要点':'参考答案'}</span></div><h3 class="original-prompt">${esc(field.prompt)}</h3>${field.context?`<p class="reading-context">${esc(field.context)}</p>`:''}${referenceNote(field)}<pre data-reading-answer="${field.id}">${esc(field.answer)}</pre><a href="${encodeURI(pdf)}#page=${field.page}" target="_blank" rel="noopener">查看原文 · PDF 第 ${pageLabel(field)} 页 ↗</a></article>`;
  }
  function practiceCard(f,i,task,exercise,pdf){
    const checked=status(f,exercise);
    return `<article class="fill-item ${checked.status}" id="fill-${f.id}" data-field="${f.id}" tabindex="-1"><div class="fill-heading"><span class="fill-index">${esc(f.questionNumber||String(i+1).padStart(2,'0'))}</span><span class="badge">${labels[f.kind]}</span><span class="fill-status" data-status="${checked.status}">${statuses[checked.status]}</span></div><label class="fill-label original-prompt" for="value-${f.id}">${esc(f.prompt)}</label>${f.context?`<details class="fill-context"><summary>查看本节内容与要求</summary><p>${esc(f.context)}</p></details>`:''}${f.kind==='code'?`<pre class="fill-template"><code>${esc(f.before)}<mark>【空 ${i+1}】</mark>${esc(f.after||'')}</code></pre>`:''}<p class="fill-hint" id="hint-${f.id}">${esc(f.hint||'')}</p><textarea id="value-${f.id}" data-fill="${f.id}" data-task="${task.id}" class="fill-input ${f.kind==='code'?'code-input':''}" rows="${f.questionNumber?10:f.kind==='open'?5:f.kind==='code'?2:1}" maxlength="${E.maxLength(f)}" spellcheck="false" aria-describedby="hint-${f.id} feedback-${f.id}" placeholder="${f.questionNumber?'按本小问填写完整答案…':f.kind==='open'?'填写你的方案或学习目标…':f.kind==='code'?'在此填写空缺的 Python 表达式…':'在此填写答案…'}">${esc(exercise.values[f.id]||'')}</textarea><div class="field-feedback" id="feedback-${f.id}">${feedback(f,checked,pdf)}</div></article>`;
  }
  function proseFields(task,bank,exercise,pdf,fields=bank.fields){
    return fields.map(f=>{
      const i=bank.fields.indexOf(f);
      const group=(bank.questionGroups||[]).find(g=>g.fields[0]===f.id&&g.number!==f.questionNumber);
      const heading=group?`<header class="original-question-group"><span class="badge">原题 ${esc(group.number)}</span><h3 class="original-prompt">${esc(group.prompt)}</h3>${group.note?`<p>${esc(group.note)}</p>`:''}</header>`:'';
      return heading+(exercise.showAnswers?readingCard(f,i,pdf):practiceCard(f,i,task,exercise,pdf));
    }).join('');
  }
  function textDocument(task,bank,exercise,pdf){
    const lookup=new Map(bank.fields.map((f,i)=>[f.id,{field:f,index:i+1}]));
    const blocks=bank.textDocument.blocks.map(block=>{
      if(!block.fieldId)return block.kind==='heading'?`<h3 class="document-heading">${esc(block.text)}</h3>`:`<p class="document-given">${esc(block.text)}</p>`;
      const {field:f,index}=lookup.get(block.fieldId),[before,after]=block.text.split('{{'+f.id+'}}'),checked=status(f,exercise);
      if(exercise.showAnswers)return `<article class="practical-reading-item document-fill" id="fill-${f.id}" tabindex="-1"><div class="fill-heading"><span class="fill-index">原题空 ${index}</span><span class="tag">参考答案</span></div><div class="document-sentence">${esc(before)}<mark data-reading-answer="${f.id}">${esc(f.answer)}</mark>${esc(after)}</div><a href="${encodeURI(pdf)}#page=${f.page}" target="_blank" rel="noopener">PDF 第 ${pageLabel(f)} 页 ↗</a></article>`;
      return `<article class="fill-item document-fill ${checked.status}" id="fill-${f.id}" data-field="${f.id}" tabindex="-1"><div class="fill-heading"><span class="fill-index">原题空 ${index}</span><span class="fill-status" data-status="${checked.status}">${statuses[checked.status]}</span></div><label class="screen-reader" for="value-${f.id}">${esc(f.prompt)}</label><div class="document-sentence">${esc(before)}<textarea class="fill-input document-input" id="value-${f.id}" data-fill="${f.id}" data-task="${task.id}" rows="3" maxlength="${E.maxLength(f)}" aria-describedby="hint-${f.id} feedback-${f.id}" placeholder="只填写这一处空缺…">${esc(exercise.values[f.id]||'')}</textarea>${esc(after)}</div><p class="fill-hint" id="hint-${f.id}">${esc(f.hint)}</p><div class="field-feedback" id="feedback-${f.id}">${feedback(f,checked,pdf)}</div></article>`;
    }).join('');
    return `<div class="text-document"><div class="code-document-bar"><strong>原题答题模板 · ${bank.fields.length} 处空位</strong><span>${esc(bank.textDocument.source)}</span></div><p class="code-document-tip">已给出的正文直接显示，只在原模板下划线位置填写。背题模式会将参考答案填回原位置。</p><div class="document-body">${blocks}</div></div>`;
  }
  function exerciseContent(task,bank,exercise,pdf){
    if(bank.textDocument)return textDocument(task,bank,exercise,pdf);
    if(!bank.codeDocument)return proseFields(task,bank,exercise,pdf);
    const written=bank.fields.filter(f=>f.kind!=='code');
    return codeDocument(task,bank,exercise,pdf)+(written.length?`<h3 class="written-title">${esc(bank.writtenTitle||'原题文字任务')}</h3>${proseFields(task,bank,exercise,pdf,written)}`:'');
  }
  function sourceContext(bank,pdf){
    const source=bank.sourceContext;
    return source?`<details class="details original-source" open><summary>${esc(source.label)} · PDF 第 ${pageLabel(source)} 页</summary><p>${esc(source.text)}</p><a href="${encodeURI(pdf)}#page=${source.page}" target="_blank" rel="noopener">查看原题 ↗</a></details>`:'';
  }
  function inlineFeedback(field,index,result,pdf){
    const body=feedback(field,result,pdf);return body?`<div class="inline-result"><strong>空 ${index}</strong>${body}</div>`:'';
  }
  function legacyView(bank,exercise){
    if(!exercise.legacy)return '';
    const old=exercise.legacy,fields=(bank.legacyFields||[]).filter(f=>old.values[f.id]||old.submission?.values[f.id]);
    if(!fields.length)return '';
    return `<details class="details legacy-exercise"><summary>${esc(bank.legacyLabel||'查看旧版整段填写')}（${fields.length} 项，已保留）</summary><p>${esc(bank.legacyNote||'本题已按 PDF 原空位拆分。旧版答案保留在这里供参考，请按新的局部空位重新填写；旧版检查结果不计入本次检查。')}</p>${fields.map(f=>`<div class="legacy-answer"><strong>${esc(f.prompt)}</strong><code>${esc(f.before||'')}</code><pre>${esc(old.values[f.id]||'（当时未填写）')}</pre>${old.submission?.values[f.id]!==undefined?`<details><summary>上次提交内容</summary><pre>${esc(old.submission.values[f.id])}</pre></details>`:''}</div>`).join('')}</details>`;
  }
  function resizeCodeInput(input){
    if(!input?.classList.contains('inline-code-input'))return;
    const longest=Math.max(0,...input.value.split('\n').map(line=>[...line].reduce((n,c)=>n+(c.charCodeAt(0)>255?2:1),0)));
    input.style.width=Math.max(10,Math.min(85,longest+5))+'ch';
    input.style.height='auto';input.style.height=input.scrollHeight+2+'px';
  }
  function hydrate(){document.querySelectorAll('.inline-code-input').forEach(resizeCodeInput);}
  function render(task,progress,pdf){
    const bank=window.PRACTICAL_DATA?.tasks[task.id];
    if(!bank||!E)return '<div class="storage-warning">填空题库未加载，请确认 practical-data.js、practical-engine.js 和 practical-view.js 与入口网页在同一目录。</div>';
    const fields=bank.fields,exercise=E.sanitize(progress.exercise,fields,bank.legacyFields),objective=fields.filter(f=>f.kind!=='open').length;
    return `<section class="exercise-section"><div class="exercise-title"><div><div class="eyebrow">WRITE · CHECK · REVIEW</div><h2>${bank.textDocument?'原题模板填空':bank.codeDocument?'完整代码与原题任务':bank.originalQuestions||bank.questionGroups?'按原题作答':'在线填写练习'}</h2><p>${bank.codeDocument?`${fields.filter(f=>f.kind==='code').length} 个代码空${fields.some(f=>f.kind!=='code')?` · ${fields.filter(f=>f.kind!=='code').length} 项文字任务`:''} · 保留原题上下文。`:bank.textDocument?`${fields.length} 处原题空位 · 保留模板已给出的正文。`:bank.originalQuestions?'2 个原题小问 · 每问对应完整题干、填写区和参考答案。':bank.questionGroups?'2 个原题小问 · 分析报告核对固定结果与说明项，优化方案按整问作答。':`${fields.length} 项练习 · 提交后逐项反馈，修改后可再次检查。`}</p></div><span class="tag">自动保存</span></div>
      <div class="practical-mode-bar" id="practical-mode-bar"><div><strong>${exercise.showAnswers?'背题模式':'练习模式'}</strong><p>${exercise.showAnswers?'先通读参考答案，再遮住答案回忆。':'可一键查看参考答案，隐藏后继续自己的填写。'}</p></div><button type="button" class="btn ${exercise.showAnswers?'primary':''}" id="practical-reading-toggle" data-action="fill-reading-toggle" data-task="${task.id}" aria-pressed="${exercise.showAnswers}" aria-controls="exercise-fields">${exercise.showAnswers?'隐藏答案，自己练习':bank.codeDocument?'背题模式 · 显示完整答案':'背题模式 · 显示参考答案'}</button></div>
      <details class="details exercise-rules"><summary>填写与判分说明</summary><p>${objective?'代码和固定结果按原 PDF 参考答案核对；代码支持表达式外的空白、单／双引号及已收录的等价写法。未匹配的其他等价写法可结合参考原文自查。数值按题目给定误差核对。':''}${fields.some(f=>f.kind==='open')?'开放方案按段落填写，提交后展示参考内容与关键词提示，需自行核对表达和合理性，关键词出现不等于答案正确。':''}</p><p>代码题在完整参考代码中保留空位，其他题目按内容分项填写，用于复习。页面不运行 Python，不替代原题中的程序运行、截图和报告要求。填写与检查结果保存在当前浏览器，也会包含在学习记录备份中。</p></details>
      ${summary(fields,exercise)}
      ${legacyView(bank,exercise)}
      ${sourceContext(bank,pdf)}
      ${bank.sourceNote?`<aside class="source-difference"><strong>原资料说明</strong><p>${esc(bank.sourceNote)}</p></aside>`:''}
      ${bank.context&&!bank.codeDocument?`<details class="details fill-code-context"><summary>查看原代码中的导入、变量和参数定义</summary><pre class="code">${esc(bank.context)}</pre></details>`:''}
      <form id="practical-form" data-task="${task.id}">
        <div class="exercise-navigation" aria-label="填空导航">${fields.map((f,i)=>`<a href="#fill-${f.id}" data-action="fill-jump" data-field="${f.id}" class="fill-nav ${exercise.showAnswers?'reading':status(f,exercise).status}" aria-label="第 ${i+1} 项：${exercise.showAnswers?'参考答案':statuses[status(f,exercise).status]}">${i+1}</a>`).join('')}</div>
        <div id="exercise-fields">${exerciseContent(task,bank,exercise,pdf)}</div>
        ${bank.extraReference?`<details class="details extra-reference"><summary>${esc(bank.extraReference.label)}</summary><p>该材料为章节末尾的通用编注，供延伸复习。</p><a href="${encodeURI(pdf)}#page=${bank.extraReference.startPage}" target="_blank" rel="noopener">查看 PDF 第 ${bank.extraReference.startPage}–${bank.extraReference.endPage} 页 ↗</a></details>`:''}
        <div class="exercise-submit"><span id="exercise-save-status" role="status">${exercise.showAnswers?'背题模式 · 自己的填写已保留':'填写内容自动保存'}</span><div>${exercise.showAnswers?`<button type="button" class="btn primary" data-action="fill-reading-toggle" data-task="${task.id}">隐藏答案，自己练习</button>`:`<button type="button" class="btn" data-action="fill-clear" data-task="${task.id}">清空本题填写</button><button type="submit" class="btn primary">提交检查</button>`}</div></div>
      </form></section>`;
  }
  function refreshField(field,exercise,pdf){
    const el=document.querySelector('#fill-'+field.id);if(!el)return;
    const result=status(field,exercise),inline=el.classList.contains('code-slot'),documentFill=el.classList.contains('document-fill');el.className=(inline?'code-slot ':documentFill?'document-fill ':'')+'fill-item '+result.status;
    const badge=el.querySelector('.fill-status');badge.dataset.status=result.status;badge.title=statuses[result.status];badge.textContent=inline?(result.status==='correct'?'✓':['empty','mismatch'].includes(result.status)?'!':result.status==='changed'?'↻':''):statuses[result.status];
    const output=document.querySelector('#feedback-'+field.id);output.innerHTML=inline?inlineFeedback(field,output.dataset.blankNumber,result,pdf):feedback(field,result,pdf);
    const nav=document.querySelector(`.fill-nav[data-field="${field.id}"]`);if(nav){nav.className='fill-nav '+result.status;nav.setAttribute('aria-label',`第 ${nav.textContent} 项：${statuses[result.status]}`);}
    resizeCodeInput(el.querySelector('.inline-code-input'));
  }
  window.addEventListener('resize',hydrate);
  window.PracticalView={render,summary,status,refreshField,hydrate};
})();
