/* 개인정보 처리방침 버전 관리 도구
   사용법:
     node build/privacy-version.js list
     node build/privacy-version.js new <버전> <시행일 YYYY-MM-DD> <구분> "<개정사유>"
         예) node build/privacy-version.js new 1.1 2027-03-01 개정 "수탁업체 변경 반영"
         → 기존 버전을 모두 잠그고(해시 기록), 최신 버전을 복사해 v1.1.json 생성 후 목록에 등록
     node build/privacy-version.js lock [버전]   발행 확정된 버전을 잠금(해시 기록)
     node build/privacy-version.js check         잠긴 버전이 수정되지 않았는지 검사 (배포 전 실행 권장)

   원칙: 한 번 발행(잠금)된 버전 파일은 절대 수정하지 않고, 변경은 항상 새 버전으로 추가합니다.
         → 사이트의 '이전 버전 보기'로 과거 처리방침을 그대로 공개할 수 있고, git이 변경 이력을 남깁니다. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DIR = path.join(__dirname, "..", "assets", "data", "privacy");
const INDEX = path.join(DIR, "index.json");

// Windows 편집기가 붙이는 BOM, 줄바꿈(CRLF/LF) 차이는 무시하고 '내용'만 비교
const readText = (fp) => fs.readFileSync(fp, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
const readIndex = () => JSON.parse(readText(INDEX));
const writeIndex = (ix) => fs.writeFileSync(INDEX, JSON.stringify(ix, null, 2) + "\n", "utf8");
const hashOf = (file) => crypto.createHash("sha256").update(readText(path.join(DIR, file))).digest("hex");
const cmpVer = (a, b) => {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d;
  }
  return 0;
};
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }); // YYYY-MM-DD (KST)
const die = (msg) => { console.error("✖ " + msg); process.exit(1); };

function lockAll(ix, only) {
  ix.versions.forEach((v) => {
    if (only && v.version !== only) return;
    if (!v.sha256) { v.sha256 = hashOf(v.file); console.log("🔒 잠금: v" + v.version); }
  });
}

const [, , cmd, ...args] = process.argv;
const ix = readIndex();
ix.versions.sort((a, b) => cmpVer(a.version, b.version));

switch (cmd) {
  case "list": {
    const t = today();
    const current = ix.versions.filter((v) => v.effective <= t).pop();
    ix.versions.forEach((v) => {
      const tag = v === current ? " ← 현재" : v.effective > t ? " (시행 예정)" : "";
      console.log(`v${v.version}  ${v.effective}  ${v.type}  ${v.summary}  ${v.sha256 ? "🔒" : "✏️ 작성중"}${tag}`);
    });
    break;
  }
  case "new": {
    const [ver, eff, type, summary] = args;
    if (!ver || !eff || !type || !summary) die('사용법: new <버전> <YYYY-MM-DD> <구분> "<개정사유>"');
    if (!/^\d+(\.\d+)*$/.test(ver)) die("버전 형식 오류 (예: 1.1)");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eff)) die("시행일 형식 오류 (예: 2027-03-01)");
    if (ix.versions.some((v) => v.version === ver)) die("이미 존재하는 버전: " + ver);
    const latest = ix.versions[ix.versions.length - 1];
    if (cmpVer(ver, latest.version) <= 0) die(`새 버전은 최신 버전(v${latest.version})보다 커야 합니다.`);
    if (eff < latest.effective) die(`시행일은 최신 버전 시행일(${latest.effective}) 이후여야 합니다.`);

    lockAll(ix); // 기존 버전은 확정 → 잠금
    const doc = JSON.parse(readText(path.join(DIR, latest.file)));
    doc.version = ver;
    doc.effective = eff;
    const file = `v${ver}.json`;
    fs.writeFileSync(path.join(DIR, file), JSON.stringify(doc, null, 2) + "\n", "utf8");
    ix.versions.push({ version: ver, effective: eff, type, summary, file });
    writeIndex(ix);
    console.log(`✔ v${ver} 생성: assets/data/privacy/${file}`);
    console.log("  → 이 파일의 내용을 수정하세요. (제14조 '시행일' 문구도 함께 고치는 것을 잊지 마세요)");
    console.log("  → 내용 확정 후: node build/privacy-version.js lock " + ver);
    break;
  }
  case "lock": {
    lockAll(ix, args[0]);
    writeIndex(ix);
    break;
  }
  case "check": {
    let ok = true;
    ix.versions.forEach((v) => {
      const fp = path.join(DIR, v.file);
      if (!fs.existsSync(fp)) { console.error(`✖ v${v.version}: 파일 없음 (${v.file})`); ok = false; return; }
      try { JSON.parse(readText(fp)); } catch (e) { console.error(`✖ v${v.version}: JSON 오류 - ${e.message}`); ok = false; return; }
      if (v.sha256 && hashOf(v.file) !== v.sha256) {
        console.error(`✖ v${v.version}: 잠긴(발행된) 버전이 수정되었습니다! 변경은 새 버전으로 추가하세요.`);
        ok = false;
      } else console.log(`✔ v${v.version} ${v.sha256 ? "잠금 확인" : "(작성중)"}`);
    });
    if (!ok) process.exit(1);
    break;
  }
  default:
    console.log("명령: list | new <버전> <시행일> <구분> \"<사유>\" | lock [버전] | check");
}
