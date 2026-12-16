/**
 * 로그인 블록
 *
 * 입구는 로그인.입구 하나다.
 * 사람 블록의 입구로 속성 이름을 찾고, 넘긴 속성읽기로 값만 비교한다.
 * 비밀번호 값은 반환하거나 기록하지 않는다.
 */
var 로그인 = (function () {
  var 잠금횟수 = 10;
  var 비밀번호최대 = 200;

  function 글자비교(a, b) {
    a = String(a == null ? '' : a);
    b = String(b == null ? '' : b);
    var diff = a.length ^ b.length;
    var n = Math.max(a.length, b.length);
    for (var i = 0; i < n; i++) {
      diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    }
    return diff === 0;
  }

  function 이름정리(이름) {
    return String(이름 == null ? '' : 이름).trim();
  }

  function 입구(요청, 의존) {
    요청 = 요청 || {};
    의존 = 의존 || {};
    var 이름 = 이름정리(요청.이름);
    var 실패 = Number(의존.실패횟수 ? 의존.실패횟수(이름) : 0);
    if (실패 >= 잠금횟수) return { 됨: false, 잠김: true, 이름: 이름 };

    var 찾은 = 사람.입구({ 종류: '찾기', 이름: 요청.이름 });
    var 속성값 = '';
    if (의존.속성읽기) {
      // 없는 이름도 속성을 한 번 읽는다. 이 이름은 등록하지 않고, 맞는지 비교에 쓰지 않는다.
      var 속성이름 = 찾은.있음 ? 찾은.비밀번호속성 : '견적서_비밀번호_없음';
      속성값 = String(의존.속성읽기(속성이름) || '');
    }
    var 비밀번호 = 요청.비밀번호 == null ? '' : String(요청.비밀번호);
    var 맞음 = 찾은.있음 &&
      속성값.length > 0 &&
      비밀번호.length > 0 &&
      비밀번호.length <= 비밀번호최대 &&
      글자비교(비밀번호, 속성값);
    if (!맞음) return { 됨: false, 잠김: false, 이름: 이름 };
    return {
      됨: true,
      이름: 이름,
      사람: {
        이름: 찾은.이름,
        화면: (찾은.화면 || []).slice(),
        권한부여: !!찾은.권한부여
      }
    };
  }

  return { 입구: 입구 };
})();
