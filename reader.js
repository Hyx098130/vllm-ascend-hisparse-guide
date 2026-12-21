(() => {
  const from = Number(new URLSearchParams(location.search).get('from'));
  const back = document.getElementById('back');
  if (back && Number.isInteger(from) && from > 0 && from <= 24) back.href = 'index.html#slide=' + from;
  document.querySelectorAll('.table-wrap').forEach(box => {
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    const title = box.closest('section')?.querySelector('h2')?.textContent || '对照表';
    box.setAttribute('aria-label', title + '，窄屏可横向滚动');
  });
  document.querySelectorAll('pre').forEach(pre => {
    if (!navigator.clipboard) return;
    const raw = pre.textContent.trim();
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = '复制';
    copy.className = 'copy';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(raw);
        copy.textContent = '已复制';
      } catch {
        copy.textContent = '请手动复制';
      }
      setTimeout(() => copy.textContent = '复制', 1800);
    };
    pre.prepend(copy);
  });
  const end = document.createElement('div');
  end.className = 'end-links';
  end.innerHTML = '<a href="index.html#slide=2">演示目录</a><a href="details.html">原理与源码</a><a href="compatibility.html">部署限制</a><a href="qsa.html">Qwen3.8 专题</a><a href="qwen4.html">Qwen4 专题</a><a href="changes.html">PR 索引</a><a href="#">回到顶部 ↑</a>';
  document.querySelector('main').append(end);
  function mark() {
    for (const a of document.querySelectorAll('nav a[href^="#"]')) {
      if (a.hash === location.hash) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  window.addEventListener('hashchange', mark);
  mark();
})();
