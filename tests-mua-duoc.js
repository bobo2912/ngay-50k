/* Bài thử câu "mua … được không?" (mua-duoc.js). Chạy: node tests-mua-duoc.js */
const M = require("./mua-duoc.js"), ctx = { wallets:[{ id:"w1", name:"Momo" }] };
let n = 0, fail = 0;
function check(t, want){
  n++; const r = M.parse(t, ctx);
  if(want === null){ if(r){ fail++; console.log("✗ không phải câu hỏi mua: " + t + " → " + JSON.stringify(r)); } return; }
  const bad = !r ? ["(không hiểu)"] : Object.keys(want).filter(k => r[k] !== want[k]);
  if(bad.length){ fail++; console.log("✗ " + t + "\n   sai " + bad.join(", ") + ": " + JSON.stringify(r)); }
}
check("mua tai nghe 500k được không?", { amt:500000, name:"tai nghe", card:false, later:false });
check("mua tai nghe 500k duoc ko", { amt:500000, name:"tai nghe" });
check("Mua iPhone 15 giá 20tr được không", { amt:20000000, name:"iPhone 15" });
check("mua iphone 17 pro 30 triệu nổi không", { amt:30000000, name:"iphone 17 pro" });
check("có nên mua giày 1tr2 không?", { amt:1200000, name:"giày" });
check("co nen mua ao khoac 1,5 trieu khong", { amt:1500000, name:"ao khoac" });
check("mình có đủ tiền mua máy giặt 6.500.000đ không", { amt:6500000, name:"máy giặt" });
check("mua áo 200 được không", { amt:200000, name:"áo" });
check("mua laptop 18tr bằng thẻ được không", { amt:18000000, name:"laptop", card:true });
check("mua vé phim 180k từ momo được không", { amt:180000, w:"w1" });
check("mai mua quà sinh nhật 800k được không", { amt:800000, name:"quà sinh nhật", later:true });
check("mua 3 cái áo mỗi cái 200k được không", { amt:600000 });
check("mua áo 200k và quần 350k được không", { amt:550000 });
check("ăn buffet 400k được không nhỉ", { amt:400000, name:"ăn buffet" });
check("đi đà lạt 3 triệu 5 nổi không", { amt:3500000 });
check("mua 1 chỉ vàng 8tr2 được không", { amt:8200000, inv:true });
check("có mua nổi tivi 12tr không", { amt:12000000 });
check("mua giày 300k từ momo được không", { amt:300000, name:"giày", w:"w1" });
check("mua tủ lạnh 7tr từ ví momo được không", { amt:7000000, name:"tủ lạnh", w:"w1" });
check("mua nồi chiên 1tr5 được không", { amt:1500000, name:"nồi chiên" });
check("bạn ơi mua nồi cơm 900k nổi không", { amt:900000, name:"nồi cơm" });
check("mua tai nghe được không", { ask:true, name:"tai nghe" });
check("có nên mua iphone không", { ask:true, name:"iphone" });
/* câu kể, câu hỏi khác: không được bắt */
["mua nồi chiên 1tr5 được giảm 200k", "mua nồi cơm 1tr2 không bảo hành", "mua tai nghe 500k", "mua cà phê 25k không đường", "ăn phở 45k", "mua áo 200k được giảm 50k", "vay Lan 2tr được không", "cho Nam vay 500k được không", "không có mạng dùng được không", "tắt hỏi lại được không",
 "tiền nhà hàng tháng có tự ghi được không", "gửi ảnh chụp thông báo được không", "hôm nay còn tiêu được bao nhiêu", "tháng này tiêu gì", "mua xe máy 40", "hôm nay không tiêu gì", "được cho 500k", "có khoản dự kiến nào không",
 "hôm nay mua gì chưa", "tháng này ăn uống bao nhiêu", "đã mua sữa 50k", "gửi tiết kiệm 5tr được không", "mở app vào thẳng ví được không", "hôm nay tiêu gì chưa"].forEach(t => check(t, null));
const am = (t, v) => { n++; if(M.amountOnly(t) !== v){ fail++; console.log("✗ giá: " + t + " → " + M.amountOnly(t)); } };
am("500k", 500000); am("khoảng 20tr", 20000000); am("tầm 1tr2 thôi", 1200000); am("350", 350000); am("ăn phở 45k", 0); am("ok", 0);
/* kho câu mẫu có sẵn của app: đều là câu kể / câu hỏi khác, không được bắt nhầm (trừ câu xin lời khuyên có chữ "nên mua") */
{ const fs = require("fs"), txt = ["kho-cau-mau.js", "tests-parse-vi.js", "tests-parse-vi-2.js", "tests-hoi-lai.js", "tests-tich-luy.js", "thu-vien-cau.js"].map(f => fs.readFileSync(__dirname + "/" + f, "utf8")).join("\n");
  const set = new Set((txt.match(/"[^"\n]{3,120}"/g) || []).map(x => x.slice(1, -1))); let hit = 0;
  set.forEach(t => { if(M.parse(t, ctx) && !/n[êe]n mua/i.test(t)){ hit++; if(hit < 9) console.log("✗ bắt nhầm: " + t); } });
  n++; if(hit) fail++; else console.log("  quét " + set.size + " câu mẫu: không bắt nhầm"); }
console.log(fail ? "✗ " + fail + " lỗi / " + n : "✓ " + n + " bài thử"); process.exit(fail ? 1 : 0);
