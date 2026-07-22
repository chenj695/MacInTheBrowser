/* ============================================================
 *  macOS Web — 苹果 / 乔布斯 / 库克 隐藏彩蛋
 *  本文件在 app.js 之后加载，通过包装全局渲染函数与新增
 *  全局监听来实现彩蛋，不改动主程序核心逻辑。
 * ========================================================== */
(function () {
  "use strict";

  /* ---------- 工具 ---------- */
  let _uid = 0;
  const uid = () => "egg" + (++_uid);

  /* 六色彩虹苹果 SVG（经典 1977–1998 配色） */
  function rainbowApple(size) {
    const c = ["#61bb46", "#fdb827", "#f5821f", "#e03a3c", "#963d97", "#009ddc"];
    const id = uid();
    const stops = c.map((col, i) => `<stop offset="${(i * 100 / 6).toFixed(1)}%" stop-color="${col}"/>`).join("");
    const h = (size * 200 / 170).toFixed(1);
    return `<svg viewBox="0 0 170 200" width="${size}" height="${h}" aria-hidden="true">` +
      `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs>` +
      `<path fill="url(#${id})" d="M150.4 98.4c-.1-19.4 15.9-28.7 16.6-29.2-9-13.3-23.1-15.1-28.1-15.3-12-1.2-23.4 7-29.5 7-6.1 0-15.5-6.9-25.5-6.7-13.1.2-25.2 7.6-31.9 19.3-13.6 23.6-3.5 58.6 9.8 77.8 6.5 9.4 14.2 19.9 24.3 19.5 9.7-.4 13.4-6.3 25.2-6.3 11.7 0 15 6.3 25.3 6.1 10.4-.2 17-9.5 23.4-18.9 7.4-10.8 10.4-21.3 10.6-21.8-23.1-8.8-22.2-37.9-22-37.5zm-22.9-60c5.4-6.5 9.1-15.6 8.1-24.7-7.8.3-17.2 5.2-22.8 11.7-5 5.8-9.4 15.1-8.2 23.9 8.7.7 17.6-4.4 22.9-10.9z"/>` +
      `</svg>`;
  }

  /* 通用全屏浮层 */
  function eggOverlay(html, opts = {}) {
    const ov = el("div", "egg-overlay" + (opts.dark ? " dark" : ""));
    ov.innerHTML = `<div class="egg-card ${opts.cardClass || ""}">${html}</div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("show"));
    const close = () => { ov.classList.remove("show"); setTimeout(() => ov.remove(), 320); };
    ov.addEventListener("click", e => { if (e.target === ov) close(); });
    if (opts.autoclose) setTimeout(close, opts.autoclose);
    return { ov, close };
  }

  /* 轻量提示 */
  function toast(msg) {
    let t = $("#egg-toast");
    if (!t) { t = el("div"); t.id = "egg-toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ============================================================
   *  一、终端彩蛋命令（包装 runCommand）
   * ========================================================== */
  const _runCommand = runCommand;
  window.runCommand = function (cmd, term) {
    const raw = (cmd || "").trim();
    const [c] = raw.split(/\s+/);
    const lc = (c || "").toLowerCase();

    if (lc === "help")
      return _runCommand(cmd, term) +
        "\n\n  — 隐藏彩蛋 —\n  thinkdifferent  steve  cook  apple  rdistortion  1976  1984  airpods  chime  airdrop  handoff  findmy  easter";

    const egg = handleEggCommand(raw, term);
    if (egg !== undefined) return egg;
    return _runCommand(cmd, term);
  };

  function handleEggCommand(raw, term) {
    const [c] = raw.split(/\s+/);
    const lc = (c || "").toLowerCase();
    switch (lc) {
      case "thinkdifferent":
        eggOverlay(thinkDifferentCard(), { dark: true, cardClass: "td", autoclose: 5200 });
        return "✨ 已致敬 Think Different";
      case "rdistortion":
        rdistortion();
        return "🌀 现实扭曲力场已激活";
      case "steve": case "jobs":
        return steveInfo();
      case "cook": case "tim":
        return cookInfo();
      case "apple":
        return appleInfo();
      case "1976":
        eggOverlay(yearCard("1976"), { cardClass: "year", autoclose: 6000 });
        return "";
      case "1984":
        eggOverlay(yearCard("1984"), { dark: true, cardClass: "year", autoclose: 6000 });
        return "";
      case "airpods":
        showAirPods();
        return "🎧 AirPods 已连接";
      case "chime":
        playChime();
        return "🔊 播放开机音效";
      case "airdrop":
        showAirDrop(pick(FINDER_FILES));
        return "📡 正在通过 AirDrop 发送 " + pick(FINDER_FILES);
      case "handoff":
        showHandoff(...pick(HANDOFF_PAIRS));
        return "🔄 已收到来自其他设备的接力";
      case "findmy":
        showFindMy();
        return "📍 正在定位你的 Mac…";
      case "easter":
        return eggList();
      default:
        return undefined;
    }
  }

  function steveInfo() {
    return "史蒂夫·乔布斯 (Steve Jobs, 1955–2011)\n" +
      "苹果联合创始人、前 CEO，被誉为科技与人文交汇的布道者。\n\n" +
      "名言：\n" +
      "  “Stay hungry, stay foolish.”（求知若饥，虚心若愚）\n" +
      "  “活着就是为了改变世界，难道还有其他原因吗？”\n\n" +
      "冷知识：他还是皮克斯动画的幕后推手，《玩具总动员》由此诞生 🍿";
  }
  function cookInfo() {
    return "蒂姆·库克 (Tim Cook, 1960– )\n" +
      "苹果现任 CEO，2011 年接棒乔布斯，以运营效率与隐私立场著称。\n\n" +
      "名言：\n" +
      "  “我认为隐私是一项基本人权。”\n" +
      "  “我们最重要的目标，是让世界变得更好。”\n\n" +
      "冷知识：他以凌晨 3:45 起床、热爱健身闻名，被称为“最安静的革命者” 🏃";
  }
  function appleInfo() {
    return "🍎 Apple Inc.\n" +
      "成立于 1976 年 4 月 1 日，总部位于加州库比蒂诺。\n\n" +
      "冷知识：\n" +
      "  · 六色彩虹 logo 使用于 1977–1998 年\n" +
      "  · Macintosh 于 1984 年发布，广告由《银翼杀手》导演 Ridley Scott 执导\n" +
      "  · “Think Different” 是 1997 年乔布斯回归后的品牌宣言";
  }
  function eggList() {
    return "隐藏彩蛋一览：\n" +
      "  命令    thinkdifferent / steve / cook / apple / rdistortion / 1976 / 1984 / airpods / chime / airdrop / handoff / findmy\n" +
      "  快捷键  Cmd(或Ctrl)+Shift+J → One more thing…\n" +
      "          Cmd(或Ctrl)+Shift+T → 时光机（复古皮肤）\n" +
      "  其它    连点左上角 🍎 菜单 5 次、计算器输入 1955 / 1960、\n" +
      "          关于本机点芯片、聚焦搜索 apple/乔布斯/库克、Safari 输 about:apple";
  }

  function thinkDifferentCard() {
    return `<div class="td-card">
      ${rainbowApple(120)}
      <div class="td-title">Think Different</div>
      <div class="td-sub">致那些疯狂的人……</div>
      <p class="td-p">他们特立独行，他们打破常规，他们异想天开。<br>
      你可以引用他们、反对他们、颂扬或是诋毁他们，<br>
      但唯独不能忽视他们。— 1997</p>
    </div>`;
  }
  function yearCard(y) {
    if (y === "1976")
      return `<div class="year-card">
        <div class="year-big">1976</div>
        <p>4 月 1 日，<b>苹果公司</b>由 Steve Jobs、Steve Wozniak 与 Ronald Wayne 共同创立。<br>
        （Wayne 在两周后退出，并放弃了 10% 的股份 😅）</p>
      </div>`;
    return `<div class="year-card bw">
        <div class="year-big">1984</div>
        <p>1 月 24 日，<b>Macintosh</b> 发布。<br>
        前一天的 “1984” 广告（Ridley Scott 执导）<br>至今仍是科技史上最经典的发布会预热。</p>
        <div class="year-tag">“Why 1984 won’t be like 1984.”</div>
      </div>`;
  }

  /* 现实扭曲力场：整屏轻微扭曲后复原 */
  function rdistortion() {
    document.body.classList.add("rdf");
    setTimeout(() => document.body.classList.remove("rdf"), 1100);
  }

  /* ============================================================
   *  二、计算器彩蛋（1955 / 1960）
   * ========================================================== */
  const _renderCalc = renderCalc;
  window.renderCalc = function (body) {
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
      else if (k === "=") {
        if (expr === "1955") { disp.textContent = "Stay hungry, stay foolish 🍎"; expr = ""; return; }
        if (expr === "1960") { disp.textContent = "Tim Cook · 最安静的革命"; expr = ""; return; }
        try { expr = String(eval(expr) || 0); } catch { expr = "错误"; }
      }
      else if (k === "±") expr = expr.startsWith("-") ? expr.slice(1) : "-" + expr;
      else if (k === "%") { try { expr = String(eval(expr) / 100); } catch { expr = "错误"; } }
      else expr += k;
      show();
    }));
  };

  /* ============================================================
   *  三、关于本机彩蛋（芯片心跳 + 库克签名）
   * ========================================================== */
  const _renderAbout = renderAbout;
  window.renderAbout = function (body) {
    _renderAbout(body);
    const rows = $$(".about .spec div", body);
    if (!rows.length) return;
    const chipRow = rows[0];                 // 芯片行
    const val = chipRow.children[1];
    let clicks = 0, mweb = false;
    chipRow.style.cursor = "pointer";
    chipRow.title = "点我试试";
    const beat = () => { val.classList.remove("chip-heart"); void val.offsetWidth; val.classList.add("chip-heart"); };
    chipRow.addEventListener("click", () => {
      beat();
      mweb = !mweb;
      val.textContent = mweb ? "Apple M-Web" : "WebCore Silicon";
      clicks++;
      if (clicks >= 3 && !$("#cook-sign", body)) {
        const sig = el("div", "cook-sign", "— Tim");
        $(".about", body).appendChild(sig);
        requestAnimationFrame(() => sig.classList.add("show"));
        clicks = 0;
        toast("✍️ 库克为你签了名");
      }
    });
  };

  /* ============================================================
   *  四、系统设置彩蛋（移除充电头 🔌）
   * ========================================================== */
  const _renderSettings = renderSettings;
  window.renderSettings = function (body) {
    _renderSettings(body);
    const chimeRow = el("div", "set-row");
    chimeRow.innerHTML =
      `<span class="label">开机音效 🔊</span>` +
      `<div class="toggle" id="chimeToggle"></div>`;
    $(".settings", body).appendChild(chimeRow);
    const cto = $("#chimeToggle", chimeRow);
    cto.classList.toggle("on", localStorage.getItem("macos_chime") !== "0");
    cto.addEventListener("click", () => {
      const on = !cto.classList.contains("on");
      cto.classList.toggle("on", on);
      localStorage.setItem("macos_chime", on ? "1" : "0");
      if (on) playChime();
    });

    const row = el("div", "set-row");
    row.innerHTML =
      `<span class="label">移除充电头 🔌 <span style="color:var(--text-soft);font-size:11px">（环保模式）</span></span>` +
      `<div class="toggle" id="chargerToggle"></div>`;
    $(".settings", body).appendChild(row);
    const t = $("#chargerToggle", row);
    let removed = false;
    t.addEventListener("click", () => {
      removed = !removed;
      t.classList.toggle("on", removed);
      const icon = $('#dock .dock-item[data-app="settings"]');
      if (icon) icon.classList.toggle("charger-removed", removed);
      toast(removed ? "🔌 为地球减负，充电头已移除（图标缩水中）" : "🔌 充电头已放回，地球松了口气");
    });
  };

  /* ============================================================
   *  五、Safari 隐藏页（about:apple / apple://1998）
   * ========================================================== */
  const _renderSafari = renderSafari;
  window.renderSafari = function (body) {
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
      const lu = (u || "").trim().toLowerCase();
      if (u === "about:apple" || lu === "apple://1998") { frame.srcdoc = retroApplePage(); return; }
      frame.srcdoc = `<!doctype html><meta charset=utf-8><body style="font-family:sans-serif;margin:40px;color:#333">
        <h1>🌐 Safari</h1><p>当前地址：<b>${u}</b></p>
        <p style="color:#888">这是一个网页版 macOS 的模拟浏览器，出于安全限制无法内嵌真实外部网站，但你可以体验地址栏与导航的交互。</p>
        <p>试试在地址栏输入 <code>about:apple</code> 回车。</p></body>`;
      if (u === "about:apps") frame.srcdoc = `<!doctype html><meta charset=utf-8><body style="font-family:sans-serif;margin:40px;color:#333"><h1>已安装应用</h1><ul><li>访达</li><li>Safari</li><li>计算器</li><li>终端</li><li>备忘录</li><li>系统设置</li></ul></body>`;
    };
    load(input.value);
    $(".safari-bar button[data-act=go]", body).addEventListener("click", () => load(input.value));
    input.addEventListener("keydown", e => { if (e.key === "Enter") load(input.value); });
    $(".safari-bar button[data-act=reload]", body).addEventListener("click", () => load(input.value));
  };

  function retroApplePage() {
    return `<!doctype html><meta charset=utf-8>
    <style>
      body{margin:0;font-family:"Geneva","Verdana",sans-serif;background:#fff;color:#000;}
      .top{text-align:center;padding:18px;border-bottom:2px solid #000;}
      .nav{background:#000;color:#fff;text-align:center;padding:6px;font-size:12px;letter-spacing:1px;}
      .nav a{color:#fff;text-decoration:none;margin:0 10px;}
      .hero{text-align:center;padding:36px 20px;}
      .hero h1{font-size:30px;margin:0 0 6px;}
      .hero p{color:#444;font-size:13px;}
      .foot{background:#eee;border-top:1px solid #999;padding:14px;text-align:center;font-size:11px;color:#666;}
    </style>
    <div class="top">${rainbowApple(58)}</div>
    <div class="nav"><a>Store</a><a>Mac</a><a>iMac</a><a>PowerBook</a><a>QuickTime</a><a>Support</a></div>
    <div class="hero">
      <h1>Welcome to Apple</h1>
      <p>1998 复古页面 · 由 macOS Web 模拟呈现</p>
      <p style="margin-top:18px;font-size:12px;color:#888">（这是致敬 90 年代末 apple.com 的彩蛋页 😉）</p>
    </div>
    <div class="foot">Copyright © 1998 Apple Computer, Inc. · 本页为粉丝向彩蛋，非真实网站。</div>`;
  }

  /* ============================================================
   *  六、聚焦搜索彩蛋（apple / 乔布斯 / 库克）
   * ========================================================== */
  (function patchSearch() {
    const s = $("#search");
    if (!s) return;
    const clone = s.cloneNode(true);          // 克隆以移除原有监听
    s.parentNode.replaceChild(clone, s);
    clone.addEventListener("click", () => {
      const q = prompt("聚焦搜索：");
      if (!q) return;
      const kv = q.trim().toLowerCase();
      const MAP = {
        "apple": "apple", "苹果": "apple",
        "乔布斯": "jobs", "jobs": "jobs", "steve": "jobs",
        "库克": "cook", "cook": "cook", "tim": "cook",
      };
      const key = MAP[kv];
      if (key) { eggOverlay(spotlightCard(key, q), { cardClass: "spotlight" }); return; }
      if (APPS[kv]) { openApp(kv); return; }
      alert("未找到：" + q);
    });
  })();

  function spotlightCard(key, q) {
    if (key === "jobs")
      return `<div class="sl-card"><div class="sl-h">🔍 ${q}</div>
        <div class="sl-q">“Stay hungry, stay foolish.”</div>
        <div class="sl-t">史蒂夫·乔布斯（1955–2011），苹果联合创始人。他相信科技应与人文、艺术交汇，并由此重塑了个人计算。</div></div>`;
    if (key === "cook")
      return `<div class="sl-card"><div class="sl-h">🔍 ${q}</div>
        <div class="sl-q">“我认为隐私是一项基本人权。”</div>
        <div class="sl-t">蒂姆·库克，2011 年接替乔布斯出任苹果 CEO，以运营效率、供应链管理与隐私立场著称。</div></div>`;
    return `<div class="sl-card"><div class="sl-h">🔍 ${q}</div>
        <div class="sl-q">🍎 Apple</div>
        <div class="sl-t">苹果公司，1976 年创立于加州车库。从 Macintosh 到 iPhone，一次次重新定义了个人计算与移动生活。</div></div>`;
  }

  /* ============================================================
   *  七、连点 🍎 菜单 5 次 → 彩虹 Logo 时间线
   * ========================================================== */
  const ORIGINAL_APPLE = $(".apple-menu") ? $(".apple-menu").innerHTML : "";
  let appleRainbow = false, appleClicks = 0, appleTimer = null;
  const appleBtn = $(".apple-menu");
  if (appleBtn) {
    appleBtn.addEventListener("click", () => {
      appleClicks++;
      clearTimeout(appleTimer);
      appleTimer = setTimeout(() => appleClicks = 0, 1200);
      if (appleClicks >= 5) {
        appleClicks = 0;
        appleRainbow = !appleRainbow;
        appleBtn.innerHTML = appleRainbow ? rainbowApple(17) : ORIGINAL_APPLE;
        logoTimelineCard();
      }
    });
  }
  function logoTimelineCard() {
    const slides = [
      { svg: rainbowApple(96),          year: "1977", note: "六色彩虹 Logo 诞生（Rob Janoff 设计）" },
      { svg: appleMono(96, "#1d1d1f"),  year: "1998", note: "iMac G3 时代，回归单色剪影" },
      { svg: appleMono(96, "#b8b8c0"),  year: "2003", note: "金属质感，伴随 PowerMac G5" },
      { svg: appleMono(96, "#0a84ff"), year: "2015", note: "扁平化单色，沿用至今" },
    ];
    const { ov, close } = eggOverlay(
      `<div class="mem">
         <div class="lt-stage"></div>
         <div class="lt-year"></div>
         <div class="lt-note"></div>
         <div class="lt-foot">In memory of Steve Jobs · 1955–2011</div>
       </div>`,
      { dark: true, cardClass: "memory" });
    const stage = ov.querySelector(".lt-stage");
    const yr = ov.querySelector(".lt-year");
    const nt = ov.querySelector(".lt-note");
    let i = 0;
    const show = () => {
      stage.innerHTML = slides[i].svg;
      yr.textContent = slides[i].year;
      nt.textContent = slides[i].note;
      stage.classList.remove("lt-in"); void stage.offsetWidth; stage.classList.add("lt-in");
    };
    show();
    const total = slides.length * 1700 + 600;
    const timer = setInterval(() => { i = (i + 1) % slides.length; show(); }, 1700);
    setTimeout(() => { clearInterval(timer); close(); }, total);
  }
  function appleMono(size, color) {
    const h = (size * 200 / 170).toFixed(1);
    return `<svg viewBox="0 0 170 200" width="${size}" height="${h}" aria-hidden="true"><path fill="${color}" d="M150.4 98.4c-.1-19.4 15.9-28.7 16.6-29.2-9-13.3-23.1-15.1-28.1-15.3-12-1.2-23.4 7-29.5 7-6.1 0-15.5-6.9-25.5-6.7-13.1.2-25.2 7.6-31.9 19.3-13.6 23.6-3.5 58.6 9.8 77.8 6.5 9.4 14.2 19.9 24.3 19.5 9.7-.4 13.4-6.3 25.2-6.3 11.7 0 15 6.3 25.3 6.1 10.4-.2 17-9.5 23.4-18.9 7.4-10.8 10.4-21.3 10.6-21.8-23.1-8.8-22.2-37.9-22-37.5zm-22.9-60c5.4-6.5 9.1-15.6 8.1-24.7-7.8.3-17.2 5.2-22.8 11.7-5 5.8-9.4 15.1-8.2 23.9 8.7.7 17.6-4.4 22.9-10.9z"/></svg>`;
  }

  /* ============================================================
   *  八、快捷键：One more thing… / 时光机
   * ========================================================== */
  document.addEventListener("keydown", (e) => {
    const mod = e.metaKey || e.ctrlKey;
    if (!mod || !e.shiftKey) return;
    const k = e.key.toLowerCase();
    if (k === "j") { e.preventDefault(); oneMoreThing(); }
    else if (k === "t") {
      e.preventDefault();
      document.body.classList.toggle("retro");
      toast(document.body.classList.contains("retro")
        ? "🕰️ 时光机：回到 1984（复古皮肤）"
        : "⏱️ 回到现代");
    }
  });

  function oneMoreThing() {
    const ov = el("div", "egg-overlay dark keynote");
    ov.innerHTML =
      `<div class="kt-stage">
         <div class="kt-text">One more thing…</div>
         <div class="kt-beam"></div>
         <div class="kt-chair">${chairSVG()}</div>
       </div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => ov.classList.add("show"));
    const close = () => { ov.classList.remove("show"); setTimeout(() => ov.remove(), 320); };
    ov.addEventListener("click", e => { if (e.target === ov) close(); });
    setTimeout(() => {
      const stage = ov.querySelector(".kt-stage");
      if (!stage) return;
      stage.innerHTML =
        `<div class="kt-reveal">
           <div class="rm-titlebar"><span class="rm-dot"></span> Lisa</div>
           <div class="rm-body">
             <div class="rm-logo">${rainbowApple(44)}</div>
             <div class="rm-h">Apple Lisa · 1983</div>
             <p>第一台搭载图形用户界面、并以 CEO 女儿命名的商用电脑。</p>
             <p class="rm-q">“It’s not a faith in technology.<br>It’s faith in people.” — Steve Jobs</p>
             <button class="rm-btn">关闭</button>
           </div>
         </div>`;
      stage.querySelector(".rm-btn").addEventListener("click", close);
    }, 1800);
  }
  function chairSVG() {
    return `<svg viewBox="0 0 140 180" width="140" height="180" aria-hidden="true">
      <g fill="#2c2c30" stroke="#5a5a62" stroke-width="3" stroke-linejoin="round">
        <rect x="42" y="22" width="56" height="70" rx="12"/>
        <rect x="42" y="86" width="56" height="16" rx="6"/>
        <rect x="48" y="100" width="8" height="62" rx="4"/>
        <rect x="84" y="100" width="8" height="62" rx="4"/>
        <rect x="36" y="78" width="14" height="12" rx="5"/>
        <rect x="90" y="78" width="14" height="12" rx="5"/>
      </g></svg>`;
  }

  /* ============================================================
   *  九、彩虹风火轮 🌀（极小概率随机彩蛋）
   * ========================================================== */
  function scheduleBug() {
    const delay = 90000 + Math.random() * 150000;   // 1.5 ~ 4 分钟
    setTimeout(() => { showBug(); scheduleBug(); }, delay);
  }
  function showBug() {
    const ov = el("div", "egg-spinner");
    ov.innerHTML = `<div class="spinner">🌀</div><div class="spinner-cap">Even Apple has bugs. 😏</div>`;
    document.body.appendChild(ov);
    setTimeout(() => ov.remove(), 2200);
  }
  scheduleBug();

  /* ============================================================
   *  十、AirPods 弹窗 🎧（随机 + 命令触发）
   * ========================================================== */
  function showAirPods() {
    if ($("#airpods-card")) return;
    const l = 12 + Math.floor(Math.random() * 87);
    const r = 12 + Math.floor(Math.random() * 87);
    const card = el("div", "airpods-card");
    card.id = "airpods-card";
    card.innerHTML =
      `<div class="ap-head">
         <div class="ap-icon">🎧</div>
         <div class="ap-title">AirPods</div>
         <button class="ap-close" title="关闭">×</button>
       </div>
       <div class="ap-sub">已连接</div>
       <div class="ap-batts">
         <div class="ap-batt"><span class="ap-lab">L</span><div class="ap-bar"><span style="width:${l}%"></span></div><span class="ap-pct">${l}%</span></div>
         <div class="ap-batt"><span class="ap-lab">R</span><div class="ap-bar"><span style="width:${r}%"></span></div><span class="ap-pct">${r}%</span></div>
       </div>`;
    document.body.appendChild(card);
    requestAnimationFrame(() => card.classList.add("show"));
    const close = () => { card.classList.remove("show"); setTimeout(() => card.remove(), 350); };
    card.querySelector(".ap-close").addEventListener("click", close);
    setTimeout(close, 4200);
  }
  function scheduleAirPods() {
    const delay = 180000 + Math.random() * 240000;   // 3 ~ 7 分钟
    setTimeout(() => { showAirPods(); scheduleAirPods(); }, delay);
  }
  scheduleAirPods();

  /* ============================================================
   *  十一、开机 Chime 🔊（Web Audio 合成）
   * ========================================================== */
  function playChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      if (ctx.state === "suspended") ctx.resume();
      const master = ctx.createGain();
      master.connect(ctx.destination);
      const t0 = ctx.currentTime;
      master.gain.setValueAtTime(0.0001, t0);
      master.gain.exponentialRampToValueAtTime(0.8, t0 + 0.08);
      master.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.3);
      const freqs = [523.25, 659.25, 783.99, 1046.50];
      freqs.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f;
        o.detune.value = (i - 1.5) * 3;
        o.connect(g); g.connect(master);
        const t = t0 + i * 0.012;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
        o.start(t);
        o.stop(t + 2.2);
      });
      setTimeout(() => { try { ctx.close(); } catch (e) {} }, 2600);
    } catch (e) {}
  }
  function bootChime() {
    if (localStorage.getItem("macos_chime") === "0") return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    let state = "running";
    try { state = new AC().state; } catch (e) {}
    if (state === "suspended") {
      const once = () => playChime();
      ["click", "keydown", "pointerdown", "touchstart"].forEach(ev =>
        document.addEventListener(ev, once, { once: true }));
    } else {
      playChime();
    }
  }
  bootChime();

  /* ============================================================
   *  十二、AirDrop 隔空投送 📡（拖拽文件）
   * ========================================================== */
  const FINDER_FILES = ["README.txt", "wallpaper.png", "music.mp3", "screenshot.png", "macOS-Web-1.0.dmg"];
  const AIRDROP_PEERS = ["小明的 MacBook", "iPhone", "iPad", "妈妈的 iPhone", "隔壁老张的 Mac"];
  let airdropPayload = null;

  const _renderFinder = window.renderFinder;
  if (typeof _renderFinder === "function") {
    window.renderFinder = function (body) {
      _renderFinder(body);
      $$(".file-card", body).forEach(c => {
        const name = c.querySelector("label").textContent;
        c.setAttribute("draggable", "true");
        c.addEventListener("dragstart", e => {
          airdropPayload = name;
          try { e.dataTransfer.setData("text/plain", name); e.dataTransfer.effectAllowed = "copy"; } catch (_) {}
          toast("📡 拖到空白处，用 AirDrop 发送「" + name + "」");
        });
        c.addEventListener("dragend", () => { airdropPayload = null; });
      });
    };
  }
  document.addEventListener("dragover", e => { if (airdropPayload) e.preventDefault(); });
  document.addEventListener("drop", e => {
    if (!airdropPayload) return;
    e.preventDefault();
    const name = airdropPayload; airdropPayload = null;
    showAirDrop(name);
  });

  function showAirDrop(name) {
    if ($("#airdrop-card")) return;
    const to = pick(AIRDROP_PEERS);
    const card = el("div", "airdrop-card");
    card.id = "airdrop-card";
    card.innerHTML =
      `<div class="ad-radar"><span></span><span></span><span></span><div class="ad-core">📡</div></div>
       <div class="ad-file">${name}</div>
       <div class="ad-to">→ ${to}</div>
       <div class="ad-status">正在发送…</div>`;
    document.body.appendChild(card);
    requestAnimationFrame(() => card.classList.add("show"));
    const close = () => { card.classList.remove("show"); setTimeout(() => card.remove(), 350); };
    const st = card.querySelector(".ad-status");
    setTimeout(() => { if (st) { st.textContent = "已发送 ✅"; st.classList.add("done"); } }, 2000);
    setTimeout(close, 3600);
  }

  /* ============================================================
   *  十三、Handoff 接力 🔄（随机药丸）
   * ========================================================== */
  const HANDOFF_PAIRS = [
    ["iPhone", "safari", "浏览网页"],
    ["iPad", "notes", "编辑备忘"],
    ["Apple Watch", "calc", ""],
    ["iPhone", "finder", "整理文件"],
    ["iPad", "stardew", "种地"],
    ["iPhone", "snake", "玩游戏"],
  ];
  function showHandoff(device, appId, hint) {
    const a = APPS[appId];
    if (!a) return;
    if ($("#handoff-pill")) return;
    const pill = el("div", "handoff-pill");
    pill.id = "handoff-pill";
    pill.innerHTML =
      `<div class="ho-icon">${a.icon}</div>
       <div class="ho-text">
         <div class="ho-from">来自 ${device}</div>
         <div class="ho-hint">在 ${a.name} 中${hint || "操作"}</div>
       </div>
       <button class="ho-btn">在 Mac 上继续 ›</button>`;
    document.body.appendChild(pill);
    requestAnimationFrame(() => pill.classList.add("show"));
    const close = () => { pill.classList.remove("show"); setTimeout(() => pill.remove(), 350); };
    pill.querySelector(".ho-btn").addEventListener("click", () => { openApp(appId); close(); });
    setTimeout(close, 6000);
  }
  function scheduleHandoff() {
    const delay = 240000 + Math.random() * 180000;   // 4 ~ 7 分钟
    setTimeout(() => { showHandoff(...pick(HANDOFF_PAIRS)); scheduleHandoff(); }, delay);
  }
  scheduleHandoff();

  /* ============================================================
   *  十四、查找我的 Mac 📍（菜单栏图标）
   * ========================================================== */
  const fmBtn = $("#findmy");
  if (fmBtn) fmBtn.addEventListener("click", showFindMy);
  function showFindMy() {
    const { ov } = eggOverlay(
      `<div class="fm">
         <div class="fm-title">📍 查找 我的 Mac</div>
         <div class="fm-map"><div class="fm-grid"></div><div class="fm-pin">🖥️</div></div>
         <button class="fm-play">🔊 播放声音</button>
       </div>`,
      { cardClass: "findmy" });
    ov.querySelector(".fm-play").addEventListener("click", () => {
      document.body.classList.add("findmy-shake");
      setTimeout(() => document.body.classList.remove("findmy-shake"), 900);
      toast("🔊 嘀嘀嘀…（你的 Mac 正在大声发声）");
    });
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

})();
