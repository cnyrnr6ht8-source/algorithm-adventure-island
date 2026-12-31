/* Free adaptive learning engine v2. No API, no server, no paid services. */
(function(){
 const KEY="aq2_adaptive_v1", $=id=>document.getElementById(id);
 const fallback={active:null,archive:[],evaluations:[]};
 const read=()=>{try{return Object.assign({},fallback,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){return Object.assign({},fallback)}};
 let data=read();
 const persist=()=>localStorage.setItem(KEY,JSON.stringify(data));
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const show=(id,msg,ok)=>{const el=$(id);if(el){el.textContent=msg;el.className="feedback show "+(ok?"good":"bad")}};
 function panel(){
  if($("adaptivePanel"))return;
  const host=$("today"); if(!host)return;
  const el=document.createElement("div");el.className="task";el.id="adaptivePanel";
  el.innerHTML='<h3>🧠 免费自适应训练引擎</h3>'+
   '<p class="muted">本地规则评估，不调用大模型、不需要 API Key。系统会检查关键代码结构、知识题和复盘；它不是 C++ 编译器，不能保证任意代码可编译运行。</p>'+
   '<div id="adaptiveStatus" class="callout">完成当前训练后，点击评估。系统会自动安排下一课或补强课。</div>'+
   '<div id="adaptiveCourse"></div>'+
   '<p><button class="primary" id="adaptiveSubmit">提交当前课程并评估</button> <button id="adaptiveArchiveToggle">课程归档</button> <button id="adaptiveExport">导出完整存档</button></p>'+
   '<div id="adaptiveFeedback"></div><div id="adaptiveArchive" hidden></div>';
  host.querySelector(".panel").appendChild(el);
  $("adaptiveSubmit").onclick=submitCurrent;
  $("adaptiveArchiveToggle").onclick=()=>{$("adaptiveArchive").hidden=!$("adaptiveArchive").hidden;renderArchive()};
  $("adaptiveExport").onclick=exportBundle;
 }
 function day3Checks(s){
  return [
   ["Node 结构体与 data 字段",/struct\s+Node/.test(s)&&/\bint\s+data\s*;/.test(s)],
   ["Node* next 指针字段",/Node\s*\*\s*next\s*;/.test(s)],
   ["动态创建节点",/new\s+Node/.test(s)],
   ["为节点赋值",/(?:->|\.)data\s*=/.test(s)],
   ["A、B、C 正确连接",/A\s*->\s*next\s*=\s*B/.test(s)&&/B\s*->\s*next\s*=\s*C/.test(s)],
   ["链表末尾指向 nullptr",/C\s*->\s*next\s*=\s*nullptr/.test(s)],
   ["使用 current 遍历",/while\s*\([^)]*current[^)]*\)/.test(s)&&/current\s*=\s*current\s*->\s*next/.test(s)]
  ];
 }
 function makeRemedial(weak){
  return {id:"review-"+Date.now(),day:"补强",kind:"remedial",title:"针对薄弱点的补强训练",goal:"先把下面的知识点练扎实，再重新提交 Day 3 评估。",tasks:weak.length?weak:["完整写出并解释 A→B→C 链表"],challenge:"不看笔记，重新写出关键代码，并逐行说明每个指针保存的地址。"};
 }
 function makeDay4(){
  return {id:"day4-insert-delete",day:4,kind:"next",title:"Day 4：链表插入与删除",goal:"真正掌握链表最关键的结构修改：插入前保存后继节点，删除前保存待释放节点。",tasks:[
   "实现 insertAfter：current 为空时安全返回；创建新节点；先让新节点接上原后继，再修改 current->next。",
   "实现 eraseAfter：current 为空或没有后继时安全返回；保存待删除节点；绕过它；最后 delete。",
   "测试：中间插入、尾部插入、删除中间节点、删除尾节点，以及 nullptr 边界。"
  ],challenge:"在下方代码框写出两个函数。函数签名可自行设计，但必须正确处理空指针和链接顺序。"};
 }
 function makeDay5(){
  return {id:"day5-stack",day:5,kind:"next",title:"Day 5：用链表实现栈",goal:"把链表操作迁移到真实数据结构：理解后进先出（LIFO），实现 push、pop 和 top。",tasks:[
   "用 Node* top 表示栈顶，初始值为 nullptr。",
   "push：新节点接到旧栈顶前面，再更新 top。",
   "pop：先保存旧栈顶，再移动 top，最后释放旧节点；空栈时不能解引用 nullptr。",
   "用 10、20、30 依次入栈，再连续出栈，预测输出顺序。"
  ],challenge:"写出 push 和 pop 的核心代码，并解释为什么 pop 必须先保存旧栈顶地址。"};
 }
 function renderCourse(){
  const box=$("adaptiveCourse");if(!box)return;
  const c=data.active;
  if(!c){box.innerHTML=data.stageComplete?'<div class="callout">🎉 当前学习阶段已完成！课程记录已归档。后续课程将在下一阶段更新。</div>':'<p class="muted">当前课程尚未生成。先完成上方 Day 3 训练，再提交评估。</p>';const b=$("adaptiveSubmit");if(b)b.disabled=!!data.stageComplete;return}
  const heading=document.querySelector("#today .panel h2");if(heading)heading.textContent="今日训练："+c.title;const eyebrow=document.querySelector("#today .panel .eyebrow");if(eyebrow)eyebrow.textContent="CURRENT QUEST · "+String(c.day).toUpperCase()+" · ADAPTIVE LEARNING";const submit=$("adaptiveSubmit");if(submit)submit.disabled=false;
  box.innerHTML='<div class="callout"><b>📘 '+esc(c.title)+'</b><br>'+esc(c.goal)+'</div>'+
   '<b>本课任务</b><ol>'+c.tasks.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ol>'+
   '<p><b>综合挑战：</b>'+esc(c.challenge)+'</p>'+
   (c.id==="day4-insert-delete"||c.id==="day5-stack"||c.id==="day6-queue"||c.id==="day7-review"||c.id==="day8-complexity"||c.id==="day9-array-list"?
    '<label><b>你的代码实现</b></label><textarea id="adaptiveCode" placeholder="把完整的 C++ 函数或核心实现写在这里，尽量不要只写伪代码。">'+esc(c.code||"")+'</textarea>'+
    '<div class="question"><b>'+(c.id==="day4-insert-delete"?"插入时哪种顺序正确？":c.id==="day5-stack"?"栈的 pop 操作应当怎样处理旧栈顶？":c.id==="day6-queue"?"队列删除最后一个节点后应如何处理 tail？":c.id==="day7-review"?"删除节点时，怎样避免悬空指针？":"链表按位置遍历查找的时间复杂度是什么？")+'</b><div class="choices">'+
    (c.id==="day4-insert-delete"?
      '<button type="button" data-choice="0">先 current->next = newNode，再 newNode->next = oldNext</button><button type="button" data-choice="1">先 newNode->next = current->next，再 current->next = newNode</button><button type="button" data-choice="2">直接覆盖 current->next，不保存旧后继</button>':c.id==="day5-stack"?
      '<button type="button" data-choice="0">先 delete top，再 top = top->next</button><button type="button" data-choice="1">先保存旧 top，移动 top，再 delete 旧节点</button><button type="button" data-choice="2">无论栈是否为空都直接 top->next</button>':c.id==="day6-queue"?
      '<button type="button" data-choice="0">删除 head 后不修改 tail</button><button type="button" data-choice="1">删除后若 head 变 nullptr，也把 tail 设为 nullptr</button><button type="button" data-choice="2">队列空时让 tail 指向已释放节点</button>':c.id==="day7-review"?
      '<button type="button" data-choice="0">先 delete，再读取该节点 next</button><button type="button" data-choice="1">先保存 next 并重连，再 delete</button><button type="button" data-choice="2">删除节点但保留前驱指向它</button>':
      '<button type="button" data-choice="0">O(1)</button><button type="button" data-choice="1">O(n)</button><button type="button" data-choice="2">O(n²)</button>')+
    '</div></div><label><b>解释你的思路</b></label><textarea id="adaptiveReflection" placeholder="至少写 25 个字，说明指针变化顺序和边界情况。">'+esc(c.reflection||"")+'</textarea>':
    '<p class="muted">这是针对薄弱点的复习任务。完成后回到 Day 3 的代码与复盘框修改，再次提交评估。</p>');
  if(c.id==="day4-insert-delete"||c.id==="day5-stack"||c.id==="day6-queue"||c.id==="day7-review"||c.id==="day8-complexity"||c.id==="day9-array-list"){
   box.querySelectorAll("[data-choice]").forEach(b=>{b.onclick=()=>{c.choice=Number(b.dataset.choice);box.querySelectorAll("[data-choice]").forEach(x=>x.classList.toggle("active",x===b));persist()}});
   if(Number.isInteger(c.choice)){const b=box.querySelector('[data-choice="'+c.choice+'"]');if(b)b.classList.add("active")}
  }
 }
 function makeDay6(){
  return {id:"day6-queue",day:6,kind:"next",title:"Day 6：用链表实现队列",goal:"掌握先进先出（FIFO），理解 head 与 tail 两个指针如何协作。",tasks:["初始化 head 和 tail 为 nullptr。","enqueue：新节点接到 tail 后面；空队列时 head 和 tail 同时指向新节点。","dequeue：移除 head；若队列变空，tail 也必须归 nullptr。","测试空队列、单节点队列和多节点队列。"],challenge:"写出 enqueue/dequeue 的关键代码，解释为什么删除最后一个节点后必须同时更新 tail。"};
 }
 function submitCurrent(){
  if(data.active&&data.active.id==="day4-insert-delete"){evaluateDay4();return}
  if(data.active&&data.active.id==="day5-stack"){evaluateDay5();return}
  if(data.active&&data.active.id==="day6-queue"){evaluateDay6();return}
  if(data.active&&data.active.id==="day7-review"){evaluateDay7();return}
  if(data.active&&data.active.id==="day8-complexity"){evaluateDay8();return}
  if(data.active&&data.active.id==="day9-array-list"){evaluateDay9();return}
  if(data.stageComplete){$("adaptiveStatus").textContent="当前学习阶段已完成，所有课程与评估均已归档。";return}
  evaluateDay3();
 }
 function saveEvaluation(result,title){
  data.evaluations.push(result);
  if(data.evaluations.length>100)data.evaluations=data.evaluations.slice(-100);
  data.archive.push({title,score:result.score,date:result.date,weak:result.weak||[]});
  persist();
 }
 function evaluateDay3(){
  const q1=state.answers.q1===1,q2=state.answers.q2===1;
  const code=$("codeAnswer")?.value||state.code||"",reflection=$("reflection")?.value||state.reflection||"";
  state.code=code;state.reflection=reflection;
  const checks=day3Checks(code),passed=checks.filter(x=>x[1]).length;
  const reflectionOK=reflection.trim().length>=25&&/(current|指针|next|节点)/i.test(reflection)&&/(A|原|链表|释放|delete|内存)/i.test(reflection);
  const weak=[];if(!q1)weak.push("区分 current 指针变量与节点 next 字段");if(!q2)weak.push("尾部插入时的链接顺序");
  checks.filter(x=>!x[1]).forEach(x=>weak.push(x[0]));if(!reflectionOK)weak.push("解释遍历过程与内存管理");
  const score=Math.round((Number(q1)+Number(q2)+passed/checks.length+Number(reflectionOK))/4*100);
  const result={date:new Date().toISOString(),course:"Day 3",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(score>=75&&q1&&q2&&passed>=5&&reflectionOK){
   data.active=makeDay4();result.passed=true;saveEvaluation(result,"Day 3：链表基础实战");
   state.xp+=20;state.logs.push({title:"Day 3 评估通过，解锁 Day 4",xp:20,date:new Date().toLocaleDateString("zh-CN")});
   $("adaptiveStatus").textContent="Day 3 评估通过（"+score+" 分）。已解锁 Day 4：链表插入与删除。";
  }else{
   data.active=makeRemedial(weak);result.passed=false;saveEvaluation(result,"Day 3：补强训练");
   $("adaptiveStatus").textContent="Day 3 评估 "+score+" 分，暂不解锁新知识。已根据未通过项目生成补强训练。";
  }
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function evaluateDay4(){
  const c=data.active,code=$("adaptiveCode").value,reflection=$("adaptiveReflection").value;
  c.code=code;c.reflection=reflection;
  const insertOrder=code.indexOf("newNode->next")>=0&&code.indexOf("current->next")>=0&&code.indexOf("newNode->next")<code.indexOf("current->next");
  const deleteSave=/Node\s*\*\s*\w+\s*=\s*current\s*->\s*next/.test(code)||/auto\s+\w+\s*=\s*current\s*->\s*next/.test(code);
  const bypass=/current\s*->\s*next\s*=\s*\w+\s*->\s*next/.test(code);
  const free=/delete\s+\w+\s*;/.test(code);
  const nullGuard=/current\s*==\s*nullptr|current\s*!=\s*nullptr/.test(code);
  const choice=c.choice===1,reflectionOK=reflection.trim().length>=25&&/(next|指针|节点)/i.test(reflection);
  const checks=[["插入顺序：新节点先接旧后继",insertOrder],["删除前保存待删除节点",deleteSave],["修改链接绕过待删除节点",bypass],["释放被删除节点",free],["处理 nullptr 边界",nullGuard],["理解链接顺序",choice],["解释思路",reflectionOK]];
  const passed=checks.filter(x=>x[1]).length,weak=checks.filter(x=>!x[1]).map(x=>x[0]),score=Math.round(passed/checks.length*100);
  const result={date:new Date().toISOString(),course:"Day 4",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(score>=75&&insertOrder&&deleteSave&&bypass&&free&&nullGuard&&choice&&reflectionOK){
   result.passed=true;saveEvaluation(result,"Day 4：链表插入与删除");
   data.active=makeDay5();state.xp+=25;state.logs.push({title:"Day 4 评估通过，解锁 Day 5",xp:25,date:new Date().toLocaleDateString("zh-CN")});
   $("adaptiveStatus").textContent="Day 4 评估通过（"+score+" 分）。已自动解锁 Day 5：用链表实现栈。";
  }else{
   result.passed=false;saveEvaluation(result,"Day 4：插入与删除补强");
   data.active={id:"day4-insert-delete",day:4,kind:"remedial",title:"Day 4 补强：修复链表插入与删除",goal:"根据下面的检查结果修改代码，再次提交。",tasks:weak,challenge:"重点检查：先保存后继、再改链接；删除前保存节点、绕过节点、最后 delete。",code,reflection,choice:c.choice};
   $("adaptiveStatus").textContent="Day 4 评估 "+score+" 分。还有关键项目未通过，已保留你的代码并安排重练。";
  }
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function evaluateDay5(){
  const c=data.active,code=$("adaptiveCode").value,reflection=$("adaptiveReflection").value;c.code=code;c.reflection=reflection;
  const push=/top\s*=\s*\w+/.test(code)&&/\w+->next\s*=\s*top/.test(code);
  const popSave=/Node\s*\*\s*\w+\s*=\s*top/.test(code)||/auto\s+\w+\s*=\s*top/.test(code);
  const move=/top\s*=\s*top\s*->\s*next/.test(code);
  const free=/delete\s+\w+\s*;/.test(code);
  const choice=c.choice===1,reflectionOK=reflection.trim().length>=25&&/(top|栈顶|指针)/i.test(reflection);
  const checks=[["push 将新节点接到旧栈顶前",push],["pop 保存旧栈顶",popSave],["更新 top",move],["释放旧栈顶",free],["理解安全 pop 顺序",choice],["解释栈顶变化",reflectionOK]];
  const passed=checks.filter(x=>x[1]).length,weak=checks.filter(x=>!x[1]).map(x=>x[0]),score=Math.round(passed/checks.length*100);
  const result={date:new Date().toISOString(),course:"Day 5",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(score>=75&&checks.every(x=>x[1])){
   result.passed=true;saveEvaluation(result,"Day 5：链表实现栈");data.active=makeDay6();
   state.xp+=25;state.logs.push({title:"Day 5 评估通过，解锁 Day 6",xp:25,date:new Date().toLocaleDateString("zh-CN")});
   $("adaptiveStatus").textContent="Day 5 评估通过（"+score+" 分）。已生成 Day 6：用链表实现队列。";
  }else{
   result.passed=false;saveEvaluation(result,"Day 5：栈操作补强");
   data.active={id:"day5-stack",day:5,kind:"remedial",title:"Day 5 补强：栈操作",goal:"根据检查结果修正代码。",tasks:weak,challenge:"重新写出 push/pop，重点验证空栈和释放顺序。",code,reflection,choice:c.choice};
   $("adaptiveStatus").textContent="Day 5 评估 "+score+" 分，已保留代码并生成补强训练。";
  }
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function evaluateDay6(){
  const c=data.active,code=$("adaptiveCode").value,reflection=$("adaptiveReflection").value;c.code=code;c.reflection=reflection;
  const enqueue=/tail\s*->\s*next\s*=\s*\w+/.test(code)&&/tail\s*=\s*\w+/.test(code);
  const emptyInit=/head\s*==\s*nullptr/.test(code)&&/tail\s*=\s*\w+/.test(code);
  const dequeueSave=/Node\s*\*\s*\w+\s*=\s*head/.test(code)||/auto\s+\w+\s*=\s*head/.test(code);
  const moveHead=/head\s*=\s*head\s*->\s*next/.test(code);
  const freeNode=/delete\s+\w+\s*;/.test(code);
  const resetTail=/head\s*==\s*nullptr[\s\S]{0,100}tail\s*=\s*nullptr/.test(code)||/tail\s*=\s*nullptr[\s\S]{0,100}head\s*==\s*nullptr/.test(code);
  const choice=c.choice===1,reflectionOK=reflection.trim().length>=25&&/(head|tail|队头|队尾|指针)/i.test(reflection);
  const checks=[["enqueue 更新队尾链接",enqueue],["处理空队列入队",emptyInit],["dequeue 保存旧队头",dequeueSave],["更新 head",moveHead],["释放旧队头",freeNode],["队列变空时重置 tail",resetTail],["理解空队列边界",choice],["解释 head/tail 关系",reflectionOK]];
  const passed=checks.filter(x=>x[1]).length,weak=checks.filter(x=>!x[1]).map(x=>x[0]),score=Math.round(passed/checks.length*100);
  const result={date:new Date().toISOString(),course:"Day 6",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(score>=75&&checks.every(x=>x[1])){result.passed=true;saveEvaluation(result,"Day 6：链表实现队列");data.active={id:"day7-review",day:7,kind:"next",title:"Day 7：链表综合挑战",goal:"综合使用创建、遍历、插入、删除、栈和队列，训练独立组织完整程序。",tasks:["从空链表创建数据并遍历。","实现插入与删除，并测试 nullptr 边界。","用链表实现栈和队列，比较 LIFO 与 FIFO。","复盘内存所有权：每个 new 对应恰当的 delete。"],challenge:"设计一个小型任务清单：支持添加任务、删除任务、按顺序遍历，并说明你选择链表的理由。"};state.xp+=30;state.logs.push({title:"Day 6 评估通过，解锁 Day 7 综合挑战",xp:30,date:new Date().toLocaleDateString("zh-CN")});$("adaptiveStatus").textContent="Day 6 评估通过（"+score+" 分）。已生成 Day 7 综合挑战。";}
  else{result.passed=false;saveEvaluation(result,"Day 6：队列补强");data.active={id:"day6-queue",day:6,kind:"remedial",title:"Day 6 补强：队列边界处理",goal:"保留你的代码，修复下面未通过的检查。",tasks:weak,challenge:"重点验证：空队列入队、删除最后一个元素、head 与 tail 同步变化。",code,reflection,choice:c.choice};$("adaptiveStatus").textContent="Day 6 评估 "+score+" 分，已生成队列补强训练。";}
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function evaluateDay7(){
  const c=data.active,code=$("adaptiveCode").value,reflection=$("adaptiveReflection").value;c.code=code;c.reflection=reflection;
  const create=/new\s+Node/.test(code),link=/->\s*next\s*=/.test(code),traverse=/while\s*\(/.test(code)&&/->\s*next/.test(code);
  const insert=/newNode->next/.test(code)&&/current->next/.test(code),remove=/delete\s+\w+/.test(code),saveNext=/\w+\s*=\s*\w+->next/.test(code);
  const choice=c.choice===1,reflectionOK=reflection.trim().length>=35&&/(悬空|释放|delete|内存|next)/i.test(reflection);
  const checks=[["创建节点",create],["建立 next 链接",link],["遍历链表",traverse],["掌握插入顺序",insert],["删除节点并释放",remove],["删除前保存必要地址",saveNext],["理解安全删除",choice],["完整解释内存安全",reflectionOK]];
  const weak=checks.filter(x=>!x[1]).map(x=>x[0]),score=Math.round(checks.filter(x=>x[1]).length/checks.length*100);
  const result={date:new Date().toISOString(),course:"Day 7",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(score>=75&&checks.every(x=>x[1])){result.passed=true;saveEvaluation(result,"Day 7：链表综合挑战");data.active={id:"day8-complexity",day:8,kind:"next",title:"Day 8：理解时间复杂度",goal:"从实际操作次数理解 O(1)、O(n)，不靠背定义。",tasks:["分析链表头部插入为什么是 O(1)。","分析遍历查找为什么是 O(n)。","比较数组按下标访问与链表按位置访问。","用具体 n=10、n=1000 的例子解释增长差异。"],challenge:"用自己的话解释：为什么链表插入在已知位置时可能很快，但查找该位置本身仍然需要遍历？"};state.xp+=30;state.logs.push({title:"Day 7 综合挑战通过，解锁 Day 8",xp:30,date:new Date().toLocaleDateString("zh-CN")});$("adaptiveStatus").textContent="Day 7 综合挑战通过（"+score+" 分）。已生成 Day 8：理解时间复杂度。";}
  else{result.passed=false;saveEvaluation(result,"Day 7：综合挑战补强");data.active={id:"day7-review",day:7,kind:"remedial",title:"Day 7 补强：链表综合挑战",goal:"修复以下未通过项目，再提交一次。",tasks:weak,challenge:"重新整理创建、连接、遍历、插入、删除的完整过程。",code,reflection,choice:c.choice};$("adaptiveStatus").textContent="Day 7 评估 "+score+" 分，保留代码并生成补强训练。";}
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function evaluateDay8(){
  const c=data.active,code=$("adaptiveCode").value,reflection=$("adaptiveReflection").value;c.code=code;c.reflection=reflection;
  const constant=/O\s*\(\s*1\s*\)/.test(code),linear=/O\s*\(\s*n\s*\)/i.test(code);
  const reason=reflection.trim().length>=35&&/(遍历|查找|节点|数组|下标)/.test(reflection);
  const choice=c.choice===1;
  const checks=[["识别已知位置插入的 O(1)",constant],["识别遍历查找的 O(n)",linear],["正确区分复杂度",choice],["用具体过程解释复杂度",reason]];
  const weak=checks.filter(x=>!x[1]).map(x=>x[0]),score=Math.round(checks.filter(x=>x[1]).length/checks.length*100);
  const result={date:new Date().toISOString(),course:"Day 8",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(checks.every(x=>x[1])){result.passed=true;saveEvaluation(result,"Day 8：时间复杂度");data.active={id:"day9-array-list",day:9,kind:"next",title:"Day 9：数组与链表的取舍",goal:"从访问、插入、删除、内存布局和缓存局部性理解数据结构选择。",tasks:["比较数组连续内存与链表节点分散存储。","分析数组随机访问与链表按位置查找。","分析数组中间插入与链表已知节点后插入。","用真实场景说明何时选数组、何时选链表。"],challenge:"设计一个需要频繁按下标读取的数据场景，再设计一个频繁在已知位置插入删除的场景，分别选择结构并解释。"};state.xp+=25;state.logs.push({title:"Day 8 评估通过，解锁 Day 9",xp:25,date:new Date().toLocaleDateString("zh-CN")});$("adaptiveStatus").textContent="Day 8 评估通过（"+score+" 分）。已解锁 Day 9：数组与链表的取舍。";}
  else{result.passed=false;saveEvaluation(result,"Day 8：复杂度补强");data.active={id:"day8-complexity",day:8,kind:"remedial",title:"Day 8 补强：时间复杂度",goal:"根据检查结果补充代码和解释，再次提交。",tasks:weak,challenge:"用 O(1)、O(n) 表达实际操作过程，不要只背定义。",code,reflection,choice:c.choice};$("adaptiveStatus").textContent="Day 8 评估 "+score+" 分，已安排针对性补强。";}
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function evaluateDay9(){
  const c=data.active,code=$("adaptiveCode").value,reflection=$("adaptiveReflection").value;c.code=code;c.reflection=reflection;
  const array=/vector\s*</.test(code)||/\\w+\\s*\\[\\s*\\w*\\s*\\]/.test(code),list=/list|Node\\s*\\*/i.test(code);
  const choice=c.choice===1,reason=reflection.trim().length>=35&&/(连续|缓存|遍历|下标|插入|删除)/.test(reflection);
  const checks=[["能指出数组/vector",array],["能指出链表/list/Node*",list],["理解数组下标访问 O(1)",choice],["解释不同场景的结构取舍",reason]];
  const weak=checks.filter(x=>!x[1]).map(x=>x[0]),score=Math.round(checks.filter(x=>x[1]).length/checks.length*100);
  const result={date:new Date().toISOString(),course:"Day 9",score,checks:checks.map(x=>({name:x[0],passed:x[1]})),weak};
  if(checks.every(x=>x[1])){result.passed=true;saveEvaluation(result,"Day 9：数组与链表的取舍");data.active=null;data.stageComplete=true;state.xp+=25;state.logs.push({title:"Day 9 评估通过，完成当前数据结构基础阶段",xp:25,date:new Date().toLocaleDateString("zh-CN")});$("adaptiveStatus").textContent="Day 9 评估通过（"+score+" 分）。当前数据结构基础阶段完成！";}
  else{result.passed=false;saveEvaluation(result,"Day 9：数组与链表补强");data.active={id:"day9-array-list",day:9,kind:"remedial",title:"Day 9 补强：数组与链表的取舍",goal:"修复下面的知识点，再提交一次。",tasks:weak,challenge:"分别写出一个适合数组和一个适合链表的场景，并解释原因。",code,reflection,choice:c.choice};$("adaptiveStatus").textContent="Day 9 评估 "+score+" 分，已安排针对性补强。";}
  localStorage.setItem("aq2",JSON.stringify(state));persist();renderCourse();render();
 }
 function renderArchive(){
  const el=$("adaptiveArchive");if(!el)return;
  el.innerHTML="<h4>自适应课程归档</h4>"+(data.archive.length?data.archive.slice().reverse().map(x=>'<div class="task"><b>'+esc(x.title)+'</b><br><small>'+x.score+' 分 · '+new Date(x.date).toLocaleString("zh-CN")+'</small><p class="muted">'+esc((x.weak||[]).join("；")||"关键检查全部通过")+'</p></div>').join(""):'<p class="muted">完成课程评估后，归档会显示在这里。</p>');
 }
 function exportBundle(){
  const payload={format:"algorithm-adventure-island-save-v2",learning:state,adaptive:data};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="algorithm-adventure-island-full-save.json";a.click();URL.revokeObjectURL(url);
 }
 function restore(){
  panel();renderCourse();
  if(data.evaluations.length){const last=data.evaluations[data.evaluations.length-1];$("adaptiveStatus").textContent="最近一次评估："+last.course+" · "+last.score+" 分。"+(data.active?"当前课程："+data.active.title:"");}
 }
 window.answer=function(q,i){
  state.answers[q]=i;const ok=i===1,feedback=q==="q1"?"f1":"f2";
  show(feedback,ok?(q==="q1"?"正确。current 的地址变化，节点 next 不变。":"正确。先设置 D->next，再让 C->next 指向 D。"):"还不正确。追踪每个指针保存的地址，再试一次。",ok);
  document.querySelectorAll("#"+q+" button").forEach((b,j)=>b.classList.toggle("active",i===j));
  if(ok)award(q,"通过理论检查 "+q,10);else save();
 };
 window.saveCode=function(){const v=$("codeAnswer").value.trim();if(!v){show("codeFeedback","先写出你的 C++ 实现。",false);return}state.code=v;save();show("codeFeedback","草稿已保存。完成后点击自适应引擎的提交评估。",true)};
 window.completeReflection=function(){const v=$("reflection").value.trim();if(v.length<25){$("reflectionStatus").textContent="请至少写 25 个字，说明你的推理过程。";return}state.reflection=v;save();$("reflectionStatus").textContent="复盘已保存，请提交评估。"};
 window.exportData=exportBundle;
 window.resetData=function(){if(confirm("确定清空本浏览器中的全部学习存档吗？请先导出备份。")){localStorage.removeItem("aq2");localStorage.removeItem(KEY);location.reload()}};
 window.importData=function(e){
  const file=e.target.files&&e.target.files[0];if(!file)return;
  const reader=new FileReader();reader.onload=()=>{
   try{const parsed=JSON.parse(reader.result);
    if(parsed.format==="algorithm-adventure-island-save-v2"){if(!parsed.learning||!parsed.adaptive)throw Error("bad");state=parsed.learning;data=Object.assign({},fallback,parsed.adaptive);persist();}
    else{if(!Array.isArray(parsed.done)||typeof parsed.xp!=="number")throw Error("bad");state=parsed;}
    localStorage.setItem("aq2",JSON.stringify(state));render();renderCourse();alert("完整存档导入成功。");
   }catch(err){alert("存档格式不正确，未能导入。")}
  };reader.readAsText(file);
 };
 document.addEventListener("DOMContentLoaded",restore);
 if(document.readyState!=="loading")restore();
})();