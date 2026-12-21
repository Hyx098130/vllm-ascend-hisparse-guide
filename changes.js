(() => {
  const form = document.getElementById('filters');
  const query = document.getElementById('query');
  const topic = document.getElementById('topic');
  const status = document.getElementById('status');
  const total = document.getElementById('total');
  const results = document.getElementById('results');
  const empty = document.getElementById('empty');
  const rows = [...document.querySelectorAll('#prs tbody tr')].map(row => ({
    row,
    text: [row.textContent, row.querySelector('a').title, row.dataset.repo].join(' ').toLowerCase(),
  }));

  function matchesTopic(data) {
    const qwen = data.topic.startsWith('qwen');
    if (topic.value === 'qwen') return qwen;
    if (topic.value === 'general') return !qwen;
    return !topic.value || data.topic === topic.value;
  }

  function matchesStatus({repo, branch, state}) {
    switch (status.value) {
      case 'main': return repo === 'ascend' && branch === 'main' && state === 'merged';
      case 'release': return branch.startsWith('releases/') && state === 'merged';
      case 'active': return state === 'open' || state === 'draft';
      case 'core': return repo === 'core';
      default: return !status.value || state === status.value;
    }
  }

  const controls = {topic, status, q: query};
  function filter() {
    const words = query.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const {row, text} of rows) {
      const show = matchesTopic(row.dataset) && matchesStatus(row.dataset)
        && words.every(word => text.includes(word));
      row.hidden = !show;
      if (show) count++;
    }
    total.value = '显示 ' + count + ' / ' + rows.length + ' 条';
    results.hidden = count === 0;
    empty.hidden = count !== 0;

    // 保留演示传入的 from 页码，筛选后的链接可直接分享。
    const url = new URL(location.href);
    for (const [key, control] of Object.entries(controls)) {
      const value = control.value.trim();
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (location.protocol !== 'file:' && url.href !== location.href) {
      history.replaceState(history.state, '', url);
    }
  }

  const params = new URLSearchParams(location.search);
  for (const [key, control] of Object.entries(controls)) {
    control.value = params.get(key) || '';
    if (control.selectedIndex === -1) control.selectedIndex = 0;
  }
  form.addEventListener('input', filter);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', event => {
    event.preventDefault();
    for (const control of Object.values(controls)) control.value = '';
    filter();
  });
  form.hidden = false;
  filter();
})();
