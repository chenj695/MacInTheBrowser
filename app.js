"use strict";

/* ===================== 应用注册表 ===================== */
const APPS = {
  finder:   { name: "访达",     icon: "🗂️", dock: true,  type: "finder",   w: 720, h: 460, singleton: true },
  safari:   { name: "Safari",  icon: "🧭", dock: true,  type: "safari",   w: 820, h: 560, singleton: true },
  calc:     { name: "计算器",   icon: "🧮", dock: true,  type: "calc",     w: 260, h: 380, singleton: true },
  terminal: { name: "终端",     icon: "💻", dock: true,  type: "terminal", w: 640, h: 400, singleton: true },
  notes:    { name: "备忘录",   icon: "📝", dock: true,  type: "notes",    w: 620, h: 420, singleton: true },
  settings: { name: "系统设置", icon: "⚙️", dock: true,  type: "settings", w: 560, h: 480, singleton: true },
  about:    { name: "关于本机", icon: "💻", dock: false, type: "about",    w: 460, h: 460, singleton: true },
  launchpad:{ name: "启动台",   icon: "🚀", dock: true,  type: "launchpad",w: 0,   h: 0,   singleton: true, special: true },
  trash:    { name: "废纸篓",   icon: "🗑️", dock: true,  type: "trash",    w: 520, h: 360, singleton: true },
  minecraft:{ name: "我的世界", icon: "⛏️", dock: true,  type: "minecraft",w: 660, h: 450, singleton: true },
  stardew:  { name: "星露谷",   icon: "🌾", dock: true,  type: "stardew",  w: 560, h: 500, singleton: true },
  snake:   { name: "贪吃蛇",   icon: "🐍", dock: true,  type: "snake",    w: 460, h: 540, singleton: true },
  tetris:  { name: "俄罗斯方块", icon: "🧱", dock: true, type: "tetris",  w: 380, h: 560, singleton: true },
};

const DOCK_APPS = ["finder","safari","minecraft","stardew","snake","tetris","calc","terminal","notes","settings","launchpad","trash"];

/* ===================== 全局状态 ===================== */
let zCounter = 100;
let activeApp = "finder";
let focusedWinId = null;
const openWindows = {}; // id -> {win, appId, minimized}
const running = new Set(); // appId 集合（含后台运行的）

/* ===================== 工具 ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

/* ===================== 启动流程 ===================== */
window.addEventListener("load", () => {
  renderDock();
  startClock();
  setTimeout(() => {
    $("#boot-screen").classList.add("fade");
    setTimeout(() => $("#boot-screen").classList.add("hidden"), 650);
    openApp("finder");
    initDesktopPet();
  }, 2200);
});

/* ===================== 时钟 ===================== */
function startClock() {
  const weekday = ["周日","周一","周二","周三","周四","周五","周六"];
  const tick = () => {
    const d = new Date();
    const s = `${weekday[d.getDay()]} ${d.getMonth()+1}月${d.getDate()}日 ` +
              `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
    $("#clock").textContent = s;
  };
  tick(); setInterval(tick, 1000 * 20);
}

/* ===================== Dock ===================== */
function renderDock() {
  const dock = $("#dock");
  dock.innerHTML = "";
  DOCK_APPS.forEach((id, i) => {
    if (i === DOCK_APPS.length - 3) dock.appendChild(el("div", "dock-sep"));
    const a = APPS[id];
    const item = el("div", "dock-item");
    item.dataset.app = id;
    item.style.fontSize = "30px";
    item.innerHTML = a.icon + `<span class="tip">${a.name}</span><span class="dot" style="display:none"></span>`;
    item.addEventListener("click", () => toggleApp(id));
    dock.appendChild(item);
  });
  // 放大镜效果
  const items = $$(".dock-item", dock);
  items.forEach(item => {
    item.addEventListener("mousemove", (e) => magnify(items, item, e));
    item.addEventListener("mouseleave", () => items.forEach(it => it.style.transform = "scale(1)"));
  });
}
function magnify(items, hovered, e) {
  const rect = hovered.getBoundingClientRect();
  const offset = e.clientX - (rect.left + rect.width / 2);
  items.forEach(it => {
    const r = it.getBoundingClientRect();
    const dist = Math.abs((r.left + r.width/2) - (e.clientX));
    const scale = Math.max(1, 1.6 - dist / 220);
    it.style.transform = `scale(${scale})`;
  });
}
function updateDockDots() {
  $$(".dock-item").forEach(it => {
    const dot = $(".dot", it);
    dot.style.display = running.has(it.dataset.app) ? "block" : "none";
  });
}

/* ===================== 应用启动 ===================== */
function launchDockApp(id) {
  if (APPS[id].special) { openLaunchpad(); return; }
  openApp(id);
}
/* 点击 Dock 图标：已打开且已聚焦则收回（关闭），否则聚焦/打开 */
function toggleApp(id) {
  const app = APPS[id];
  if (!app) return;
  if (app.special) { openLaunchpad(); return; }
  if (openWindows[id]) {
    if (focusedWinId === id && !openWindows[id].minimized) { closeWindow(id); return; }
    if (openWindows[id].minimized) restoreWindow(id);
    focusWindow(id); setActiveApp(id);
  } else {
    openApp(id);
  }
}
function openApp(id) {
  const app = APPS[id];
  if (!app) return;
  running.add(id);
  updateDockDots();
  // 单例：已打开则聚焦 / 取消最小化
  if (app.singleton && openWindows[id]) {
    const w = openWindows[id];
    if (w.minimized) restoreWindow(id);
    focusWindow(id);
    setActiveApp(id);
    return;
  }
  createWindow(id, app);
}
function setActiveApp(id) {
  activeApp = id;
  const name = APPS[id]?.name || "Finder";
  $(".app-name").textContent = name;
}

/* ===================== 窗口管理 ===================== */
function createWindow(id, app) {
  const win = el("div", "win");
  win.style.width = app.w + "px";
  win.style.height = app.h + "px";
  // 居中 + 轻微错落
  const cx = (window.innerWidth - app.w) / 2 + (Object.keys(openWindows).length * 24 % 80) - 40;
  const cy = 60 + (Object.keys(openWindows).length * 18 % 120);
  win.style.left = Math.max(20, cx) + "px";
  win.style.top = Math.max(36, cy) + "px";
  win.style.zIndex = ++zCounter;

  const bar = el("div", "win-titlebar");
  bar.innerHTML =
    `<div class="traffic">
       <button class="light close" title="关闭"></button>
       <button class="light min" title="最小化"></button>
       <button class="light max" title="缩放"></button>
     </div>
     <div class="win-title">${app.name}</div>`;
  const body = el("div", "win-body");
  win.appendChild(bar);
  win.appendChild(body);
  win.appendChild(el("div", "resize resize-r"));
  win.appendChild(el("div", "resize resize-b"));
  win.appendChild(el("div", "resize resize-rb"));

  $("#windows").appendChild(win);
  openWindows[id] = { win, appId: id, minimized: false, maximized: false, prev: null };

  // 内容
  try { renderApp(body, id, app); }
  catch (err) { console.error("渲染应用出错：", id, err); }

  // 交通灯（先绑定，确保即使内容渲染异常也能关闭窗口）
  $(".close", bar).addEventListener("click", (e) => { e.stopPropagation(); closeWindow(id); });
  $(".min", bar).addEventListener("click", (e) => { e.stopPropagation(); minimizeWindow(id); });
  $(".max", bar).addEventListener("click", (e) => { e.stopPropagation(); toggleMax(id); });

  // 拖拽
  enableDrag(win, bar);
  enableResize(win);
  win.addEventListener("mousedown", () => focusWindow(id));
  // 双击标题栏最大化
  bar.addEventListener("dblclick", (e) => { if (!e.target.classList.contains("light")) toggleMax(id); });

  requestAnimationFrame(() => win.classList.add("open"));
  focusWindow(id);
  setActiveApp(id);
}

function focusWindow(id) {
  const w = openWindows[id]; if (!w) return;
  $$(".win").forEach(x => x.classList.remove("focused"));
  w.win.classList.add("focused");
  w.win.style.zIndex = ++zCounter;
  focusedWinId = id;
}
function closeWindow(id) {
  const w = openWindows[id]; if (!w) return;
  w.win.classList.remove("open");
  setTimeout(() => w.win.remove(), 180);
  delete openWindows[id];
  running.delete(id);
  if (focusedWinId === id) focusedWinId = null;
  updateDockDots();
  if (activeApp === id) setActiveApp("finder");
}
function minimizeWindow(id) {
  const w = openWindows[id]; if (!w) return;
  w.minimized = true;
  w.win.classList.add("minimized");
  if (activeApp === id) setActiveApp("finder");
}
function restoreWindow(id) {
  const w = openWindows[id]; if (!w) return;
  w.minimized = false;
  w.win.classList.remove("minimized");
  focusWindow(id);
}
function toggleMax(id) {
  const w = openWindows[id]; if (!w) return;
  if (!w.maximized) {
    w.prev = { left: w.win.style.left, top: w.win.style.top, width: w.win.style.width, height: w.win.style.height };
    Object.assign(w.win.style, { left: "4px", top: "32px", width: (window.innerWidth-8)+"px", height: (window.innerHeight-38)+"px" });
    w.maximized = true;
  } else {
    Object.assign(w.win.style, w.prev);
    w.maximized = false;
  }
  focusWindow(id);
}

function enableDrag(win, handle) {
  let sx, sy, ox, oy, moving = false;
  handle.addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("light")) return;
    moving = true; sx = e.clientX; sy = e.clientY;
    ox = parseFloat(win.style.left); oy = parseFloat(win.style.top);
    document.body.style.cursor = "grabbing";
    e.preventDefault();
  });
  window.addEventListener("mousemove", (e) => {
    if (!moving) return;
    let nx = ox + (e.clientX - sx), ny = oy + (e.clientY - sy);
    ny = Math.max(28, ny);
    win.style.left = nx + "px"; win.style.top = ny + "px";
  });
  window.addEventListener("mouseup", () => { moving = false; document.body.style.cursor = ""; });
}
function enableResize(win) {
  $$(".resize", win).forEach(r => {
    r.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      const startX = e.clientX, startY = e.clientY;
      const sw = win.offsetWidth, sh = win.offsetHeight;
      const dir = r.classList.contains("resize-r") ? "r" : r.classList.contains("resize-b") ? "b" : "rb";
      const move = (ev) => {
        if (dir === "r" || dir === "rb") win.style.width = Math.max(280, sw + ev.clientX - startX) + "px";
        if (dir === "b" || dir === "rb") win.style.height = Math.max(160, sh + ev.clientY - startY) + "px";
      };
      const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", move); window.addEventListener("mouseup", up);
    });
  });
}

/* ===================== 各 App 渲染 ===================== */
function renderApp(body, id, app) {
  switch (app.type) {
    case "finder":   renderFinder(body); break;
    case "safari":   renderSafari(body); break;
    case "calc":     renderCalc(body); break;
    case "terminal": renderTerminal(body); break;
    case "notes":    renderNotes(body); break;
    case "settings": renderSettings(body); break;
    case "about":    renderAbout(body); break;
    case "trash":    renderTrash(body); break;
    case "minecraft":renderMinecraft(body); break;
    case "stardew":  renderStardew(body); break;
    case "snake":    renderSnake(body); break;
    case "tetris":   renderTetris(body); break;
  }
}

/* ---------- Finder ---------- */
function renderFinder(body) {
  const files = [
    ["📁","应用程序"],["📁","文稿"],["📁","下载"],["📁","图片"],
    ["📄","README.txt"],["🖼️","wallpaper.png"],["🎵","music.mp3"],["⚙️","配置"]
  ];
  body.innerHTML =
    `<div class="finder">
       <div class="finder-side">
         <h4>个人收藏</h4>
         <div class="row" data-open="应用程序">🗂️ 应用程序</div>
         <div class="row" data-open="桌面">📄 桌面</div>
         <div class="row" data-open="下载">⬇️ 下载</div>
         <div class="row" data-open="图片">🖼️ 图片</div>
         <h4>位置</h4>
         <div class="row" data-open="Macintosh HD">💻 Macintosh HD</div>
         <div class="row" data-open="废纸篓">🗑️ 废纸篓</div>
       </div>
       <div class="finder-main">
         ${files.map(f => `<div class="file-card"><span class="ico">${f[0]}</span><label>${f[1]}</label></div>`).join("")}
       </div>
     </div>`;
  // 文件卡片：单击选中，双击打开
  $$(".file-card", body).forEach(c => {
    const name = c.querySelector("label").textContent;
    c.addEventListener("click", (e) => {
      e.stopPropagation();
      $$(".file-card", body).forEach(x => x.classList.remove("selected"));
      c.classList.add("selected");
    });
    c.addEventListener("dblclick", () => openFinderItem(name));
  });
  // 侧边栏：单击打开
  $$(".finder-side .row", body).forEach(r =>
    r.addEventListener("click", () => openFinderItem(r.dataset.open)));
}

/* 打开访达中的文件 / 文件夹 */
function openFinderItem(name) {
  switch (name) {
    case "应用程序": openLaunchpad(); break;
    case "文稿":     openApp("notes"); break;
    case "下载":
      quickLook("下载", "⬇️", `<div class="ql-list">
        <div class="ql-row"><span>📦</span> macOS-Web-1.0.dmg</div>
        <div class="ql-row"><span>🖼️</span> screenshot.png</div>
        <div class="ql-row"><span>📄</span> invoice.pdf</div>
      </div>`); break;
    case "图片":
      quickLook("图片", "🖼️", `<div class="ql-thumbs">
        <div style="background:linear-gradient(135deg,#5b6ee1,#d65db1)"></div>
        <div style="background:linear-gradient(135deg,#11998e,#38ef7d)"></div>
        <div style="background:linear-gradient(135deg,#ff9966,#ff5e62)"></div>
        <div style="background:linear-gradient(135deg,#0f2027,#2c5364)"></div>
      </div>`); break;
    case "桌面":
      quickLook("桌面", "🖥️", `<div class="ql-list">
        <div class="ql-row"><span>🗂️</span> Macintosh HD</div>
        <div class="ql-row"><span>💻</span> 关于本机</div>
        <div class="ql-row"><span>🗑️</span> 废纸篓</div>
      </div>`); break;
    case "README.txt":
      quickLook("README.txt", "📄", `<pre class="ql-text">欢迎使用 macOS Web！

这是一个用纯 HTML / CSS / JavaScript 打造的
网页版 macOS 桌面模拟环境。

· 双击 Dock 或桌面图标打开应用
· 支持窗口拖拽、缩放、最小化
· 内置计算器、终端、备忘录、多款小游戏

祝你玩得开心 😺

————————————————
Psst… 在终端里试试『steve』『cook』或『thinkdifferent』 😉</pre>`); break;
    case "wallpaper.png":
      openApp("settings"); break;
    case "music.mp3":
      quickLook("music.mp3", "🎵", `<div class="ql-music">
        <div class="ql-cover">🎵</div>
        <div class="ql-song">Untitled Track</div>
        <div class="ql-artist">Unknown Artist · 3:24</div>
        <div class="ql-bar"><span></span></div>
      </div>`); break;
    case "配置":     openApp("settings"); break;
    case "Macintosh HD": openApp("finder"); break;
    case "废纸篓":   openApp("trash"); break;
    default: quickLook(name, "📄", `<div class="ql-list"><div class="ql-row">无法预览此项目</div></div>`);
  }
}

/* 简易预览（Quick Look）浮层 */
function quickLook(title, icon, html) {
  let ql = $("#quicklook");
  if (!ql) { ql = el("div", "hidden"); ql.id = "quicklook"; document.body.appendChild(ql); }
  ql.innerHTML =
    `<div class="ql-panel">
       <div class="ql-head">
         <button class="ql-close" title="关闭">×</button>
         <span class="ql-title">${icon} ${title}</span>
       </div>
       <div class="ql-body">${html}</div>
     </div>`;
  ql.classList.remove("hidden");
  const close = () => ql.classList.add("hidden");
  $(".ql-close", ql).addEventListener("click", close);
  ql.addEventListener("click", (e) => { if (e.target === ql) close(); });
}

/* ---------- Safari ---------- */
function renderSafari(body) {
  body.innerHTML =
    `<div style="display:flex;flex-direction:column;height:100%">
       <div class="safari-bar">
         <button data-act="back">‹</button><button data-act="fwd">›</button>
         <button data-act="reload">⟳</button>
         <input value="https://www.apple.com.cn" />
         <button data-act="go">→</button>
       </div>
       <iframe class="safari-frame" src="about:blank"></iframe>
     </div>`;
  const input = $("input", body), frame = $(".safari-frame", body);
  const load = (u) => {
    // 仅占位，真实外链可能被浏览器拦截，这里显示本地主页
    frame.srcdoc = `<!doctype html><meta charset=utf-8><body style="font-family:sans-serif;margin:40px;color:#333">
      <h1>🌐 Safari</h1><p>当前地址：<b>${u}</b></p>
      <p style="color:#888">这是一个网页版 macOS 的模拟浏览器，出于安全限制无法内嵌真实外部网站，但你可以体验地址栏与导航的交互。</p>
      <p>试试在地址栏输入 <code>about:apps</code> 回车。</p></body>`;
    if (u === "about:apps") frame.srcdoc = `<!doctype html><meta charset=utf-8><body style="font-family:sans-serif;margin:40px;color:#333"><h1>已安装应用</h1><ul><li>访达</li><li>Safari</li><li>计算器</li><li>终端</li><li>备忘录</li><li>系统设置</li></ul></body>`;
  };
  load(input.value);
  $(".safari-bar button[data-act=go]", body).addEventListener("click", () => load(input.value));
  input.addEventListener("keydown", e => { if (e.key === "Enter") load(input.value); });
  $(".safari-bar button[data-act=reload]", body).addEventListener("click", () => load(input.value));
}

/* ---------- 计算器 ---------- */
function renderCalc(body) {
  let expr = "";
  body.innerHTML =
    `<div class="calc">
       <div class="calc-display">0</div>
       <button class="fn" data-k="C">C</button><button class="fn" data-k="±">±</button>
       <button class="fn" data-k="%">%</button><button class="ops" data-k="/">÷</button>
       <button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="ops" data-k="*">×</button>
       <button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="ops" data-k="-">−</button>
       <button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="ops" data-k="+">+</button>
       <button class="zero" data-k="0">0</button><button data-k=".">.</button><button class="ops" data-k="=">=</button>
     </div>`;
  const disp = $(".calc-display", body);
  const show = () => disp.textContent = expr === "" ? "0" : expr;
  $$("button", body).forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.k;
    if (k === "C") expr = "";
    else if (k === "=") { try { expr = String(eval(expr) || 0); } catch { expr = "错误"; } }
    else if (k === "±") expr = expr.startsWith("-") ? expr.slice(1) : "-" + expr;
    else if (k === "%") { try { expr = String(eval(expr) / 100); } catch { expr = "错误"; } }
    else expr += k;
    show();
  }));
}

/* ---------- 终端 ---------- */
function renderTerminal(body) {
  body.innerHTML = `<div class="term"><div class="line">macOS-Web Terminal — 输入 <b>help</b> 查看可用命令</div></div>`;
  const term = $(".term", body);
  const prompt = () => {
    const row = el("div", "cmd-row");
    row.innerHTML = `<span class="prompt">buddy@mac ~ % </span>`;
    const inp = el("input");
    inp.spellcheck = false;
    row.appendChild(inp);
    term.appendChild(row);
    inp.focus();
    inp.addEventListener("keydown", e => {
      if (e.key !== "Enter") return;
      const cmd = inp.value;
      inp.disabled = true;
      const out = runCommand(cmd, term);
      if (out) term.appendChild(el("div", "line", out));
      term.scrollTop = term.scrollHeight;
      prompt();
    });
  };
  body.addEventListener("click", () => { const i = $("input:not([disabled])", term); if (i) i.focus(); });
  prompt();
}
function runCommand(cmd, term) {
  const [c, ...args] = cmd.trim().split(/\s+/);
  switch (c) {
    case "": return "";
    case "help": return "可用命令：\n  help    - 显示帮助\n  date    - 显示日期\n  echo    - 回显文本\n  whoami  - 当前用户\n  ls      - 列出文件\n  clear   - 清屏\n  open    - 打开应用 (finder/safari/calc/notes/settings)\n  neofetch- 系统信息";
    case "date": return new Date().toString();
    case "whoami": return "buddy";
    case "echo": return args.join(" ");
    case "ls": return "Desktop/  Documents/  Downloads/  Pictures/  README.txt";
    case "clear": term.innerHTML = ""; return "";
    case "open": { const a = args[0]; if (APPS[a]) { openApp(a); return `正在打开 ${APPS[a].name}…`; } return `未知应用：${a||""}`; }
    case "neofetch":
      return `        💻        buddy@mac\n     ██████       OS: macOS Web 1.0\n     ██████       Shell: websh\n     ██████       Resolution: ${window.screen.width}x${window.screen.height}\n     ██████       Browser: ${navigator.userAgent.split(" ")[0]}`;
    default: return `command not found: ${c}`;
  }
}

/* ---------- 备忘录 ---------- */
function renderNotes(body) {
  const KEY = "macos_notes";
  let notes = JSON.parse(localStorage.getItem(KEY) || "null") ||
    [{ id: 1, title: "欢迎使用备忘录", body: "这是你的第一条备忘录。\n在右侧编辑内容，会自动保存。" }];
  let cur = notes[0].id;
  const save = () => localStorage.setItem(KEY, JSON.stringify(notes));
  const draw = () => {
    body.innerHTML =
      `<div class="notes">
         <div class="notes-list">
           <div class="notes-new">+ 新建备忘录</div>
           ${notes.map(n => `<div class="note-item ${n.id===cur?"active":""}" data-id="${n.id}">
               <div class="t">${n.title||"新建备忘录"}</div>
               <div class="s">${(n.body||"").split("\n")[0]||"暂无内容"}</div></div>`).join("")}
         </div>
         <div class="notes-editor"><textarea placeholder="开始输入…"></textarea></div>
       </div>`;
    const ta = $(".notes-editor textarea", body);
    const curNote = notes.find(n => n.id === cur);
    ta.value = curNote.body;
    ta.addEventListener("input", () => { curNote.body = ta.value; curNote.title = ta.value.split("\n")[0] || "新建备忘录"; save(); draw(); });
    $$(".note-item", body).forEach(it => it.addEventListener("click", () => { cur = +it.dataset.id; draw(); }));
    $(".notes-new", body).addEventListener("click", () => { const id = Date.now(); notes.push({ id, title: "新建备忘录", body: "" }); cur = id; save(); draw(); });
  };
  draw();
}

/* ---------- 系统设置 ---------- */
function renderSettings(body) {
  const walls = [
    ["linear-gradient(135deg,#5b6ee1,#8a4fce 45%,#d65db1)","#5b6ee1"],
    ["linear-gradient(135deg,#11998e,#38ef7d)","#11998e"],
    ["linear-gradient(135deg,#ff9966,#ff5e62)","#ff5e62"],
    ["linear-gradient(135deg,#0f2027,#203a43,#2c5364)","#2c5364"],
    ["linear-gradient(135deg,#654ea3,#eaafc8)","#654ea3"],
  ];
  const accents = ["#0a84ff","#ff375f","#bf5af2","#30d158","#ff9f0a","#64d2ff"];
  body.innerHTML =
    `<div class="settings">
       <h2 style="margin-bottom:14px">系统设置</h2>
       <div class="set-row"><span class="label">深色模式</span><div class="toggle" id="darkToggle"></div></div>
       <div class="set-row"><span class="label">墙纸</span><div class="swatches" id="walls">${walls.map(w=>`<div class="swatch" data-w="${w[0]}" style="background:${w[1]}"></div>`).join("")}</div></div>
       <div class="set-row"><span class="label">强调色</span><div class="swatches" id="accents">${accents.map(c=>`<div class="swatch" data-c="${c}" style="background:${c}"></div>`).join("")}</div></div>
       <div class="set-row"><span class="label">关于本机</span><button class="toggle on" style="width:auto;padding:0 14px;color:#fff;background:var(--accent);border-radius:7px">查看</button></div>
     </div>`;
  const darkT = $("#darkToggle", body);
  darkT.classList.toggle("on", document.body.classList.contains("dark"));
  darkT.addEventListener("click", () => { document.body.classList.toggle("dark"); darkT.classList.toggle("on"); });
  $$("#walls .swatch", body).forEach(s => s.addEventListener("click", () => { document.documentElement.style.setProperty("--wallpaper", s.dataset.w); $$("#walls .swatch", body).forEach(x=>x.classList.remove("active")); s.classList.add("active"); }));
  $$("#accents .swatch", body).forEach(s => s.addEventListener("click", () => { document.documentElement.style.setProperty("--accent", s.dataset.c); $$("#accents .swatch", body).forEach(x=>x.classList.remove("active")); s.classList.add("active"); }));
  $$("button", body).forEach(b => { if (b.textContent === "查看") b.addEventListener("click", () => openApp("about")); });
}

/* ---------- 关于本机 ---------- */
function renderAbout(body) {
  const ua = navigator.userAgent;
  const browser = /Edg/.test(ua) ? "Edge" : /Chrome/.test(ua) ? "Chrome" : /Firefox/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "未知";
  body.innerHTML =
    `<div class="about">
       <div class="big-logo">💻</div>
       <h2>macOS Web</h2>
       <p>版本 1.0 (Sonoma Web Edition)</p>
       <div class="spec">
         <div><span>芯片</span><span>WebCore Silicon</span></div>
         <div><span>内存</span><span>${Math.round(navigator.deviceMemory||8)} GB</span></div>
         <div><span>启动磁盘</span><span>Macintosh HD</span></div>
         <div><span>浏览器</span><span>${browser}</span></div>
         <div><span>分辨率</span><span>${window.screen.width} × ${window.screen.height}</span></div>
       </div>
     </div>`;
}

/* ---------- 废纸篓 ---------- */
function renderTrash(body) {
  body.innerHTML = `<div class="finder-main" style="height:100%"><div class="file-card"><span class="ico">📄</span><label>旧文件.txt</label></div></div>`;
}

/* ---------- 我的世界（像素挖掘/建造） ---------- */
function renderMinecraft(body) {
  body.style.display = "flex"; body.style.flexDirection = "column";
  body.innerHTML =
    `<div class="game-bar">
       <span class="game-title">⛏️ 我的世界</span>
       <div class="game-tools" id="mc-tools"></div>
     </div>
     <canvas id="mc-canvas"></canvas>`;
  const canvas = $("#mc-canvas", body);
  const COLS = 44, ROWS = 24, T = 14;
  canvas.width = COLS * T; canvas.height = ROWS * T;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");

  const palette = [["break","⛏️ 挖掘"],["grass","草方块"],["dirt","泥土"],["stone","石头"],
                   ["wood","木头"],["leaves","树叶"],["sand","沙子"],["water","水"],["plank","木板"]];
  let tool = "break";
  const toolsBox = $("#mc-tools", body);
  palette.forEach(([t, label], i) => {
    const b = el("button", "game-tool", label);
    if (i === 0) b.classList.add("active");
    b.addEventListener("click", () => { tool = t; $$(".game-tool", toolsBox).forEach(x => x.classList.remove("active")); b.classList.add("active"); });
    toolsBox.appendChild(b);
  });

  // 生成地形
  const grid = [];
  const surface = [];
  for (let c = 0; c < COLS; c++) surface[c] = 8 + Math.round(Math.sin(c * 0.35) * 2 + Math.sin(c * 0.12) * 1.5);
  for (let r = 0; r < ROWS; r++) { grid[r] = []; for (let c = 0; c < COLS; c++) grid[r][c] = "air"; }
  for (let c = 0; c < COLS; c++) {
    const s = surface[c];
    for (let r = s; r < ROWS; r++) grid[r][c] = r === s ? "grass" : (r < s + 3 ? "dirt" : "stone");
  }
  // 种一棵树
  const tc = Math.floor(COLS / 2), ts = surface[tc];
  for (let i = 1; i <= 3; i++) grid[ts - i][tc] = "wood";
  for (let dr = -2; dr <= 1; dr++) for (let dc = -2; dc <= 2; dc++) {
    const rr = ts - 3 + dr, cc = tc + dc;
    if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && !(Math.abs(dr) === 2 && Math.abs(dc) === 2)) grid[rr][cc] = "leaves";
  }
  grid[ts - 3][tc] = "wood";

  const COLORS = {
    grass: ["#6b4a2b","#8a5a32","#4f351e"], dirt: ["#6b4a2b","#8a5a32","#4f351e"],
    stone: ["#8a8a8a","#a5a5a5","#6a6a6a"], wood: ["#6b4a2b","#7d5631","#4f351e"],
    leaves:["#3f9c3f","#52b352","#2f7a2f"], sand: ["#e0d29a","#efe3b0","#c9bb84"],
    water: ["#3a7bd5","#5a97e8","#2c5fa8"], plank:["#b9894f","#cf9d5f","#9c6f3c"],
  };
  function drawTile(type, x, y) {
    if (type === "air") return;
    const C = COLORS[type] || ["#ccc","#ddd","#aaa"];
    ctx.fillStyle = C[0]; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C[1]; ctx.fillRect(x, y, T, 2); ctx.fillRect(x, y, 2, T);
    ctx.fillStyle = C[2]; ctx.fillRect(x, y + T - 2, T, 2); ctx.fillRect(x + T - 2, y, 2, T);
    if (type === "grass") { ctx.fillStyle = "#5fae3a"; ctx.fillRect(x, y, T, 4); ctx.fillStyle = "#4f9430"; ctx.fillRect(x, y + 4, T, 1); }
    if (type === "wood") { ctx.fillStyle = "#4f351e"; ctx.fillRect(x + 3, y, T - 6, T); }
    if (type === "leaves") { ctx.fillStyle = "#2f7a2f"; ctx.fillRect(x + 4, y + 5, 2, 2); ctx.fillRect(x + T - 6, y + T - 7, 2, 2); }
    if (type === "water") { ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x + 2, y + 3, T - 4, 2); }
    if (type === "plank") { ctx.fillStyle = "#9c6f3c"; ctx.fillRect(x, y + T/2 - 1, T, 1); }
  }
  function render() {
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, "#7ec0ee"); g.addColorStop(1, "#cfeefc");
    ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff3a0"; ctx.beginPath(); ctx.arc(canvas.width - 40, 34, 16, 0, 7); ctx.fill();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] !== "air") drawTile(grid[r][c], c * T, r * T);
  }
  let painting = false;
  function apply(e) {
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width) / T);
    const r = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height) / T);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    if (tool === "break") { if (grid[r][c] !== "air") grid[r][c] = "air"; }
    else grid[r][c] = tool;
    render();
  }
  canvas.addEventListener("mousedown", e => { painting = true; apply(e); });
  canvas.addEventListener("mousemove", e => { if (painting) apply(e); });
  window.addEventListener("mouseup", () => painting = false);
  canvas.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); });
  render();
}

/* ---------- 星露谷物语（像素种田） ---------- */
function renderStardew(body) {
  body.style.display = "flex"; body.style.flexDirection = "column";
  body.innerHTML =
    `<div class="game-bar">
       <span class="game-title">🌾 星露谷物语</span>
       <div class="game-stat">💰 <b id="sd-coins">0</b> · 📅 第 <b id="sd-day">1</b> 天</div>
     </div>
     <div class="game-tools" id="sd-tools"></div>
     <canvas id="sd-canvas"></canvas>`;
  const canvas = $("#sd-canvas", body);
  const COLS = 12, ROWS = 8, T = 40;
  canvas.width = COLS * T; canvas.height = ROWS * T;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");

  let coins = 0, day = 1;
  const tiles = [];
  for (let r = 0; r < ROWS; r++) { tiles[r] = []; for (let c = 0; c < COLS; c++) tiles[r][c] = { state: "grass", watered: false, growth: 0 }; }

  let tool = "hoe";
  const pal = [["hoe","⛏ 锄地"],["plant","🌱 种植"],["water","💧 浇水"],["harvest","🧺 收获"],["clear","🗑 铲除"]];
  const box = $("#sd-tools", body);
  pal.forEach(([t, label], i) => {
    const b = el("button", "game-tool", label);
    if (i === 0) b.classList.add("active");
    b.addEventListener("click", () => { tool = t; $$(".game-tool", box).forEach(x => x.classList.remove("active")); b.classList.add("active"); });
    box.appendChild(b);
  });
  const sleep = el("button", "game-tool", "🌙 睡觉(下一天)");
  sleep.style.background = "#ffd479";
  sleep.addEventListener("click", () => {
    day++;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = tiles[r][c];
      if (t.state === "crop" && t.watered) { t.growth = Math.min(3, t.growth + 1); t.watered = false; }
      else if (t.state !== "crop") t.watered = false;
    }
    $("#sd-day", body).textContent = day;
    render();
  });
  box.appendChild(sleep);

  function drawTile(t, x, y) {
    if (t.state === "grass") {
      ctx.fillStyle = "#5aa54a"; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = "#4d9340"; ctx.fillRect(x + 6, y + 8, 3, 3); ctx.fillRect(x + 22, y + 20, 3, 3); ctx.fillRect(x + 30, y + 12, 2, 2);
    } else {
      ctx.fillStyle = t.watered ? "#5a3a1e" : "#7a5230"; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = t.watered ? "#4a2f18" : "#6b4626";
      for (let i = 0; i < 3; i++) ctx.fillRect(x + 5, y + 8 + i * 10, T - 10, 2);
      if (t.state === "crop") {
        const g = t.growth;
        ctx.fillStyle = "#3f8c34"; ctx.fillRect(x + T/2 - 1, y + T - 6 - g * 6, 2, g * 6 + 4);
        if (g >= 1) { ctx.fillStyle = "#46a23a"; ctx.fillRect(x + T/2 - 5, y + T - 10 - g * 5, 10, 3); ctx.fillRect(x + T/2 - 5, y + T - 16 - g * 5, 10, 3); }
        if (g >= 3) { ctx.fillStyle = "#ff8c1a"; ctx.fillRect(x + T/2 - 3, y + T - 6, 6, 5); ctx.fillStyle = "#46a23a"; ctx.fillRect(x + T/2 - 6, y + T - 18, 12, 4); }
      }
    }
    ctx.strokeStyle = "rgba(0,0,0,.08)"; ctx.strokeRect(x + .5, y + .5, T - 1, T - 1);
  }
  function render() { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(tiles[r][c], c * T, r * T); }
  function apply(e) {
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width) / T);
    const r = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height) / T);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    const t = tiles[r][c];
    if (tool === "hoe") { if (t.state === "grass") { t.state = "soil"; t.watered = false; } }
    else if (tool === "plant") { if (t.state === "soil") { t.state = "crop"; t.growth = 0; t.watered = false; } }
    else if (tool === "water") { if (t.state === "soil" || t.state === "crop") t.watered = true; }
    else if (tool === "harvest") { if (t.state === "crop" && t.growth >= 3) { coins += 10; t.state = "soil"; t.watered = false; $("#sd-coins", body).textContent = coins; } }
    else if (tool === "clear") { if (t.state === "crop") { t.state = "soil"; t.watered = false; } else if (t.state === "soil") { t.state = "grass"; t.watered = false; } }
    render();
  }
  let painting = false;
  canvas.addEventListener("mousedown", e => { painting = true; apply(e); });
  canvas.addEventListener("mousemove", e => { if (painting) apply(e); });
  window.addEventListener("mouseup", () => painting = false);
  canvas.addEventListener("contextmenu", e => { e.preventDefault(); e.stopPropagation(); });
  render();
}

/* ---------- 贪吃蛇 ---------- */
function renderSnake(body) {
  body.style.display = "flex"; body.style.flexDirection = "column";
  body.innerHTML =
    `<div class="game-bar">
       <span class="game-title">🐍 贪吃蛇</span>
       <div class="game-stat">得分 <b id="sn-score">0</b></div>
     </div>
     <canvas id="sn-canvas" style="margin:10px auto;display:block;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.25)"></canvas>
     <div style="text-align:center;padding:6px 0 12px">
       <button class="game-tool" id="sn-start">▶ 开始</button>
       <span style="color:var(--text-soft);font-size:12px;margin-left:8px">方向键 / WASD 控制</span>
     </div>`;
  const canvas = $("#sn-canvas", body);
  const N = 20, S = 20;
  canvas.width = N * S; canvas.height = N * S;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");

  let snake, dir, food, score, timer = null, running = false;
  const cell = (x, y, color) => { ctx.fillStyle = color; ctx.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); };
  function placeFood() {
    while (true) { const f = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; if (!snake.some(s => s.x === f.x && s.y === f.y)) { food = f; return; } }
  }
  function draw() {
    ctx.fillStyle = "#0f1020"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,.05)";
    for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(i * S, 0); ctx.lineTo(i * S, canvas.height); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * S); ctx.lineTo(canvas.width, i * S); ctx.stroke(); }
    if (food) cell(food.x, food.y, "#ff5b6e");
    snake.forEach((s, i) => cell(s.x, s.y, i === 0 ? "#7CFF6B" : "#3fcf57"));
  }
  function step() {
    if (!openWindows.snake) { clearInterval(timer); return; }
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= N || head.y < 0 || head.y >= N || snake.some(s => s.x === head.x && s.y === head.y)) { gameOver(); return; }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) { score += 10; $("#sn-score", body).textContent = score; placeFood(); }
    else snake.pop();
    draw();
  }
  function gameOver() { stop(); $("#sn-start", body).textContent = "💀 重新开始"; }
  function start() {
    if (running) return;
    running = true; $("#sn-start", body).textContent = "⏸ 暂停";
    timer = setInterval(step, 110);
  }
  function stop() { running = false; clearInterval(timer); timer = null; $("#sn-start", body).textContent = "▶ 开始"; }
  function reset() { snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]; dir = { x: 1, y: 0 }; score = 0; $("#sn-score", body).textContent = 0; placeFood(); draw(); }
  $("#sn-start", body).addEventListener("click", () => { if (running) stop(); else { if ($("#sn-start", body).textContent === "💀 重新开始") reset(); start(); } });

  document.addEventListener("keydown", (e) => {
    if (focusedWinId !== "snake" || !openWindows.snake) return;
    const a = document.activeElement; if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return;
    const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (map[k]) { if (!running) start(); const [dx, dy] = map[k]; if (!(dx === -dir.x && dy === -dir.y)) dir = { x: dx, y: dy }; e.preventDefault(); }
  });
  reset();
  start();
}

/* ---------- 俄罗斯方块 ---------- */
function renderTetris(body) {
  body.style.display = "flex"; body.style.flexDirection = "column";
  body.innerHTML =
    `<div class="game-bar">
       <span class="game-title">🧱 俄罗斯方块</span>
       <div class="game-stat">分数 <b id="te-score">0</b> · 行 <b id="te-lines">0</b></div>
     </div>
     <div style="display:flex;gap:12px;padding:10px 14px;align-items:flex-start">
       <canvas id="te-canvas"></canvas>
       <div style="display:flex;flex-direction:column;gap:8px;align-items:center">
         <div style="font-size:12px;color:var(--text-soft)">下一个</div>
         <canvas id="te-next" width="72" height="72" style="background:rgba(0,0,0,.06);border-radius:6px"></canvas>
         <button class="game-tool" id="te-start">▶ 开始</button>
         <div style="font-size:11px;color:var(--text-soft);line-height:1.6">← → 移动<br>↑ 旋转 · ↓ 加速<br>空格 速降</div>
       </div>
     </div>`;
  const COLS = 10, ROWS = 20, S = 18;
  const canvas = $("#te-canvas", body);
  canvas.width = COLS * S; canvas.height = ROWS * S;
  canvas.style.imageRendering = "pixelated";
  const ctx = canvas.getContext("2d");
  const nextCanvas = $("#te-next", body);
  const nctx = nextCanvas.getContext("2d");

  const PIECES = [
    { c: "#4ad8e8", m: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
    { c: "#f7d038", m: [[1,1],[1,1]] },
    { c: "#b06fe0", m: [[0,1,0],[1,1,1],[0,0,0]] },
    { c: "#5fd35f", m: [[0,1,1],[1,1,0],[0,0,0]] },
    { c: "#ef5b5b", m: [[1,1,0],[0,1,1],[0,0,0]] },
    { c: "#5b7bef", m: [[1,0,0],[1,1,1],[0,0,0]] },
    { c: "#ef9b3b", m: [[0,0,1],[1,1,1],[0,0,0]] },
  ];
  const rotate = (m) => { const N = m.length, r = m.map(r => r.slice()); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) r[i][j] = m[N - 1 - j][i]; return r; };

  let board, cur, next, score, lines, timer = null, running = false, speed = 600;
  function emptyBoard() { return Array.from({ length: ROWS }, () => Array(COLS).fill(null)); }
  function spawn() {
    const p = next || PIECES[Math.floor(Math.random() * PIECES.length)];
    next = PIECES[Math.floor(Math.random() * PIECES.length)];
    cur = { m: p.m, c: p.c, x: Math.floor((COLS - p.m.length) / 2), y: 0 };
    if (collides(cur.m, cur.x, cur.y)) gameOver();
    drawNext();
  }
  function collides(m, x, y) {
    for (let i = 0; i < m.length; i++) for (let j = 0; j < m.length; j++) {
      if (!m[i][j]) continue;
      const nx = x + j, ny = y + i;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
    return false;
  }
  function merge() {
    cur.m.forEach((row, i) => row.forEach((v, j) => { if (v) { const ny = cur.y + i, nx = cur.x + j; if (ny >= 0) board[ny][nx] = cur.c; } }));
  }
  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(c => c)) { board.splice(r, 1); board.unshift(Array(COLS).fill(null)); cleared++; r++; }
    }
    if (cleared) { lines += cleared; score += [0, 100, 300, 500, 800][cleared] || cleared * 200; $("#te-score", body).textContent = score; $("#te-lines", body).textContent = lines; }
  }
  function drawCell(g, x, y, color) { g.fillStyle = color; g.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x * S + 1, y * S + 1, S - 2, 3); }
  function draw() {
    ctx.fillStyle = "#11131f"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,.05)";
    for (let i = 0; i <= COLS; i++) { ctx.beginPath(); ctx.moveTo(i * S, 0); ctx.lineTo(i * S, canvas.height); ctx.stroke(); }
    for (let i = 0; i <= ROWS; i++) { ctx.beginPath(); ctx.moveTo(0, i * S); ctx.lineTo(canvas.width, i * S); ctx.stroke(); }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (board[r][c]) drawCell(ctx, c, r, board[r][c]);
    if (cur) cur.m.forEach((row, i) => row.forEach((v, j) => { if (v) { const ny = cur.y + i; if (ny >= 0) drawCell(ctx, cur.x + j, ny, cur.c); } }));
  }
  function drawNext() {
    nctx.clearRect(0, 0, 72, 72);
    if (!next) return;
    const m = next.m, off = (4 - m.length) * S / 2 + 9;
    m.forEach((row, i) => row.forEach((v, j) => { if (v) { nctx.fillStyle = next.c; nctx.fillRect(off + j * 13 + 1, off + i * 13 + 1, 11, 11); } }));
  }
  function step() {
    if (!openWindows.tetris) { clearInterval(timer); return; }
    if (!collides(cur.m, cur.x, cur.y + 1)) cur.y++;
    else { merge(); clearLines(); spawn(); }
    draw();
  }
  function move(dx) { if (!collides(cur.m, cur.x + dx, cur.y)) { cur.x += dx; draw(); } }
  function rotatePiece() {
    const nm = rotate(cur.m);
    for (const kx of [0, -1, 1, -2, 2]) if (!collides(nm, cur.x + kx, cur.y)) { cur.m = nm; cur.x += kx; draw(); return; }
  }
  function hardDrop() { while (!collides(cur.m, cur.x, cur.y + 1)) cur.y++; merge(); clearLines(); spawn(); draw(); }
  function gameOver() { stop(); $("#te-start", body).textContent = "💀 重新开始"; }
  function start() {
    if (running) return;
    if ($("#te-start", body).textContent === "💀 重新开始" || score === 0 && !board) reset();
    running = true; $("#te-start", body).textContent = "⏸ 暂停";
    timer = setInterval(step, speed);
  }
  function stop() { running = false; clearInterval(timer); timer = null; $("#te-start", body).textContent = "▶ 开始"; }
  function reset() { board = emptyBoard(); score = 0; lines = 0; $("#te-score", body).textContent = 0; $("#te-lines", body).textContent = 0; spawn(); draw(); }

  $("#te-start", body).addEventListener("click", () => {
    if (running) stop();
    else { if ($("#te-start", body).textContent === "💀 重新开始") reset(); start(); }
  });
  document.addEventListener("keydown", (e) => {
    if (focusedWinId !== "tetris" || !openWindows.tetris) return;
    const a = document.activeElement; if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!running) start();
    if (k === "arrowleft") { move(-1); e.preventDefault(); }
    else if (k === "arrowright") { move(1); e.preventDefault(); }
    else if (k === "arrowdown") { step(); e.preventDefault(); }
    else if (k === "arrowup") { rotatePiece(); e.preventDefault(); }
    else if (k === " ") { hardDrop(); e.preventDefault(); }
  });
  reset();
  start();
}

/* ===================== 启动台 ===================== */
function openLaunchpad() {
  const lp = $("#launchpad");
  lp.innerHTML = Object.entries(APPS).filter(([id,a]) => id !== "launchpad" && id !== "trash")
    .map(([id,a]) => `<div class="lp-item" data-app="${id}"><span class="ico">${a.icon}</span><label>${a.name}</label></div>`).join("");
  lp.classList.remove("hidden");
  $$(".lp-item", lp).forEach(it => it.addEventListener("click", () => { lp.classList.add("hidden"); openApp(it.dataset.app); }));
}
document.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    $("#launchpad").classList.add("hidden");
    const ql = $("#quicklook"); if (ql) ql.classList.add("hidden");
  }
});

/* ===================== 菜单栏下拉 ===================== */
const MENUS = {
  apple: [
    { label: "关于本机", act: () => openApp("about") },
    { sep: 1 },
    { label: "系统设置…", act: () => openApp("settings") },
    { label: "启动台", act: openLaunchpad },
    { sep: 1 },
    { label: "锁定屏幕", act: () => alert("🔒 已锁定（演示）") },
    { label: "重新启动…", act: () => location.reload() },
    { label: "关机…", act: () => alert("⏻ 正在关机（演示）") },
  ],
  app: [], // 动态填充
  file: [ { label: "新建窗口", act: () => {} }, { label: "打开…", act: () => {} }, { sep:1 }, { label: "关闭窗口", act: () => closeWindow(activeApp), disabled: true } ],
  edit: [ { label: "撤销", disabled: 1 }, { label: "重做", disabled: 1, sepAfter: 1 }, { label: "剪切", disabled: 1 }, { label: "拷贝", disabled: 1 }, { label: "粘贴", disabled: 1 } ],
  view: [ { label: "进入全屏幕", act: () => toggleMax(activeApp) }, { label: "显示标签页栏", disabled: 1 } ],
  window: [ { label: "最小化", act: () => minimizeWindow(activeApp) }, { label: "缩放", act: () => toggleMax(activeApp) }, { sep:1 }, { label: "全部置于顶层", act: () => Object.keys(openWindows).forEach(focusWindow) } ],
  help: [ { label: `关于 ${"macOS Web"} 帮助`, act: () => openApp("about") } ],
};
const APP_MENUS = {
  finder:   [ {label:"新建访达窗口",act:()=>openApp("finder")}, {label:"前往文件夹…"} ],
  safari:   [ {label:"新建标签页",disabled:1}, {label:"显示起始页",disabled:1} ],
  calc:     [ {label:"基本",disabled:1}, {label:"科学"} ],
  terminal: [ {label:"新建窗口",act:()=>openApp("terminal")}, {label:"清除屏幕",act:()=>{const w=openWindows.terminal; if(w) runCommand("clear", $(".term",w.win))}} ],
};

function buildDropdown(name) {
  const dd = $("#dropdown");
  let items = MENUS[name] || [];
  if (name === "app") items = [{ label: `关于 ${APPS[activeApp]?.name||""}`, act: () => openApp("about") }, { sep:1 }, ...(APP_MENUS[activeApp]||[]), { sep:1 }, { label:"退出 "+ (APPS[activeApp]?.name||""), act: () => closeWindow(activeApp) }];
  dd.innerHTML = items.map(it => it.sep ? `<div class="dropdown-sep"></div>`
    : `<div class="dropdown-item ${it.disabled?"disabled":""}"><span>${it.label}</span>${it.shortcut?`<span class="shortcut">${it.shortcut}</span>`:""}</div>`).join("");
  $$(".dropdown-item", dd).forEach((it, i) => {
    if (items[i] && items[i].act && !items[i].disabled) it.addEventListener("click", () => { items[i].act(); closeDropdown(); });
  });
}
function openDropdown(name, btn) {
  const dd = $("#dropdown");
  buildDropdown(name);
  dd.classList.remove("hidden");
  const r = btn.getBoundingClientRect();
  dd.style.left = r.left + "px";
  $$(".menu-item").forEach(m => m.classList.remove("active"));
  btn.classList.add("active");
}
function closeDropdown() { $("#dropdown").classList.add("hidden"); $$(".menu-item").forEach(m => m.classList.remove("active")); }

$$(".menu-item").forEach(btn => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const m = btn.dataset.menu;
    if (!$("#dropdown").classList.contains("hidden") && btn.classList.contains("active")) { closeDropdown(); return; }
    openDropdown(m, btn);
  });
});
document.addEventListener("click", closeDropdown);

/* 菜单栏右侧控件 */
$("#control-center").addEventListener("click", () => openApp("settings"));
$("#search").addEventListener("click", () => { const q = prompt("聚焦搜索："); if (q) { if (APPS[q]) openApp(q); else alert("未找到：" + q); } });

/* ===================== 桌面右键菜单 ===================== */
const DESKTOP_MENU = [
  { label: "更改桌面背景", act: () => openApp("settings") },
  { label: "打开访达", act: () => openApp("finder") },
  { sep: 1 },
  { label: "整理图标", act: () => {} },
  { label: "显示简介", act: () => openApp("about") },
  { sep: 1 },
  { label: "显示/隐藏桌面宠物", act: () => { localStorage.getItem("pet_hidden") === "1" ? showPet() : hidePet(); } },
];
$("#desktop").addEventListener("contextmenu", (e) => {
  e.preventDefault();
  const cm = $("#context-menu");
  cm.innerHTML = DESKTOP_MENU.map(it => it.sep ? `<div class="dropdown-sep"></div>` : `<div class="dropdown-item">${it.label}</div>`).join("");
  cm.style.left = Math.min(e.clientX, window.innerWidth-210) + "px";
  cm.style.top = Math.min(e.clientY, window.innerHeight-160) + "px";
  cm.classList.remove("hidden");
  $$(".dropdown-item", cm).forEach((it,i)=>{ if(DESKTOP_MENU[i]&&DESKTOP_MENU[i].act) it.addEventListener("click",()=>{DESKTOP_MENU[i].act();cm.classList.add("hidden");}); });
});
document.addEventListener("click", () => $("#context-menu").classList.add("hidden"));

/* ===================== 桌面图标 ===================== */
$$("#desktop-icons .desk-icon").forEach(ic => ic.addEventListener("dblclick", () => {
  const id = ic.dataset.app;
  if (id === "trash") openApp("trash"); else openApp(id);
}));

/* 最小化窗口点击 Dock 还原 */
document.addEventListener("click", (e) => {
  const item = e.target.closest(".dock-item");
  if (item && item.dataset.app && openWindows[item.dataset.app]?.minimized) restoreWindow(item.dataset.app);
});

/* ===================== 桌面宠物：英国短毛猫（多姿态 + 抠图） ===================== */
let petEl = null;
const PET_KEY = "macos_pet_pos";

// 不同姿态（由 AI 生成，纯绿底便于抠图）
const PET_POSES = [
  { name: "sit",     src: "assets/pet-pose-sit.png" },
  { name: "walk",    src: "assets/pet-pose-walk.png" },
  { name: "loaf",    src: "assets/pet-pose-loaf.png" },
  { name: "stretch", src: "assets/pet-pose-stretch.png" },
];
const FALLBACK_SRC = "assets/pet-cat.jpg";
const IDLE_POSES = ["sit", "loaf", "stretch"];

let poseData = {};      // name -> 透明 PNG dataURL
let poseReady = false;
let petCurrent = "sit";

// 抠图：用四角估算背景色，移除相近像素，得到仅含猫的透明图
function cutout(img) {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height);
  const p = d.data;
  const pts = [[2,2],[c.width-3,2],[2,c.height-3],[c.width-3,c.height-3],[(c.width/2)|0,2],[2,(c.height/2)|0]];
  let br=0,bg=0,bb=0;
  for (const [px,py] of pts){ const s=x.getImageData(px,py,1,1).data; br+=s[0];bg+=s[1];bb+=s[2]; }
  br/=pts.length; bg/=pts.length; bb/=pts.length;
  const TH = 64, FE = 50;
  for (let i=0;i<p.length;i+=4){
    const dr=p[i]-br, dg=p[i+1]-bg, db=p[i+2]-bb;
    const dist=Math.sqrt(dr*dr+dg*dg+db*db);
    if (dist < TH) p[i+3]=0;
    else if (dist < TH+FE) p[i+3]=Math.round(255*(dist-TH)/FE);
  }
  x.putImageData(d,0,0);
  return c.toDataURL("image/png");
}

function loadAndCut(src){
  return new Promise((res)=>{
    const img = new Image();
    img.onload = ()=> res(cutout(img));
    img.onerror = ()=> res(null);
    img.src = src;
  });
}

async function initPoses(){
  if (poseReady) return;
  const fb = await loadAndCut(FALLBACK_SRC);
  for (const p of PET_POSES){
    let d = await loadAndCut(p.src);
    poseData[p.name] = d || fb;
  }
  poseReady = true;
}

function setPose(name){
  if (!petEl || !poseData[name]) return;
  const img = $(".pet-img", petEl);
  if (img) img.src = poseData[name];
  petCurrent = name;
}

function createPet() {
  if (petEl) return;
  let pos = JSON.parse(localStorage.getItem(PET_KEY) || "null");
  if (!pos) pos = { x: 56, y: Math.max(40, window.innerHeight - 176) };

  const pet = el("div", "desktop-pet");
  pet.innerHTML =
    `<div class="pet-close" title="隐藏宠物">×</div>` +
    `<div class="pet-bubble hidden"></div><div class="cat-flip"><img class="pet-img" src="${poseData["sit"] || FALLBACK_SRC}" alt="英国短毛猫" draggable="false"></div>`;
  document.body.appendChild(pet);
  pet.style.left = pos.x + "px";
  pet.style.top = pos.y + "px";
  petEl = pet;
  const bubble = $(".pet-bubble", pet);
  const flip = $(".cat-flip", pet);
  const groundTop = () => Math.max(40, window.innerHeight - 176);

  // 隐藏按钮
  $(".pet-close", pet).addEventListener("click", (e) => { e.stopPropagation(); hidePet(); });

  // 拖拽 / 点击
  let dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;
  pet.addEventListener("pointerdown", (e) => {
    if (e.target.classList.contains("pet-close")) return;
    dragging = true; moved = false;
    pet.style.transition = "";
    sx = e.clientX; sy = e.clientY;
    const r = pet.getBoundingClientRect();
    ox = r.left; oy = r.top;
    pet.setPointerCapture(e.pointerId);
    pet.classList.add("dragging");
  });
  pet.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    if (dx < -4) flip.classList.add("flip");
    else if (dx > 4) flip.classList.remove("flip");
    let nx = Math.max(0, Math.min(window.innerWidth - 96, ox + dx));
    let ny = Math.max(32, Math.min(window.innerHeight - 92, oy + dy));
    pet.style.left = nx + "px"; pet.style.top = ny + "px";
  });
  pet.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false; pet.classList.remove("dragging");
    const r = pet.getBoundingClientRect();
    pos = { x: r.left, y: r.top };
    localStorage.setItem(PET_KEY, JSON.stringify(pos));
    if (!moved) meow();
  });

  // 说话气泡
  const lines = ["喵～", "陪我玩会儿嘛 😺", "咕噜咕噜~", "摸摸我好不好", "今天也要开心哦", "喵呜～",
    "🍎 Stay hungry, stay foolish", "活着就是为了改变世界。", "求知若饥，虚心若愚。", "设计是产品如何运作。"];
  let bubbleTimer = null;
  function meow() {
    bubble.textContent = lines[Math.floor(Math.random() * lines.length)];
    bubble.classList.remove("hidden");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.add("hidden"), 2200);
  }

  // 双击爱心
  pet.addEventListener("dblclick", (e) => { e.preventDefault(); spawnHeart(pet); });

  function spawnHeart(p) {
    const isApple = Math.random() < 0.7;
    const h = el("div", "pet-heart", isApple ? "🍎" : "💗");
    const r = p.getBoundingClientRect();
    h.style.left = (r.left + r.width / 2 - 10) + "px";
    h.style.top = r.top + "px";
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 1000);
  }

  // 空闲时随机切换姿态
  function idlePose(){
    setTimeout(() => {
      if (petEl !== pet) return;
      if (dragging || pet.classList.contains("walking")) { idlePose(); return; }
      setPose(IDLE_POSES[Math.floor(Math.random()*IDLE_POSES.length)]);
      idlePose();
    }, 7000 + Math.random()*7000);
  }
  idlePose();

  // 空闲时沿桌面行走
  function wander() {
    setTimeout(() => {
      if (petEl !== pet) return;
      if (dragging) { wander(); return; }
      const curX = parseFloat(pet.style.left) || 0;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const dist = 120 + Math.random() * (window.innerWidth - 240);
      let nx = Math.max(10, Math.min(window.innerWidth - 110, curX + dir * dist));
      const ny = groundTop() + (Math.random() * 14 - 7);
      flip.classList.toggle("flip", dir < 0);
      setPose("walk");
      pet.style.transition = "left 3.4s linear, top 3.4s ease-in-out";
      pet.classList.add("walking");
      pet.style.left = nx + "px"; pet.style.top = ny + "px";
      setTimeout(() => {
        if (petEl === pet) { pet.classList.remove("walking"); pet.style.transition = ""; setPose(IDLE_POSES[Math.floor(Math.random()*IDLE_POSES.length)]); }
      }, 3500);
      wander();
    }, 4500 + Math.random() * 6000);
  }
  wander();
}

function hidePet() {
  if (petEl) { petEl.remove(); petEl = null; }
  localStorage.setItem("pet_hidden", "1");
}
function showPet() {
  localStorage.setItem("pet_hidden", "0");
  if (poseReady) createPet(); else initPoses().then(createPet);
}
function initDesktopPet() {
  if (localStorage.getItem("pet_hidden") === "1") return;
  initPoses().then(createPet);
}
