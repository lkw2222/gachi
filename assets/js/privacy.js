/* =====================================================================
   개인정보 처리방침 — assets/data/privacy/ 의 버전별 JSON 렌더링
   - 현재 버전: 시행일(effective)이 오늘(KST) 이전인 가장 최신 버전
   - ?v=1.0 으로 이전/예정 버전 열람, 하단 개정이력 표 제공
   ===================================================================== */
(function () {
  "use strict";
  var BASE = "/assets/data/privacy/";
  var MOUNT = "privacyApp";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function fmt(d) { return (d || "").split("-").map(function (x, i) { return i ? String(+x) : x; }).join(". "); } // 2026. 12. 18
  function todayKST() { return new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }); }
  function cmpVer(a, b) {
    var pa = a.split(".").map(Number), pb = b.split(".").map(Number);
    for (var i = 0; i < Math.max(pa.length, pb.length); i++) { var d = (pa[i] || 0) - (pb[i] || 0); if (d) return d; }
    return 0;
  }
  function link(v) { return "?v=" + encodeURIComponent(v); }

  /* ---- 본문 노드 ---- */
  function nodes(list) { return '<ul class="pv-list">' + list.map(node).join("") + "</ul>"; }
  function node(n) {
    if (typeof n === "string") return '<li class="pv-item nomk"><div class="tx">' + esc(n) + "</div></li>";
    if (n.table) return '<li class="pv-tbl-wrap">' + table(n.table) + "</li>";
    var mk = n.marker ? '<span class="mk">' + esc(n.marker) + "</span>" : "";
    return '<li class="pv-item' + (n.marker ? "" : " nomk") + '">' + mk + '<div class="tx">' + esc(n.text) +
      (n.items && n.items.length ? nodes(n.items) : "") + "</div></li>";
  }
  function table(t) {
    var wide = t.head.length >= 4 ? " pv-table-wide" : "";
    return '<table class="pv-table' + wide + '"><thead><tr>' + t.head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + t.rows.map(function (r) {
        return "<tr>" + r.map(function (c) { return "<td>" + (Array.isArray(c) ? nodes(c) : esc(c)) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table>";
  }

  /* ---- 페이지 ---- */
  function render(el, vers, cur, sel, doc) {
    var t = todayKST();
    var upcoming = vers.filter(function (v) { return v.effective > t; });
    var opts = vers.slice().reverse().map(function (v) {
      var tag = v === cur ? " · 현재" : v.effective > t ? " · 시행예정" : "";
      return '<option value="' + esc(v.version) + '"' + (v === sel ? " selected" : "") + ">v" + esc(v.version) + " (" + fmt(v.effective) + " 시행" + tag + ")</option>";
    }).join("");

    var notice = "";
    if (sel !== cur) {
      notice = sel.effective > t
        ? "시행 예정 버전(v" + esc(sel.version) + ", " + fmt(sel.effective) + " 시행)을 보고 계십니다. "
        : "이전 버전(v" + esc(sel.version) + ")을 보고 계십니다. ";
      notice += '<a href="' + link(cur.version) + '">현재 시행 중인 처리방침 보기 →</a>';
    } else if (upcoming.length) {
      var u = upcoming[0];
      notice = "개정 안내: 개인정보 처리방침이 " + fmt(u.effective) + "부터 변경(v" + esc(u.version) + ")됩니다. " +
        '<a href="' + link(u.version) + '">변경 내용 미리 보기 →</a>';
    }

    var toc = doc.articles.map(function (a) {
      return '<li><a href="#art-' + a.no + '">제' + a.no + "조 " + esc(a.title) + "</a></li>";
    }).join("");

    var arts = doc.articles.map(function (a) {
      return '<article class="pv-art" id="art-' + a.no + '"><h3><span class="no">제' + a.no + "조</span>(" + esc(a.title) + ")</h3>" +
        (a.lead ? '<p class="lead">' + esc(a.lead) + "</p>" : "") + (a.body && a.body.length ? nodes(a.body) : "") + "</article>";
    }).join("");

    var hist = '<section class="pv-hist"><h3>개정 이력</h3><div class="pv-tbl-wrap"><table class="pv-table pv-hist-t"><thead><tr>' +
      "<th>버전</th><th>시행일</th><th>구분</th><th>개정사유</th><th>보기</th></tr></thead><tbody>" +
      vers.slice().reverse().map(function (v) {
        var view = v === sel ? "<b>보는 중</b>" : '<a href="' + link(v.version) + '">보기</a>';
        return "<tr><td>v" + esc(v.version) + "</td><td>" + fmt(v.effective) + "</td><td>" + esc(v.type) +
          '</td><td class="l">' + esc(v.summary) + "</td><td>" + view + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";

    el.innerHTML =
      '<div class="pv-meta"><div><b>시행일</b>' + fmt(sel.effective) +
        '<span class="pv-badge">v' + esc(sel.version) + "</span>" + (sel === cur ? '<span class="pv-badge cur">현재</span>' : "") + "</div>" +
        '<label class="pv-sel">버전 <select id="pvSel">' + opts + "</select></label></div>" +
      (notice ? '<div class="pv-notice">' + notice + "</div>" : "") +
      '<div class="pv-intro">' + doc.intro.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div>" +
      '<nav class="pv-toc" aria-label="목차"><h4>목차</h4><ol>' + toc + "</ol></nav>" +
      arts + hist;

    document.getElementById("pvSel").addEventListener("change", function (e) { location.href = link(e.target.value); });
    if (location.hash) { var target = document.getElementById(location.hash.slice(1)); if (target) target.scrollIntoView(); }
  }

  function fail(el) { el.innerHTML = '<p style="color:var(--muted)">개인정보 처리방침을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요. (문의: 1533-2512)</p>'; }

  document.addEventListener("DOMContentLoaded", function () {
    var el = document.getElementById(MOUNT);
    if (!el) return;
    fetch(BASE + "index.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (ix) {
        var vers = (ix.versions || []).slice().sort(function (a, b) { return cmpVer(a.version, b.version); });
        if (!vers.length) throw 0;
        var t = todayKST();
        var cur = vers.filter(function (v) { return v.effective <= t; }).pop() || vers[0];
        var want = new URLSearchParams(location.search).get("v");
        var sel = vers.filter(function (v) { return v.version === want; })[0] || cur;
        return fetch(BASE + sel.file, { cache: "no-store" })
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (doc) { render(el, vers, cur, sel, doc); });
      })
      .catch(function () { fail(el); });
  });
})();
