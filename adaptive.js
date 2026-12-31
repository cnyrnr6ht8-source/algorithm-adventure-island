/* Algorithm Adventure Island 2.0 — free local adaptive engine.
   This is a transparent rule-based evaluator, not an LLM. No API key or paid service. */
(function(){
  const KEY="aq2_adaptive_v1";
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{active:null,archive:[],evaluations:[]}}catch(_){return {active:null,archive:[],evaluations:[]}}};
  let adaptive=load();
  const persist=()=>localStorage.setItem(KEY,JSON.stringify(adaptive));
  const $=id=>document.getElementById(id);
  const addPanel=()=>{
    if($("adaptivePanel"))return;
    const host=$("today");
    if(!host)return;
    const section=document.createElement("div");
    section.className="task"; section.id="adaptivePanel";
    section.innerHTML='<h3>🤖 自适应训练引擎（免费本地版）</h3>'+
      '<p class="muted">提交后，系统按答案、代码结构和复盘内容进行规则评估。通过后自动生成下一课；未通过则生成针对薄弱点的补强课。无需 API Key。此版本不是大语言模型，代码检查采用规则匹配，不等同于真正编译运行。</p>'+
      '<div id="adaptiveStatus" class="callout">等待完成本日训练。请先提交代码、答题和复盘。</div>'+
      '<p><button class="primary" id="adaptiveSubmit">提交并评估今日训练</button> <button id="adaptiveArchiveBtn">查看自适应课程归档</button></p>'+
      '<div id="adaptiveNext"></div><div id="adaptiveArchive" hidden></div>';
    host.querySelector(".panel").appendChild(section);
    $("adaptiveSubmit").addEventListener("click",evaluate);
    $("adaptiveArchiveBtn").addEventListener("click",()=>{
      const box=$("adaptiveArchive"); box.hidden=!box.hidden;
      renderArchive();
    });
  };
  function codeChecks(src){
    const s=src||"";
    const checks=[
      {name:"定义 Node 结构体及数据字段",ok:/struct\s+Node/.test(s)&&/\bint\s+data\s*;/.test(s)},
      {name:"定义指向下一个节点的指针",ok:/Node\s*\*\s*next\s*;/.test(s)},
      {name:"动态创建节点",ok:/new\s+Node/.test(s)},
      {name:"设置节点数据",ok:/(?:->|\.)data\s*=/.test(s)},
      {name:"建立 A→B→C 链接",ok:/A\s*->\s*next\s*=\s*B/.test(s)&&/B\s*->\s*next\s*=\s*C/.test(s)},
      {name:"正确终止链表",ok:/C\s*->\s*next\s*=\s*nullptr/.test(s)||/D\s*->\s*next\s*=\s*nullptr/.test(s)},
      {name:"使用 current 遍历",ok:/while\s*\([^)]*current[^)]*\)/.test(s)&&/current\s*=\s*current\s*->\s*next/.test(s)}
    ];
    return checks;
  }
  function evaluate(){
    const q1=state.answers.q1===1, q2=state.answers.q2===1;
    const code=$("codeAnswer")?.value||state.code||"";
    const reflection=$("reflection")?.value||state.reflection||"";
    const checks=codeChecks(code), passed=checks.filter(x=>x.ok).length;
    const reflectionOK=reflection.trim().length>=25 &&
      /(current|指针|next|节点)/i.test(reflection) &&
      /(A|原|链表|释放|delete|内存)/i.test(reflection);
    const score=Math.round((Number(q1)+Number(q2)+passed/checks.length+Number(reflectionOK))/4*100);
    const weak=[];
    if(!q1)weak.push("区分 current 指针变量与节点 next 字段");
    if(!q2)weak.push("尾部插入顺序：先连接新节点，再终止 next");
    checks.filter(x=>!x.ok).forEach(x=>weak.push(x.name));
    if(!reflectionOK)weak.push("用自己的话解释遍历与内存管理");
    const result={date:new Date().toISOString(),score,q1,q2,codeChecks:checks,reflectionOK,weak};
    adaptive.evaluations.push(result);
    if(score>=75 && q1 && q2 && passed>=5 && reflectionOK){
      const next=makeNextLesson(result);
      adaptive.archive.push({title:"Day 3：链表基础实战",score,resultDate:result.date,summary:"完成节点创建、连接、遍历和复盘评估。"});
      adaptive.active=next;
      state.logs.push({title:"自适应评估通过（"+score+"分），已生成："+next.title,xp:20,date:new Date().toLocaleDateString("zh-CN")});
      state.xp+=20;
      persist(); localStorage.setItem("aq2",JSON.stringify(state));
      $("adaptiveStatus").innerHTML="<b>评估通过 · "+score+" 分</b><br>系统已自动生成下一课，并保存到本浏览器。下次打开网页即可继续。";
      showNext(next);
    }else{
      const remedial=makeRemedial(weak);
      adaptive.active=remedial;
      state.logs.push({title:"自适应评估："+score+"分，安排针对性补强训练",xp:0,date:new Date().toLocaleDateString("zh-CN")});
      persist(); localStorage.setItem("aq2",JSON.stringify(state));
      $("adaptiveStatus").innerHTML="<b>本次评估："+score+" 分，暂不解锁下一知识点。</b><br>薄弱点："+(weak.length?weak.join("；"):"需要更多独立实现证据")+"。系统已生成补强训练。";
      showNext(remedial);
    }
    render();
  }
  function makeNextLesson(){
    return {id:"day4-insert-delete",day:4,title:"Day 4：链表插入与删除",kind:"next",goal:"独立完成头部插入、指定节点后插入和删除节点，并处理 nullptr 边界。",tasks:[
      "头部插入：新节点 next 指向旧头节点，再更新 head。",
      "中间插入：先保存 current->next，再连接新节点。",
      "删除后继节点：先保存待删除节点，再绕过它，最后 delete。",
      "边界测试：空链表、只有一个节点、删除尾节点。"
    ],challenge:"写出 insertAfter(Node* current, int value) 与 eraseAfter(Node* current) 的思路，并解释为什么删除前必须保存待删除节点地址。"};
  }
  function makeRemedial(weak){
    return {id:"day3-review-"+Date.now(),day:"补强",title:"Day 3 补强：针对薄弱点再练一次",kind:"remedial",goal:"先修复本次评估中未通过的知识点，再重新提交评估。",tasks:(weak.length?weak:["完整链表实现与解释"]).map((x,i)=>(i+1)+". "+x),challenge:"不看原答案，重新写出 A→B→C 链表，并用自己的话解释每一步修改的是哪个指针。"};
  }
  function showNext(lesson){
    const el=$("adaptiveNext");if(!el)return;
    el.innerHTML='<div class="callout"><b>📘 '+lesson.title+'</b><br>'+lesson.goal+'</div>'+
      '<b>本课训练内容</b><ol>'+lesson.tasks.map(t=>'<li>'+escapeHTML(t)+'</li>').join("")+'</ol>'+
      '<p><b>综合挑战：</b>'+escapeHTML(lesson.challenge)+'</p>'+
      '<p class="muted">课程与评估记录保存在当前浏览器。请勿清除网站数据；建议定期导出原有成长档案。</p>';
  }
  function renderArchive(){
    const el=$("adaptiveArchive");if(!el)return;
    const entries=adaptive.archive.slice().reverse();
    el.innerHTML="<h4>自适应课程归档</h4>"+(entries.length?entries.map(x=>'<div class="task"><b>'+escapeHTML(x.title)+'</b><br><small>评估 '+x.score+' 分 · '+new Date(x.resultDate).toLocaleString("zh-CN")+'</small><p>'+escapeHTML(x.summary)+'</p></div>').join(""):"<p class=\"muted\">完成首次评估后，这里会保存通关课程。</p>");
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function restore(){
    addPanel();
    if(adaptive.active)showNext(adaptive.active);
    if(adaptive.evaluations.length){
      const last=adaptive.evaluations[adaptive.evaluations.length-1];
      $("adaptiveStatus").textContent="上次评估："+last.score+" 分。"+(adaptive.active?"已保存课程："+adaptive.active.title:"");
    }
  }
  // Replace original answer handler: wrong answers must not earn completion credit.
  window.answer=function(q,i){
    const correct=1; state.answers[q]=i;
    const ok=i===correct;
    const feedback=q==="q1"?"f1":"f2";
    showFeedback(feedback,ok?(q==="q1"?"正确。current 的地址变化，节点 next 不变。":"正确。先设置 D->next，再让 C->next 指向 D。"):"还不正确。请沿着指针关系逐步追踪，再试一次。",ok);
    document.querySelectorAll("#"+q+" button").forEach((b,j)=>b.classList.toggle("active",i===j));
    if(ok)award(q,"通过理论检查 "+q,10);else save();
  };
  // Keep the original save button, but save current text for the evaluator.
  window.saveCode=function(){
    const v=$("codeAnswer").value.trim();
    if(!v){showFeedback("codeFeedback","先写出你的 C++ 实现，再提交。",false);return;}
    state.code=v;save();showFeedback("codeFeedback","代码草稿已保存。请完成后点击下方「提交并评估今日训练」。",true);
  };
  window.completeReflection=function(){
    const v=$("reflection").value.trim();
    if(v.length<25){$("reflectionStatus").textContent="请至少写 25 个字，说明你的推理过程。";return;}
    state.reflection=v;save();$("reflectionStatus").textContent="复盘已保存。请点击自适应引擎提交评估。";
  };
  document.addEventListener("DOMContentLoaded",restore);
  if(document.readyState!=="loading")restore();
})();