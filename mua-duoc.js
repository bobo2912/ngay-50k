/* Tiêu Gọn – hiểu câu "mua … được không?" (v252). Chạy trên máy, không gửi gì đi.
   parse(câu, { wallets }) → { amt, name, card, w, inv, later } | { ask:true, name } (chưa có giá) | null (không phải kiểu câu này).
   amountOnly(câu) → số tiền khi câu chỉ có giá ("500k", "khoảng 20tr"), dùng để trả lời câu "khoảng bao nhiêu tiền?".
   Chỉ nhận câu HỎI. Câu kể ("mua áo 200k", "mua cà phê 25k không đường") phải trả null để ghi sổ như thường.
   Bài thử: node tests-mua-duoc.js */
(function(root){
  /* "nồi" (đồ dùng) khác "nổi" (mua nổi không): bỏ dấu thì trùng nhau nên đổi trước */
  const norm = s => " " + String(s || "").toLowerCase().normalize("NFC").replace(/nồi/g, "nooi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[?!…]+/g, " ? ").replace(/\s+/g, " ").trim() + " ";
  const NO = "(?:khong|ko|kg|hong|hok|hem|k|chua)";
  const BUY = "(?:mua|sam|tau|xuong tien|chot don|dat mua|rinh)";
  const SPEND = "(?:" + BUY + "|chi|tieu|an|uong|di|dat|quet|choi|thue|sua|lam|tang|bieu)";
  const TAIL = "(?: (?:nhi|ha|vay|ta|ban|ban oi|nha|nhe|a|day|khong ta|troi))*(?: \\?)* $";
  const END = new RegExp(" (?:duoc|dc|dk|noi|on|kham noi|hop ly|du tien|du|co du|co sao|ok|kip) (?:tien )?" + NO + TAIL);
  const NEN = new RegExp(" (?:co )?nen (?:\\S+ ){0,2}?" + BUY + " ");
  const DU = new RegExp(" (?:co )?du (?:tien |suc )?(?:de )?" + SPEND + " .* " + NO + TAIL);
  const CAN = new RegExp(" (?:co the|lieu|co) (?:\\S+ ){0,2}?" + BUY + " .*(?:duoc|dc|noi) " + NO + TAIL);
  const NOI = new RegExp(" " + BUY + " (?:noi|duoc|dc) .* " + NO + TAIL);                             /* "có mua nổi tivi 12tr không" */
  const SKIP = / (vay|muon|cho muon|tra no|tra the|gui tiet kiem|chuyen khoan|chuyen vi|rut|ghi|nhap|app|tinh nang|xoa|khoan dinh ky) /;
  const UNIT = "(ty|ti|trieu|tr|cu|nghin|ngan|k|tram|dong|d|vnd)";
  const MUL = { ty:1e9, ti:1e9, trieu:1e6, tr:1e6, cu:1e6, nghin:1e3, ngan:1e3, k:1e3, tram:1e5, dong:1, d:1, vnd:1 };
  /* "20tr", "1tr2", "1,5 triệu", "500k", "1.200.000đ", "2 triệu 5", "20tr500k" */
  function amounts(n){
    const out = [], re = new RegExp("(\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d+)?) ?" + UNIT + "?(?: ?(\\d{1,3})(k| nghin| ngan)?(?![\\d.,%\\w]))?(?![\\w%])", "g");
    let m;
    while((m = re.exec(n))){
      const grp = /^\d{1,3}([.,]\d{3})+$/.test(m[1]), v = grp ? +m[1].replace(/[.,]/g, "") : parseFloat(m[1].replace(",", ".")), u = m[2];
      let a;
      if(u){
        a = v * MUL[u];
        if(m[3] && MUL[u] >= 1e6) a += m[4] ? +m[3] * 1e3 : +m[3] / Math.pow(10, m[3].length) * MUL[u];
        else if(m[3]){ re.lastIndex = m.index + m[0].length - m[3].length - (m[4] || "").length; m[0] = m[0].slice(0, m[0].length - m[3].length - (m[4] || "").length); }
      } else if(grp && v >= 1000) a = v;
      else if(!m[3] && v >= 1000 && /^\d+$/.test(m[1]) && v % 1000 === 0) a = v;
      else { if(m[3]) re.lastIndex = m.index + m[1].length; continue; }
      out.push({ a:Math.round(a), i:m.index, len:m[0].length, s:m[0] });
    }
    return out;
  }
  function isAsk(n){
    if(NEN.test(n)) return true;
    if(!new RegExp(" " + SPEND + " ").test(n)) return false;
    return END.test(n) || DU.test(n) || CAN.test(n) || NOI.test(n);
  }
  /* tên món: lấy từ câu gốc để giữ dấu */
  function nameOf(text){
    const w = String(text).replace(/[?!…]+/g, " ").trim().split(/\s+/), nw = w.map(x => norm(x).trim());
    let i = nw.findIndex(x => /^(mua|sam|tau|rinh|chi|tieu|an|uong|di|dat|quet|choi|thue|sua|lam|tang|bieu)$/.test(x)); if(i < 0) return "";
    const verb = nw[i], out = [];
    if(!/^(mua|sam|tau|rinh|chi|tieu|dat|quet)$/.test(verb)) out.push(w[i]);
    if(/^(noi|duoc|dc)$/.test(nw[i + 1] || "")) i++;
    for(i++; i < w.length; i++){
      const x = nw[i], y = nw[i + 1] || "";
      if(/^(gia|het|khoang|tam|co|duoc|dc|noi|on|du|bang|khong|ko|thi|luc|tra|voi|vao|qua|hop|kham)$/.test(x) && !(x === "tra" && y !== "gop") && !(x === "qua" && !/^(the|vi|momo)$/.test(y))) break;
      if(/^(hom|bay|ngay|mai|tuan|cuoi|thang)$/.test(x) && /^(nay|gio|mai|sau|toi|tuan|thang|)$/.test(y)) break;
      if(/^\d[\d.,]*(ty|ti|tr|trieu|cu|k|nghin|ngan|d|dong)\d*k?$/.test(x)) continue;
      if(/^\d[\d.,]*$/.test(x) && (/^(trieu|tr|nghin|ngan|k|cu|ty|ti|tram|dong)$/.test(y) || /^\d{1,3}([.,]\d{3})+$/.test(x) || +x >= 10000)){ if(/^[a-z]+$/.test(y)) i++; if(/^\d$/.test(nw[i + 1] || "")) i++; continue; }
      out.push(w[i]);
    }
    return out.join(" ").replace(/^(một|1|cái|con|chiếc|thêm|cho mình|đi)\s+/i, "").replace(/[,;.]+$/, "").slice(0, 60).trim();
  }
  function parse(text, ctx){
    const n = norm(text); if(n.length > 160 || SKIP.test(n) || !isAsk(n)) return null;
    const am = amounts(n), wal = ((ctx && ctx.wallets) || []).find(w => w && w.name && n.indexOf(norm(w.name)) >= 0);
    let name = nameOf(text);
    if(wal){                                                             /* "giày từ momo" → "giày" */
      const w = name.split(" "), wn = norm(wal.name).trim();
      for(let i = 1; i < w.length; i++) if(norm(w.slice(i).join(" ")).trim().replace(/^(tu|trong|o|qua) /, "").replace(/^vi /, "") === wn.replace(/^vi /, "")){ name = w.slice(0, i).join(" "); break; }
    }
    const o = { name, card:/ (bang the|quet the|qua the|the tin dung|tra bang the) /.test(n), w:wal ? wal.id : "", inv:/ (vang|co phieu|chung chi quy|ccq|bitcoin|btc|coin) /.test(n), later:/ (mai|ngay mai|ngay mot|tuan sau|tuan toi|cuoi tuan|cuoi thang|dau thang|thang sau|thang toi|sang nam|tet) /.test(n) };
    if(!am.length){
      const bare = n.match(/ (\d{2,3}) (?:duoc|dc|noi|co|on|du|khong|ko) /);                       /* "mua áo 200 được không" = 200 nghìn */
      if(bare && +bare[1] >= 10 && !new RegExp(" (?:iphone|ipad|samsung|galaxy|macbook|size|doi|so|ps) " + bare[1] + " ").test(n)) return Object.assign(o, { amt:+bare[1] * 1000, name:name.replace(new RegExp("\\s*" + bare[1] + "$"), "") });
      return new RegExp(" " + BUY + " ").test(n) && name ? Object.assign(o, { ask:true }) : null;
    }
    let amt = am.reduce((s, x) => Math.max(s, x.a), 0);
    if(am.length > 1 && / (va|voi|cong|them|,) /.test(n.replace(/,/g, " , "))) amt = am.reduce((s, x) => s + x.a, 0);
    const each = / moi (cai|con|ly|to|ve|doi|chiec|bo|cuon|hop|nguoi|mon) /.test(n) && n.match(/ (\d{1,2}) (cai|con|ly|to|ve|doi|chiec|bo|cuon|hop|nguoi|mon) /);
    if(each) amt *= +each[1];
    return amt > 0 && amt < 1e12 ? Object.assign(o, { amt }) : null;
  }
  function amountOnly(text){
    const n = norm(text), am = amounts(n); if(am.length !== 1){ const b = n.match(/^ (?:khoang |tam |co )?(\d{2,3}) (?:thoi |nha |a )?$/); return b ? +b[1] * 1000 : 0; }
    const rest = (n.slice(0, am[0].i) + " " + n.slice(am[0].i + am[0].len)).replace(/ (khoang|tam|co|chac|gia|het|thoi|nha|nhe|a|do|day|la|no) (?=.*)/g, " ").replace(/ (khoang|tam|co|chac|gia|het|thoi|nha|nhe|a|do|day|la|no) /g, " ").trim();
    return rest ? 0 : am[0].a;
  }
  const api = { parse, amountOnly, norm };
  if(typeof module !== "undefined" && module.exports) module.exports = api;
  else root.N50KMua = api;
})(typeof window !== "undefined" ? window : this);
