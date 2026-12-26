// 늦게 기입한 날짜가 제자리에 들어가는지 확인한다. 실행: node 근퇴/테스트/날짜순서.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = {};
vm.createContext(ctx);
for (const file of ["Code.js", "DayText.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../apps-script", file), "utf8"), ctx);
}

const header = vm.runInContext("WORK_HEADER.slice()", ctx);
function row(name, date, clockIn, place) {
  const r = new Array(header.length).fill("");
  r[0] = name;
  r[1] = date;
  r[2] = clockIn;
  if (place) r[6] = place;
  return r;
}
const names = (out) => out.slice(1).map((r) => (r[0] ? r[0] + " " + r[1] : "+" + r[6]));
const plain = (v) => JSON.parse(JSON.stringify(v));
const merge = (values, name, date, body) => plain(ctx.mergeDayRows(values, name, date, body));

// 어제 기록을 오늘 넣으면 오늘 기록 앞에 들어간다
let out = merge(
  [header, row("가", "2026-12-25", "10:00"), row("나", "2026-12-26", "09:00")],
  "다", "2026-12-25", [row("다", "2026-12-25", "06:00")]
);
assert.deepStrictEqual(names(out), ["가 2026-12-25", "다 2026-12-25", "나 2026-12-26"]);

// 이미 뒤에 붙은 줄도 다음 저장 때 제자리로 가고, 이어지는 줄은 함께 움직인다
out = merge(
  [header, row("나", "2026-12-26", "09:00"), row("가", "2026-12-25", "10:00", "첫곳"), row("", "", "", "둘째곳")],
  "다", "2026-12-26", [row("다", "2026-12-26", "11:00")]
);
assert.deepStrictEqual(names(out), ["가 2026-12-25", "+둘째곳", "나 2026-12-26", "다 2026-12-26"]);

// 순서가 맞는 시트에서 기존 기록을 고치면 자리가 그대로다
out = merge(
  [header, row("가", "2026-12-26", "09:00"), row("나", "2026-12-26", "10:00")],
  "가", "2026-12-26", [row("가", "2026-12-26", "09:30")]
);
assert.deepStrictEqual(names(out), ["가 2026-12-26", "나 2026-12-26"]);
assert.strictEqual(out[1][2], "09:30");

console.log("통과");
