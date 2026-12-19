function mountDrawLab(box,id,current) {
  const self=id===cloud.uid;
  const fields={seconds:'在线时间（秒）',gpu:'GPU',tokens:'Token',lifetime:'累计 Token',pulls:'总抽卡数',stage:'评测关卡',rebirths:'重生次数',leaks:'权重泄露数量'};
  box.innerHTML=`<p class="note" role="status"></p><form class="admin-tools">
    <label>筛选模型<input class="input" type="search" name="query" placeholder="模型名、ID 或稀有度"></label>
    <label>下一张<select class="input" name="model" required></select></label>
    <label>变体<select class="input" name="variant"></select></label>
    <button class="btn small">设定下一抽</button><button class="btn ghost small" type="button" data-clear>取消指定</button>
    <button class="btn ghost small" type="button" data-read>刷新</button></form>
    ${self?`<form class="admin-tools"><label>我的属性<select class="input" name="attr"></select></label>
    <label>设为<input class="input" type="number" min="0" step="any" required name="amount"></label>
    <button class="btn small">保存属性</button></form>`:''}`;
  const [form,attrs]=box.querySelectorAll('form'), line=box.querySelector('[role=status]');
  const {query,model,variant}=form.elements;
  variant.replaceChildren(...VARIANTS.map((v,i)=>new Option(v.name,i)));
  query.oninput=()=>{
    const text=query.value.trim().toLowerCase();
    model.replaceChildren(...MODELS.filter(m=>`${TIERS[m.t].id} ${m.n} ${m.id}`.toLowerCase().includes(text)).map(m=>new Option(`${TIERS[m.t].id} · ${m.n}`,m.id)));
    if(!model.length) model.add(new Option('没有匹配模型',''));
  };
  let busy=false, seconds=0;
  async function run(op,args={}) {
    if(busy || !current()) return;
    busy=true; line.textContent='同步中…';
    const buttons=box.querySelectorAll('button'); buttons.forEach(b=>b.disabled=true);
    try {
      if(op==='edit') {
        if(!await syncAccount(true) || !current()) throw Error('SYNC');
        labEditing=true; args.p_revision=account.revision;
      }
      const d=unwrap(await cloud.board.client.rpc('frontier_admin_lab',{p_player:id,p_action:op,...args}));
      if(self && cloud.uid===id) {
        observeTicket(id,d);
        seconds=d.seconds;
        if(op==='edit') {
          account.revision=d.revision; account.retry=null;
          const k=args.p_key;
          if(k==='pulls') S.stats.pulls=d.value;
          else if(k!=='seconds') S[k]=d.value;
          invalidate(); saveLocal(); renderActive(true);
        }
      }
      if(!current()) return;
      const q=d.drawTicket;
      line.textContent=(op==='edit'?'属性已保存。':'')+(q?.id && (!self || q.id!==S.drawReceipt) ? `待抽：${modelById(q.model)?.n} · ${VARIANTS[q.variant].name}` : '暂无待抽卡');
      if(attrs && op!=='set') attrs.elements.attr.onchange();
    } catch(e) {
      line.textContent=missingWorldRPC(e)?'请先执行管理实验室增量 SQL。':e.message==='LAB_RANGE'?'数值超出范围或需要整数。':'未确认操作，请刷新核对云档。';
    } finally {
      if(op==='edit') labEditing=false;
      busy=false; buttons.forEach(b=>b.disabled=false);
    }
  }
  form.onsubmit=e=>{e.preventDefault(); if(model.value && confirm(`为 ${adminTargetName} 设定下一抽：${model.selectedOptions[0].text} · ${variant.selectedOptions[0].text}？`)) run('set',{p_model:model.value,p_variant:+variant.value});};
  box.querySelector('[data-clear]').onclick=()=>run('clear');
  box.querySelector('[data-read]').onclick=()=>run('read');
  if(attrs){
    const {attr,amount}=attrs.elements;
    attr.replaceChildren(...Object.entries(fields).map(([k,v])=>new Option(v,k)));
    attr.onchange=()=>{amount.value=attr.value==='seconds'?seconds:attr.value==='pulls'?S.stats.pulls:S[attr.value];};
    attrs.onsubmit=e=>{e.preventDefault(); if(confirm(`将${fields[attr.value]}设为 ${amount.value}？`)) run('edit',{p_key:attr.value,p_value:amount.valueAsNumber});};
  }
  box.closest('details').addEventListener('toggle',e=>{if(e.target.open){if(!model.length) query.oninput(); run('read');}});
}
