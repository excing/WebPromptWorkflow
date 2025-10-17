// Prompt 工作流 Studio - 纯前端单页应用
// 设计目标：
// - 多节点 Prompt 顺序/条件执行；{{stepX}} 引用；全局/单点变量（可视化+JSON）；
// - OpenAI 兼容 API：优先使用 OpenAI JS SDK（window.OpenAI），否则回退 fetch + SSE
// - 动态拉取模型列表；流式输出与中途停止；导入/导出 JSON；依赖图；
// - Tailwind 三栏布局，可拖拽调宽；移动端侧栏隐藏滑出；暗黑模式；无弹窗

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const el = (t, c = '', attrs = {}) => { const e = document.createElement(t); if (c) e.className = c; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

function setStatus(msg,type='info'){ const n=document.getElementById('status'); if(!n) return; n.textContent=msg; n.className='ml-2 text-xs '+(type==='error'?'text-rose-600':'text-slate-500'); clearTimeout(setStatus._t); setStatus._t=setTimeout(()=>{ n.textContent=''; },4000); }

// --------------------------- State ---------------------------
const store = {
  workflows: [], // [{id,name,steps:[{id,title,prompt,variables:{},varJson:'',collapsed,dependsOn:[],condition:'',output:'',error:'',cfg:{base,key,model,temp,max,structured,schema}}], cfg:{...}}]
  currentFlowId: null,
  currentStepId: null,
  modelsCache: [],
};
const persist = () => localStorage.setItem('pwf6_state', JSON.stringify(store));
const load = () => { try { const s = JSON.parse(localStorage.getItem('pwf6_state')); if (s) Object.assign(store, s); } catch {} };
load();

const uuid = () => Math.random().toString(36).slice(2, 10);
const currentFlow = () => store.workflows.find(f => f.id === store.currentFlowId);
const currentStep = () => currentFlow()?.steps.find(s => s.id === store.currentStepId);

// --------------------------- UI Wiring ---------------------------
const app = $('#app'), leftBar = $('#leftBar'), rightBar = $('#rightBar');
const stepsEl = $('#steps');

$('#toggleDark').onclick = () => document.documentElement.classList.toggle('dark');
$('#toggleLeft').onclick = () => leftBar.classList.toggle('hidden');
$('#toggleRight').onclick = () => rightBar.classList.toggle('hidden');
$('#toggleDocs').onclick = () => $('#docs').classList.toggle('hidden');

// Resizers (desktop)
const resizerL = $('#resizerL'), resizerR = $('#resizerR');
const gridGet = () => getComputedStyle(app).gridTemplateColumns.split(' ');
const drag = (handle, idx) => {
  handle.onmousedown = e => {
    e.preventDefault(); const startX = e.clientX; const cols = gridGet(); const start = cols.map(c => parseFloat(c));
    const move = ev => { const dx = ev.clientX - startX; const s = start.slice(); if (idx === 0) { s[0] = Math.max(180, start[0] + dx); s[1] = Math.max(240, start[1] - dx); } else { s[2] = Math.max(240, start[2] - dx); s[1] = Math.max(240, start[1] + dx); }
      app.style.gridTemplateColumns = s.map(v => (v + 'px')).join(' ');
    };
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  };
};
drag(resizerL, 0); drag(resizerR, 1);

// --------------------------- Workflow CRUD ---------------------------
$('#newFlowBtn').onclick = () => {
  const id = uuid();
  store.workflows.push({ id, name: 'Workflow ' + (store.workflows.length + 1), steps: [], cfg: { base: 'https://api.openai.com', key: '', model: '', temp: 0.7, max: 2048, structured: false, schema: '' } });
  store.currentFlowId = id; persist(); render();
};
$('#exportBtn').onclick = () => {
  const data = JSON.stringify(store.workflows, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'workflows.json'; a.click(); URL.revokeObjectURL(a.href);
};
$('#importFile').onchange = e => {
  const f = e.target.files?.[0]; if (!f) return;
  const r = new FileReader(); r.onload = () => {
    try { const ws = JSON.parse(r.result); if (Array.isArray(ws)) { store.workflows = ws; store.currentFlowId = ws[0]?.id || null; persist(); render(); } }
    catch(err){ setStatus('JSON 解析失败: ' + err.message,'error'); }
  }; r.readAsText(f);
};

const renderFlows = () => {
  const ul = $('#flowList'); ul.innerHTML='';
  store.workflows.forEach(f => {
    const li = el('li','card p-2 flex items-center justify-between');
    const a = el('button','text-left'); a.textContent = f.name; a.onclick=()=>{store.currentFlowId=f.id; store.currentStepId=null; persist(); render();};
    const ops = el('div','flex items-center gap-2');
    const addBtn = el('button','px-2 py-1 border rounded text-xs','title|添加步骤'); addBtn.textContent='+'; addBtn.onclick=()=>{ addStep(f); };
    const delBtn = el('button','px-2 py-1 border rounded text-xs'); delBtn.textContent='删'; delBtn.onclick=()=>{ store.workflows=store.workflows.filter(x=>x.id!==f.id); if(store.currentFlowId===f.id) store.currentFlowId=store.workflows[0]?.id||null; setStatus('已删除工作流','info'); persist(); render(); };
    ops.append(addBtn, delBtn); li.append(a, ops); ul.append(li);
  });
};
const addStep = (flow) => {
  const id = uuid();
  flow.steps.push({ id, title: 'Step ' + (flow.steps.length + 1), prompt: '你是助手，回答：{{name}}。引用前一步：{{'+(flow.steps.length>0?flow.steps[flow.steps.length-1].id:'step1')+'}}', variables: { name:'世界' }, varJson: '', collapsed:false, dependsOn: flow.steps.length? [flow.steps[flow.steps.length-1].id]:[], condition:'', output:'', error:'', cfg:{} });
  store.currentStepId = id; persist(); render();
};

// --------------------------- Model Fetch ---------------------------
$('#fetchModels').onclick = async () => { const {base,key} = effectiveCfg(); const list = await fetchModels(base, key).catch(()=>[]); store.modelsCache = list; updateModelSelects(list); };
const fetchModels = async (base, key) => {
  if (!base || !key) throw new Error('缺少 Base URL 或 API Key');
  const r = await fetch((base.replace(/\/$/,'') + '/v1/models'), { headers: { 'Authorization':'Bearer '+key } });
  if (!r.ok) throw new Error('拉取模型失败');
  const j = await r.json(); const ids = (j.data||[]).map(m=>m.id).sort(); return ids;
};
const updateModelSelects = (models) => {
  const fill = (sel, val) => { sel.innerHTML = '<option value="">(默认)</option>' + models.map(m=>`<option ${m===val?'selected':''}>${m}</option>`).join(''); };
  fill($('#gModel'), currentFlow()?.cfg?.model||'');
  fill($('#sModel'), currentStep()?.cfg?.model||'');
};

// --------------------------- Config Bindings ---------------------------
const bindGlobalCfg = () => {
  const f = currentFlow(); if(!f) return;
  $('#gBase').value = f.cfg.base||''; $('#gKey').value = f.cfg.key||''; $('#gTemp').value = f.cfg.temp??''; $('#gMaxTok').value = f.cfg.max??''; $('#gStructured').checked=!!f.cfg.structured; $('#gSchema').value = f.cfg.schema||'';
  $('#gBase').oninput=e=>{f.cfg.base=e.target.value; persist();};
  $('#gKey').oninput=e=>{f.cfg.key=e.target.value; persist();};
  $('#gTemp').oninput=e=>{f.cfg.temp=parseFloat(e.target.value)||0; persist();};
  $('#gMaxTok').oninput=e=>{f.cfg.max=parseInt(e.target.value)||0; persist();};
  $('#gStructured').onchange=e=>{f.cfg.structured=e.target.checked; persist();};
  $('#gSchema').oninput=e=>{f.cfg.schema=e.target.value; persist();};
  // Global variables (visual)
  const tbl = document.getElementById('gVarsTbl'); const add = document.getElementById('gVarAdd');
  if (tbl) {
    tbl.innerHTML=''; const vars = f.cfg.variables || (f.cfg.variables={});
    Object.entries(vars).forEach(([k,v])=>{
      const row=el('div','flex gap-2'); const kI=el('input','input flex-1');kI.value=k; const vI=el('input','input flex-1');vI.value=v;
      kI.oninput=()=>{ delete vars[k]; vars[kI.value]=vI.value; f.cfg.varJson=''; persist(); render(); };
      vI.oninput=()=>{ vars[kI.value]=vI.value; f.cfg.varJson=''; persist(); };
      const rm=el('button','px-2 py-1 border rounded text-xs'); rm.textContent='删'; rm.onclick=()=>{ delete vars[kI.value]; f.cfg.varJson=''; persist(); render(); };
      row.append(kI,vI,rm); tbl.append(row);
    });
    if (add) add.onclick=()=>{ const vars=f.cfg.variables||(f.cfg.variables={}); vars['gvar'+Object.keys(vars).length]=''; f.cfg.varJson=''; persist(); render(); };
  }
  // Global variables (JSON)
  const gVars=document.getElementById('gVars');
  if (gVars) {
    gVars.value = f.cfg.varJson || (f.cfg.variables? JSON.stringify(f.cfg.variables, null, 2):'');
    gVars.onblur=()=>{ const t=gVars.value.trim(); f.cfg.varJson=t; const parsed=tryParseJson(t); if(parsed&&typeof parsed==='object'){ f.cfg.variables=parsed; persist(); render(); } else if(t){ setStatus('全局变量 JSON 解析失败','error'); } };
  }
};
const bindStepCfg = () => {
  const s = currentStep(); if(!s) return; const c=s.cfg;
  $('#sBase').value=c.base||''; $('#sKey').value=c.key||''; $('#sModel').value=c.model||''; $('#sTemp').value=c.temp??''; $('#sMaxTok').value=c.max??''; $('#sStructured').checked=!!c.structured; $('#sSchema').value=c.schema||'';
  $('#sBase').oninput=e=>{c.base=e.target.value; persist();};
  $('#sKey').oninput=e=>{c.key=e.target.value; persist();};
  $('#sModel').onchange=e=>{c.model=e.target.value; persist();};
  $('#sTemp').oninput=e=>{c.temp=parseFloat(e.target.value)||0; persist();};
  $('#sMaxTok').oninput=e=>{c.max=parseInt(e.target.value)||0; persist();};
  $('#sStructured').onchange=e=>{c.structured=e.target.checked; persist();};
  $('#sSchema').oninput=e=>{c.schema=e.target.value; persist();};
};
const effectiveCfg = (step) => {
  const f = currentFlow(); const c = (step?.cfg)||{}; return {
    base: c.base||f?.cfg.base||'', key: c.key||f?.cfg.key||'', model: c.model||f?.cfg.model||'', temp: c.temp??f?.cfg.temp??0.7, max: c.max??f?.cfg.max??2048,
    structured: c.structured??f?.cfg.structured??false, schema: c.schema||f?.cfg.schema||''
  };
};

// --------------------------- Variables & Validation ---------------------------
const varsInPrompt = (t) => { const r=[...t.matchAll(/\{\{\s*([^}]+)\s*\}\}/g)].map(m=>m[1].trim()); return Array.from(new Set(r)); };
const mergedVars = (step) => { const f=currentFlow(); return Object.assign({}, f?.cfg?.variables||{}, step.variables||{}); };
const tryParseJson = (s) => { try { return s? JSON.parse(s): null; } catch { return null; } };
const highlightVars = (text, availKeys=[]) => text.replace(/\{\{\s*([^}]+)\s*\}\}/g,(m,k)=>`<mark class="tag">{{${k}}}${availKeys.includes(k)?'': ' ?'}</mark>`);

// --------------------------- Graph (simple DAG) ---------------------------
const renderGraph = () => {
  const f=currentFlow(); const svg=$('#graph'); svg.innerHTML=''; if(!f) return; const w=svg.clientWidth||280, rowH=54;
  const steps=f.steps; const idIndex=Object.fromEntries(steps.map((s,i)=>[s.id,i]));
  svg.setAttribute('viewBox',`0 0 ${w} ${Math.max(1,steps.length)*rowH}`);
  steps.forEach((s,i)=>{ const y= i*rowH+24; const x=20; const rect = document.createElementNS('http://www.w3.org/2000/svg','rect'); rect.setAttribute('x',x);rect.setAttribute('y',y-16);rect.setAttribute('rx','6');rect.setAttribute('ry','6');rect.setAttribute('width',w-40);rect.setAttribute('height','32');rect.setAttribute('fill','none');rect.setAttribute('stroke','currentColor'); svg.appendChild(rect);
    const text = document.createElementNS('http://www.w3.org/2000/svg','text'); text.setAttribute('x',x+10); text.setAttribute('y',y+4); text.textContent = s.title; text.setAttribute('font-size','12'); svg.appendChild(text);
    (s.dependsOn||[]).forEach(d=>{ const j=idIndex[d]; if(j==null) return; const y2=j*rowH+24; const line=document.createElementNS('http://www.w3.org/2000/svg','path'); line.setAttribute('d',`M ${x} ${y-16} C ${x-10} ${y-16}, ${x-10} ${y2+16}, ${x} ${y2+16}`); line.setAttribute('stroke','currentColor'); line.setAttribute('fill','none'); svg.appendChild(line); });
  });
};

// --------------------------- Render Steps ---------------------------
const renderSteps = () => {
  const f=currentFlow(); stepsEl.innerHTML=''; if(!f){ stepsEl.innerHTML='<div class="p-6 text-slate-500">先创建一个工作流</div>'; return; }
  f.steps.forEach(step=>{
    const card=el('div','card p-3');
    const head=el('div','flex items-center gap-2');
    const title=el('input','input flex-1'); title.value=step.title; title.oninput=e=>{step.title=e.target.value; persist(); renderGraph(); renderFlows();};
    const collapse=el('button','px-2 py-1 border rounded text-xs'); collapse.textContent= step.collapsed?'展开':'收起'; collapse.onclick=()=>{ step.collapsed=!step.collapsed; persist(); render(); };
    const runBtn=el('button','px-2 py-1 rounded bg-emerald-600 text-white text-xs'); runBtn.textContent='运行'; runBtn.onclick=()=>runOne(step.id);
    const delBtn=el('button','px-2 py-1 border rounded text-xs'); delBtn.textContent='删'; delBtn.onclick=()=>{ const cf=currentFlow(); cf.steps=cf.steps.filter(s=>s.id!==step.id); if(store.currentStepId===step.id) store.currentStepId=null; persist(); render(); };
    head.append(title, collapse, runBtn, delBtn); card.append(head);

    if(!step.collapsed){
      const row=el('div','grid md:grid-cols-2 gap-3 mt-3');
      const left=el('div','space-y-2'); const right=el('div','space-y-2');

      const prompt=el('textarea','input h-36 w-full'); prompt.value=step.prompt||''; prompt.oninput=e=>{ step.prompt=e.target.value; persist(); render(); };
      const vKeys=Object.keys(mergedVars(step)); const hint=el('div','text-xs text-slate-500'); hint.innerHTML='变量预览：'+ (varsInPrompt(step.prompt).map(k=>`<span class="tag">${k}</span>`).join(' ')||'无');
      const preview=el('div','text-xs text-slate-600 dark:text-slate-300 p-2 border rounded'); preview.innerHTML=highlightVars(step.prompt, vKeys);
      left.append(el('label','block font-medium','text|Prompt'), prompt, hint, preview);

      // Variables editor (visual)
      const vWrap=el('div','');
      const tbl=el('div','space-y-1'); Object.entries(step.variables||{}).forEach(([k,v])=>{
        const row=el('div','flex gap-2'); const kI=el('input','input flex-1');kI.value=k; const vI=el('input','input flex-1');vI.value=v;
        kI.oninput=()=>{ delete step.variables[k]; step.variables[kI.value]=vI.value; persist(); render(); };
        vI.oninput=()=>{ step.variables[kI.value]=vI.value; persist(); };
        const rm=el('button','px-2 py-1 border rounded text-xs'); rm.textContent='删'; rm.onclick=()=>{ delete step.variables[kI.value]; persist(); render(); };
        row.append(kI,vI,rm); tbl.append(row);
      });
      const addKV=el('button','px-2 py-1 border rounded text-xs'); addKV.textContent='新增变量'; addKV.onclick=()=>{ step.variables['var'+Object.keys(step.variables||{}).length]=''; persist(); render(); };
      vWrap.append(el('div','font-medium','text|变量（可视化）'), tbl, addKV);

      // JSON editor
      const jsonEd=el('textarea','input h-24 w-full'); jsonEd.placeholder='{"name":"世界"}'; jsonEd.value = step.varJson||'';
      jsonEd.onblur=()=>{ const val=jsonEd.value.trim(); step.varJson=val; const parsed=tryParseJson(val); if(parsed&&typeof parsed==='object'){ step.variables=parsed; } persist(); render(); };
      right.append(el('div','font-medium','text|变量（JSON 编辑）'), jsonEd);

      // Depends & Condition
      const depSel=el('select','input w-full'); depSel.multiple=true; depSel.size=4; depSel.innerHTML=f.steps.filter(s=>s.id!==step.id).map(s=>`<option value="${s.id}" ${step.dependsOn?.includes(s.id)?'selected':''}>${s.title}</option>`).join('');
      depSel.onchange=()=>{ step.dependsOn = Array.from(depSel.selectedOptions).map(o=>o.value); persist(); renderGraph();};
      const cond=el('input','input w-full'); cond.placeholder='条件表达式，如 vars.name==="世界"'; cond.value=step.condition||''; cond.oninput=e=>{ step.condition=e.target.value; persist(); };
      right.append(el('div','font-medium','text|依赖步骤（可多选）'), depSel, el('div','font-medium mt-2','text|条件分支（JS 表达式）'), cond);

      // Output area
      const out=el('pre','p-2 border rounded h-40 overflow-auto text-xs whitespace-pre-wrap'); out.textContent=step.output||''; if(step.error){ const e=el('div','text-rose-600 text-xs'); e.textContent=step.error; right.append(e); }

      card.append(row, el('div','font-medium mt-3','text|输出'), out);
    }

    card.onclick=()=>{ store.currentStepId=step.id; persist(); bindStepCfg(); };
    stepsEl.append(card);
  });
};

// --------------------------- Execution ---------------------------
let running = { abort: null };
const stopAll = () => { running.abort?.abort(); running.abort=null; };
$('#stopAll').onclick = stopAll;
$('#runAll').onclick = async () => { const f=currentFlow(); if(!f) return; const order = topoSort(f.steps); for (const s of order){ const ok=await runOne(s.id, { respectDeps:true }); if(!ok) break; } };

const topoSort = (steps) => { // naive: keep current order but ensure depends present
  const byId=Object.fromEntries(steps.map(s=>[s.id,s])); const seen=new Set(); const out=[]; const temp=new Set();
  const dfs=(id)=>{ if(seen.has(id)) return; if(temp.has(id)) throw new Error('检测到循环依赖'); temp.add(id); const s=byId[id]; (s.dependsOn||[]).forEach(d=>{ if(byId[d]) dfs(d); }); seen.add(id); temp.delete(id); out.push(s); };
  steps.forEach(s=>dfs(s.id)); return out;
};

const evalCond = (expr, ctx) => { if(!expr) return true; try { return Function('vars','results',`"use strict"; return !!(${expr});`)(ctx.vars, ctx.results); } catch { return false; } };
const applyRefs = (t, results) => t.replace(/\{\{\s*([^}]+)\s*\}\}/g,(m,k)=> results[k]?.text ?? results[k] ?? m);

async function runOne(stepId, opts={}){
  const f=currentFlow(); const s=f?.steps.find(x=>x.id===stepId); if(!s) return false; s.error=''; s.output=''; render();
  // deps & condition
  const results = Object.fromEntries(f.steps.map(x=>[x.id,{ text: x.output }]));
  if(opts.respectDeps){ for(const d of (s.dependsOn||[])){ const dep=f.steps.find(x=>x.id===d); if(dep && !dep.output){ s.error='依赖未就绪: '+dep.title; render(); return false; } } }
  const ctx={ vars: mergedVars(s), results };
  if(!evalCond(s.condition, ctx)){ s.output='(条件未满足，跳过)'; render(); return true; }

  const cfg=effectiveCfg(s); if(!cfg.base||!cfg.key){ s.error='缺少 Base URL 或 API Key'; render(); return false; }
  // structured output hint
  let prompt = applyRefs(s.prompt, results);
  if(cfg.structured){ prompt += `\n\n请只输出 JSON，遵循此 Schema：\n${cfg.schema||'{}'}`; }

  const messages=[{role:'system',content:'你是专业助手。'},{role:'user',content: injectVars(prompt, ctx.vars)}];
  const body = { model: cfg.model||'gpt-4o-mini', messages, temperature: cfg.temp, max_tokens: cfg.max, stream: true };

  const useSDK = !!window.OpenAI; // try SDK first
  const baseUrl = (cfg.base||'').replace(/\/$/,'');

  const ctrl=new AbortController(); running.abort=ctrl; const outCb = chunk => { s.output += chunk; render(); };
  try{
    if(useSDK){
      // SDK may not support browser streaming uniformly; fallback to fetch if any issue
      await streamWithFetch(baseUrl, cfg.key, body, outCb, ctrl.signal);
    } else {
      await streamWithFetch(baseUrl, cfg.key, body, outCb, ctrl.signal);
    }
    // try parse structured JSON
    if(cfg.structured){ try{ const js=findJsonBlock(s.output); if(js){ s.output = JSON.stringify(JSON.parse(js), null, 2); } }catch(e){ s.error='JSON 解析失败：'+e.message; }
    }
    render(); return true;
  }catch(e){ s.error = String(e.message||e); render(); return false; }
  finally{ running.abort=null; }
}

function injectVars(text, vars){ return text.replace(/\{\{\s*([^}]+)\s*\}\}/g,(m,k)=> vars[k]!=null? String(vars[k]): m); }
function findJsonBlock(s){ const i=s.indexOf('{'); const j=s.lastIndexOf('}'); if(i>=0&&j>i) return s.slice(i,j+1); return null; }

async function streamWithFetch(base, key, body, onText, signal){
  const r = await fetch(base+'/v1/chat/completions', { method:'POST', signal,
    headers: { 'Content-Type':'application/json', 'Authorization':'Bearer '+key }, body: JSON.stringify(body) });
  if(!r.ok) throw new Error('请求失败：'+r.status);
  const reader = r.body.getReader(); const decoder=new TextDecoder(); let buf='';
  while(true){ const {done,value}=await reader.read(); if(done) break; buf+=decoder.decode(value,{stream:true}); const lines=buf.split(/\r?\n/); buf=lines.pop()||''; for(const line of lines){ if(!line.startsWith('data:')) continue; const data=line.slice(5).trim(); if(data==='[DONE]') return; try{ const j=JSON.parse(data); const delta=j.choices?.[0]?.delta?.content; if(delta) onText(delta); }catch{} } }
}

// --------------------------- Render Root ---------------------------
function render(){ renderFlows(); renderGraph(); renderSteps(); bindGlobalCfg(); bindStepCfg(); if(store.modelsCache?.length) updateModelSelects(store.modelsCache); persist(); }
render();

// Expose for debug
window.__pwf6 = { store, render, runOne };

