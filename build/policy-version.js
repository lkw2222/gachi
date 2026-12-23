/* 약관 · 처리방침 버전 관리 도구
   문서: privacy            개인정보 처리방침
         location-business  개인위치정보사업 이용약관
         location-service   위치기반서비스 이용약관

   사용법:
     node build/policy-version.js list  [문서]     버전 현황 (문서 생략 시 전체)
     node build/policy-version.js check [문서]     잠긴 버전이 수정되지 않았는지 검사 (배포 전 실행 권장)
     node build/policy-version.js new  <문서> <버전> <시행일 YYYY-MM-DD> <구분> "<개정사유>"
         예) node build/policy-version.js new privacy 1.1 2027-03-01 개정 "수탁업체 변경 반영"
         → 기존 버전을 모두 잠그고(해시 기록), 최신 버전을 복사해 v1.1.json 생성 후 목록에 등록
     node build/policy-version.js lock <문서> [버전]   발행 확정된 버전을 잠금(해시 기록)

   원칙: 한 번 발행(잠금)된 버전 파일은 수정하지 않고, 변경은 항상 새 버전으로 추가합니다.
         → 사이트에서 이전 버전을 그대로 공개할 수 있고, git이 변경 이력을 남깁니다. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DOCS = {
  "privacy": "개인정보 처리방침",
  "location-business": "개인위치정보사업 이용약관",
  "location-service": "위치기반서비스 이용약관",
};
const dirOf = (doc) => path.join(__dirname, "..", "assets", "data", doc);

// Windows 편집기가 붙이는 BOM, 줄바꿈(CRLF/LF) 차이는 무시하고 '내용'만 비교
const readText = (fp) => fs.readFileSync(fp, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const writeJson = (fp, data) => fs.writeFileSync(fp, JSON.stringify(data, null, 2) + "\n", "utf8");
const hashOf = (doc, file) => crypto.createHash("sha256").update(readText(path.join(dirOf(doc), file))).digest("hex");
const cmpVer = (a, b) => {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d;
  }
  return 0;
};
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }); // YYYY-MM-DD (KST)
const die = (msg) => { console.error("✖ " + msg); process.exit(1); };

function load(doc) {
  if (!DOCS[doc]) die(`문서를 지정하세요: ${Object.keys(DOCS).join(" | ")}`);
  const ix = JSON.parse(readText(path.join(dirOf(doc), "index.json")));
  ix.versions.sort((a, b) => cmpVer(a.version, b.version));
  return ix;
}
const save = (doc, ix) => writeJson(path.join(dirOf(doc), "index.json"), ix);
function lockAll(doc, ix, only) {
  ix.versions.forEach((v) => {
    if (only && v.version !== only) return;
    if (!v.sha256) { v.sha256 = hashOf(doc, v.file); console.log(`🔒 잠금: ${DOCS[doc]} v${v.version}`); }
  });
}

const [, , cmd, doc, ...args] = process.argv;
const targets = () => { if (doc) load(doc); return doc ? [doc] : Object.keys(DOCS); };

switch (cmd) {
  case "list":
    targets().forEach((d) => {
      const ix = load(d), t = today();
      const current = ix.versions.filter((v) => v.effective <= t).pop();
      console.log(`■ ${DOCS[d]} (${d})`);
      ix.versions.forEach((v) => {
        const tag = v === current ? " ← 현재" : v.effective > t ? " (시행 예정)" : "";
        console.log(`  v${v.version}  ${v.effective}  ${v.type}  ${v.summary}  ${v.sha256 ? "🔒" : "✏️ 작성중"}${tag}`);
      });
    });
    break;
  case "new": {
    const ix = load(doc);
    const [ver, eff, type, summary] = args;
    if (!ver || !eff || !type || !summary) die('사용법: new <문서> <버전> <YYYY-MM-DD> <구분> "<개정사유>"');
    if (!/^\d+(\.\d+)*$/.test(ver)) die("버전 형식 오류 (예: 1.1)");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eff)) die("시행일 형식 오류 (예: 2027-03-01)");
    if (ix.versions.some((v) => v.version === ver)) die("이미 존재하는 버전: " + ver);
    const latest = ix.versions[ix.versions.length - 1];
    if (cmpVer(ver, latest.version) <= 0) die(`새 버전은 최신 버전(v${latest.version})보다 커야 합니다.`);
    if (eff < latest.effective) die(`시행일은 최신 버전 시행일(${latest.effective}) 이후여야 합니다.`);

    lockAll(doc, ix); // 기존 버전은 확정 → 잠금
    const body = JSON.parse(readText(path.join(dirOf(doc), latest.file)));
    body.version = ver;
    body.effective = eff;
    const file = `v${ver}.json`;
    writeJson(path.join(dirOf(doc), file), body);
    ix.versions.push({ version: ver, effective: eff, type, summary, file });
    save(doc, ix);
    console.log(`✔ ${DOCS[doc]} v${ver} 생성: assets/data/${doc}/${file}`);
    console.log("  → 이 파일의 내용을 수정하세요. (본문 마지막의 '시행일' 문구도 함께 고치는 것을 잊지 마세요)");
    console.log(`  → 내용 확정 후: node build/policy-version.js lock ${doc} ${ver}`);
    break;
  }
  case "lock": {
    const ix = load(doc);
    lockAll(doc, ix, args[0]);
    save(doc, ix);
    break;
  }
  case "check": {
    let ok = true;
    targets().forEach((d) => load(d).versions.forEach((v) => {
      const name = `${DOCS[d]} v${v.version}`, fp = path.join(dirOf(d), v.file);
      const fail = (msg) => { console.error(`✖ ${name}: ${msg}`); ok = false; };
      if (!fs.existsSync(fp)) return fail(`파일 없음 (${v.file})`);
      try { JSON.parse(readText(fp)); } catch (e) { return fail("JSON 오류 - " + e.message); }
      if (v.sha256 && hashOf(d, v.file) !== v.sha256) return fail("잠긴(발행된) 버전이 수정되었습니다! 변경은 새 버전으로 추가하세요.");
      console.log(`✔ ${name} ${v.sha256 ? "잠금 확인" : "(작성중)"}`);
    }));
    if (!ok) process.exit(1);
    break;
  }
  default:
    console.log('명령: list [문서] | check [문서] | new <문서> <버전> <시행일> <구분> "<사유>" | lock <문서> [버전]');
    console.log("문서: " + Object.keys(DOCS).join(" | "));
}
