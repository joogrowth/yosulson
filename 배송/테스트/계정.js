'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');
var 실패 = 0;
function 확인(cond, 메시지) {
  if (!cond) { 실패++; console.error('FAIL ' + 메시지); }
  else console.log('PASS ' + 메시지);
}
var context = {};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', '계정.js'), 'utf8'), context, { filename: '계정.js' });

function 의존() {
  var 글 = '[]';
  var 옛 = { 이름: '대표아이디', 비번: 'owner-pw' };
  var 가입횟수 = 0;
  var 실패표 = {};
  return {
    읽기: function () { return 글; },
    쓰기: function (s) { 글 = s; },
    옛대표: function () { return 옛.이름; },
    옛대표맞음: function (pw) { return pw === 옛.비번; },
    옛대표삭제: function () { 옛.이름 = ''; 옛.비번 = ''; },
    해시: function (값, 소금) { return 'h:' + 소금 + ':' + 값; },
    소금: function () { return 's1'; },
    같음: function (a, b) { return a === b; },
    관리자맞음: function (pw) { return pw === 'admin-pw'; },
    가입횟수: function () { return 가입횟수; },
    가입기록: function (n) { 가입횟수 = n; },
    실패횟수: function (이름) { return 실패표[이름] || 0; },
    실패기록: function (이름, n) { 실패표[이름] = n; },
    상태: function () { return { 글: 글, 옛: 옛, 가입횟수: 가입횟수 }; }
  };
}

var g = context.배송계정;
var d = 의존();
var 관리 = g.입구({ 종류: '로그인', 이름: 'admin', 비밀번호: 'admin-pw' }, d);
확인(관리.됨 && 관리.역할 === 'admin', 'admin으로 로그인한다');

var 옛로그인 = g.입구({ 종류: '로그인', 이름: '대표아이디', 비밀번호: 'owner-pw' }, d);
확인(옛로그인.됨 && 옛로그인.옛대표 === true, '예전 대표 계정은 그대로 로그인한다');

var 가입 = g.입구({ 종류: '가입', 이름: '권프로', 비밀번호: 'kwon-pw' }, d);
확인(가입.됨 && 가입.상태 === '승인대기', '권프로 가입 신청은 승인 대기다');
var 영문 = g.입구({ 종류: '가입', 이름: 'Kwon', 비밀번호: 'abcd' }, d);
확인(영문.됨, '영어 이름으로 가입 신청한다');
var 대기로그인 = g.입구({ 종류: '로그인', 이름: '권프로', 비밀번호: 'kwon-pw' }, d);
확인(대기로그인.대기 === true, '승인 전에는 로그인되지 않는다');
var 승인 = g.입구({ 종류: '승인', 이름: '권프로' }, d);
확인(승인.됨, '권프로를 승인한다');
var 입장 = g.입구({ 종류: '로그인', 이름: '권프로', 비밀번호: 'kwon-pw' }, d);
확인(입장.됨 && 입장.역할 === 'owner' && 입장.이름 === '권프로', '승인한 권프로는 로그인한다');
var 영문대소 = g.입구({ 종류: '가입', 이름: 'kwon', 비밀번호: 'abcd' }, d);
확인(영문대소.이유 === '중복', '영어 이름은 대소문자가 같아도 중복이다');
var 관리이름 = g.입구({ 종류: '가입', 이름: 'ADMIN', 비밀번호: 'abcd' }, d);
확인(관리이름.이유 === 'admin', 'admin 이름으로는 가입할 수 없다');
var 옛중복 = g.입구({ 종류: '가입', 이름: '대표아이디', 비밀번호: 'abcd' }, d);
확인(옛중복.이유 === '중복', '예전 대표 이름으로는 다시 신청할 수 없다');

var 화면 = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
확인(화면.indexOf('가입 신청') >= 0 && 화면.indexOf('registerUser') >= 0, '로그인 화면에 가입 신청이 있다');
확인(화면.indexOf('새 계정 만들기') < 0, '새 계정 만들기는 없다');
확인(화면.indexOf("api('peopleList'") >= 0 && 화면.indexOf('approveUser') >= 0, '팀장님 계정 화면에 승인이 있다');

var 다리 = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.js'), 'utf8');
확인(다리.indexOf("action === 'registerUser'") >= 0 && 다리.indexOf("action === 'approveUser'") >= 0, '웹앱이 가입 신청과 승인을 받는다');
확인(다리.indexOf("fail_('gone', '가입 신청으로 해 주세요.')") >= 0, '예전 바로 등록은 막는다');

if (실패) { console.error(실패 + ' failed'); process.exit(1); }
console.log('모두 통과');
