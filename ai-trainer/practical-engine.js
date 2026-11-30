/* 只比较填写内容，不执行用户输入的 Python 代码。 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PracticalEngine=api;})(typeof window!=='undefined'?window:globalThis,()=>{
  'use strict';
  function tokens(input){
    const text=String(input),out=[];let i=0;
    while(i<text.length){
      if(/\s/.test(text[i])){i++;continue;}
      if(text[i]==='#'){while(i<text.length&&text[i]!=='\n')i++;continue;}
      const stringStart=/^([rRuUbBfF]{0,2})(['"])/.exec(text.slice(i));
      if(stringStart){
        const prefix=stringStart[1].toLowerCase(),quote=stringStart[2];i+=stringStart[0].length;
        let value='',closed=false;
        while(i<text.length){const ch=text[i++];if(ch===quote){closed=true;break;}
          if(ch==='\\'&&!prefix.includes('r')){
            if(i>=text.length)return null;const c=text[i++];
            const escape={n:'\n',r:'\r',t:'\t',b:'\b',f:'\f',v:'\v','\\':'\\',"'":"'",'"':'"'};
            if(c==='\n')continue;
            if(Object.prototype.hasOwnProperty.call(escape,c))value+=escape[c];
            else if(c==='u'||c==='U'||c==='x'){
              const length=c==='u'?4:c==='U'?8:2,hex=text.slice(i,i+length);
              if(!new RegExp('^[0-9a-fA-F]{'+length+'}$').test(hex))return null;
              const code=parseInt(hex,16);if(code>0x10ffff)return null;value+=String.fromCodePoint(code);i+=length;
            }else value+='\\'+c;
          }else{if(ch==='\n'||ch==='\r')return null;value+=ch;}
        }
        if(!closed)return null;
        out.push({kind:'string',value:(prefix.includes('f')?'f:':prefix.includes('b')?'b:':'')+value,display:JSON.stringify(value)});continue;
      }
      const number=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(i));
      if(number){out.push({kind:'number',value:String(Number(number[0])),display:number[0]});i+=number[0].length;continue;}
      const word=/^[A-Za-z_][A-Za-z_0-9]*/.exec(text.slice(i));
      if(word){out.push({kind:'name',value:word[0],display:word[0]});i+=word[0].length;continue;}
      if(text[i]==='\\'&&/\r?\n/.test(text.slice(i+1,i+3))){i+=text[i+1]==='\r'?3:2;continue;}
      const operator=/^(?:==|!=|<=|>=|\*\*|\/\/|<<|>>|:=|[-+*/%@&|^~<>=.,:;()[\]{}])/.exec(text.slice(i));
      if(!operator)return null;out.push({kind:'operator',value:operator[0],display:operator[0]});i+=operator[0].length;
    }
    return out;
  }
  const equalTokens=(a,b)=>a&&b&&a.length===b.length&&a.every((t,i)=>t.kind===b[i].kind&&t.value===b[i].value);
  const plain=s=>String(s).trim().replace(/\s+/g,' ').toLowerCase();
  const items=s=>String(s).split(/[、,，;；\n|]+/).map(plain).filter(Boolean);
  function grade(field,value){
    const input=String(value||'');
    if(!input.trim())return {status:'empty',message:'尚未填写。'};
    if(field.kind==='open'){
      const normalized=plain(input).replace(/\s/g,'');
      const matched=(field.keywords||[]).filter(w=>normalized.includes(plain(w).replace(/\s/g,'')));
      const missing=(field.keywords||[]).filter(w=>!matched.includes(w));
      return {status:'review',message:'开放题需对照参考答案自查；关键词提示只检查是否提到相关内容，不判断表述是否正确。',matched,missing};
    }
    const accepted=[field.answer,...(field.accepted||[])];
    if(field.kind==='number'){
      if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(input.trim()))return {status:'mismatch',message:'请填写数字，单位已在题目中说明。'};
      const actual=Number(input),expected=Number(field.answer),tolerance=Number(field.tolerance)||0;
      return Number.isFinite(actual)&&Math.abs(actual-expected)<=tolerance+1e-10?{status:'correct',message:'数值在允许误差范围内。'}:{status:'mismatch',message:`数值与参考结果不符，允许误差为 ${tolerance}。`};
    }
    if(field.kind==='code'){
      const actual=tokens(input),expected=tokens(field.answer);
      if(actual&&accepted.some(a=>equalTokens(actual,tokens(a))))return {status:'correct',message:'与参考写法一致。'};
      if(!actual)return {status:'mismatch',message:'无法匹配这段代码，请检查引号、标点和代码内容。'};
      let i=0;while(i<actual.length&&i<expected.length&&actual[i].kind===expected[i].kind&&actual[i].value===expected[i].value)i++;
      return {status:'mismatch',message:`请检查此处：参考为 ${expected[i]?.display||'代码结束'}，你填写的是 ${actual[i]?.display||'代码结束'}。其他等价实现可结合原文自查。`};
    }
    if(field.kind==='set'){
      const actual=items(input),expected=items(field.answer),a=[...new Set(actual)].sort();
      const correct=actual.length===a.length&&accepted.some(v=>JSON.stringify(a)===JSON.stringify([...new Set(items(v))].sort()));
      return correct?{status:'correct',message:'各项内容正确，顺序不限。'}:{status:'mismatch',message:'请核对遗漏、多余或重复的条目。',missing:expected.filter(v=>!a.includes(v)),extra:a.filter(v=>!expected.includes(v))};
    }
    return accepted.some(v=>plain(input)===plain(v))?{status:'correct',message:'与参考答案一致。'}:{status:'mismatch',message:'与参考答案不一致，请核对名称。'};
  }
  function report(fields,values){
    const results=fields.map(f=>({id:f.id,...grade(f,values[f.id])}));
    return {results,objective:fields.filter(f=>f.kind!=='open').length,correct:results.filter(r=>r.status==='correct').length,
      mismatch:results.filter(r=>r.status==='mismatch').length,empty:results.filter(r=>r.status==='empty').length,
      review:results.filter(r=>r.status==='review').length,open:fields.filter(f=>f.kind==='open').length};
  }
  function maxLength(field){return field.kind==='open'?Math.min(30000,Math.max(5000,Number(field.maxLength)||5000)):field.kind==='code'?2000:300;}
  function sanitize(exercise,fields,legacyFields=[]){
    const clean={version:2,values:{},submission:null,showAnswers:false,feedbackHidden:false};if(!exercise||typeof exercise!=='object')return clean;
    clean.showAnswers=exercise.showAnswers===true;
    clean.feedbackHidden=exercise.feedbackHidden===true;
    const pick=(values,candidates=fields)=>Object.fromEntries(candidates.flatMap(f=>{
      if(typeof values?.[f.id]==='string')return [[f.id,values[f.id].slice(0,maxLength(f))]];
      // 仅合并旧版的个人填写，不从参考答案或存档重新填入已经清空的草稿。
      const parts=(f.migrationSources||[]).filter(s=>typeof values?.[s.id]==='string'&&values[s.id].trim()).map(s=>s.prompt+'\n'+values[s.id].slice(0,5000));
      return parts.length?[[f.id,parts.join('\n\n').slice(0,maxLength(f))]]:[];
    }));
    clean.values=pick(exercise.values);
    if(exercise.submission&&typeof exercise.submission.values==='object')clean.submission={values:pick(exercise.submission.values),at:Number(exercise.submission.at)||0};
    if(legacyFields.length){
      const legacy={values:{...pick(exercise.legacy?.values,legacyFields),...pick(exercise.values,legacyFields)},submission:null};
      const oldSubmission=exercise.submission&&Object.keys(pick(exercise.submission.values,legacyFields)).length?exercise.submission:exercise.legacy?.submission;
      if(oldSubmission)legacy.submission={values:pick(oldSubmission.values,legacyFields),at:Number(oldSubmission.at)||0};
      if(Object.keys(legacy.values).length||legacy.submission)clean.legacy=legacy;
      if(!Object.keys(clean.submission?.values||{}).length&&(exercise.version!==2||Object.keys(pick(exercise.submission?.values,legacyFields)).length))clean.submission=null;
    }
    return clean;
  }
  return {tokens,grade,report,sanitize,maxLength};
});
