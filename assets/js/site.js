/* =====================================================================
   가치 홈페이지 — 공통 스크립트 (헤더/푸터 주입 · 메뉴 · 언어 · 설정값)
   페이지에서는 이 파일만 불러오면 헤더/푸터가 자동 생성됩니다.
   ===================================================================== */
(function(){
  "use strict";
  var S = window.SITE, MAP = window.SITEMAP, UI = window.I18N_UI;
  function norm(p){ return (p.replace(/\/index(\.html)?$/,"/").replace(/\.html$/,"").replace(/\/+$/,"") || "/"); }
  var path = norm(location.pathname);
  var isHome = document.body.dataset.home === "true";
  var lang = localStorage.getItem("gachi_lang") || "ko";

  /* ---------- helpers ---------- */
  function el(html){ var t=document.createElement("template"); t.innerHTML=html.trim(); return t.content.firstChild; }
  function L(ko,en){ return lang==="en" && en ? en : ko; }
  function active(p){ return norm(p)===path; }
  function activeTab(c){ return (c.tabs||[]).filter(function(t){ return active(t.path); })[0]; }
  function inChild(c){ return active(c.path) || !!activeTab(c); }   // 탭 묶음(약관 및 정책)의 하위 페이지 포함

  /* ---------- HEADER ---------- */
  function buildHeader(){
    var gnb = MAP.map(function(g){
      var subs = g.children.map(function(c){
        return '<li><a href="'+c.path+'">'+L(c.label,c.en)+'</a></li>';
      }).join("");
      var on = g.children.some(inChild) ? " on":"";
      return '<li class="'+on.trim()+'"><a href="'+g.path+'">'+L(g.label,g.en)+'</a>'+
             '<ul class="submenu">'+subs+'</ul></li>';
    }).join("");

    var contactPath = "/support/contact.html";
    var h = el(
      '<header id="siteHeader" class="'+(isHome?"":"solid")+'">'+
        '<div class="wrap hdr-inner">'+
          '<a class="brand" href="/index.html">'+
            '<img src="'+S.logoEmblem+'" alt="'+S.name+'">'+
            '<span class="bt"><b>'+S.name+'</b><span>'+S.nameEn.toUpperCase()+'</span></span>'+
          '</a>'+
          '<nav><ul class="gnb">'+gnb+'</ul></nav>'+
          '<div class="hdr-right">'+
            '<a class="hdr-phone" href="tel:'+S.phone.replace(/[^0-9]/g,"")+'"><span>'+L(UI.ko.phoneLabel,UI.en.phoneLabel)+'</span><b>'+S.phone+'</b></a>'+
            '<div class="lang"><button data-lang="ko"'+(lang==="ko"?' class="on"':"")+'>KR</button><button data-lang="en"'+(lang==="en"?' class="on"':"")+'>EN</button></div>'+
            '<a class="btn btn-gold" href="'+contactPath+'">'+L(UI.ko.cta,UI.en.cta)+'</a>'+
            '<button class="menu-toggle" id="mTgl" aria-label="menu"><span></span><span></span><span></span></button>'+
          '</div>'+
        '</div>'+
      '</header>'
    );
    document.body.insertBefore(h, document.body.firstChild);

    /* mobile drawer */
    var grps = MAP.map(function(g){
      var subs = g.children.map(function(c){ return '<a href="'+c.path+'">'+L(c.label,c.en)+'</a>'; }).join("");
      return '<div class="m-grp"><button>'+L(g.label,g.en)+'<span class="arr">▾</span></button><div class="m-sub">'+subs+'</div></div>';
    }).join("");
    var drawer = el('<div class="m-drawer" id="mDrawer"><button class="m-close" id="mClose">×</button>'+grps+
      '<div class="m-cta"><a class="btn btn-gold" href="'+contactPath+'">'+L(UI.ko.cta,UI.en.cta)+' · '+S.phone+'</a></div></div>');
    var backdrop = el('<div class="m-backdrop" id="mBackdrop"></div>');
    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    wireHeader();
  }

  function wireHeader(){
    var header=document.getElementById("siteHeader");
    if(isHome){
      var onScroll=function(){ header.classList.toggle("scrolled", window.scrollY>40); };
      window.addEventListener("scroll",onScroll); onScroll();
    }
    var tgl=document.getElementById("mTgl"), dr=document.getElementById("mDrawer"),
        bd=document.getElementById("mBackdrop"), cl=document.getElementById("mClose");
    function close(){ dr.classList.remove("open"); bd.classList.remove("open"); }
    tgl.addEventListener("click",function(){ dr.classList.add("open"); bd.classList.add("open"); });
    cl.addEventListener("click",close); bd.addEventListener("click",close);
    dr.querySelectorAll(".m-grp > button").forEach(function(b){
      b.addEventListener("click",function(){ b.parentNode.classList.toggle("open"); });
    });
    document.querySelectorAll(".lang button").forEach(function(b){
      b.addEventListener("click",function(){ setLang(b.dataset.lang); });
    });
  }

  /* ---------- SUBHERO + BREADCRUMB (비-홈 페이지) ---------- */
  function buildSubhero(){
    if(isHome) return;
    var group=null, child=null;
    MAP.forEach(function(g){ g.children.forEach(function(c){ if(inChild(c)){ group=g; child=c; } }); });
    var tab = child && activeTab(child), page = tab || child;
    var title = (lang==="en" && page && page.en) ? page.en : (document.body.dataset.title || (page?page.label:""));
    var desc  = lang==="en" ? (document.body.dataset.descEn||document.body.dataset.desc||"") : (document.body.dataset.desc||"");
    var crumb = '<a href="/index.html">'+L(UI.ko.home,UI.en.home)+'</a>';
    if(group) crumb += '<span class="sep">›</span><a href="'+group.path+'">'+L(group.label,group.en)+'</a>';
    if(tab)   crumb += '<span class="sep">›</span><a href="'+child.path+'">'+L(child.label,child.en)+'</a>';
    if(page)  crumb += '<span class="sep">›</span><span class="cur">'+L(page.label,page.en)+'</span>';
    var sh = el('<section class="subhero"><div class="wrap"><div class="crumb">'+crumb+'</div>'+
      '<h1>'+title+'</h1>'+(desc?'<p>'+desc+'</p>':"")+'</div></section>');
    document.getElementById("siteHeader").after(sh);
    if(tab) sh.after(el('<nav class="page-tabs" aria-label="'+L(child.label,child.en)+'"><div class="wrap">'+
      child.tabs.map(function(t){
        return '<a href="'+t.path+'"'+(t===tab?' class="on" aria-current="page"':'')+'>'+L(t.label,t.en)+'</a>';
      }).join("")+'</div></nav>'));
  }

  /* ---------- FOOTER ---------- */
  function buildFooter(){
    var cols = MAP.map(function(g){
      var links = g.children.map(function(c){ return '<a href="'+c.path+'">'+L(c.label,c.en)+'</a>'; }).join("");
      return '<div><h4>'+L(g.label,g.en)+'</h4>'+links+'</div>';
    }).join("");
    /* 하단 약관 링크: 개인정보 처리방침은 굵게 구분 표시 */
    var policies = "";
    MAP.forEach(function(g){ g.children.forEach(function(c){ (c.tabs||[]).forEach(function(t){
      policies += '<a href="'+t.path+'"'+(t.path==="/service/privacy.html"?' class="foot-privacy"':'')+'>'+L(t.label,t.en)+'</a>';
    }); }); });
    var f = el('<footer id="siteFooter"><div class="wrap foot">'+
      '<div class="fbrand"><img src="'+S.logoEmblem+'" alt="'+S.name+'">'+
        '<p style="color:#fff;font-weight:700;font-size:16px">'+S.name+' <span style="color:var(--gold);font-weight:400;font-size:13px">'+S.nameEn+'</span></p>'+
        '<p>'+L(S.slogan,S.sloganEn)+'</p>'+
        '<p>'+L(UI.ko.phoneLabel,UI.en.phoneLabel)+' '+S.phone+' · '+S.email+'</p>'+
        '<p>'+L(S.address,S.addressEn)+'</p>'+
        '<p>'+(lang==="en"?"CEO ":"대표 ")+S.ceo+'</p>'+
      '</div>'+
      '<div class="foot-cols">'+cols+'</div>'+
    '</div>'+
    '<div class="wrap copy"><div class="foot-policies">'+policies+'</div><span>© '+(new Date().getFullYear())+' '+S.name+' ('+S.nameEn+'). '+L(UI.ko.allRights,UI.en.allRights)+'</span>'+
      '<span>사업자등록번호 '+S.bizno+'</span></div></footer>');
    document.body.appendChild(f);

    document.body.appendChild(el('<a href="/support/contact.html" class="btn btn-gold float-cta">'+L(UI.ko.float,UI.en.float)+'</a>'));
  }

  /* ---------- 개인정보 동의 모달 ---------- */
  function buildModal(){
    if(document.getElementById("privacyModal")) return;
    var m = el(
      '<div class="modal-backdrop" id="privacyModal" aria-hidden="true">'+
        '<div class="modal-box" role="dialog" aria-modal="true" aria-label="개인정보 수집·이용 동의">'+
          '<div class="modal-head"><h3 data-en="Consent to Collection and Use of Personal Information">개인정보 수집·이용 동의</h3>'+
            '<button class="modal-close" type="button" aria-label="닫기">×</button></div>'+
          '<div class="modal-body">'+
            '<table class="tbl"><tbody>'+
              '<tr><td data-en="Items">수집 항목</td><td data-en="Name, phone, email, company (optional), inquiry details">이름, 연락처, 이메일, 회사명(선택), 문의 내용</td></tr>'+
              '<tr><td data-en="Purpose">이용 목적</td><td data-en="Receiving and processing consultation requests, responding to inquiries, and notifying results">상담 신청 접수·처리, 문의 응대 및 결과 안내</td></tr>'+
              '<tr><td data-en="Retention">보유 기간</td><td data-en="Destroyed without delay after the purpose is achieved (retained for the required period if mandated by law)">목적 달성 후 지체 없이 파기 (관련 법령상 필요 시 해당 기간 보관)</td></tr>'+
            '</tbody></table>'+
            '<p class="modal-note" data-en="You have the right to refuse consent; however, refusal may limit your consultation request.">동의를 거부할 권리가 있으며, 거부 시 상담 신청이 제한될 수 있습니다.</p>'+
            '<p class="modal-note" data-en="See our <a href=\'/service/privacy.html\' target=\'_blank\' rel=\'noopener\'>Privacy Policy</a> for details.">자세한 내용은 <a href="/service/privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>을 확인하세요.</p>'+
          '</div>'+
          '<div class="modal-foot">'+
            '<button class="btn btn-line modal-close" type="button" data-en="Close">닫기</button>'+
            '<button class="btn btn-gold" type="button" id="privacyAgree" data-en="Agree">동의합니다</button>'+
          '</div>'+
        '</div>'+
      '</div>'
    );
    document.body.appendChild(m);

    function open(){ m.classList.add("open"); m.setAttribute("aria-hidden","false"); }
    function close(){ m.classList.remove("open"); m.setAttribute("aria-hidden","true"); }
    window.openPrivacyModal = open;

    m.querySelectorAll(".modal-close").forEach(function(b){ b.addEventListener("click", close); });
    m.addEventListener("click", function(e){ if(e.target === m) close(); });
    document.addEventListener("keydown", function(e){ if(e.key === "Escape") close(); });
    var agree = m.querySelector("#privacyAgree");
    if(agree) agree.addEventListener("click", function(){
      var cb = document.querySelector("form.card input[name=privacy_consent]");
      if(cb) cb.checked = true;
      close();
    });
    // "(보기)" 링크 클릭 → 모달 (페이지 이동 방지)
    document.addEventListener("click", function(e){
      var a = e.target.closest && e.target.closest(".js-privacy");
      if(a){ e.preventDefault(); open(); }
    });
  }

  /* ---------- 설정값 주입 ([data-cfg="phone"] 등) ---------- */
  function injectConfig(){
    document.querySelectorAll("[data-cfg]").forEach(function(n){
      var k=n.dataset.cfg, v=S[k];
      if(k==="address") v=L(S.address,S.addressEn);
      if(k==="hours")   v=L(S.hours,S.hoursEn);
      if(v!=null){ if(n.tagName==="A"&&k==="phone"){ n.href="tel:"+S.phone.replace(/[^0-9]/g,""); n.textContent=v; } else n.textContent=v; }
    });
    document.querySelectorAll('a[data-tel]').forEach(function(a){ a.href="tel:"+S.phone.replace(/[^0-9]/g,""); });
  }

  /* ---------- 언어 ([data-en] 속성으로 영문 제공) ---------- */
  var cache={};
  function applyLang(){
    document.querySelectorAll("[data-en]").forEach(function(n,i){
      if(cache[i]===undefined) cache[i]=n.innerHTML;
      n.innerHTML = (lang==="en") ? n.getAttribute("data-en") : cache[i];
    });
    document.querySelectorAll("[data-ph-en]").forEach(function(n){
      if(!n._phko) n._phko=n.getAttribute("placeholder")||"";
      n.setAttribute("placeholder", lang==="en"?n.getAttribute("data-ph-en"):n._phko);
    });
    document.documentElement.lang=lang;
  }
  function rerenderChrome(){
    var h=document.getElementById("siteHeader"); if(h) h.remove();
    var f=document.getElementById("siteFooter"); if(f) f.remove();
    var sh=document.querySelector(".subhero"); if(sh) sh.remove();
    document.querySelectorAll(".page-tabs,.m-drawer,.m-backdrop,.float-cta").forEach(function(n){n.remove();});
    buildHeader(); buildSubhero(); buildFooter(); injectConfig();
  }
  window.setLang=function(l){ lang=l; localStorage.setItem("gachi_lang",l); applyLang(); rerenderChrome(); };

  /* ---------- reveal on scroll ---------- */
  function reveal(){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){ if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);} });},{threshold:.12});
    document.querySelectorAll(".reveal").forEach(function(n,i){ n.style.transitionDelay=(i%4*70)+"ms"; io.observe(n); });
  }

  /* ---------- 상담신청 폼 (Formspree AJAX) ---------- */
  function setStatus(form, msg, ok){
    var s = form.querySelector(".form-status");
    if(!s) return;
    s.textContent = msg;
    s.style.color = ok ? "var(--gold-light)" : "#ff9a9a";
  }
  window.gachiSubmit=function(e){
    e.preventDefault();
    var form = e.target;
    var endpoint = (S && S.formEndpoint) || form.getAttribute("action") || "";

    // 엔드포인트 미설정 → 데모 모드
    if(endpoint.indexOf("formspree.io") < 0){
      setStatus(form, lang==="en"
        ? "Demo mode: set SITE.formEndpoint in content.js to send for real."
        : "데모 모드입니다. content.js의 formEndpoint를 설정하면 실제 전송됩니다.", true);
      alert(lang==="en"?"Thank you! (demo)":"감사합니다! 상담 신청이 접수되었습니다. (데모 모드 — 실제 전송하려면 Formspree 엔드포인트를 설정하세요)");
      form.reset(); return false;
    }

    var btn = form.querySelector("button[type=submit]");
    var orig = btn ? btn.textContent : "";
    if(btn){ btn.disabled = true; btn.textContent = lang==="en" ? "Sending..." : "전송 중..."; }
    setStatus(form, lang==="en" ? "Sending..." : "전송 중...", true);

    fetch(endpoint, { method:"POST", body:new FormData(form), headers:{ "Accept":"application/json" } })
      .then(function(r){
        if(r.ok){
          setStatus(form, lang==="en"
            ? "Thank you! Your inquiry has been sent. We'll contact you within 1 business day."
            : "감사합니다! 상담 신청이 정상 접수되었습니다. 영업일 기준 1일 이내에 연락드리겠습니다.", true);
          form.reset();
        } else {
          return r.json().then(function(d){
            throw new Error((d && d.errors && d.errors.map(function(x){return x.message;}).join(", ")) || "error");
          });
        }
      })
      .catch(function(){
        setStatus(form, lang==="en"
          ? "Submission failed. Please try again or call us at " + S.phone + "."
          : "전송에 실패했습니다. 잠시 후 다시 시도하시거나 대표번호 " + S.phone + " 로 연락 주세요.", false);
      })
      .then(function(){ if(btn){ btn.disabled = false; btn.textContent = orig; } });
    return false;
  };
  /* no-JS 대비 + 엔드포인트 주입: 폼 action/method 설정 */
  function wireForms(){
    if(!S || !S.formEndpoint) return;
    document.querySelectorAll("form.card").forEach(function(f){
      f.setAttribute("action", S.formEndpoint);
      f.setAttribute("method", "POST");
    });
  }

  /* ---------- init ---------- */
  function drawIcons(){ if(window.lucide && lucide.createIcons) try{ lucide.createIcons(); }catch(e){} }
  window.gachiIcons = drawIcons;
  document.addEventListener("DOMContentLoaded",function(){
    buildHeader(); buildSubhero(); buildFooter(); buildModal(); injectConfig(); applyLang(); reveal(); drawIcons(); wireForms();
  });
})();
