
const KEY = "habit-v1", MAX = 10, DAYS = 28;
let habits = [];
let shownDay = "";

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    habits = raw ? JSON.parse(raw) : [];
    if(!Array.isArray(habits)) habits = [];
    habits.forEach(h => { if(!h.days || typeof h.days !== "object") h.days = {}; });
  }catch(e){ habits = []; }
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(habits)); }catch(e){} }

function key(d){
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function dayNum(s){ const [y,m,d] = s.split("-").map(Number); return Date.UTC(y, m-1, d) / 86400000; }
function today(){ const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function back(i){ const t = today(); return new Date(t.getFullYear(), t.getMonth(), t.getDate() - i); }

// 연속 일수: 오늘 체크 전이면 어제부터 센다 (하루가 끝나기 전엔 끊긴 게 아님)
function currentStreak(h){
  let i = h.days[key(back(0))] ? 0 : 1, n = 0;
  while(h.days[key(back(i))]){ n++; i++; }
  return n;
}
function bestStreak(h){
  const nums = Object.keys(h.days).filter(k => h.days[k]).map(dayNum).sort((a,b) => a - b);
  let best = 0, run = 0, prev = null;
  nums.forEach(n => { run = (prev !== null && n === prev + 1) ? run + 1 : 1; prev = n; if(run > best) best = run; });
  return best;
}
function countRecent(h){
  let c = 0;
  for(let i = 0; i < DAYS; i++) if(h.days[key(back(i))]) c++;
  return c;
}

const GOALS = [3, 7, 14, 21, 30, 66, 100, 200, 365];
function nextGoal(n){ return GOALS.find(g => g > n) || null; }
function weekRate(){
  if(!habits.length) return 0;
  let done = 0;
  habits.forEach(h => { for(let i = 0; i < 7; i++) if(h.days[key(back(i))]) done++; });
  return Math.round(done / (habits.length * 7) * 100);
}

function toggle(h, k){
  if(h.days[k]) delete h.days[k]; else h.days[k] = true;
  save(); render();
}

function makeRow(h){
  const todayKey = key(back(0));
  const li = document.createElement("li");

  const st = currentStreak(h);
  const sBox = document.createElement("div");
  sBox.className = "streak" + (st === 0 ? " zero" : "");
  const sb = document.createElement("b"); sb.textContent = st;
  const ss = document.createElement("span"); ss.textContent = "일 연속";
  sBox.append(sb, ss);

  const mid = document.createElement("div");
  const name = document.createElement("div"); name.className = "name"; name.textContent = h.name;
  const meta = document.createElement("div"); meta.className = "meta";
  meta.textContent = "최고 연속 " + bestStreak(h) + "일, 최근 " + DAYS + "일 중 " + countRecent(h) + "일 달성";
  const g = nextGoal(st);
  if(g){
    const sp = document.createElement("span"); sp.className = "next";
    sp.textContent = g + "일 연속까지 " + (g - st) + "일 남음";
    meta.append(document.createTextNode(", "), sp);
  }
  const strip = document.createElement("div"); strip.className = "strip";
  for(let i = DAYS - 1; i >= 0; i--){
    const d = back(i), k = key(d);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dot" + (h.days[k] ? " on" : "") + (i === 0 ? " today" : "");
    b.title = (d.getMonth()+1) + "/" + d.getDate() + "(" + "일월화수목금토"[d.getDay()] + ")";
    b.setAttribute("aria-label", (d.getMonth()+1) + "월 " + d.getDate() + "일 " + h.name + (h.days[k] ? " 완료, 누르면 취소" : " 기록 없음, 누르면 완료"));
    b.addEventListener("click", () => toggle(h, k));
    strip.appendChild(b);
  }
  mid.append(name, meta, strip);

  const chk = document.createElement("button");
  chk.type = "button"; chk.className = "check";
  chk.setAttribute("aria-pressed", h.days[todayKey] ? "true" : "false");
  chk.setAttribute("aria-label", "오늘 " + h.name + " 완료");
  chk.addEventListener("click", () => toggle(h, todayKey));

  const del = document.createElement("button");
  del.type = "button"; del.className = "del"; del.textContent = "삭제";
  del.setAttribute("aria-label", h.name + " 삭제");
  let armed = false, timer = null;
  del.addEventListener("click", () => {
    if(!armed){
      armed = true; del.textContent = "정말 삭제"; del.classList.add("sure");
      timer = setTimeout(() => { armed = false; del.textContent = "삭제"; del.classList.remove("sure"); }, 3000);
      return;
    }
    clearTimeout(timer);
    habits = habits.filter(x => x.id !== h.id); save(); render();
  });

  li.append(sBox, mid, chk, del);
  return li;
}

function render(){
  shownDay = key(back(0));
  const tk = shownDay;
  const done = habits.filter(h => h.days[tk]).length;
  const big = document.getElementById("big"), basis = document.getElementById("basis");
  big.textContent = done + "/" + habits.length;
  big.classList.toggle("done", habits.length > 0 && done === habits.length);
  basis.textContent = !habits.length ? "아래에서 지키고 싶은 습관을 추가하세요."
    : done === habits.length ? "오늘 습관을 모두 지켰어요."
    : "남은 습관 " + (habits.length - done) + "개";

  document.getElementById("week").textContent = habits.length ? "최근 7일 달성률 " + weekRate() + "%" : "";
  const area = document.getElementById("area");
  area.innerHTML = "";
  if(!habits.length){
    const e = document.createElement("div"); e.className = "empty";
    e.textContent = "등록된 습관이 없어요. 습관 이름을 입력하고 추가를 누르세요.";
    area.appendChild(e); return;
  }
  const sec = document.createElement("section"); sec.className = "list";
  const h2 = document.createElement("h2"); h2.textContent = "내 습관";
  const c = document.createElement("span"); c.textContent = habits.length + "개";
  h2.appendChild(c);
  const ul = document.createElement("ul");
  habits.forEach(h => ul.appendChild(makeRow(h)));
  const help = document.createElement("p"); help.className = "help";
  help.textContent = "네모 칸을 누르면 지난 날짜도 기록하거나 취소할 수 있어요. 파란 칸이 달성한 날이에요.";
  sec.append(h2, ul, help);
  area.appendChild(sec);
}

document.getElementById("form").addEventListener("submit", e => {
  e.preventDefault();
  const el = document.getElementById("name"), err = document.getElementById("err");
  const name = el.value.trim();
  if(!name){ err.textContent = "습관 이름을 입력해 주세요."; el.focus(); return; }
  if(habits.some(h => h.name === name)){ err.textContent = "이미 있는 습관이에요. 다른 이름으로 추가하세요."; el.focus(); return; }
  if(habits.length >= MAX){ err.textContent = "습관은 최대 " + MAX + "개까지 추가할 수 있어요. 안 쓰는 습관을 삭제하세요."; return; }
  err.textContent = "";
  habits.push({ id: Date.now() + Math.random(), name, days: {} });
  save(); render();
  el.value = ""; el.focus();
});

// 자정이 지나면 날짜 기준을 새로 계산
function refreshIfNewDay(){ if(shownDay && shownDay !== key(back(0))) render(); }
document.addEventListener("visibilitychange", refreshIfNewDay);
setInterval(refreshIfNewDay, 60000);

load();
render();