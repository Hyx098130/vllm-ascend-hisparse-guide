(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const chip = (s, c='') => '<span class="chip '+c+'">'+s+'</span>';
  const cells = (ids, c='') => ids.map(n=>chip(n==='–'?n:'#'+n,typeof c==='function'?c(n):c)).join('');
  const note = s => '<p class="note">'+s+'</p>';
  const call = s => '<div class="call">'+s+'</div>';
  const panel = (body,c='') => '<article class="panel '+c+'">'+body+'</article>';
  const dual = (a,b) => '<div class="dual">'+a+b+'</div>';
  const flow = (...a) => '<div class="flow">'+a.map(x=>'<b>'+x+'</b>').join('<i>→</i>')+'</div>';
  const heading = (k,h) => '<p class="mini">'+k+'</p><h3>'+h+'</h3>';
  const badge = (s,c='hot') => '<span class="badge '+c+'">'+s+'</span>';
  const line = (t,v) => '<div class="kv"><b>'+t+'</b><div>'+v+'</div></div>';
  const pr = n => '<a class="pr" href="https://github.com/vllm-project/vllm-ascend/pull/'+n+'" target="_blank" rel="noopener">#'+n+' ↗</a>';
  const num = n => n.toLocaleString('en-US');
  function tabs(id,draw,start=0) {
    const buttons = [...$(id).querySelectorAll('button')];
    function select(i) {
      buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
      const result = draw(i);
      const target = $(id+'-view');
      if (target) target.innerHTML = result;
    }
    buttons.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
    select(start);
  }
  let filled = false;
  $('cover-fill').onclick = () => {
    filled = !filled;
    $('cover-status').textContent = filled?'#2 已进入 Hot，3 行就绪':'只需搬回 #2';
    $('hit').textContent = filled?'已补齐':'复用';
    $('arrival').className = filled?'host arrived':'empty';
    $('arrival').textContent = filled?'2':'–';
    $('cover-fill').textContent = filled?'重置':'执行回填';
  };

  tabs('decode', i=>{
    const steps = [
      ['设备常规缓存','把本轮输入 token 的主 KV 写到常规设备页。','写入 Resident','连接器按执行顺序把新增的有效行镜像到 Host，保留设备上的可用副本。','当前输入 token 与整轮结束后采样的下一个 token 相差一步。'],
      ['在 NPU 上选位置','Indexer 对可见历史打分，得到逻辑索引。','在 NPU 上选位置','活跃索引仍在设备上。索引器使用相同的选择规则。','教学示例选中 #15、#7、#2。此时还不知道每个位置最终从哪儿读取。'],
      ['用设备页表查找','完整历史主 KV 都在设备上，直接计算三个物理位置。','先查 Resident，再查 Hot','两类设备缓存均未命中的 #2，从 Host 补进 Hot。','多出来的工作包括查找、去重、选择可替换槽位和搬运缺失行。'],
      ['按选中位置计算','对相同三个逻辑位置的 K/V 计算注意力。','按解析结果计算','标准路径等回填完成，再根据物理行号计算。符合条件的融合实现可以在算子内读 Host。','可见范围和选择预算不变。不同内核与浮点计算顺序仍可能使结果出现差异。'],
      ['整轮前向完成','全部层完成后，模型根据 logits 生成下一个 token。','整轮前向完成','执行同样的采样规则。设备映射和 Hot 内容可在后续步骤继续使用。','采样发生在整个模型前向之后，不在单个注意力层里。']
    ][i];
    const strip=(on)=>i===0?line('新增行',chip('#15',on?'res':'')):i===4?line('下一轮',chip('token t+1','res')):line(i===1?'逻辑位置':'数据来源',i===1?cells([15,7,2]):on?chip('15 · R','res')+chip('7 · H','hot')+chip('2 · 回填','host'):cells([15,7,2],'res'));
    return dual(panel(heading('关闭 HiSparse',steps[0])+strip(false)+'<p>'+steps[1]+'</p>'),panel(heading('开启 HiSparse',steps[2])+strip(true)+'<p>'+steps[3]+'</p>','tint'))+call(steps[4]);
  });

  tabs('life', i=>{
    const [title,text,foot] = [
      ['刚写好的页留在设备上','当前行可以直接被注意力读取。Host 镜像仍可能在传输中。','镜像写回的方向是 NPU → Host。此时还不能依赖尚未完成的 Host 副本。'],
      ['Host 和设备上都有副本','这页已写满并且镜像完成。只要设备有空间，旧页仍可继续命中。','Resident 的跨度随设备空间和请求状态变化，不能用固定的最近 N 个 token 推断。'],
      ['设备空间趋紧，申请 Hot','设备空闲块低于水位或请求达到准入窗口时，调度器申请 Hot。分到之前仍保护原页。','Hot 是回填所需的工作空间。一个请求可以先全部驻留，稍后才需要 Hot。'],
      ['封口页可以让出空间','请求已有 Hot。已经同步到 Host 且符合回收条件的页解除固定，设备块可以再分配。','解除固定不等于立即擦除。页还没被复用、映射仍有效时，仍然可能命中。'],
      ['旧设备位置被别的页占用','原来的页表映射失效。如果本步重新选中 P₀ 的某行，先查 Hot，缺失再从 Host 回填。','回填粒度是一行。Host 镜像继续保留，Hot 槽位以后还可被替换。']
    ][i];
    return dual(panel(heading('跟踪 P₀ · 由左到右为时间顺序','设备页与 Host 镜像')+
      line('设备页',chip(i===4?'其他页':'P₀',i===4?'':'res')+chip('P₁','res')+chip('尾页','res'))+
      line('Host',chip(i?'P₀ 完成':'写回中','host'))+
      line('Hot',badge(['未分配','未分配','已申请','已分配','可回填'][i],i>2?'hot':''))),
      panel(heading('第 '+(i+1)+' 个状态',title)+'<p>'+text+'</p>','tint'))+call(foot);
  });

  tabs('sim',i=>{
    const query=[[15,7,2],[16,2,7],[17,2,4]][i];
    const resident=query[0];
    const before=[[4,7],[7,2],[7,2]][i], after=[[7,2],[7,2],[2,4]][i];
    const misses=query.filter(n=>n!==resident&&!before.includes(n));
    const reason=['#7 还会用到，先保护它。淘汰 #4，把 Host 的 #2 放进空出的槽位。','#2 刚在上一步进入 Hot，和 #7 都命中。本轮无需从 Host 回填。','#4 在第一步被淘汰，现在重新被选中。保留 #2，移除本步不用的 #7。'][i];
    return dual(panel(heading('同一层 · Top-3','本轮选中的逻辑行')+
      line('Resident',chip('#'+resident,'res')+' 直接读')+
      line('Hot 命中',cells(query.filter(n=>before.includes(n)),'hot'))+
      line('需回填',misses.length?cells(misses,'host'):'<b>0 行</b>')),
      panel(heading('Hot · 两个槽位',misses.length?'从 Host 搬回 1 行':'复用两行，零回填')+
      line('开始时',cells(before,'hot'))+line('结束时',cells(after,n=>misses.includes(n)?'host':'hot'))+
      note('按从旧到新排列。橙色表示本步刚回填。'),'tint'))+call(reason);
  });
  function updateTraffic(){
    const r=+$('resident').value;
    $('hot').max=2048-r;
    const h=+$('hot').value, b=+$('bytes').value, m=2048-r-h;
    ['resident','hot','bytes'].forEach(id=>$(id+'-out').textContent=num(+$(id).value));
    $('traffic').innerHTML=heading('本步回填 · 有效载荷',num(2048)+' − '+num(r)+' − '+num(h)+' = '+num(m)+' 行')+
      '<div class="number">'+num(m*b/1024)+' <small>KiB</small></div><div class="meter">'+[r,h,m].map((v,i)=>'<i style="width:'+v/2048*100+'%"></i>').join('')+'</div>'+
      '<div class="tags">'+chip('Resident '+r,'res')+chip('Hot '+h,'hot')+chip('缺失 '+m,'host')+'</div>'+
      note('按选中位置计算的设备命中比例 '+((r+h)*100/2048).toFixed(1)+'%。服务计数器对重复行的统计口径另见指标说明。');
  }
  ['resident','hot','bytes'].forEach(id=>$(id).oninput=updateTraffic);
  updateTraffic();

  tabs('union',i=>{
    const qs = [[[2,4,8]],[[2,4,8],[4,8,9]],[[2,4,8],[4,8,9],[2,8,12],[9,12,13]],[[2,4,8],[3,6,7],[10,11,12],[13,14,15]]][i];
    const rows=[...new Set(qs.flat())].sort((a,b)=>a-b);
    return dual(panel(heading('示意 · 每条 Query 选 3 行','本轮校验')+qs.map((q,j)=>line('Q'+j,cells(q,n=>qs.flat().filter(o=>o===n).length>1?'res':''))).join('')),
      panel(heading('假设这些行都不在设备上',qs.length*3+' 次引用，回填 '+rows.length+' 行')+'<div class="tags">'+cells(rows,'hot')+'</div>'+note('左侧蓝色为重复位置。求并集后，每个不同位置只需从 Host 读取一次。'),'tint'))+
      call('真实例子　Top-K 为 2,048，MTP3 最多有 4 条验证查询，完全不重叠时并集上界是 8,192 行。Hot 还要满足后端对齐和片上空间要求。');
  },2);

  const bars=(labels,values,decimals=1)=>{
    const max=Math.max(...values);
    return '<div class="bars">'+values.map((v,i)=>'<div class="barrow"><span>'+labels[i]+'</span><div><i style="width:'+(v*100/max)+'%"></i></div><b>'+v.toFixed(decimals)+'</b></div>').join('')+'</div>';
  };
  tabs('throughput',i=>{
    const [rate,latency,why]=[
      [[25.8,25.1],[38.79,39.88],'1 条请求放得下。释放的显存暂时没有换来额外并发，开启后吞吐低 2.7%。'],
      [[27.5,43.8],[36.31,45.64],'基线分两批执行。开启后同一批能跑两条，合计吞吐高 59.0%，每条等待更久。'],
      [[48.1,79.7],[41.54,50.21],'关闭时每批 2 条，开启时 4 条一起跑。总吞吐高 65.5%，单条 TPOT 同时上升。']
    ][i];
    const l=['关闭','开启'];
    return dual(panel(heading('越高越好','稳态吞吐 · token/s')+bars(l,rate)),panel(heading('越低越好','稳态 TPOT · ms/token')+bars(l,latency,2)))+
      call(why)+note('PR 作者测试 · 16 个 A3 设备，GLM-5.3 W8A8C8，DP2 × TP8，MTP5。显存利用率参数关闭 0.974、开启 0.94。结果包含批量和配置差异。');
  },2);
  function timeline(rows){
    return '<div class="timeline">'+rows.map(([title,blocks])=>'<div><small>'+title+'</small><div class="track">'+blocks.map(([name,start,len,c])=>'<b class="'+c+'" style="grid-column:'+start+' / span '+len+'">'+name+'</b>').join('')+'</div></div>').join('')+'</div>';
  }
  tabs('kernels',i=>{
    const charts=[
      [['计算流',[['选行',1,3,'res'],['解析',4,3,'res'],['注意力',10,3,'hot']]],['拷贝流',[['等待选行与解析',1,6,'fade'],['回填',7,3,'host']]]],
      [['核 0',[['选择完成',1,3,'fade'],['分片 A',4,3,'res'],['合并',7,2,'hot'],['回填与计算',9,4,'host']]],['核 1…N',[['分片 B…',4,3,'res']]]],
      [['首层',[['选择与解析',1,4,'res'],['注意力内读 Host 并写 Hot',5,8,'hot']]],['预取流',[['并行准备后续层的 KV',5,7,'host']]]]
    ][i];
    const [headingText,info]=[
      ['标准路径先准备缺失行','本层先解析命中位置，回填结束后注意力才能读取缺失行。全部命中时可省去这次回填。'],
      ['同一请求交给多个向量核','低并发时把一组查询分给多个 AIV 核，减少串行查表和求并集的时间。它优化的是解析阶段。'],
      ['在首层算注意力时准备后续层','符合条件的 950 packed C8 层，首层直接读取冷行。共享索引的后续层要取各自的 KV，并等待自己的完成事件。']
    ][i];
    return panel('<h3>'+headingText+'</h3>'+timeline(charts)+'<p>'+info+'</p>')+note(['示意仅表示依赖关系。Host 是主机 DDR，Hot 与 Resident 都在设备 HBM。','A3 优化还允许合适的私有 Host 消费端把目标模型写回与草稿执行重叠。','12 月 20 日已合入调度。仅适用特定 SFA 布局，PCP1 等条件满足时自动选择。A3 相关工作见 '+pr(26024)+' 草稿。'][i]);
  });
  tabs('pd',i=>{
    const [mode,title,path,desc,guard] = [
      ['use_layerwise = false','D 端发起读取',['P 算完待交接前缀','D 读取缺少的块','恢复并接入 Decode'],'主 KV 从 P 的设备进入 D 的 Host，Indexer 写入 D 的设备内存。导入完成后再按预算恢复设备页。','通用 SFA Pull 允许 P 端使用 DCP。D 端 PCP、DCP 均为 1。'],
      ['use_layerwise = true','P 端逐层发送',['D 先公布接收位置','P 每层就绪即写出','等待完成通知'],'一层传输时，P 可继续计算后面的层。若源缓冲要复用，先确认对应写入已经完成。','采用 D-first 代理和 eager P。官方起步示例两端同 TP，PP、PCP、DCP 均为 1。'],
      ['P 端流水并行','在每个流水段按全局层名配对',['P 的四个 PP 段','按层定位目标','D 上的完整模型'],'每个 P 段只提供自己拥有的层。Push 校验本段层是 D 层集合的子集。Pull 逐段匹配远端元数据。','普通 P 端分层不触发 HiSparse 实例自身的 PP 限制。D 端使用 PP 仍需单独适配。']
    ][i];
    return panel(heading(mode,title)+flow(...path)+'<p>'+desc+'</p>')+call(guard);
  });
  tabs('async',i=>{
    const next=i?[['请求 A/B',[['解码',1,3,'hot'],['继续解码',4,5,'hot'],['解码',9,4,'hot']]],['后台流',[['恢复 C 的页',4,5,'host']]],['新请求 C',[['等待确认',4,5,'fade'],['参与解码',9,4,'res']]]]:
      [['请求 A/B',[['解码',1,3,'hot'],['等待恢复',4,5,'fade'],['解码',9,4,'hot']]],['执行流',[['恢复 C 的页',4,5,'host']]],['新请求 C',[['等待确认',4,5,'fade'],['参与解码',9,4,'res']]]];
    return dual(panel('<h3>'+(i?'让已有请求继续生成':'长请求可能阻塞整批')+'</h3>'+timeline(next)+note('时间向右 · 示意，时长无比例关系。')),
      panel(heading('实测 · 两组均开启 HiSparse', i?'异步恢复 · 主线已合入':'原同步恢复基线')+line('平均 TPOT',i?'19.16 ms':'25.36 ms')+line('输出吞吐',i?'534.26 token/s':'438.78 token/s')+line('间隔 > 200 ms',i?'79 次':'312 次'),'tint'))+
      note('作者单轮 Push 对照 · 双机 A3，GLM-5.3 W4A8C8，两端 DP16 TP1，128K → 1K，并发 14，共 56 条。P 端本地命中 99.80%。优化同时覆盖 Pull，数字只来自 Push。');
  },1);

  function modelMap(id,n,q){
    const parent=$(id);
    const labels=Array.from({length:n},(_,i)=>'<button data-layer="'+(i+1)+'" class="'+(i%4===3?'res':'gdn')+'" aria-label="第 '+(i+1)+' 层 '+(i%4===3?'QSA':'GDN')+'">'+(i+1)+'</button>');
    parent.innerHTML=dual(panel('<div class="between"><b>文本主干 · '+n+' 层</b><div class="tags">'+chip(n*3/4+' GDN','gdn')+chip(n/4+' QSA','res')+'</div></div><div class="layers">'+labels.join('')+'</div>'+note('按第 1 层起编号。对应源码层号需减 1。')),'<article id="'+id+'-layer" class="panel tint" aria-live="polite"></article>');
    const buttons = [...parent.querySelectorAll('button')];
    function active(j){
      const sparse=j%4===0;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===j-1));
      $(id+'-layer').innerHTML=heading('第 '+j+' 层　/　'+(sparse?'稀疏注意力':'线性注意力'),sparse?'QSA · 按位置取历史 K/V':'GDN · 更新循环状态')+
        (sparse?'<p>先用压缩索引选位置，再读取真正参与注意力的主 K/V。HiSparse 可以分层管理这些历史行。</p>'+line('头数',q+' 个 Query 头 / 2 个 KV 头')+line('每头维度','256'):
        '<p>每来一个 token，更新卷积状态和循环状态。这里没有需要按 Top-K 回填的整段历史主 K/V。</p>'+line('设备保留','卷积与循环状态')+line('PD 交接','需包含对应状态'));
    }
    buttons.forEach((b,i)=>b.onclick=()=>active(i+1));
    active(4);
  }
  modelMap('map38',48,24);
  modelMap('map4',40,16);
  tabs('qsa',i=>{
    const end=4096+i;
    return dual(panel(heading('可见长度 '+num(end)+' · 位置从 0 起','先选出完整组，再展开')+
      line('示例组 7',cells([28,29,30,31],'res'))+line('示例组 91',cells([364,365,366,367],'res'))+
      line('尾部',i?cells([4096,4097,4098].slice(0,i),'host'):'无残余行')+note('完整组数 1,024，这里只展示选中的 512 组中的两组。')),
      panel(heading('本例假设用满分组预算','512 × 4 + '+i+' = '+num(2048+i)+' 行')+
      '<p>逻辑行号交给 Resolver。Decode 按物理行取数，交给融合推理注意力 FIA。Prefill 使用暂存页和 GBSA。</p>'+note('尾部最多 3 行。无效或越界槽位应屏蔽，不应当成真实访问。'),'tint'))+call('2,048 指分组展开后的 token 预算。既不能把它算成 2,048 个组，也不能把展开行数当成 Host 回填数。');
  },3);
  tabs('pp',i=>{
    const [p,d,parts,proof,foot]=[
      ['TP2 · PP2 · DP1','TP2 · PP1 · DP2',['PP0','PP1'],'A5 分支实测，两种传输各通过 8/8 条长文密钥检索。两端 MTP3，D 端回放 Decode 图。','BF16 已合入。实测发生在补充页覆盖检查之前，不能替代合入版本上的全量精度验证。'],
      ['TP2 · PP4 · DP1','TP2 · PP1 · DP4',['12 层','13 层','13 层','10 层'],'A3 使用四段不等长流水。Pull 和 Push 各通过 4 个功能请求，包含约 11K 与 45K 的长文检索。','开放 PR #27103，W4A8 权重、BF16 KV、MTP3 和 Decode 图。传输有完成记录，未提供这套配置的完整吞吐或精度集。'],
      ['TP2 · PP4 · DP1','TP2 · PP2 · DP2',['PP0','PP1','PP2','PP3'],'D 也切成两个流水段。各段保留自己的 Host 池，调度容量受最紧张的段限制。A3 分支有真实传输记录。','开放 PR #27104 依赖 #27103，额外处理 Core 的 PP 检查。当前主线启用 HiSparse 的 D 端仍要求 PP1。']
    ][i];
    return dual(panel(heading('普通 Prefill',p)+'<div class="partitions">'+parts.map(t=>'<b>'+t+'</b>').join('')+'</div><div class="down">↓　按层匹配，路由到对应副本</div>'+heading('HiSparse Decode',d)),
      panel(heading(i?'开放分支 · A3':'主线功能 · A5','Pull 和逐层 Push')+'<p>'+proof+'</p>'+note(foot),'tint'));
  },1);
  tabs('paths',i=>{
    const [n,s,title,content,other,scope]=[
      [23998,'主线已合入','BF16 KV · 两种方向','Pull 写入各 rank 的 Host 后按 token 重排。Push 直接写 token 行，要求 K/V 平面分开、每 rank 一个 KV 头。','同 TP 起步','两端 PCP1、DCP1，D 端 PP1。P 端普通 QSA，D 端 HiSparseConnector 在 MooncakeConnectorV2 前面。'],
      [25586,'草稿','C8 · 仅 MemFabric Pull','A3 INT8 和 A5 MXFP8 需要相应校准权重。D 端导入 K、V 及动态 K 缩放信息，保留校准后的 V 缩放信息。','PP4 属于单测覆盖','同 TP，PCP1、DCP1，建议从 PP1 和 eager 起步。P TP2 × PP4 的模拟页面测试不代表完整 NPU 服务已验证。'],
      [24058,'草稿','混部 · PCP2 与整块池化','早期 A5 TP2 × PCP2，清本地前缀后，图模式加 MTP3 的 11,649 个输入 token 中，11,648 个从外部恢复。','检查循环状态','该案例整块对齐 896 token。没有合适的 GDN 检查点时，前缀仍可能重算。草稿最新修订尚未复测。'],
      [27370,'草稿','异 TP · 仅 Pull','按 KV 头选择来源副本，覆盖 TP1、TP2、TP4 的多种组合。TP1 包含两个 KV 头，要分别写入匹配的位置。','覆盖范围有限','A5 关闭 MTP 和前缀缓存，重构前通过 88 条口令找回测试。重构后仅复测 TP1→2 和 TP2→1，共 16 条通过。未覆盖逐层 Push。']
    ][i];
    return dual(panel(heading(s+'　'+pr(n),title)+'<p>'+content+'</p>'),panel(heading('使用边界',other)+'<p>'+scope+'</p>','tint'))+
      call('W4A8 描述模型权重与激活。主 KV 的 BF16、INT8 或 MXFP8，以及 Indexer 的存储格式，要分别核对。');
  });
  tabs('qbench',i=>{
    const v=i?[4.6379,4.4509,4.7736]:[11.3446,11.7961,12.3481];
    return dual(panel(heading('TPOT · ms/token，越低越好',i?'MTP3 校验':'普通单步 Decode')+bars(['关闭','开 · 全驻留','开 · 有回填'],v,4)),
      panel(heading('如何比较',i?'接受率影响每次事件的产出':'先分清是否发生了 Host 读取')+'<p>'+(i?'全驻留时 TPOT 低于关闭结果，但事件间隔从 15.23 增至 15.94 ms。一次事件产出更多 token，也能使平均 TPOT 下降。':'全驻留相对关闭的 TPOT 增加约 4%。回填场景额外收紧了设备块预算，缺少同预算的关闭对照。')+'</p>','tint'))+
      note('实测来自 #23997 指定修订，取解码中间 80% 的重叠窗口。两档使用不同服务器，MTP3 有测试专用的锁页内存处理。最终实现统一使用 Resolver 和 FIA。');
  });
  let ctx=131072;
  function capacity(){
    const batch=+$('batch').value;
    $('batch-out').textContent=batch;
    const size=layers=>ctx*batch*layers*1024/2**30;
    const labels=ctx>262144?['Qwen4']:['Qwen3.8','Qwen4'];
    $('capacity').innerHTML=heading('每个 TP rank · 仅主 KV','历史载荷合计 · GiB')+
      bars(labels,ctx>262144?[size(10)]:[size(12),size(10)],4)+
      note(ctx>262144?'Qwen3.8 公开配置的上限是 262,144，这里只计算 Qwen4。':'Qwen3.8 每 token 12 KiB，Qwen4 每 token 10 KiB。')+
      note('不含 Indexer、GDN、MTP、页对齐、Hot 与图工作区。这个数不能直接填作 host_pool_gib。');
  }
  tabs('ctx',i=>{ctx=[32768,131072,262144,1048576][i];capacity()},1);
  $('batch').oninput=capacity;
})();
