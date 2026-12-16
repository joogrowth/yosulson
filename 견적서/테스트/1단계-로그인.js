'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var 스크립트 = path.join(__dirname, '..', 'apps-script');
var 파일 = ['사람.js', '비밀번호.js', '가입.js', '로그인.js', '권한.js', '세션.js', '승인.js', '견적서화면.js', '입구.js'];
var 실패 = 0;

function 확인(cond, 메시지) {
  if (!cond) {
    실패++;
    console.error('FAIL ' + 메시지);
  } else {
    console.log('PASS ' + 메시지);
  }
}

function 불러오기(뺄파일) {
  var context = {};
  vm.createContext(context);
  파일.forEach(function (이름) {
    if (뺄파일 && 뺄파일.indexOf(이름) >= 0) return;
    vm.runInContext(fs.readFileSync(path.join(스크립트, 이름), 'utf8'), context, { filename: 이름 });
  });
  return context;
}

function 서명(본문) {
  var n = 0;
  for (var i = 0; i < 본문.length; i++) n = (n * 33 + 본문.charCodeAt(i)) >>> 0;
  return 's' + n.toString(16);
}

function 요약(값) {
  var n = 0;
  for (var i = 0; i < 값.length; i++) n = (n * 33 + 값.charCodeAt(i)) >>> 0;
  return n.toString(16);
}

function 해시(값, 소금) {
  return 'h' + String(소금).length + 'x' + 요약(String(값));
}

function 의존() {
  var 속성 = Object.create(null);
  var 실패표 = Object.create(null);
  var 가입횟수 = 0;
  var 소금번호 = 0;
  var 잠시횟수 = 0;
  return {
    지금: function () { return 1700000000000; },
    속성읽기: function (키) { return Object.prototype.hasOwnProperty.call(속성, 키) ? 속성[키] : null; },
    속성쓰기: function (키, 값) { 속성[키] = String(값); },
    속성지우기: function (키) { delete 속성[키]; },
    해시: 해시,
    소금: function () { 소금번호++; return 'salt' + 소금번호; },
    서명: 서명,
    실패횟수: function (이름) { return 실패표[이름] || 0; },
    실패기록: function (이름, n) { 실패표[이름] = n; },
    실패지움: function (이름) { delete 실패표[이름]; },
    가입횟수: function () { return 가입횟수; },
    가입기록: function (n) { 가입횟수 = n; },
    잠시: function () { 잠시횟수++; },
    상태: function () { return { 속성: 속성, 실패표: 실패표, 가입횟수: 가입횟수, 잠시횟수: 잠시횟수 }; }
  };
}

function 응답에없음(obj, 비밀, 메시지) {
  확인(JSON.stringify(obj).indexOf(비밀) < 0, 메시지);
}

function 저장된사람(d) {
  var raw = d.상태().속성['견적서_사람'] || '[]';
  return JSON.parse(raw);
}

var g = 불러오기();
var 관리비번 = 'pw-' + Math.random().toString(16).slice(2);
var 대표비번 = 'pw-' + Math.random().toString(16).slice(2);
var 권비번 = 'pw-' + Math.random().toString(16).slice(2);
확인(관리비번 !== 대표비번 && 대표비번 !== 권비번, '시험 값은 서로 다르다');

var d = 의존();
d.속성쓰기('견적서_비밀번호_admin', 관리비번);
var 관리자 = g.처리({ action: '로그인', 이름: 'admin', 비밀번호: 관리비번 }, d);
확인(관리자.ok && 관리자.관리자 === true && 관리자.이름 === 'admin', 'admin으로 로그인한다');
응답에없음(관리자, 관리비번, '로그인 응답에 비밀번호가 없다');
확인(!Object.prototype.hasOwnProperty.call(d.상태().속성, '견적서_비밀번호_admin'), '원래 비밀번호 속성은 지워진다');
var 해시값 = d.상태().속성['견적서_관리자해시'];
확인(!!해시값 && 해시값 !== 관리비번 && 해시값.indexOf(관리비번) < 0, '관리자 비밀번호는 해시만 남는다');
var 다시 = g.처리({ action: '로그인', 이름: ' Admin ', 비밀번호: 관리비번 }, d);
확인(다시.ok && 다시.이름 === 'admin', 'admin 이름의 대소문자와 공백은 같은 계정이다');

var 신청 = g.처리({ action: '가입 신청', 이름: '대표님', 비밀번호: 대표비번 }, d);
확인(신청.ok && 신청.상태 === '승인대기' && !신청.토큰, '가입 신청은 승인 대기로 접수된다');
응답에없음(신청, 대표비번, '가입 응답에 비밀번호가 없다');
var 저장 = 저장된사람(d);
확인(저장.length === 1 && 저장[0].상태 === '승인대기' && 저장[0].해시 !== 대표비번 && 저장[0].해시.indexOf(대표비번) < 0, '저장소에는 해시만 있다');
확인(!Object.prototype.hasOwnProperty.call(저장[0], '비밀번호'), '저장 줄에 비밀번호 칸이 없다');

var 대기로그인 = g.처리({ action: '로그인', 이름: '대표님', 비밀번호: 대표비번 }, d);
확인(!대기로그인.ok && 대기로그인.error === 'pending', '승인 전에는 로그인할 수 없다');
var 대기거절목록 = g.처리({ action: '승인 목록', 토큰: 관리자.토큰 }, d);
확인(대기거절목록.ok && 대기거절목록.목록.length === 1 && !Object.prototype.hasOwnProperty.call(대기거절목록.목록[0], '해시'), '관리자는 신청 목록을 보고 해시는 받지 않는다');

var 권한없음 = g.처리({ action: '가입 신청', 이름: '권프로님', 비밀번호: 권비번 }, d);
확인(권한없음.ok, '권프로님도 가입 신청을 한다');
var 권토큰자리 = g.처리({ action: '로그인', 이름: '권프로님', 비밀번호: 권비번 }, d);
확인(권토큰자리.error === 'pending', '권프로님도 승인 전에는 못 들어온다');

var 남이승인 = g.처리({ action: '승인', 이름: '대표님', 화면: ['금액이 있는 견적서 화면'] }, d);
확인(남이승인.error === 'auth', '로그인 없이 승인할 수 없다');

var 대표승인 = g.처리({
  action: '승인',
  토큰: 관리자.토큰,
  이름: '대표님',
  화면: ['메뉴 관리', '금액이 있는 견적서 화면', 'constructor']
}, d);
확인(대표승인.ok && 대표승인.사람.화면.join() === '메뉴 관리,금액이 있는 견적서 화면', '승인할 때 화면을 정하고 모르는 화면은 버린다');

var 대표입장 = g.처리({ action: '로그인', 이름: '대표님', 비밀번호: 대표비번 }, d);
확인(대표입장.ok && 대표입장.관리자 === false, '승인된 사람은 로그인한다');
var 대표금액 = g.처리({ action: '금액이 있는 견적서 화면', 토큰: 대표입장.토큰 }, d);
확인(대표금액.ok && 대표금액.비어있음 === true, '화면 권한을 받은 사람은 금액 화면 입구를 연다');
var 대표가승인 = g.처리({ action: '승인 목록', 토큰: 대표입장.토큰 }, d);
확인(대표가승인.error === 'forbidden', '관리자가 아니면 승인 화면에 못 들어간다');

var 권승인 = g.처리({
  action: '승인',
  토큰: 관리자.토큰,
  이름: '권프로님',
  화면: ['메뉴 관리', '작업지시서 보기']
}, d);
확인(권승인.ok, '권프로님을 금액 화면 없이 승인한다');
var 권입장 = g.처리({ action: '로그인', 이름: '권프로님', 비밀번호: 권비번 }, d);
var 권금액 = g.처리({ action: '금액이 있는 견적서 화면', 토큰: 권입장.토큰 }, d);
확인(!권금액.ok && 권금액.error === 'forbidden', '화면 권한이 없으면 금액 화면이 막힌다');
var 권변경 = g.처리({
  action: '화면 권한',
  토큰: 관리자.토큰,
  이름: '권프로님',
  화면: ['작업지시서 보기', '금액이 있는 견적서 화면']
}, d);
확인(권변경.ok, '관리자가 화면 권한을 바꾼다');
var 권다시 = g.처리({ action: '금액이 있는 견적서 화면', 토큰: 권입장.토큰 }, d);
확인(권다시.ok && 권다시.비어있음 === true, '바뀐 권한이 있으면 금액 화면이 열린다');

var 중복 = g.처리({ action: '가입 신청', 이름: ' 대표님 ', 비밀번호: 대표비번 }, d);
확인(중복.error === 'duplicate', '같은 이름은 다시 신청할 수 없다');
var 관리자이름 = g.처리({ action: '가입 신청', 이름: 'ADMIN', 비밀번호: 대표비번 }, d);
확인(관리자이름.error === 'admin', 'admin이라는 이름으로는 신청할 수 없다');

var 거절용 = g.처리({ action: '가입 신청', 이름: '거절님', 비밀번호: 대표비번 }, d);
확인(거절용.ok, '거절 시험용 신청');
var 거절 = g.처리({ action: '거절', 토큰: 관리자.토큰, 이름: '거절님' }, d);
확인(거절.ok, '관리자가 신청을 거절한다');
var 재신청 = g.처리({ action: '가입 신청', 이름: '거절님', 비밀번호: 권비번 }, d);
확인(재신청.ok, '거절된 이름은 다시 신청할 수 있다');

var 삭제 = g.처리({ action: '삭제', 토큰: 관리자.토큰, 이름: '권프로님' }, d);
확인(삭제.ok, '관리자가 승인된 사람을 삭제한다');
var 삭제후 = g.처리({ action: '로그인', 이름: '권프로님', 비밀번호: 권비번 }, d);
확인(삭제후.error === 'password', '삭제된 사람은 로그인할 수 없다');
var 관리자삭제 = g.처리({ action: '삭제', 토큰: 관리자.토큰, 이름: 'admin' }, d);
확인(!관리자삭제.ok, 'admin 계정은 삭제할 수 없다');

var 많은 = 의존();
for (var i = 0; i < 30; i++) {
  g.사람.입구({ 종류: '넣기', 이름: '대기' + i, 해시: 'h' + i, 소금: 's' + i }, {
    읽기: function () { return 많은.속성읽기('견적서_사람'); },
    쓰기: function (글) { 많은.속성쓰기('견적서_사람', 글); }
  });
}
var 한도 = g.사람.입구({ 종류: '넣기', 이름: '대기초과', 해시: 'hx', 소금: 'sx' }, {
  읽기: function () { return 많은.속성읽기('견적서_사람'); },
  쓰기: function (글) { 많은.속성쓰기('견적서_사람', 글); }
});
확인(한도.이유 === '한도', '승인 대기 인원 한도를 넘기면 받지 않는다');

var 빠른 = 의존();
빠른.속성쓰기('견적서_비밀번호_admin', 관리비번);
var 빠른성공 = 0;
for (var k = 0; k < 10; k++) {
  var 하나 = g.처리({ action: '가입 신청', 이름: '빠른' + k, 비밀번호: 대표비번 }, 빠른);
  if (하나.ok) 빠른성공++;
}
확인(빠른성공 === 10, '열 명까지는 가입 신청이 된다');
var 열하나 = g.처리({ action: '가입 신청', 이름: '빠른초과', 비밀번호: 대표비번 }, 빠른);
확인(열하나.error === 'limited', '가입 신청이 너무 많으면 잠시 막는다');

var 상속 = { 이름: 'constructor', 화면: ['금액이 있는 견적서 화면'], 상태: '승인' };
확인(g.견적서화면.입구(상속).열림 === true, '화면 목록에 있으면 이름과 상관없이 금액 화면이 열린다');
var 상속없음 = { 이름: 'toString', 화면: ['메뉴 관리'], 상태: '승인' };
확인(g.견적서화면.입구(상속없음).열림 === false, '목록에 없는 금액 화면은 상속 이름이라도 막힌다');

var 없이 = 불러오기(['승인.js']);
var 혼자의존 = 의존();
혼자의존.속성쓰기('견적서_비밀번호_admin', 관리비번);
var 혼자 = 없이.처리({ action: '로그인', 이름: 'admin', 비밀번호: 관리비번 }, 혼자의존);
확인(혼자.ok, '승인 블록을 빼도 admin 로그인은 된다');
var 승인없음 = 없이.처리({ action: '승인 목록', 토큰: 혼자.토큰 }, 혼자의존);
확인(승인없음.error === 'error', '승인 블록이 없으면 그 요청만 실패한다');

파일.concat(['appsscript.json']).forEach(function (이름) {
  var 글 = fs.readFileSync(path.join(스크립트, 이름), 'utf8');
  확인(글.indexOf(관리비번) < 0 && 글.indexOf(대표비번) < 0, 이름 + '에 시험 비밀번호 값이 없다');
});

if (실패) {
  console.error('실패 ' + 실패);
  process.exit(1);
}
console.log('모두 통과');
