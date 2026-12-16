/**
 * 비밀번호 블록
 *
 * 입구는 비밀번호.입구 하나다.
 * 만들기: 해시와 소금만 돌려준다. 원래 값은 저장하지 않는다.
 * 맞는지: 맞다 또는 아니다만 돌려준다.
 */
var 비밀번호 = (function () {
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

  function 입구(요청) {
    요청 = 요청 || {};
    var 값 = 요청.값 == null ? '' : String(요청.값);
    if (요청.종류 === '만들기') {
      if (!값 || 값.length < 4 || 값.length > 200 || !요청.해시함수 || !요청.소금함수) return { 됨: false };
      var 소금 = String(요청.소금함수());
      var 해시 = String(요청.해시함수(값, 소금));
      return { 됨: true, 해시: 해시, 소금: 소금 };
    }
    if (요청.종류 === '맞는지') {
      if (!값 || 값.length > 200 || !요청.해시 || !요청.해시함수) return { 맞음: false };
      var 계산 = String(요청.해시함수(값, 요청.소금 || ''));
      return { 맞음: 글자비교(계산, 요청.해시) };
    }
    return { 됨: false, 맞음: false };
  }

  return { 입구: 입구 };
})();
