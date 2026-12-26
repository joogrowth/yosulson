// 늦게 기입한 날짜가 제자리에 들어가는지 확인한다. 실행: node 근퇴/테스트/날짜순서.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = { SpreadsheetApp: { flush() {} } };
vm.createContext(ctx);
for (const file of ["Code.js", "DayText.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../apps-script", file), "utf8"), ctx);
}
const width = vm.runInContext("WORK_WIDTH", ctx);

// 1행 제목, 2행 머리글, 3행부터 기록인 가짜 시트
function fakeSheet(records) {
  const blank = () => new Array(width).fill("");
  const rows = [blank(), blank()].concat(records.map(([n, d]) => Object.assign(blank(), [n, d])));
  return {
    rows,
    getLastRow: () => rows.length,
    insertRowsBefore: (at, count) => rows.splice(at - 1, 0, ...Array.from({ length: count }, blank)),
    getRange(r, c, nr, nc) {
      return {
        getValues: () => Array.from({ length: nr }, (_, i) => rows[r - 1 + i].slice(c - 1, c - 1 + nc)),
        setValues(v) { v.forEach((row, i) => { rows[r - 1 + i] = row.slice(); }); },
        setNumberFormat() {},
      };
    },
  };
}

function save(records, name, date) {
  const sheet = fakeSheet(records);
  ctx.workSheet = () => sheet;
  ctx.paintExistingRows = () => {};
  const body = Object.assign(new Array(width).fill(""), [name, date]);
  ctx.writePersonDay(date, name, date, [body]);
  return sheet.rows.slice(2).map((r) => r[0] + " " + r[1]);
}

// 어제 기록을 오늘 넣으면 오늘 기록 앞에 들어간다
assert.deepStrictEqual(
  save([["가", "2026-12-25"], ["나", "2026-12-26"]], "다", "2026-12-25"),
  ["가 2026-12-25", "다 2026-12-25", "나 2026-12-26"]
);
// 오늘 기록은 맨 아래
assert.deepStrictEqual(save([["가", "2026-12-25"]], "나", "2026-12-26"), ["가 2026-12-25", "나 2026-12-26"]);
// 빈 시트
assert.deepStrictEqual(save([], "가", "2026-12-26"), ["가 2026-12-26"]);
// 이미 있는 기록을 고치면 자리가 그대로
assert.deepStrictEqual(
  save([["가", "2026-12-26"], ["나", "2026-12-26"]], "가", "2026-12-26"),
  ["가 2026-12-26", "나 2026-12-26"]
);
console.log("통과");
