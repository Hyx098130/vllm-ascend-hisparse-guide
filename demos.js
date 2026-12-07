(() => {
  const style = document.createElement('style');
  style.textContent = `
    :is(#decode-demo, #capacity-demo) { color: var(--text, #33465d); font-variant-numeric: tabular-nums; }
    #decode-demo { display: grid; gap: .7rem; }
    #decode-demo .hd-toolbar { display: flex; gap: .7rem 1.2rem; align-items: center; flex-wrap: wrap; }
    #decode-demo .hd-buttons { display: flex; flex-wrap: wrap; gap: .3rem; }
    #decode-demo .hd-buttons button {
      background: var(--surface, white); color: var(--accent-deep, #10436d);
      border: 1px solid var(--line, #d2deeb); border-radius: .48rem;
      min-height: 2.75rem; padding: .3rem .8rem; cursor: pointer; font-weight: 650;
    }
    #decode-demo .hd-buttons button[aria-pressed=true] {
      background: var(--accent-deep, #10436d); color: white; border-color: transparent;
    }
    #decode-demo .hd-forward { font-size: .93rem; }
    #decode-demo .hd-lanes { display: grid; grid-template-columns: 1fr 1.3fr; gap: .65rem; }
    #decode-demo .hd-lane {
      min-width: 0; background: var(--surface, white); border: 1px solid var(--line, #d2deeb);
      border-radius: .75rem; padding: .75rem .9rem; display: grid; align-content: start; gap: .45rem;
    }
    #decode-demo .hd-lane h3 { margin-bottom: .18rem; }
    #decode-demo .hd-row { display: grid; grid-template-columns: minmax(7.4rem, 1fr) 1fr; align-items: center; gap: .35rem; }
    #decode-demo .hd-row > span:first-child { font-size: .875rem; color: var(--muted, #556a81); }
    #decode-demo .hd-positions { display: flex; flex-wrap: wrap; gap: .24rem; align-items: center; }
    #decode-demo .hd-position {
      min-width: 2.15rem; padding: .1rem .34rem; background: var(--accent-soft, #e7f3fd);
      border-radius: .3rem; color: var(--accent-deep, #10436d); text-align: center; font-weight: 700;
    }
    #decode-demo .hd-position.is-refill { color: var(--amber, #80450b); background: #ffeedc; }
    #decode-demo .hd-position.is-evicted { color: var(--muted, #556a81); background: #f0f4f9; text-decoration: line-through; }
    #decode-demo .hd-position.is-empty { color: var(--muted, #556a81); background: #f0f4f9; font-weight: 400; }
    #decode-demo .hd-note { font-size: .875rem; color: var(--muted, #556a81); }
    #decode-demo .hd-cache { border-top: 1px solid var(--line, #d2deeb); padding-top: .55rem; margin-top: .15rem; }
    #decode-demo .hd-cache-state { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .55rem; }
    #decode-demo .hd-cache-group { display: grid; gap: .18rem; }
    #decode-demo .hd-cache-group > span:first-child { font-size: .8rem; color: var(--muted, #556a81); }
    #capacity-demo .hd-capacity {
      display: grid; gap: .8rem; padding: .95rem; background: var(--surface, white);
      border: 1px solid var(--line, #d2deeb); border-radius: .75rem;
    }
    #capacity-demo .hd-range-label { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem; font-weight: 650; }
    #capacity-demo .hd-range-label output { color: var(--accent-deep, #10436d); }
    #capacity-demo input[type=range] { width: 100%; min-height: 2rem; margin: 0; accent-color: var(--accent, #075e9b); }
    #capacity-demo .hd-range-endpoints { display: flex; justify-content: space-between; font-size: .85rem; color: var(--muted, #556a81); }
    #capacity-demo .hd-bar { display: flex; background: #e9f2f9; overflow: hidden; border-radius: .35rem; height: .82rem; }
    #capacity-demo .hd-hit-fill { background: var(--accent, #075e9b); }
    #capacity-demo .hd-refill-fill { background: #eda75a; }
    #capacity-demo .hd-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem .9rem; margin: 0; }
    #capacity-demo .hd-stats dt { color: var(--muted, #556a81); font-size: .875rem; }
    #capacity-demo .hd-stats dd { margin: .1rem 0 0; font-weight: 750; font-size: clamp(1.15rem, 2.6vw, 1.85rem); line-height: 1.12; color: var(--ink, #102239); }
    #capacity-demo .hd-stats .hd-hit-value { color: var(--accent-deep, #10436d); }
    #capacity-demo .hd-stats .hd-miss-value { color: var(--amber, #80450b); }
    #capacity-demo .hd-note { font-size: .875rem; color: var(--muted, #556a81); }
    @media (max-width: 660px) { #decode-demo .hd-lanes { grid-template-columns: 1fr; } }
    @media (max-width: 360px) { #decode-demo .hd-lane { padding-inline: .6rem; } }
  `;
  document.head.append(style);

  const decode = document.getElementById('decode-demo');
  if (decode) {
    const first = { input: 12, selected: [2, 7, 12], resident: 12, hot: 7, refill: 2, slots: [4, 7, null], replacedSlot: 2 };
    const second = { input: 13, selected: [2, 5, 13], resident: 13, hot: 2, refill: 5, slots: [4, 7, 2], replacedSlot: 0 };
    const steps = [first, second];
    decode.innerHTML = `
      <div class="hd-toolbar">
        <div class="hd-buttons" role="group" aria-label="Decode 步骤">
          <button type="button" aria-pressed="true">第 1 步</button>
          <button type="button" aria-pressed="false">第 2 步</button>
        </div>
        <p class="hd-forward" data-hd="forward"></p>
      </div>
      <div class="hd-lanes">
        <section class="hd-lane" aria-labelledby="hd-off-title">
          <h3 id="hd-off-title">关闭 HiSparse</h3>
          <div class="hd-row"><span>从 HBM 读取</span><span class="hd-positions" data-hd="baseline"></span></div>
          <div class="hd-row"><span>Host → NPU</span><strong>0 行</strong></div>
          <p class="hd-note">所有历史主 KV 都在 NPU 上。</p>
        </section>
        <section class="hd-lane" aria-labelledby="hd-on-title">
          <h3 id="hd-on-title">开启 HiSparse</h3>
          <div class="hd-row"><span>Resident 命中</span><span class="hd-positions" data-hd="resident"></span></div>
          <div class="hd-row"><span>Hot 命中</span><span class="hd-positions" data-hd="hot"></span></div>
          <div class="hd-row"><span>Host → Hot · 1 行</span><span class="hd-positions" data-hd="refill"></span></div>
          <div class="hd-cache">
            <div class="hd-cache-state">
              <div class="hd-cache-group"><span>回填前 Hot</span><span class="hd-positions" data-hd="before"></span></div>
              <span aria-hidden="true">→</span>
              <div class="hd-cache-group"><span>回填后 Hot</span><span class="hd-positions" data-hd="after"></span></div>
            </div>
            <p class="hd-note" data-hd="note" role="status" aria-atomic="true"></p>
          </div>
        </section>
      </div>`;

    const buttons = Array.from(decode.querySelectorAll('button'));
    const slots = Object.fromEntries(Array.from(decode.querySelectorAll('[data-hd]'), element => [element.dataset.hd, element]));
    function position(value, state = '') {
      const chip = document.createElement('span');
      chip.className = `hd-position ${value === null ? 'is-empty' : state}`.trim();
      chip.textContent = value === null ? '空' : `#${value}`;
      return chip;
    }

    function showStep(index) {
      const step = steps[index];
      const displaced = step.slots[step.replacedSlot];
      buttons.forEach((button, buttonIndex) => button.setAttribute('aria-pressed', String(index === buttonIndex)));
      slots.forward.textContent = `输入 #${step.input}，预测 #${step.input + 1} · Top‑3 选中 ${step.selected.map(value => `#${value}`).join('、')}`;
      slots.baseline.replaceChildren(...step.selected.map(value => position(value)));
      slots.resident.replaceChildren(position(step.resident));
      slots.hot.replaceChildren(position(step.hot));
      slots.refill.replaceChildren(position(step.refill, 'is-refill'));
      slots.before.replaceChildren(...step.slots.map((value, slot) => position(value, slot === step.replacedSlot ? 'is-evicted' : '')));
      slots.after.replaceChildren(...step.slots.map((value, slot) => slot === step.replacedSlot ? position(step.refill, 'is-refill') : position(value)));
      slots.note.textContent = displaced === null
        ? `第 1 步把 #${step.refill} 回填到空槽，下一步可以直接命中。`
        : `第 2 步命中上一轮回填的 #${step.hot}。Hot 淘汰 #${displaced}，Host 仍保有其副本。`;
    }

    buttons.forEach((button, index) => button.addEventListener('click', () => showStep(index)));
    showStep(0);
  }

  const capacity = document.getElementById('capacity-demo');
  if (capacity) {
    const topK = 2048;
    capacity.innerHTML = `
      <div class="hd-capacity">
        <div>
          <div class="hd-range-label">
            <label for="hd-hit-range">本步 NPU 命中率</label>
            <output for="hd-hit-range" data-hd="rate"></output>
          </div>
          <input id="hd-hit-range" type="range" min="0" max="${topK}" step="128" value="1536" aria-describedby="hd-capacity-scope">
          <div class="hd-range-endpoints" aria-hidden="true"><span>0% 命中</span><span>100% 命中</span></div>
        </div>
        <div class="hd-bar" aria-hidden="true">
          <span class="hd-hit-fill"></span><span class="hd-refill-fill"></span>
        </div>
        <dl class="hd-stats">
          <div><dt>Top‑K 选中</dt><dd>2,048 行</dd></div>
          <div><dt>NPU 命中</dt><dd class="hd-hit-value"></dd></div>
          <div><dt>Host → NPU</dt><dd class="hd-miss-value"></dd></div>
        </dl>
        <p id="hd-capacity-scope" class="hd-note">单请求、单层、单查询的行数示意。回搬行数等于选中行数减命中行数。</p>
      </div>`;

    const slider = capacity.querySelector('input');
    const rate = capacity.querySelector('[data-hd=rate]');
    const hitFill = capacity.querySelector('.hd-hit-fill');
    const missFill = capacity.querySelector('.hd-refill-fill');
    const hitValue = capacity.querySelector('.hd-hit-value');
    const missValue = capacity.querySelector('.hd-miss-value');
    const format = new Intl.NumberFormat('zh-CN');
    function showMisses() {
      const hits = slider.valueAsNumber;
      const misses = topK - hits;
      const percent = 100 * hits / topK;
      const percentText = `${format.format(percent)}%`;
      rate.textContent = percentText;
      hitFill.style.width = `${percent}%`;
      missFill.style.width = `${100 - percent}%`;
      hitValue.textContent = `${format.format(hits)} 行`;
      missValue.textContent = `${format.format(misses)} 行`;
      slider.setAttribute('aria-valuetext', `命中率 ${percentText}，命中 ${format.format(hits)} 行，回搬 ${format.format(misses)} 行`);
    }

    slider.addEventListener('input', showMisses);
    showMisses();
  }
})();
