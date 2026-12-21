/**
 * 배송견적 가입·승인. 입구는 배송계정.입구 하나다.
 * 사람 목록은 부르는 쪽이 넘긴 저장소에 둔다. 비밀번호 원문은 넣지 않는다.
 */
var 배송계정 = (function () {
  var 대기한도 = 30;
  var 가입제한 = 10;

  function 정리(이름) {
    return String(이름 == null ? '' : 이름).trim();
  }

  function 키(이름) {
    return 정리(이름).toLowerCase();
  }

  function 관리자인가(이름) {
    return 키(이름) === 'admin';
  }

  function 읽기(의존) {
    var raw = 의존 && 의존.읽기 ? 의존.읽기() : '';
    if (!raw) return [];
    try {
      var data = JSON.parse(String(raw));
      return Object.prototype.toString.call(data) === '[object Array]' ? data : [];
    } catch (e) {
      return [];
    }
  }

  function 쓰기(의존, 목록) {
    if (의존 && 의존.쓰기) 의존.쓰기(JSON.stringify(목록));
  }

  function 자리(목록, 이름) {
    var k = 키(이름);
    for (var i = 0; i < 목록.length; i++) {
      if (키(목록[i].이름) === k) return i;
    }
    return -1;
  }

  function 공개(기록) {
    return { 이름: 기록.이름, 상태: 기록.상태 };
  }

  function 이름검사(이름) {
    이름 = 정리(이름);
    if (!이름) return { 됨: false, 이유: '입력' };
    if (이름.length > 50) return { 됨: false, 이유: '입력' };
    if (/[\n\r|]/.test(이름)) return { 됨: false, 이유: '입력' };
    if (관리자인가(이름)) return { 됨: false, 이유: 'admin' };
    return { 됨: true, 이름: 이름 };
  }

  function 옛대표이름(의존) {
    return 정리(의존 && 의존.옛대표 ? 의존.옛대표() : '');
  }

  function 입구(요청, 의존) {
    요청 = 요청 || {};
    의존 = 의존 || {};
    var 목록 = 읽기(의존);
    var 종류 = 요청.종류 || '';

    if (종류 === '목록') {
      var 결과 = [];
      var 옛 = 옛대표이름(의존);
      if (옛) 결과.push({ 이름: 옛, 상태: '승인', 옛대표: true });
      for (var i = 0; i < 목록.length; i++) 결과.push(공개(목록[i]));
      return { 됨: true, 목록: 결과 };
    }

    if (종류 === '가입') {
      var 횟수 = Number(의존.가입횟수 ? 의존.가입횟수() : 0);
      if (횟수 >= 가입제한) return { 됨: false, 이유: '제한' };
      var 검사 = 이름검사(요청.이름);
      if (!검사.됨) return 검사;
      var 값 = 요청.비밀번호 == null ? '' : String(요청.비밀번호);
      if (!값) return { 됨: false, 이유: '입력' };
      if (값.length < 4) return { 됨: false, 이유: '짧음' };
      if (값.length > 100) return { 됨: false, 이유: '입력' };
      if (의존.가입기록) 의존.가입기록(횟수 + 1);
      if (키(검사.이름) === 키(옛대표이름(의존))) return { 됨: false, 이유: '중복' };
      if (자리(목록, 검사.이름) >= 0) return { 됨: false, 이유: '중복' };
      var 대기 = 0;
      for (var j = 0; j < 목록.length; j++) if (목록[j].상태 === '승인대기') 대기++;
      if (대기 >= 대기한도) return { 됨: false, 이유: '한도' };
      if (!의존.해시 || !의존.소금) return { 됨: false, 이유: '입력' };
      var 소금 = String(의존.소금());
      var 해시 = String(의존.해시(값, 소금));
      목록.push({ 이름: 검사.이름, 해시: 해시, 소금: 소금, 상태: '승인대기', 표식: '1' });
      쓰기(의존, 목록);
      return { 됨: true, 상태: '승인대기', 이름: 검사.이름 };
    }

    if (종류 === '로그인') {
      var 이름 = 정리(요청.이름);
      var 잠금이름 = 관리자인가(이름) ? 'admin' : 이름;
      var 실패 = Number(의존.실패횟수 ? 의존.실패횟수(잠금이름) : 0);
      if (실패 >= 10) return { 됨: false, 잠김: true, 이름: 잠금이름 };
      var 비번 = 요청.비밀번호 == null ? '' : String(요청.비밀번호);
      if (관리자인가(이름)) {
        var 관리맞음 = !!(의존.관리자맞음 && 의존.관리자맞음(비번));
        if (!관리맞음) return { 됨: false, 잠김: false, 이름: 'admin' };
        return { 됨: true, 역할: 'admin', 이름: 'admin' };
      }
      var at = 자리(목록, 이름);
      if (at >= 0) {
        var 기록 = 목록[at];
        var 맞음 = !!(의존.해시 && 의존.같음 && 의존.같음(String(의존.해시(비번, 기록.소금)), String(기록.해시)));
        if (!맞음) return { 됨: false, 잠김: false, 이름: 기록.이름 };
        if (기록.상태 !== '승인') return { 됨: false, 대기: true, 이름: 기록.이름 };
        return { 됨: true, 역할: 'owner', 이름: 기록.이름, 표식: String(기록.표식 || '1') };
      }
      var 옛이름 = 옛대표이름(의존);
      if (옛이름 && 키(이름) === 키(옛이름) && 의존.옛대표맞음 && 의존.옛대표맞음(비번)) {
        return { 됨: true, 역할: 'owner', 이름: 옛이름, 옛대표: true };
      }
      return { 됨: false, 잠김: false, 이름: 잠금이름 };
    }

    if (종류 === '승인' || 종류 === '거절' || 종류 === '삭제') {
      var 대상 = 이름검사(요청.이름);
      if (!대상.됨) return 대상;
      var idx = 자리(목록, 대상.이름);
      if (종류 === '삭제' && idx < 0 && 키(대상.이름) === 키(옛대표이름(의존))) {
        if (의존.옛대표삭제) 의존.옛대표삭제();
        return { 됨: true, 목록: 입구({ 종류: '목록' }, 의존).목록 };
      }
      if (idx < 0) return { 됨: false, 이유: '없음' };
      if (종류 === '승인') {
        if (목록[idx].상태 !== '승인대기') return { 됨: false, 이유: '없음' };
        목록[idx].상태 = '승인';
      } else if (종류 === '거절') {
        if (목록[idx].상태 !== '승인대기') return { 됨: false, 이유: '없음' };
        목록.splice(idx, 1);
      } else {
        if (목록[idx].상태 !== '승인') return { 됨: false, 이유: '없음' };
        목록.splice(idx, 1);
      }
      쓰기(의존, 목록);
      return { 됨: true, 목록: 입구({ 종류: '목록' }, 의존).목록 };
    }

    return { 됨: false, 이유: '입력' };
  }

  return { 입구: 입구 };
})();
