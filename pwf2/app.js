/* Prompt 工作流 SPA (Vanilla JS) */
(() => {
  const $ = (sel, el=document) => el.querySelector(sel);
  const $$ = (sel, el=document) => [...el.querySelectorAll(sel)];
  const uid = () => Math.random().toString(36).slice(2, 9);

  // ---------- State ----------
  let workflows = load('pwf-workflows-v1', []);
  let currentId = workflows[0]?.id || null;
  let running = false;
  let stepAbortController = null;

  // ---------- Storage helpers ----------
  function load(key, def){ try{ const v = localStorage.getItem(key); return v? JSON.parse(v): def; }catch{ return def; } }
  function save(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

  // ---------- Default workflow ----------
  function newWorkflow(){
    return {
      id: uid(), name: '新工作流',
      config: { baseURL: 'https://api.openai.com', apiKey: '', model: '', temperature: 1, max_tokens: '' },
      persistKey: false,
      vars: {},
      steps: [ newStep('第1步'), newStep('第2步') ]
    };
  }
  function newStep(name){
    return {
      id: uid(), name,
      prompt: '请回答：你好，{{name}}！(可以引用前面步骤 {{step1}})',
      vars: {},
      override: false,
      cfg: { baseURL: '', apiKey: '', model: '', temperature: '', max_tokens: '' },
      lastOutput: ''
    };
  }

  // ---------- UI Boot ----------
  const els = {
    wfList: $('#workflow-list'), addWf: $('#add-workflow'), dupWf: $('#dup-workflow'), delWf: $('#del-workflow'), renWf: $('#ren-workflow'),
    gBase: $('#global-base'), gKey: $('#global-key'), gModel: $('#global-model'), gTemp: $('#global-temp'), gMax: $('#global-max'), gRefresh: $('#refresh-models'), persistKey: $('#persist-key'),
    gVars: $('#global-vars'), gVarsJson: $('#global-vars-json'), gVarsApply: $('#apply-global-vars-json'), gVarsExport: $('#export-global-vars-json'),
    steps: $('#steps'), addStep: $('#add-step'),
    runAll: $('#run-all'), stopRun: $('#stop-run'), log: $('#run-log'),
  };
  $('#toggle-left').onclick = () => document.body.classList.toggle('show-left');
  $('#toggle-right').onclick = () => document.body.classList.toggle('show-right');

  // ---------- Renderers ----------
  function renderAll(){ renderWfList(); renderEditor(); renderLog(); }

  function renderWfList(){
    els.wfList.innerHTML = '';
    if(!workflows.length){ workflows = [newWorkflow()]; currentId = workflows[0].id; persist(); }
    workflows.forEach(wf => {
      const li = document.createElement('li');
      li.textContent = wf.name;
      li.className = wf.id===currentId? 'active': '';
      li.onclick = () => { currentId = wf.id; persist(); renderAll(); };
      els.wfList.appendChild(li);
    });
  }

  function renderEditor(){
    const wf = getCurrent(); if(!wf) return;
    // Global config
    els.gBase.value = wf.config.baseURL || 'https://api.openai.com';
    els.gKey.value = wf.persistKey? (wf.config.apiKey||'') : '';
    els.persistKey.checked = !!wf.persistKey;
    setSelectModels(els.gModel, wf.config.model);
    els.gTemp.value = wf.config.temperature ?? 1;
    els.gMax.value = wf.config.max_tokens || '';

    // Global vars
    renderVarsEditor(els.gVars, wf.vars, (nv)=>{ wf.vars = nv; persist(); });

    // Steps
    els.steps.innerHTML = '';
    wf.steps.forEach((s, idx) => els.steps.appendChild(renderStep(wf, s, idx)) );
  }

  function renderVarsEditor(container, data, onChange){
    container.innerHTML = '';
    const rows = Object.entries(data||{});
    rows.forEach(([k,v]) => container.appendChild(varRow(k, v, onChange, data)) );
    const addRow = document.createElement('div');
    addRow.className = 'row';
    const kIn = document.createElement('input'); kIn.placeholder = '变量名';
    const vIn = document.createElement('input'); vIn.placeholder = '值';
    const btn = document.createElement('button'); btn.textContent = '添加';
    btn.onclick = () => { if(!kIn.value) return; const nd = {...data, [kIn.value]: vIn.value}; onChange(nd); renderEditor(); };
    addRow.append(kIn, vIn, btn);
    container.appendChild(addRow);
  }
  function varRow(k,v,onChange, data){
    const row = document.createElement('div'); row.className = 'var-row';
    const kIn = document.createElement('input'); kIn.value = k; kIn.placeholder = '变量名';
    const vIn = document.createElement('input'); vIn.value = v; vIn.placeholder = '值';
    const del = document.createElement('button'); del.textContent = '删除';
    const doApply = () => { const nd = {...data}; delete nd[k]; nd[kIn.value||k] = vIn.value; onChange(nd); };
    kIn.onchange = doApply; vIn.onchange = doApply; del.onclick = ()=>{ const nd = {...data}; delete nd[k]; onChange(nd); renderEditor(); };
    row.append(kIn, vIn, del); return row;
  }

  function renderStep(wf, s, idx){
    const wrap = document.createElement('div'); wrap.className = 'step';
    const hdr = document.createElement('header');
    const title = document.createElement('div'); title.className = 'title';
    const nameIn = document.createElement('input'); nameIn.value = s.name; nameIn.onchange = ()=>{ s.name = nameIn.value; persist(); renderWfList(); };
    title.append(nameIn, badge(`#${idx+1}`));
    const actions = document.createElement('div'); actions.className = 'row';
    const up = btn('上移', ()=>moveStep(wf, idx, -1));
    const down = btn('下移', ()=>moveStep(wf, idx, +1));
    const dup = btn('复制', ()=>{ wf.steps.splice(idx+1,0, cloneStep(s)); persist(); renderEditor(); });
    const del = btn('删除', ()=>{ wf.steps.splice(idx,1); persist(); renderEditor(); });
    actions.append(up, down, dup, del);
    hdr.append(title, actions);

    // Override config
    const ovWrap = document.createElement('div'); ovWrap.className = 'cfg';
    const ovChk = document.createElement('label');
    const ovInput = document.createElement('input'); ovInput.type='checkbox'; ovInput.checked = s.override; ovInput.onchange = ()=>{ s.override=ovInput.checked; persist(); renderEditor(); };
    ovChk.className='chk'; ovChk.append(ovInput, document.createTextNode('覆盖全局配置'));
    const cfgGrid = document.createElement('div'); cfgGrid.className='grid2'; cfgGrid.style.display = s.override? 'grid':'none';
    const base = LabeledInput('Base URL', s.cfg.baseURL, v=>{ s.cfg.baseURL=v; persist(); });
    const key = LabeledInput('API Key', s.cfg.apiKey, v=>{ s.cfg.apiKey=v; persist(); });
    const model = LabeledSelect('模型', s.cfg.model);
    const temp = LabeledNumber('温度', s.cfg.temperature, v=>{ s.cfg.temperature=v; persist(); }, 0,2,0.1);
    const maxT = LabeledNumber('最大 tokens', s.cfg.max_tokens, v=>{ s.cfg.max_tokens=v; persist(); }, 1, 1e9,1);
    const refBtn = btn('获取模型列表', async()=>{
      const cfg = mergedCfg(wf, s);
      const models = await listModels(cfg).catch(e=>toast('获取失败: '+e.message));
      setSelectModels(model.querySelector('select'), s.cfg.model, models);
    });
    cfgGrid.append(base,labelToEl(key),labelToEl(model),labelToEl(temp),labelToEl(maxT),refBtn);

    // Vars editor
    const vWrap = document.createElement('div');
    const vTitle = document.createElement('div'); vTitle.className='row';
    vTitle.append(document.createTextNode('本步变量'), badge('可覆盖同名全局变量'));
    const vCont = document.createElement('div'); vCont.className='vars';
    renderVarsEditor(vCont, s.vars, (nv)=>{ s.vars=nv; persist(); });

    // JSON vars
    const details = document.createElement('details'); const sum = document.createElement('summary'); sum.textContent='JSON 编辑'; details.append(sum);
    const area = document.createElement('textarea'); area.rows=5; area.placeholder='{"k":"v"}';
    const r1 = document.createElement('div'); r1.className='row';
    const ap = btn('应用 JSON', ()=>{ try{ const obj = JSON.parse(area.value||'{}'); s.vars=obj; persist(); renderEditor(); }catch(e){ toast('JSON 错误: '+e.message);} });
    const ex = btn('导出 JSON', ()=>{ area.value = JSON.stringify(s.vars||{}, null, 2);});
    r1.append(ap, ex); details.append(area, r1);

    // Prompt
    const prompt = document.createElement('textarea'); prompt.value = s.prompt; prompt.onchange = ()=>{ s.prompt = prompt.value; persist(); };

    // Run
    const runRow = document.createElement('div'); runRow.className='row';
    const runBtn = btn('运行本步', ()=>runSingleStep(wf, idx));
    const out = document.createElement('div'); out.className='log'; out.textContent = s.lastOutput? s.lastOutput.slice(0,500): '';

    // Assemble
    ovWrap.append(ovChk, cfgGrid);
    vWrap.append(vTitle, vCont, details);
    wrap.append(hdr, ovWrap, vWrap, prompt, runRow, out);
    runRow.append(runBtn, badge('可用变量：{{name}}，可引用前序：{{step1}}'));
    return wrap;
  }

  function btn(text, on){ const b=document.createElement('button'); b.textContent=text; b.onclick=on; return b; }
  function badge(t){ const b=document.createElement('span'); b.className='badge'; b.textContent=t; return b; }
  function labelToEl(l){ return l; }
  function LabeledInput(label, val, onChange){ const l=document.createElement('label'); l.append(labelEl(label), inputEl(val,onChange)); return l; }
  function LabeledNumber(label, val, onChange, min, max, step){ const i=inputEl(val,onChange); i.type='number'; if(min!=null)i.min=min; if(max!=null)i.max=max; if(step!=null)i.step=step; const l=document.createElement('label'); l.append(labelEl(label), i); return l; }
  function LabeledSelect(label, val){ const l=document.createElement('label'); const s=document.createElement('select'); l.append(labelEl(label), s); s.dataset.boundValue=val||''; return l; }
  function labelEl(t){ const span=document.createElement('span'); span.textContent=t; return span; }
  function inputEl(val,onChange){ const i=document.createElement('input'); i.value = val||''; i.onchange = ()=>onChange(i.value); return i; }

  function setSelectModels(sel, current, models){ sel.innerHTML=''; const opt = document.createElement('option'); opt.value=''; opt.textContent= current? current+'（手动）':'（请选择或手动输入）'; sel.append(opt);
    (models||[]).forEach(m=>{ const o=document.createElement('option'); o.value=m.id; o.textContent=m.id; sel.append(o); });
    if(current){ const mc=[...sel.options].find(o=>o.value===current); if(mc) sel.value=current; }
    sel.onchange = ()=>{ const wf=getCurrent(); const usingStep = findStepBySelect(sel); if(usingStep){ usingStep.cfg.model = sel.value; usingStep.override = true; } else { wf.config.model = sel.value; } persist(); };
    // add manual typing support via contenteditable fallback
    sel.addEventListener('dblclick', ()=>{ const nv=prompt('输入模型名称', sel.value||current||''); if(nv!=null){ sel.value=''; // show manual
      const wf=getCurrent(); const st=findStepBySelect(sel); if(st){ st.cfg.model = nv; st.override=true; } else { wf.config.model=nv; } persist(); renderEditor(); }});
  }
  function findStepBySelect(sel){
    // walk up to .step and map index
    const stepEl = sel.closest('.step'); if(!stepEl) return null;
    const wf = getCurrent(); const idx = [...els.steps.children].indexOf(stepEl); return wf.steps[idx];
  }

  // ---------- Events: Workflow list ops ----------
  els.addWf.onclick = ()=>{ workflows.push(newWorkflow()); currentId = workflows.at(-1).id; persist(); renderAll(); };
  els.dupWf.onclick = ()=>{ const wf=getCurrent(); if(!wf) return; const cp=JSON.parse(JSON.stringify(wf)); cp.id=uid(); cp.name = wf.name + ' 副本'; workflows.push(cp); currentId=cp.id; persist(); renderAll(); };
  els.delWf.onclick = ()=>{ const i=workflows.findIndex(w=>w.id===currentId); if(i<0) return; if(!confirm('删除当前工作流？')) return; workflows.splice(i,1); currentId=workflows[0]?.id||null; persist(); renderAll(); };
  els.renWf.onclick = ()=>{ const wf=getCurrent(); if(!wf) return; const nv=prompt('重命名', wf.name); if(nv){ wf.name=nv; persist(); renderWfList(); }};

  // ---------- Events: Global cfg & vars ----------
  els.gBase.onchange = ()=>{ const wf=getCurrent(); wf.config.baseURL = els.gBase.value||'https://api.openai.com'; persist(); };
  els.gKey.onchange = ()=>{ const wf=getCurrent(); wf.config.apiKey = els.gKey.value; persist(); };
  els.persistKey.onchange = ()=>{ const wf=getCurrent(); wf.persistKey = !!els.persistKey.checked; if(!wf.persistKey){ wf.config.apiKey=''; } persist(); renderEditor(); };
  els.gTemp.onchange = ()=>{ const wf=getCurrent(); wf.config.temperature = Number(els.gTemp.value); persist(); };
  els.gMax.onchange = ()=>{ const wf=getCurrent(); wf.config.max_tokens = Number(els.gMax.value)||''; persist(); };
  els.gRefresh.onclick = async()=>{ const wf=getCurrent(); const models = await listModels(wf.config).catch(e=>toast('获取失败: '+e.message)); setSelectModels(els.gModel, wf.config.model, models); };

  els.gVarsApply.onclick = ()=>{ try{ const wf=getCurrent(); wf.vars = JSON.parse(els.gVarsJson.value||'{}'); persist(); renderEditor(); }catch(e){ toast('JSON 错误: '+e.message); } };
  els.gVarsExport.onclick = ()=>{ const wf=getCurrent(); els.gVarsJson.value = JSON.stringify(wf.vars||{}, null, 2); };

  // ---------- Steps ops ----------
  els.addStep.onclick = ()=>{ const wf=getCurrent(); wf.steps.push(newStep('新步骤')); persist(); renderEditor(); };
  function moveStep(wf, idx, d){ const j=idx+d; if(j<0||j>=wf.steps.length) return; const [it]=wf.steps.splice(idx,1); wf.steps.splice(j,0,it); persist(); renderEditor(); }
  function cloneStep(s){ const cp=JSON.parse(JSON.stringify(s)); cp.id=uid(); cp.name=s.name+' 副本'; return cp; }

  // ---------- Execution ----------
  els.runAll.onclick = ()=> runWorkflow();
  els.stopRun.onclick = ()=> stopRun();

  async function runSingleStep(wf, idx){
    running = true; stepAbortController = new AbortController();
    const outputs = {}; // fill with previous saved outputs
    wf.steps.forEach((st, i)=>{ if(i<idx && st.lastOutput) outputs['step'+(i+1)] = st.lastOutput; });
    try{
      const res = await execStep(wf, wf.steps[idx], idx, outputs, stepAbortController.signal);
      wf.steps[idx].lastOutput = res.text;
      outputs['step'+(idx+1)] = res.text;
      logEntry('ok', `#${idx+1} 完成`, res.text);
      persist(); renderEditor();
    }catch(e){ logEntry('err', `#${idx+1} 失败`, e.message||String(e)); }
    finally{ running=false; stepAbortController=null; }
  }

  async function runWorkflow(){
    const wf=getCurrent(); if(!wf) return; running = true; els.log.innerHTML=''; const outputs={}; stepAbortController = new AbortController();
    for(let i=0;i<wf.steps.length;i++){
      if(!running) break;
      try{
        const res = await execStep(wf, wf.steps[i], i, outputs, stepAbortController.signal);
        wf.steps[i].lastOutput = res.text; outputs['step'+(i+1)] = res.text; logEntry('ok', `#${i+1} 完成`, res.text);
        persist(); renderEditor();
      }catch(e){ logEntry('err', `#${i+1} 失败`, e.message||String(e)); break; }
    }
    running=false; stepAbortController=null;
  }
  function stopRun(){ if(stepAbortController) stepAbortController.abort(); running=false; logEntry('err','已停止',''); }

  async function execStep(wf, step, idx, outputs, signal){
    const cfg = mergedCfg(wf, step);
    if(!cfg.apiKey){ throw new Error('未提供 API Key'); }
    const mergedVars = {...wf.vars, ...(step.vars||{})};
    let prompt = step.prompt || '';
    prompt = applyVars(prompt, mergedVars);
    prompt = applyStepRefs(prompt, outputs);
    const model = cfg.model || wf.config.model; if(!model) throw new Error('未选择模型');
    const body = {
      model, temperature: toNum(cfg.temperature, wf.config.temperature, 1),
      messages: [{ role: 'user', content: prompt }],
    };
    const max = toNum(cfg.max_tokens, wf.config.max_tokens, ''); if(max) body.max_tokens = max;
    const json = await chatCompletion(cfg, body, signal);
    const text = json?.choices?.[0]?.message?.content || JSON.stringify(json);
    return { text, raw: json };
  }

  function mergedCfg(wf, step){
    const g = wf.config||{}; const s = step?.override? (step.cfg||{}):{};
    return {
      baseURL: (s.baseURL||g.baseURL||'https://api.openai.com').replace(/\/$/, ''),
      apiKey: (s.apiKey||g.apiKey||'').trim(),
      model: (s.model||g.model||'').trim(),
      temperature: s.temperature!=='' && s.temperature!=null? Number(s.temperature): g.temperature,
      max_tokens: s.max_tokens!=='' && s.max_tokens!=null? Number(s.max_tokens): g.max_tokens,
    };
  }

  function toNum(...vals){ for(const v of vals){ if(v===''||v==null) continue; const n=Number(v); if(!Number.isNaN(n)) return n; } return 0; }

  // ---------- OpenAI API minimal client (fetch) ----------
  async function listModels(cfg){
    const res = await fetch(cfg.baseURL.replace(/\/$/,'') + '/v1/models', { headers: authHeaders(cfg) });
    if(!res.ok) throw new Error('HTTP '+res.status+' 获取模型失败');
    const js = await res.json();
    // Normalize to {id}
    if(Array.isArray(js?.data)) return js.data.map(x=>({id:x.id}));
    if(Array.isArray(js?.models)) return js.models.map(x=>({id:x.id}));
    return [];
  }
  async function chatCompletion(cfg, body, signal){
    const url = cfg.baseURL.replace(/\/$/,'') + '/v1/chat/completions';
    const res = await fetch(url, { method:'POST', signal, headers: { ...authHeaders(cfg), 'Content-Type':'application/json' }, body: JSON.stringify(body) });
    if(!res.ok){ const t=await safeText(res); throw new Error('HTTP '+res.status+': '+t); }
    return res.json();
  }
  function authHeaders(cfg){ return { 'Authorization':'Bearer '+cfg.apiKey }; }
  async function safeText(res){ try{return await res.text();}catch{return '';} }

  // ---------- Interpolation ----------
  function applyVars(text, vars){ return text.replace(/\{\{\s*([a-zA-Z0-9_\-\.]+)\s*\}\}/g, (m,k)=> (k.startsWith('step')? m : String(vars?.[k] ?? m))); }
  function applyStepRefs(text, outputs){ return text.replace(/\{\{\s*step(\d+)\s*\}\}/g, (m,i)=> String(outputs?.['step'+i] ?? m)); }

  // ---------- Log ----------
  function renderLog(){ /* keep last entries */ }
  function logEntry(kind, title, detail){
    const d = document.createElement('div'); d.className = 'entry ' + (kind==='ok'?'ok':'err');
    const h = document.createElement('div'); h.className='row'; h.append(badge(kind==='ok'?'完成':'错误'), document.createTextNode(' '+title));
    const pre = document.createElement('div'); pre.style.whiteSpace='pre-wrap'; pre.textContent = (detail||'').slice(0, 4000);
    d.append(h, pre); els.log.prepend(d);
  }
  function toast(msg){ alert(msg); }

  // ---------- Helpers ----------
  function getCurrent(){ return workflows.find(w=>w.id===currentId) || null; }
  function persist(){ save('pwf-workflows-v1', workflows.map(w=>({ ...w, config: { ...w.config, apiKey: (w.persistKey? w.config.apiKey: '') } }))); }

  // ---------- Init ----------
  if(!workflows.length){ workflows=[newWorkflow()]; currentId=workflows[0].id; persist(); }
  renderAll();
})();

