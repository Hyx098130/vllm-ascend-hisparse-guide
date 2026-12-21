(() => {
  const $ = id => document.getElementById(id);
  const slides = [...document.querySelectorAll('.slide')];
  const toc = $('toc');
  for(const table of document.querySelectorAll('table')){
    const headers=[...table.querySelectorAll('thead th')].map(th=>th.textContent);
    for(const cell of table.querySelectorAll('tbody td'))cell.dataset.col=headers[cell.cellIndex];
  }
  let page = 0;
  const dots = slides.map((slide,i) => {
    const a = document.createElement('a');
    a.href = '#slide='+(i+1);
    a.title = (i+1)+' · '+slide.dataset.label;
    a.setAttribute('aria-label',a.title);
    if (i && slide.dataset.stage!==slides[i-1].dataset.stage) a.className='separate';
    $('dots').append(a);
    return a;
  });
  function display() {
    const requested = Number(/^#slide=(\d+)$/.exec(location.hash)?.[1])||1;
    page = Math.min(Math.max(requested,1),slides.length);
    const active = slides[page-1];
    slides.forEach((s,i)=>s.hidden=i!==page-1);
    const mark = (el,on) => on ? el.setAttribute('aria-current','page') : el.removeAttribute('aria-current');
    dots.forEach((a,i)=>mark(a,i===page-1));
    document.querySelectorAll('#stages a').forEach(a=>mark(a,a.dataset.stage===active.dataset.stage));
    toc.querySelectorAll('a').forEach(a=>mark(a,a.hash==='#slide='+page));
    $('changes').href = 'changes.html?from='+page;
    $('previous').disabled=page===1;
    $('next').disabled=page===slides.length;
    $('page').textContent=String(page).padStart(2,'0')+' / '+slides.length;
    document.title=active.dataset.label+' · HiSparse｜vLLM-Ascend';
    document.documentElement.style.setProperty('--position',100*page/slides.length+'%');
    window.scrollTo(0,0);
  }
  function go(target) {
    if(target>=1 && target<=slides.length) location.hash='slide='+target;
  }
  function menu() {
    toc.showModal();
    toc.querySelector('[aria-current]')?.focus({preventScroll:true});
    toc.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  }
  $('all').onclick=menu;
  $('previous').onclick=()=>go(page-1);
  $('next').onclick=()=>go(page+1);
  toc.addEventListener('click',e=>{
    if(e.target.closest('a')) toc.close();
    if(e.target===toc){
      const {left,right,top,bottom}=toc.getBoundingClientRect();
      if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)toc.close();
    }
  });
  window.addEventListener('hashchange',()=>{if(toc.open)toc.close();display()});
  document.addEventListener('keydown',e=>{
    if(toc.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
       e.target.closest('input,select,textarea,[contenteditable],.scroll:focus'))return;
    const commands={ArrowLeft:page-1,ArrowRight:page+1,Home:1,End:slides.length};
    if(Object.hasOwn(commands,e.key)){
      e.preventDefault();
      go(commands[e.key]);
    }
    if(e.key.toLowerCase()==='m')menu();
  });
  let touch;
  $('deck').addEventListener('touchstart',e=>{
    touch=e.touches.length===1&&!e.target.closest('a,button,input,.scroll,.tabs')?e.touches[0]:null;
  },{passive:true});
  $('deck').addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX, dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>80 && Math.abs(dx)>2*Math.abs(dy))go(page+(dx<0?1:-1));
    touch=null;
  },{passive:true});
  display();
})();
