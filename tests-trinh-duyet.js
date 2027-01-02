/* Tiêu Gọn – bài thử trên trình duyệt thật (v215): mở app ở cỡ iPhone, bấm qua các luồng chính.
   Chạy:  npm i --no-save playwright-core   (một lần)
          node tests-trinh-duyet.js           (tìm Chrome / Chromium sẵn trên máy; hoặc đặt CHROME=/đường/dẫn/chrome)
   Trang mở với ?test=1 để có lối vào window.__T (state, balCalc, persist, mergeStates). Không gửi gì ra mạng. */
const http = require("http"), fs = require("fs"), path = require("path");
let chromium;
try{ ({ chromium } = require("playwright-core")); }
catch(e){ console.log("Thiếu playwright-core. Chạy: npm i --no-save playwright-core"); process.exit(1); }

const ROOT = __dirname, PORT = 8790 + Math.floor(Math.random() * 100);
const TYPES = { ".html":"text/html; charset=utf-8", ".js":"text/javascript", ".css":"text/css", ".json":"application/json", ".webmanifest":"application/manifest+json", ".png":"image/png", ".woff2":"font/woff2", ".svg":"image/svg+xml" };
const srv = http.createServer((q, r) => {
  let p = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]));
  if(!p.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
  if(p.endsWith("/")) p += "index.html";
  fs.readFile(p, (e, d) => { if(e){ r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type":TYPES[path.extname(p)] || "application/octet-stream" }); r.end(d); });
});
function findChrome(){
  const c = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"];
  return c.find(x => x && fs.existsSync(x));
}

let n = 0, fail = 0;
const ok = (name, cond, extra) => { n++; console.log((cond ? "✓ " : "✗ ") + name + (!cond && extra ? "\n   " + extra : "")); if(!cond) fail++; };

(async () => {
  await new Promise(res => srv.listen(PORT, res));
  const exe = findChrome();
  const browser = await chromium.launch(Object.assign({ args:["--no-sandbox"] }, exe ? { executablePath:exe } : {}));
  const ctx = await browser.newContext({ viewport:{ width:375, height:740 }, deviceScaleFactor:2, serviceWorkers:"block" });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on("pageerror", e => errs.push(e.message));
  const URL = "http://localhost:" + PORT + "/index.html?test=1";
  const T = (fn, a) => pg.evaluate(fn, a);
  /* v251: tên ô trên menu mới; Đi vay / Cho vay / Tích luỹ là các phần trong Tài sản */
  const TABN = { "Chat":"Trợ lý" };
  const tab = async name => { name = TABN[name] || name; await pg.locator("nav button").filter({ hasText:name }).first().click(); await pg.waitForTimeout(400); };
  const say = async text => {
    await pg.locator("#chatIn").fill(text); await pg.locator("#chatIn").press("Enter"); await pg.waitForTimeout(700);
  };
  const lastCard = () => pg.locator(".pcard:not(.done):not(.skip)").last();
  const ghi = async () => { const b = lastCard().locator(".ok"); if(!(await b.count()) || !(await b.isEnabled())) return false; await b.click(); await pg.waitForTimeout(500); return true; };
  const today = () => T(() => (__T.state.days[__T.todayKey()] || []).length);
  const lastBot = () => pg.locator(".msg.bot").last().innerText();
  const bal = (w) => pg.evaluate(w => Math.round((__T.balCalc(null, w || "main") || {}).bal || 0), w);

  try{
    /* 1. mở app */
    await pg.goto(URL); await pg.waitForTimeout(1500);
    ok("mở app: màn hình chào hiện", await pg.getByText("Xem thử với dữ liệu mẫu").isVisible());
    await pg.getByText("Xem thử với dữ liệu mẫu").click(); await pg.waitForTimeout(1200);

    /* 2. bốn tab, không tràn ngang */
    for(const t of ["Chat", "Sổ", "Ví", "Tài sản"]){
      await tab(t);
      const over = await T(() => document.documentElement.scrollWidth - innerWidth);
      ok("tab " + t + ": vẽ được, không tràn ngang", over <= 0, "tràn " + over + "px");
    }

    /* v251: giao diện kiểu ngân hàng */
    ok("mặc định Pastel", await T(() => document.documentElement.dataset.theme) === "pastel" && await T(() => document.documentElement.hasAttribute("data-sky")));
    ok("menu 5 ô, ô giữa là Trợ lý", (await pg.locator("nav button").allInnerTexts()).map(x => x.trim()).join("|") === "Trang chủ|Sổ|Trợ lý|Ví|Tài sản");
    for(const th of ["pastel", "man"]) for(const t of ["Trang chủ", "Sổ", "Chat", "Ví", "Tài sản"]){   /* v262: Pastel có menu nổi cách đáy; Mận menu sát đáy */
      await T(x => document.querySelector('[data-theme-opt="' + x + '"]').click(), th); await tab(t);
      const e = await T(() => { const h = document.querySelector("main > header"), n = document.querySelector(".tabs"), hr = h.getBoundingClientRect(), nr = n.getBoundingClientRect(), op = x => { const c = getComputedStyle(x); return /^rgb\(/.test(c.backgroundColor) && (c.backdropFilter || "none") === "none"; };
        return { top:hr.top, w:hr.width >= innerWidth - 1, bot:innerHeight - nr.bottom, op:op(h) && op(n), root:parseFloat(getComputedStyle(document.documentElement).paddingTop) }; });
      ok(th + ", tab " + t + ": đầu trang và menu đặc màu, sát mép (không hở màu)", Math.abs(e.top) < 1 && e.w && (th === "pastel" ? e.bot >= 12 && e.bot < 40 : Math.abs(e.bot) < 1) && e.op && e.root === 0, JSON.stringify(e));
    }
    await tab("Chat");
    ok("ô nhắn sát menu, không hở nền ở giữa", Math.abs(await T(() => document.querySelector(".tabs").getBoundingClientRect().top - document.getElementById("chatDock").getBoundingClientRect().bottom)) < 1);
    await tab("Sổ");
    ok("Sổ mở ra là lịch", await pg.locator("#calGrid").isVisible() && (await pg.locator("#calGrid").boundingBox()).y < 420);
    await T(() => { const k = __T.todayKey(), d = new Date(k + "T00:00:00"); d.setDate(d.getDate() + 40); const q = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); __T.state.loans.push({ id:"t251", type:"lend", who:"Đỗ Thử Lịch", amt:700000, date:k, due:q, payments:[], draws:[], t:Date.now() }); __T.persist(); });
    await tab("Tài sản"); await pg.locator("#asSeg [data-asv=lend]").click(); await pg.waitForTimeout(300);
    ok("Cho vay: có khung Dự kiến thu 13 tháng", /Dự kiến thu/.test(await pg.locator(".lplan-h b").innerText()) && await pg.locator(".lplan .lpb").count() === 13);
    await pg.locator("#openFind").click(); await pg.locator("#npQ").fill("do thu"); await pg.waitForTimeout(300);
    ok("Tìm kiếm: gõ không dấu ra khoản vay", /Đỗ Thử Lịch/.test(await pg.locator("#npR").innerText()));
    await pg.locator("#npQ").fill("trả thẻ"); await pg.waitForTimeout(300);
    ok("Tìm kiếm: ra cả tính năng", await pg.locator("#npR .lnk").filter({ hasText:"Trả thẻ" }).count() >= 1);
    await pg.locator("#npBk").click(); await pg.waitForTimeout(400);
    await T(() => { __T.state.loans = __T.state.loans.filter(l => l.id !== "t251"); __T.persist(); });

    /* 3. ghi chi bằng Chat, còn sau khi tải lại, hoàn tác */
    await tab("Chat");
    const d0 = await today();
    await say("ăn phở 45k");
    ok("Chat \"ăn phở 45k\": ghi được", await ghi());
    ok("khoản chi hôm nay +1", await today() === d0 + 1);
    await pg.locator(".pcard.done button").last().click(); await pg.waitForTimeout(500);
    ok("Hoàn tác trên thẻ đã ghi: khoản biến mất", await today() === d0);
    await ghi();
    await pg.reload(); await pg.waitForTimeout(1800);
    ok("tải lại trang: khoản vừa ghi vẫn còn", await today() === d0 + 1);
    await tab("Chat");

    /* v252: "mua … được không?" chỉ trả lời, không ghi sổ */
    { const n0 = await today();
      await say("mua tai nghe 500k được không?");
      ok("mua được không: trả lời có hạn mức và tiền trong ví", /tai nghe 500\.000/i.test(await lastBot()) && /Hạn mức hôm nay/.test(await lastBot()) && /mua xong còn/.test(await lastBot()), await lastBot());
      ok("mua được không: không ghi gì vào sổ", await today() === n0);
      await say("mua tai nghe bằng thẻ 500k được không");
      ok("mua bằng thẻ: tính vào nợ thẻ", /Nợ thẻ/.test(await lastBot()), await lastBot());
      await say("có nên mua iphone không"); ok("chưa có giá: hỏi giá", /khoảng bao nhiêu tiền/.test(await lastBot()), await lastBot());
      await say("30tr"); ok("nhắn giá sau: trả lời tiếp, báo thiếu tiền", /30\.000\.000/.test(await lastBot()) && /Chưa đủ tiền/.test(await lastBot()), await lastBot());
      await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(900);
      await pg.locator("#chatSugg button").filter({ hasText:"Mua …" }).click(); await pg.waitForTimeout(400);
      ok("nút gợi ý Mua …: điền sẵn câu, chưa gửi", await pg.inputValue("#chatIn") === "Mua  được không?" && await pg.evaluate(() => document.getElementById("chatIn").selectionStart) === 4);
      await pg.keyboard.type("áo 200k"); await pg.keyboard.press("Enter"); await pg.waitForTimeout(500);
      ok("gõ tiếp rồi gửi: trả lời đúng món", /Áo 200\.000/.test(await lastBot()), await lastBot());
      await say("mua tai nghe 500k được không?"); await pg.locator(".chat-q").filter({ hasText:"Đã mua rồi" }).last().click(); await pg.waitForTimeout(700);
      ok("Đã mua rồi: ra thẻ xác nhận 500k", (await lastCard().locator(".pa").inputValue()).replace(/\D/g, "") === "500000");
      await lastCard().locator(".no").click(); await pg.waitForTimeout(300);
    }

    /* v254: thanh đầu không còn dải mờ đè lên nền màu */
    ok("thanh đầu: không có dải mờ phía dưới", await pg.evaluate(() => getComputedStyle(document.querySelector("main > header"), "::after").content) === "none");

    /* v253: Cài đặt dạng danh sách nhóm */
    { const ttl = () => pg.locator("#settingsTitle").textContent(), bk = async () => { await pg.locator("#closeSettings").click(); await pg.waitForTimeout(350); };
      await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(900);
      const b0 = await pg.evaluate(() => __T.state.budget);
      await pg.locator("#openSettings").click(); await pg.waitForTimeout(450);
      ok("Cài đặt: đủ 10 mục trong 3 nhóm", await pg.locator("#setHome .set-nav[data-go]").count() === 10);
      const bad = [];
      for(const id of ["setLock","setSync","setStore","setTheme","setSpend","setTags","setAI","setLearn","setNotif","setLib"]){
        const nm = (await pg.locator("#setHome [data-go=" + id + "] .nav-t").textContent()).trim();
        await pg.locator("#setHome [data-go=" + id + "]").click(); await pg.waitForTimeout(250);
        const w = await pg.evaluate(() => document.getElementById("settings").scrollWidth - innerWidth);
        if((await ttl()) !== nm || w > 0 || !(await pg.locator("#" + id).isVisible())) bad.push(id + " " + (await ttl()) + " " + w);
        await bk(); if((await ttl()) !== "Cài đặt") bad.push(id + ": không quay lại được");
      }
      ok("Cài đặt: mở và quay lại từng trang, tên đúng, không tràn ngang", !bad.length, bad.join("; "));
      await pg.locator("#setHome [data-go=setSpend]").click(); await pg.locator("#budPlus").click();
      ok("Hạn mức: bấm + chưa lưu ngay", await pg.evaluate(() => __T.state.budget) === b0 && await pg.locator("#saveBudget").isVisible());
      await pg.locator("#saveBudget").click(); ok("Hạn mức: bấm Lưu thì đổi", await pg.evaluate(() => __T.state.budget) === b0 + 10000);
      await pg.fill("#budgetInput", String(b0)); await pg.locator("#saveBudget").click(); ok("Hạn mức: gõ số rồi lưu", await pg.evaluate(() => __T.state.budget) === b0);
      await pg.locator("#setAct").click(); await pg.waitForTimeout(450); const inf = await pg.locator("#infoBody").textContent();
      await pg.locator("#infoOk").click(); await pg.waitForTimeout(450);
      ok("Nút giải thích: mở bảng, đóng thì trả nội dung về chỗ cũ", /tự ghi vào đúng ngày/.test(inf) && await pg.locator("#infoSheet").isHidden() && /tự ghi vào đúng ngày/.test(await pg.locator("#infoRecur").textContent()));
      await bk(); await pg.locator("#setHome [data-go=setTags]").click(); await pg.locator("#tagList .set-nav").first().click(); await pg.waitForTimeout(250);
      await pg.locator("#tagOneToggle").click(); ok("Tag: công tắc tắt thì ẩn", await pg.locator("#tagOneToggle").getAttribute("aria-checked") === "false");
      await pg.locator("#tagOneToggle").click(); await bk(); ok("Tag: quay lại đúng danh sách tag", (await ttl()) === "Quản lý tag"); await bk();
      await bk(); ok("Cài đặt: nút quay lại ở trang đầu thì đóng", await pg.locator("#settings").isHidden());
    }

    /* 4. tiết kiệm & đầu tư bằng Chat (v211) */
    const d1 = await today(), b0 = await bal(), na0 = await T(() => __T.state.assets.length);
    await say("gửi tiết kiệm 50tr vcb 6 tháng 5,2%");
    ok("gửi tiết kiệm: thẻ Bỏ vào tích luỹ", (await lastCard().locator(".pk").inputValue()) === "asin");
    await ghi();
    const sv = await T(() => __T.state.assets.find(a => /Vietcombank/.test(a.name)));
    ok("gửi tiết kiệm: tạo sổ mới đủ lãi suất, kỳ hạn, đáo hạn", !!sv && sv.rate === 5.2 && sv.term === 6 && !!sv.due, JSON.stringify(sv));
    ok("gửi tiết kiệm: trừ ví 50tr", await bal() === b0 - 50000000);
    ok("gửi tiết kiệm: không thành khoản chi", await today() === d1);
    await pg.locator(".pcard.done button").last().click(); await pg.waitForTimeout(400);
    ok("hoàn tác gửi tiết kiệm: xoá sổ vừa tạo, trả lại ví", await T(() => __T.state.assets.length) === na0 && await bal() === b0);
    await say("gửi tiết kiệm 50tr vcb 6 tháng 5,2%"); await ghi();
    const gq0 = await T(() => (__T.state.assets.find(a => a.kind === "gold") || {}).qty || 0);
    await say("mua 1 chỉ vàng 8tr2"); await ghi();
    ok("mua 1 chỉ vàng: cộng 1 chỉ vào khoản vàng, không thành khoản chi", await T(() => __T.state.assets.find(a => a.kind === "gold").qty) === gq0 + 1 && await today() === d1);
    await say("vàng giờ 8tr5"); await ghi();
    const gv = await T(() => { const a = __T.state.assets.find(x => x.kind === "gold"); const v = __T.state.assetVal.filter(x => x.asset === a.id).pop(); return { v:v && v.v, qty:a.qty }; });
    ok("vàng giờ 8tr5: hiểu là giá 1 chỉ, tổng = giá × số chỉ", gv.v === 8500000 * gv.qty, JSON.stringify(gv));
    const b1 = await bal();
    await say("rút sổ vcb"); await ghi();
    const closed = await T(() => !!(__T.state.assets.find(a => /Vietcombank/.test(a.name)) || {}).closed);
    ok("rút sổ vcb: tất toán sổ, tiền về ví", closed && await bal() >= b1 + 50000000);
    await say("tài sản bao nhiêu");
    ok("hỏi tài sản: trả lời tài sản ròng", /Tài sản ròng/.test(await lastBot()));

    /* 5. khoản vay vào ví khác (v212) */
    const vb = await T(() => {
      const st = __T.state, k = __T.todayKey();
      if(!st.wallets.some(w => w.id === "wT")) st.wallets.push({ id:"wT", name:"Ví thử", kind:"bank", icon:"🏦" });
      st.bals.push({ id:"bT", w:"wT", amt:1000000, t:Date.now() - 60000 });
      const m0 = __T.balCalc(null, "main").bal;
      st.loans.push({ id:"LT", type:"borrow", who:"Thử", amt:2000000, date:k, t:Date.now() - 1000, w:"wT", payments:[], draws:[], prepaid:0 });
      __T.persist();
      return { m0, m1:__T.balCalc(null, "main").bal, w:__T.balCalc(null, "wT").bal };
    });
    ok("vay vào ví khác: cộng đúng ví đó, ví Tài khoản không đổi", vb.w === 3000000 && vb.m1 === vb.m0, JSON.stringify(vb));

    /* 6. gộp file cũ sau khi đổi ngày một khoản (v210) */
    const dup = await T(() => {
      const st = __T.state, k = __T.todayKey(), y = new Date(Date.now() - 86400000), yk = y.getFullYear() + "-" + String(y.getMonth() + 1).padStart(2, "0") + "-" + String(y.getDate()).padStart(2, "0");
      (st.days[k] = st.days[k] || []).push({ id:"MV1", amt:12345, cat:"an", note:"thử gộp", t:Date.now() });
      __T.persist();
      const old = JSON.parse(JSON.stringify(st));
      st.days[k] = st.days[k].filter(x => x.id !== "MV1"); (st.days[yk] = st.days[yk] || []).push({ id:"MV1", amt:12345, cat:"an", note:"thử gộp", t:Date.now() - 86400000 });
      __T.persist();
      return new Promise(res => setTimeout(() => {
        const m = __T.mergeStates(__T.state, old);
        res(Object.values(m.days).flat().filter(x => x.id === "MV1").length);
      }, 10));
    });
    ok("gộp với bản cũ sau khi đổi ngày: chỉ một khoản", dup === 1, "thấy " + dup);

    /* 7. báo cáo (v216): so với trung bình 3 tháng, báo cáo năm (đang ở tab Chat) */
    await say("tháng này so với trung bình 3 tháng");
    ok("Chat so tháng này với trung bình 3 tháng", /so với trung bình 3 tháng trước/i.test(await lastBot()), await lastBot());
    await say("báo cáo năm nay");
    ok("Chat báo cáo năm: chi, thu, từng tháng", /Năm \d{4}[^]*chi[^]*thu/.test(await lastBot()) && /Từng tháng/.test(await lastBot()), await lastBot());

    /* 8. giao diện v228: Nợ & cho vay tự mở ô có khoản, dòng ngày một hàng, dải ví ở đầu tab Ví */
    const tabJS = async name => { await T(n => [...document.querySelectorAll("nav button")].find(b => b.innerText.trim() === n).click(), name); await pg.waitForTimeout(500); };
    await tabJS("Tài sản");
    const lv = await T(() => { const p = document.querySelector('#loanSeg button[aria-pressed="true"]'); return { k:p && p.dataset.lv, n:document.querySelectorAll("#loanList > *:not(.empty)").length }; });
    ok("Nợ & cho vay: ô đang mở có khoản", lv.n > 0, JSON.stringify(lv));
    await tabJS("Ví");
    const vi = await T(() => {
      const h = [...document.querySelectorAll("#walFlow .day-head")].find(e => e.querySelector(".ds"));
      const r1 = h.querySelector(".dd").getBoundingClientRect(), r2 = h.querySelector(".ds").getBoundingClientRect();
      const strip = document.getElementById("wStrip"), head = document.querySelector("#wTabsBox .whead");
      return { row:Math.abs(r1.top - r2.top) < 8 && r2.left > r1.right, stripTop:strip.getBoundingClientRect().top < head.getBoundingClientRect().top };
    });
    ok("Ví: dòng ngày một hàng, tổng tiền bên phải", vi.row);
    ok("Ví: dải chọn ví nằm trên thẻ số dư", vi.stripTop);
    const act = await T(() => { const a = document.getElementById("whActs"); return !!a.closest(".wh-l") && [...a.children].some(b => /Cập nhật|Nhập số dư/.test(b.innerText)); });
    ok("Ví: nút Cập nhật nằm trong thẻ số dư", act);

    /* v255: Tài sản bỏ Tổng quan, Đã tất toán xem riêng từng bên; dải lướt ngang không cuộn dọc */
    await T(() => { ["borrow", "lend"].forEach((ty, i) => __T.state.loans.push({ id:"xong" + i, type:ty, who:"Xong " + ty, amt:900000, date:"2026-05-01", payments:[{ id:"xp" + i, amt:900000, date:"2026-06-01", t:1 }], draws:[], t:1 })); __T.persist(); });
    await tabJS("Trang chủ");
    ok("dải gợi ý chỉ lướt ngang", await T(() => { const e = document.querySelector(".h-chips"); e.scrollTop = 20; return e.scrollTop === 0 && e.scrollWidth > e.clientWidth && getComputedStyle(e).overflowY === "hidden"; }));
    await tabJS("Tài sản");
    ok("Tài sản: còn 3 phần, không có Tổng quan", (await pg.locator("#asSeg button").allInnerTexts()).join("|") === "Đi vay|Cho vay|Tích luỹ" && !(await pg.locator("#asNet").count()));
    for(const ty of ["borrow", "lend"]){
      await pg.locator("#asSeg [data-asv=" + ty + "]").click(); await pg.waitForTimeout(250); await pg.locator("#loanDoneGo").click(); await pg.waitForTimeout(250);
      const tx = await pg.locator("#loanList").innerText(), oth = ty === "borrow" ? "Xong lend" : "Xong borrow";
      ok("Đã tất toán: chỉ hiện đúng bên " + ty, tx.includes("Xong " + ty) && !tx.includes(oth), tx.slice(0, 200));
      await pg.locator("#loanDoneGo").click(); await pg.waitForTimeout(250);
      ok("Đã tất toán: quay lại được (" + ty + ")", (await pg.locator("#activeTitle").innerText()) === (ty === "lend" ? "Khoản cho vay" : "Khoản vay"));
    }
    await pg.locator("#asSeg [data-asv=save]").click(); ok("Tích luỹ: hiện Tiết kiệm và Đầu tư", await pg.locator("#asSaveList").isVisible() && await pg.locator("#loansMain").isHidden());
    await T(() => { __T.state.loans = __T.state.loans.filter(x => !/^xong/.test(x.id)); __T.persist(); });

    /* v230: lãi theo ngày: 100tr từ 01/08 + 2 × 100tr ngày 07/10, 7%/năm, tới 16/11/2026 = 3.586.301đ */
    await T(() => { __T.state.loans.push({ id:"laiT", type:"lend", who:"Thử lãi", amt:100000000, date:"2026-08-01", payments:[], prepaid:0, t:1, rate:7,
      draws:[{ id:"laiD1", amt:100000000, date:"2026-10-07", t:1 }, { id:"laiD2", amt:100000000, date:"2026-10-07", t:2 }] }); __T.persist(); });
    const li = await T(() => __T.loanInterest(__T.state.loans.find(x => x.id === "laiT"), "2026-11-16"));
    ok("lãi theo ngày khớp tính tay", li && li.total === 3586301 && li.parts.length === 3 && li.perDay === 57534, JSON.stringify(li && { t:li.total, d:li.perDay }));
    await T(() => { __T.state.loans = __T.state.loans.filter(x => x.id !== "laiT"); __T.persist(); });

    /* v231: ghi trả nợ có công tắc "Trừ vào số dư ví": tắt thì số dư không đổi (nw:1), bật thì trừ như cũ */
    await T(() => { __T.state.loans.push({ id:"nwT", type:"borrow", who:"Thử trừ ví", amt:5000000, date:"2026-01-05", payments:[], draws:[], prepaid:0, t:1 }); __T.persist(); });
    await pg.reload(); await pg.waitForTimeout(1800);
    await tab("Tài sản");
    await pg.locator("#asSeg [data-asv=borrow]").click(); await pg.waitForTimeout(300);
    await T(() => { const d = document.querySelector("details.lgrp-fam"); if(d) d.open = true; });   /* v242: khoản đi vay nằm trong nhóm thu gọn */
    await pg.waitForTimeout(200);
    await pg.getByText("Thử trừ ví").first().click(); await pg.waitForTimeout(500);
    const nb0 = await bal();
    await pg.getByRole("button", { name:"Ghi đã trả" }).click(); await pg.waitForTimeout(300);
    ok("form trả nợ có công tắc Trừ vào số dư ví", await pg.locator(".pNwRow").isVisible() && await pg.locator(".pNw").isChecked());
    await pg.locator(".pAmt").fill("1000000"); await pg.locator(".pNwRow").click(); await pg.waitForTimeout(200);
    ok("tắt công tắc: ẩn chọn ví, đổi gợi ý", !(await pg.locator(".pNw").isChecked()) && /không đổi/.test(await pg.locator(".pNwHint").innerText()));
    await pg.locator(".pSave").click(); await pg.waitForTimeout(400);
    const p1 = await T(() => __T.state.loans.find(x => x.id === "nwT").payments);
    ok("trả nợ không trừ ví: số dư giữ nguyên, ghi nw:1", p1.length === 1 && p1[0].nw === 1 && await bal() === nb0, JSON.stringify({ p1, nb0, b:await bal() }));
    await pg.getByRole("button", { name:"Ghi đã trả" }).click(); await pg.waitForTimeout(300);
    await pg.locator(".pAmt").fill("500000"); await pg.locator(".pSave").click(); await pg.waitForTimeout(400);
    ok("trả nợ để mặc định: trừ vào ví", await bal() === nb0 - 500000, (await bal()) + " vs " + nb0);
    await pg.locator(".rec").filter({ hasText:"500.000" }).locator(".rb-edit").click(); await pg.waitForTimeout(300);
    const eOn = await pg.locator(".eNw").count() && await pg.locator(".eNw").isChecked();
    await pg.locator(".eNwRow").click(); await pg.locator(".eSave").click(); await pg.waitForTimeout(400);
    ok("sửa trong lịch sử: tắt trừ ví được", eOn !== undefined && await bal() === nb0, (await bal()) + " vs " + nb0);
    await T(() => { __T.state.loans = __T.state.loans.filter(x => x.id !== "nwT"); __T.persist(); });

    /* v231: sổ tiết kiệm / đầu tư cũng có công tắc trừ vào ví */
    const ab0 = await bal();
    await T(() => document.getElementById("asAddSave").click()); await pg.waitForTimeout(500);
    await pg.locator("#asName").fill("Sổ thử ví"); await pg.locator("#asAmt").fill("2000000");
    ok("thêm sổ tiết kiệm: công tắc trừ ví bật sẵn", await pg.locator(".asNw").isChecked());
    await pg.locator(".asNwRow").click(); await pg.locator("#asSave").click(); await pg.waitForTimeout(500);
    const atx = await T(() => { const a = __T.state.assets.find(x => x.name === "Sổ thử ví"); return a && __T.state.assetTx.filter(x => x.asset === a.id); });
    ok("thêm sổ, tắt trừ ví: số dư giữ nguyên, không ghi ví", atx && atx.length === 1 && !atx[0].w && await bal() === ab0, JSON.stringify(atx));
    await pg.getByRole("button", { name:"Gửi thêm" }).click(); await pg.waitForTimeout(400);
    ok("gửi thêm: công tắc bật sẵn", await pg.locator(".asNw").isChecked());
    await pg.locator("#asAmt").fill("300000"); await pg.locator("#asSave").click(); await pg.waitForTimeout(500);
    ok("gửi thêm để bật: trừ vào ví", await bal() === ab0 - 300000, (await bal()) + " vs " + ab0);
    await T(() => { const a = __T.state.assets.find(x => x.name === "Sổ thử ví"); __T.state.assets = __T.state.assets.filter(x => x !== a); __T.state.assetTx = __T.state.assetTx.filter(x => x.asset !== a.id); __T.persist(); });

    await pg.locator(".msg.bot").last().screenshot({ path:process.env.SHOT || "/dev/null" }).catch(() => {});
    /* v232: khoản vay trong Chat có lãi suất / hạn trả; ảnh chụp màn hình thấu chi → thẻ Đi vay điền sẵn */
    await pg.goto(URL); await pg.waitForTimeout(1500); await tab("Chat");
    await say("Tôi vay 20 triệu lãi 5.7%/năm");
    ok("vay có lãi: thẻ điền sẵn lãi 5,7", (await lastCard().locator(".prt").inputValue()) === "5,7");
    ok("vay có lãi: có dòng ước tính lãi", /Lãi ≈/.test(await lastCard().locator(".pli").innerText()));
    ok("vay chưa tên: có nút gợi ý tên", (await lastCard().locator(".pwho").count()) > 0);
    await lastCard().locator(".pwho").filter({ hasText:"Ngân hàng" }).click(); await pg.waitForTimeout(300);
    ok("chạm tên gợi ý: điền vào ô tên", (await lastCard().locator(".pw").inputValue()) === "Ngân hàng");
    await say("hạn 17/8/2027");
    ok("nhắn hạn trả sau: điền vào thẻ", (await lastCard().locator(".pdu").inputValue()) === "2027-08-17");
    await ghi();
    const vl = await T(() => Object.assign({ today:__T.todayKey() }, __T.state.loans.filter(l => l.who === "Ngân hàng").pop()));
    ok("ghi vay: lưu lãi suất, hạn trả, ngày vay hôm nay", vl && vl.rate === 5.7 && vl.due === "2027-08-17" && vl.amt === 20000000 && vl.date === vl.today, JSON.stringify(vl));
    await say("vay MB 30 triệu lãi 1%/tháng hạn 1/3/2027");
    ok("vay MB lãi theo tháng: 12%/năm, tên MB, hạn đúng, ngày vay không bị lấy theo hạn",
      (await lastCard().locator(".prt").inputValue()) === "12" && (await lastCard().locator(".pw").inputValue()) === "MB" && (await lastCard().locator(".pdu").inputValue()) === "2027-03-01" && (await lastCard().locator(".pd").inputValue()) === await T(() => __T.todayKey()));
    await lastCard().locator(".no").click(); await pg.waitForTimeout(300);
    /* ảnh: thay bộ đọc chữ bằng chữ đã đọc sẵn từ một ảnh thật (số liệu đã đổi) */
    await T(txt => { window.__OCR = { raw:true }; window.Tesseract = { createWorker: async () => ({ recognize: async () => ({ data:{ text:txt } }), terminate: async () => {} }) }; }, `Tài khoản thếu chỉ

7157800001234
Thời điểm truy vấn
Ngày đăng ký
Ngày đóo hạn

Hạn mức tăng thêm
Số tiền lãi dự kiến

Tài khoản thu nợ

® Trong hạn

22:16:21 19/11/2026
17/08/2026
17/08/2027

18,125,016 VND
165,656 VND

9500100000001
NGUYEN VAN A

Đóng
khoản vay`);
    await pg.locator("#chatIn").fill("lãi 5,7%");
    await pg.locator("#chatImg").setInputFiles({ name:"vay.png", mimeType:"image/png", buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") });
    await pg.waitForTimeout(2500);
    const ic = lastCard();
    ok("ảnh thấu chi: ra thẻ Đi vay", (await ic.locator(".pk").inputValue()) === "borrow", await lastBot());
    ok("ảnh thấu chi: tên, số tiền, ngày vay, hạn trả, lãi từ chữ gõ kèm",
      (await ic.locator(".pw").inputValue()) === "Thấu chi ·1234" && (await ic.locator(".pa").inputValue()).replace(/\D/g, "") === "18125016"
      && (await ic.locator(".pd").inputValue()) === "2026-08-17" && (await ic.locator(".pdu").inputValue()) === "2027-08-17" && (await ic.locator(".prt").inputValue()) === "5,7");
    ok("ảnh thấu chi: báo số tiền lấy theo hạn mức", /hạn mức/.test(await ic.innerText()));
    await ic.locator(".pa").fill("20000000"); await ghi();
    const il = await T(() => __T.state.loans.find(l => l.acct === "7157800001234"));
    ok("ghi khoản từ ảnh: lưu số tài khoản, ghi chú, lãi", il && il.amt === 20000000 && il.rate === 5.7 && il.date === "2026-08-17" && il.due === "2027-08-17" && /Lãi dự kiến 165\.656đ/.test(il.note), JSON.stringify(il));

    /* v242: Đi vay chia nhóm, Phải trả tháng này, tên gợi nhớ */
    await T(() => { const S = __T.state, ym = __T.todayKey().slice(0, 7);
      S.loans.push({ id:"t242a", type:"borrow", who:"LD9990001", amt:12000000, date:"2026-01-05", per:1000000, day:5, payments:[{ id:"t242p", amt:1000000, date:ym + "-05" }], t:1 });
      const cd = (S.cards || [])[0]; if(cd) S.loans.push({ id:"t243c", type:"borrow", who:"Máy giặt", amt:6000000, date:"2026-01-05", card:cd.id, payments:[], t:3 });
      S.loans.push({ id:"t242b", type:"borrow", who:"Chị Hoa", amt:3000000, date:"2026-01-05", due:ym + "-01", payments:[], t:2 });
      __T.persist(true); });
    await tab("Tài sản");
    await pg.locator("#asSeg [data-asv=borrow]").click(); await pg.waitForTimeout(300);
    ok("Đi vay: có khung Phải trả tháng này", await pg.locator(".lplan").count() === 1);
    ok("Phải trả: khoản ngân hàng đã trả kỳ này có dấu ✓", await pg.locator(".lplan .lp.done").filter({ hasText:"LD9990001" }).count() === 1);
    ok("Phải trả: khoản người thân quá hạn báo đỏ", await pg.locator(".lplan .lp.late").filter({ hasText:"Chị Hoa" }).count() === 1);
    ok("Phải trả: có 13 tháng để chọn (tháng này + 12 tháng tới)", await pg.locator(".lplan .lpb").count() === 13);
    await pg.locator(".lplan .lpb").nth(2).click(); await pg.waitForTimeout(200);
    ok("Phải trả: chọn tháng sau hiện lịch dự kiến, khoản ngân hàng có kỳ", /dự kiến/.test(await pg.locator(".lplan-sub").innerText()) && await pg.locator(".lplan .lp").filter({ hasText:"LD9990001" }).count() === 1);
    await pg.locator(".lplan .lpb").first().click(); await pg.waitForTimeout(200);
    ok("Phải trả: chạm cột đầu về lại tháng này", /khoản xong/.test(await pg.locator(".lplan-sub").innerText()));
    /* v247: ân hạn gốc */
    ok("ân hạn gốc: kỳ trong ân hạn chỉ lãi, hết ân hạn có gốc chia đều tới hạn trả", await T(() => {
      const ym = __T.todayKey().slice(0, 7), d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) + 1, 1), g = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
      const l = { id:"t247", type:"borrow", who:"LD7770001", amt:60000000, date:"2026-01-01", due:"2031-12-31", day:28, rate:10, grace:g, payments:[] };
      __T.state.loans.push(l); const nx = __T.nextDue(l), per = __T.perOf(l); __T.state.loans.pop();
      return nx && nx.goc === 0 && nx.lai > 0 && per > 0 && per < 60000000 / 40;
    }));
    ok("nhóm vay: khoảng cách trên / dưới tiêu đề đều", await pg.locator("details.lgrp").first().evaluate(d => { const a = d.getBoundingClientRect(), b = d.querySelector(".lg-t").getBoundingClientRect(); return Math.abs((b.top - a.top) - (a.bottom - b.bottom)) <= 3; }));
    ok("Phải trả: có trả góp thẻ (kể cả khoản chưa đặt mỗi kỳ)", !(await T(() => (__T.state.cards || []).length)) || await pg.locator(".lplan .lp").filter({ hasText:"Trả góp" }).count() >= 1);
    ok("Đi vay: chia nhóm Vay ngân hàng / Người thân", await pg.locator("details.lgrp-bank").count() === 1 && await pg.locator("details.lgrp-fam").count() === 1);
    ok("nhóm mặc định thu gọn", !(await pg.locator("details.lgrp-bank").evaluate(e => e.open)));
    await pg.locator("details.lgrp-bank summary").click(); await pg.waitForTimeout(200);
    await pg.locator("details.lgrp-bank .loan").filter({ hasText:"LD9990001" }).click(); await pg.waitForTimeout(400);
    await pg.locator("#loanDetail button").filter({ hasText:"Sửa" }).first().click(); await pg.waitForTimeout(300);
    await pg.locator("#lNick").fill("Vay sửa nhà"); await pg.locator("#saveLoan").click(); await pg.waitForTimeout(400);
    ok("tên gợi nhớ: lưu và hiện ở chi tiết", await T(() => __T.state.loans.find(l => l.id === "t242a").nick) === "Vay sửa nhà" && /Vay sửa nhà/.test(await pg.locator("#loanDetail h2").first().innerText()));
    await pg.locator("#hBack").click(); await pg.waitForTimeout(400);
    ok("tên gợi nhớ: thẻ khoản vay hiện tên mới, mã ở dòng phụ", await pg.locator("details.lgrp-bank .loan").filter({ hasText:"Vay sửa nhà" }).filter({ hasText:"LD9990001" }).count() === 1);
    ok("nhóm đang mở giữ nguyên khi xem chi tiết rồi quay lại", await pg.locator("details.lgrp-bank").evaluate(e => e.open));
    await T(() => { scrollTo(0, 0); document.body.classList.remove("nav-hide"); }); await pg.waitForTimeout(300); await tab("Chat"); await tab("Tài sản"); await pg.locator("#asSeg [data-asv=borrow]").click(); await pg.waitForTimeout(300);
    ok("rời tab rồi quay lại: nhóm vay thu gọn, không tự bung", !(await pg.locator("details.lgrp-bank").evaluate(e => e.open)));

    /* v249: lịch sử khoản vay có cả lần trả lãi (nút Ghi lãi đã trả có lid; thông báo "thu nợ lãi LD…" khớp theo mã LD) */
    await T(() => { const S = __T.state, ym = __T.todayKey().slice(0, 7);
      S.loans.push({ id:"t249", type:"borrow", who:"LD2499902490", amt:50000000, date:"2026-01-05", rate:6, payments:[{ id:"t249p", amt:2000000, date:ym + "-02", t:1 }], draws:[], prepaid:0, t:1 });
      (S.days[ym + "-02"] = S.days[ym + "-02"] || []).push({ id:"t249a", amt:250000, cat:"laivay", fx:1, note:"Lãi vay LD2499902490", t:1, lid:"t249", lai:1 });
      (S.days[ym + "-03"] = S.days[ym + "-03"] || []).push({ id:"t249b", amt:180000, cat:"laivay", fx:1, note:"Lãi vay LD2499902490", t:2 });
      __T.persist(); });
    await pg.reload(); await pg.waitForTimeout(1800);
    await tab("Tài sản"); await pg.locator("#asSeg [data-asv=borrow]").click(); await pg.waitForTimeout(300);
    await T(() => { const d = document.querySelector("details.lgrp-bank"); if(d) d.open = true; }); await pg.waitForTimeout(200);
    await pg.locator("details.lgrp-bank .loan").filter({ hasText:"LD2499902490" }).click(); await pg.waitForTimeout(400);
    const h249 = await T(() => [...document.querySelectorAll("#loanDetail .rec")].map(r => r.innerText.replace(/\s+/g, " ")));
    ok("lịch sử khoản vay: có 2 lần trả lãi, 1 lần trả gốc, khoản ban đầu", h249.length === 4 && h249.filter(t => /lãi/.test(t)).length === 2 && h249.some(t => /2\.000\.000.*gốc/.test(t)), JSON.stringify(h249));
    ok("lịch sử khoản vay: Đã trả lãi cộng cả lãi ghi từ thông báo", /Đã trả lãi\s*430\.000/.test(await pg.locator("#loanDetail .lai-box").innerText()));
    await pg.locator("#loanDetail .rec").filter({ hasText:"180.000" }).locator(".rb-edit").click(); await pg.waitForTimeout(300);
    await pg.locator(".eAmt").fill("200000"); await pg.locator(".eSave").click(); await pg.waitForTimeout(400);
    ok("sửa lần trả lãi trong lịch sử: đổi đúng khoản chi", await T(() => { for(const k in __T.state.days) for(const x of __T.state.days[k]) if(x.id === "t249b") return x.amt; }) === 200000);
    const del = pg.locator("#loanDetail .rec").filter({ hasText:"250.000" }).locator(".rb-del");
    await del.click(); await del.click(); await pg.waitForTimeout(400);
    ok("xoá lần trả lãi trong lịch sử: khoản chi biến mất khỏi sổ", await T(() => { for(const k in __T.state.days) if(__T.state.days[k].some(x => x.id === "t249a")) return false; return true; }));
    await T(() => { const S = __T.state; S.loans = S.loans.filter(x => x.id !== "t249"); for(const k in S.days) S.days[k] = S.days[k].filter(x => x.id !== "t249b"); __T.persist(); });

    /* v250: ảnh "Thông tin trả góp" → thẻ trả góp thẻ (chữ thật bộ đọc chữ lấy ra từ ảnh), chọn thẻ, phí tính là lãi */
    await tab("Chat");
    await T(() => { const S = __T.state; if(!(S.cards || []).length) S.cards = [{ id:"t250c", name:"Visa 250", last4:"2500" }]; S.cards.push({ id:"t250d", name:"Thẻ thứ hai" }); S.loans = S.loans.filter(l => !l.card); __T.persist(); });
    ok("ảnh trả góp: bộ đọc nhận ra màn trả góp", await T(t => __T.instOcr(t, ""), `6:49

< Thông tin trẻ góp

0 VND/1,073,749 VND

Lịch thanh toán
Kỳ 1
11/12/2026
Kỳ 2
11/01/2027
Kỳ 3
11/02/2027

Xem tất cả v

Thông tin chỉ tiết
Kỳ hạn tra góp

Lãi suất

Phí tra góp hang thang

Ma khoản trad góp
Ngày đăng ky
Ngày bắt đầu

Ngày kết thúc

191,843 VND

191,843 VND

191,843 VND

6 tháng
0%

12,885 VND

403232980
05/12/2026
11/12/2026

25/05/2027`));
    await pg.waitForTimeout(400);
    ok("ảnh trả góp: thẻ xác nhận hiện gốc, số kỳ, phí là lãi", /Gốc 1\.073\.749.*lãi.*= 1\.151\.058/s.test(await lastCard().innerText()) && /6 kỳ × 191\.843/.test(await lastCard().innerText()));
    ok("ảnh trả góp: nhiều thẻ, chưa chọn thẻ thì chưa Ghi", !(await lastCard().locator(".ok").isEnabled()) || /Chọn thẻ/.test(await lastCard().innerText()));
    const c250 = await T(() => __T.state.cards[0].id);
    await lastCard().locator(".pic").selectOption(c250); await pg.waitForTimeout(200);
    ok("ảnh trả góp: chọn thẻ xong thì Ghi được", await ghi());
    const l250 = await T(() => __T.state.loans.find(l => l.acct === "403232980"));
    ok("ảnh trả góp: lưu thành khoản trả góp thẻ đúng số", !!l250 && l250.card === c250 && l250.amt === 1151058 && l250.per === 191843 && l250.fee === 12885 && l250.goc === 1073749 && l250.n === 6 && l250.from === "2026-12-11" && l250.due === "2027-05-11", JSON.stringify(l250));
    ok("ảnh trả góp: kỳ tới tách gốc + lãi", await T(() => { const n = __T.nextDue(__T.state.loans.find(l => l.acct === "403232980")); return n && n.card && n.tot === 191843 && n.lai === 12885 && n.goc === 178958 && n.periods === 6; }));
    ok("ảnh trả góp: gửi lại ảnh thì báo đã có mã khoản này", await T(t => __T.instOcr(t, ""), `6:49

< Thông tin trẻ góp

0 VND/1,073,749 VND

Lịch thanh toán
Kỳ 1
11/12/2026
Kỳ 2
11/01/2027
Kỳ 3
11/02/2027

Xem tất cả v

Thông tin chỉ tiết
Kỳ hạn tra góp

Lãi suất

Phí tra góp hang thang

Ma khoản trad góp
Ngày đăng ky
Ngày bắt đầu

Ngày kết thúc

191,843 VND

191,843 VND

191,843 VND

6 tháng
0%

12,885 VND

403232980
05/12/2026
11/12/2026

25/05/2027`) && /đã có trong sổ/.test(await pg.locator(".msg.bot").last().innerText()));
    await T(() => { const S = __T.state; S.loans = S.loans.filter(l => l.acct !== "403232980"); S.cards = S.cards.filter(c => c.id !== "t250d" && c.id !== "t250c"); __T.persist(); });

    /* v256: các trang chi tiết */
    await T(() => { scrollTo(0, 0); document.body.classList.remove("nav-hide"); const k = __T.todayKey(); (__T.state.days[k] = __T.state.days[k] || []).push({ id:"t256", amt:41000, cat:"an", note:"Bún thử 256", t:Date.now() }); __T.persist(); });
    await tab("Trang chủ"); await tab("Sổ"); await tab("Trang chủ"); await pg.waitForTimeout(300);
    await T(() => [...document.querySelectorAll("#tab-home *")].find(e => !e.children.length && /Bún thử 256/.test(e.textContent)).click()); await pg.waitForTimeout(500);
    const nTag = () => pg.locator("#eTagField .dt-tg:not(.dt-new)").count(), t0 = await nTag();
    ok("v256: hàng tag gọn một dòng, có nút Xem thêm", t0 <= 11 && await pg.locator("#eTagField .dt-more").innerText() === "Xem thêm");
    await pg.locator("#eTagField .dt-more").click(); await pg.waitForTimeout(200);
    ok("v256: Xem thêm hiện đủ tag và nút Tag mới, đổi thành Thu gọn", await nTag() > t0 && await pg.locator("#eTagField .dt-new").count() === 1 && await pg.locator("#eTagField .dt-more").innerText() === "Thu gọn");
    await pg.locator("#eTagField .dt-more").click(); await pg.waitForTimeout(200);
    ok("v256: Thu gọn trả về một dòng", await nTag() === t0);
    ok("v256: chưa sửa gì thì nút Lưu mờ", await pg.locator("#editSheet").evaluate(e => e.classList.contains("clean")));
    ok("v256: lớp tối bắt đầu dưới thanh đầu", await T(() => { const h = document.querySelector("main > header").getBoundingClientRect().bottom, b = document.querySelector("#editBack").getBoundingClientRect().top; return Math.abs(h - b) < 2; }));
    ok("v256: chân bảng có nền kín, không lộ chữ phía sau", await pg.locator("#editSheet .sheet-foot").evaluate(e => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); return m.length === 3 || +m[3] === 1; }));
    ok("v259: chạm đúng chữ ngày là trúng ô chọn ngày (màn cảm ứng)", await T(() => {   /* ép luật màn cảm ứng rồi xem phần tử nằm dưới chữ ngày */
      const css = [...document.styleSheets].flatMap(x => { try{ return [...x.cssRules]; }catch(e){ return []; } }).filter(r => r.conditionText && /coarse/.test(r.conditionText)).map(r => [...r.cssRules].map(y => y.cssText).join("\n")).join("\n");
      const st = document.createElement("style"); st.textContent = css; document.body.appendChild(st);
      const i = document.querySelector("#editSheet .dt-dw input"); i.scrollIntoView({ block:"center" });
      const t = i.parentNode.querySelector(".dt-dv").getBoundingClientRect(), y = (t.top + t.bottom) / 2, hit = [t.left + 4, (t.left + t.right) / 2, t.right - 4].every(x => document.elementFromPoint(x, y) === i);
      st.remove(); return t.width > 20 && hit; }));
    ok("v256: ngày viết kiểu Việt", /\d{2}\/\d{2}\/\d{4}/.test(await pg.locator("#editSheet").evaluate(e => e.innerText + [...e.querySelectorAll("*")].map(x => x.dataset.vn || "").join(" ") + [...e.querySelectorAll("*")].map(x => getComputedStyle(x, "::before").content + getComputedStyle(x, "::after").content).join(" "))));
    await pg.locator("#eDel").click(); await pg.waitForTimeout(200);
    ok("v256: Xoá vẫn hỏi lại, bấm một lần chưa mất", await T(() => !!__T.state.days[__T.todayKey()].find(i => i.id === "t256")) && /Xác nhận/.test(await pg.locator("#eDel").innerText()));
    await pg.locator("#eAmt").fill("42000"); await pg.locator("#saveEdit").click(); await pg.waitForTimeout(500);
    ok("v256: sửa số tiền rồi Lưu", await T(() => __T.state.days[__T.todayKey()].find(i => i.id === "t256").amt) === 42000);
    await T(() => { const k = __T.todayKey(); __T.state.days[k] = __T.state.days[k].filter(i => i.id !== "t256"); __T.persist(); });

    /* v260: gõ số tiền trong mọi bảng phải nhìn thấy số (nút ✕ từng che mất số ở Gửi thêm tích luỹ) */
    await T(() => { __T.state.assets = __T.state.assets || []; });
    await tab("Tài sản"); await pg.locator("#asSeg [data-asv=save]").click(); await pg.waitForTimeout(300); await pg.locator("#asAddSave").click(); await pg.waitForTimeout(500);
    { const i = pg.locator("#asSheet .dt-amt .amount-inp").first(); await i.click(); await pg.keyboard.type("5"); await pg.waitForTimeout(150);
      const m1 = await i.evaluate(e => [e.value, getComputedStyle(e).paddingRight, e.scrollWidth <= e.clientWidth + 1, e.closest(".amt-row").querySelectorAll(".inp-x:not([hidden])").length]);
      ok("v260: gõ số tiền ở bảng tích luỹ hiện đủ số, không bị nút ✕ che", m1[0] === "5" && m1[1] === "0px" && m1[2] && m1[3] === 0, JSON.stringify(m1)); }
    { /* v261: chạm .000 kiểu iPhone: rời con trỏ khỏi ô khi chạm xuống (nếu app không giữ lại), bấm nhanh hai lần */
      const m = await T(() => { const i = document.querySelector("#asSheet .dt-amt .amount-inp"), k = i.closest(".amt-row").querySelector(".k000"), r = k.getBoundingClientRect(); i.value = "5"; i.focus();
        const tap = () => { const mk = (t, end) => { const o = new Touch({ identifier:1, target:k, clientX:r.left + r.width / 2, clientY:r.top + r.height / 2 }); return new TouchEvent(t, { bubbles:true, cancelable:true, touches:end ? [] : [o], changedTouches:[o] }); };
          if(k.dispatchEvent(mk("touchstart"))) i.blur(); k.dispatchEvent(mk("touchend", true)); };
        tap(); const a = i.value; tap(); return [a, i.value, document.activeElement === i]; });
      ok("v261: chạm nhanh .000 hai lần: 5 → 5.000 → 5.000.000, con trỏ vẫn ở ô", m[0] === "5.000" && m[1] === "5.000.000" && m[2], JSON.stringify(m)); }
    await pg.locator("#asClose").click(); await pg.waitForTimeout(400);
    /* v262: Pastel nền trời, thẻ trợ lý, màn chào, biểu đồ trong chat */
    await T(() => document.querySelector('[data-theme-opt="pastel"]').click());
    ok("v262: Cài đặt có đủ 5 màu, có Mận", (await T(() => [...document.querySelectorAll("[data-theme-opt]")].map(b => b.textContent.trim()).join("|"))) === "Tự động|Sáng|Tối|Pastel|Mận");
    await T(() => { const S = __T.state, d = new Date(), y = d.getFullYear(), m = d.getMonth(), K = (a, b) => a.getFullYear() + "-" + String(a.getMonth() + 1).padStart(2, "0") + "-" + String(b).padStart(2, "0"), p = new Date(y, m - 1, 1);
      (S.days[K(p, 1)] = S.days[K(p, 1)] || []).push({ id:"t262a", amt:50000, cat:"an", note:"Thử 262", t:1 }); const k = __T.todayKey(); (S.days[k] = S.days[k] || []).push({ id:"t262b", amt:90000, cat:"an", note:"Thử 262", t:1 }, { id:"t262c", amt:30000, cat:"xe", note:"Thử 262", t:1 }); __T.persist(); });
    await tab("Sổ"); await tab("Trang chủ"); await pg.waitForTimeout(200);
    ok("v262: thẻ trợ lý ở Trang chủ có nhận xét và số tiền", /\d{2}\.000đ/.test(await pg.locator("#hAi").innerText()));
    ok("v262: trên thanh đầu có lớp cùng màu, kéo quá đỉnh không hở", await T(() => { const h = document.querySelector("main > header"), b = getComputedStyle(h, "::before"); return b.backgroundColor === getComputedStyle(h).backgroundColor && parseFloat(b.height) > 300; }));
    await pg.locator("#hAi").click(); await pg.waitForTimeout(1500);
    ok("v262: chạm thẻ trợ lý thì chat trả lời kèm biểu đồ cột", await pg.locator("#chatLog .rpt-c div").count() >= 2);
    await T(() => { const S = __T.state; Object.keys(S.days).forEach(k => { S.days[k] = S.days[k].filter(i => !/^t262/.test(i.id)); if(!S.days[k].length) delete S.days[k]; }); __T.persist(); });
    /* v257: lãi ghi từ thông báo (không có lid) phải gạch kỳ trả của khoản đang ân hạn gốc */
    const r257 = await T(() => { const S = __T.state, k = __T.todayKey(), ym = k.slice(0, 7), y2 = (+ym.slice(0, 4) + 1) + "-08";
      const mk = (id, code, x) => Object.assign({ id, type:"borrow", who:code, nick:"Thử " + id, amt:300000000, date:"2026-01-05", rate:8, day:28, payments:[], draws:[], prepaid:0, t:1 }, x);
      const A = mk("t257a", "LD2570000001", { grace:y2, due:(+ym.slice(0, 4) + 5) + "-01-28" }), B = mk("t257b", "LD2570000002", { per:5000000 });
      const C = mk("t257c", "Thấu chi thử", { amt:12000000, rate:6, per:400000 }); S.loans.push(C);
      S.loans.push(A, B); const n0 = __T.nextDue(A).date;
      (S.days[k] = S.days[k] || []).push({ id:"t257x", amt:2000000, cat:"laivay", fx:1, note:"Lãi vay LD2570000001", t:1 }, { id:"t257y", amt:1900000, cat:"laivay", fx:1, note:"Lãi vay LD2570000002", t:1 }, { id:"t257z", amt:462000, cat:"laivay", fx:1, note:"Lãi vay Thấu chi thử", t:1, lid:"t257c", lai:1 });
      __T.persist(); return { ym, n0, n1:__T.nextDue(A).date }; });
    ok("v257: trả lãi khi ân hạn gốc thì kỳ tới sang tháng sau", r257.n1.slice(0, 7) > r257.ym, JSON.stringify(r257));
    await tab("Sổ"); await tab("Tài sản"); await pg.locator("#asSeg [data-asv=borrow]").click(); await pg.waitForTimeout(300); await pg.locator(".lplan .lpb").first().click(); await pg.waitForTimeout(200);
    const lpA = pg.locator(".lplan .lp").filter({ hasText:"Thử t257a" }), lpB = pg.locator(".lplan .lp").filter({ hasText:"Thử t257b" });
    ok("v257: khoản ân hạn đã trả lãi được gạch, hiện số thật đã trả", await lpA.evaluate(e => e.classList.contains("done")) && /2\.000\.000/.test(await lpA.innerText()));
    ok("v257: khoản còn gốc mới trả lãi thì chưa gạch, chỉ còn gốc", !(await lpB.evaluate(e => e.classList.contains("done"))) && /còn gốc/.test(await lpB.innerText()) && /5\.000\.000/.test(await lpB.innerText()));
    ok("v258: ghi trọn kỳ (gốc + lãi) bằng nút Trả lãi thì vẫn gạch", await pg.locator(".lplan .lp").filter({ hasText:"Thử t257c" }).evaluate(e => e.classList.contains("done")));
    await T(() => { const S = __T.state, k = __T.todayKey(); S.loans = S.loans.filter(l => !/^t257/.test(l.id)); S.days[k] = S.days[k].filter(i => !/^t257/.test(i.id)); __T.persist(); });

    ok("không có lỗi JavaScript", !errs.length, errs.slice(0, 5).join("\n   "));
  }catch(e){
    ok("chạy hết các bước", false, e && e.stack ? e.stack.split("\n").slice(0, 3).join("\n   ") : String(e));
  }
  await browser.close(); srv.close();
  console.log((fail ? "✗ " + fail + " lỗi / " : "✓ ") + n + " bài thử");
  process.exit(fail ? 1 : 0);
})();
