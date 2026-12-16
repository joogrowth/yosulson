/**
 * 세션 블록
 *
 * 입구는 세션.입구 하나다.
 * 토큰에는 이름, 만료, 계정 표식만 넣는다. 비밀번호와 해시, 소금 원문은 넣지 않는다.
 * 만료는 로그인한 날 한국 시간 밤 12시다. 다시 발급해도 그 시각을 넘기지 않는다.
 * 서명은 부르는 쪽이 넘긴다. 확인 때는 부르는 쪽이 넘긴 찾기로 사람을 다시 읽는다.
 */
var 세션 = (function () {
  var 하루 = 24 * 60 * 60 * 1000;
  var 한국 = 9 * 60 * 60 * 1000;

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

  function 본문(이름, 만료, 표식) {
    return encodeURIComponent(이름) + '.' + String(만료) + '.' + String(표식);
  }

  function 나누기(토큰) {
    var 첫 = 토큰.indexOf('.');
    var 둘째 = 첫 < 0 ? -1 : 토큰.indexOf('.', 첫 + 1);
    var 셋째 = 둘째 < 0 ? -1 : 토큰.indexOf('.', 둘째 + 1);
    if (첫 <= 0 || 둘째 <= 첫 || 셋째 <= 둘째) return null;
    return {
      몸: 토큰.slice(0, 셋째),
      서명값: 토큰.slice(셋째 + 1),
      만료: Number(토큰.slice(첫 + 1, 둘째)),
      표식: 토큰.slice(둘째 + 1, 셋째),
      이름조각: 토큰.slice(0, 첫)
    };
  }

  function 밤12시(시각) {
    var 이동 = Number(시각) + 한국;
    var 나머지 = 이동 % 하루;
    if (나머지 < 0) 나머지 += 하루;
    if (나머지 === 0) return Number(시각) + 하루;
    return Number(시각) + (하루 - 나머지);
  }

  function 실제만료(적힌만료) {
    var 숫자 = Number(적힌만료);
    if (!숫자) return 0;
    var 하루전 = 숫자 - 하루;
    var 그날끝 = 밤12시(하루전);
    return 그날끝 < 숫자 ? 그날끝 : 숫자;
  }

  function 입구(요청) {
    요청 = 요청 || {};
    if (요청.종류 === '발급') {
      if (!요청.이름 || !요청.서명) return { 됨: false };
      var 오늘끝 = 밤12시(요청.지금);
      var 만료 = 요청.만료유지 == null ? 오늘끝 : Number(요청.만료유지);
      if (만료 > 오늘끝) 만료 = 오늘끝;
      if (!(만료 > Number(요청.지금))) return { 됨: false };
      if (!요청.표식) return { 됨: false };
      var 몸 = 본문(요청.이름, 만료, 요청.표식);
      return { 됨: true, 토큰: 몸 + '.' + 요청.서명(몸), 만료: 만료, 표식: String(요청.표식) };
    }
    if (요청.종류 === '확인') {
      var 토큰 = String(요청.토큰 || '');
      var 부분 = 나누기(토큰);
      if (!부분) return { 됨: false, 다시: true };
      if (!요청.서명 || !글자비교(부분.서명값, String(요청.서명(부분.몸)))) return { 됨: false };
      var 만료 = 실제만료(부분.만료);
      if (!만료 || 만료 <= Number(요청.지금)) return { 됨: false, 만료: true };
      var 이름 = '';
      try {
        이름 = decodeURIComponent(부분.이름조각);
      } catch (e) {
        return { 됨: false };
      }
      var 공개 = 요청.찾기 ? 요청.찾기(이름) : { 있음: false };
      if (!공개 || !공개.있음 || 공개.상태 !== '승인') return { 됨: false };
      if (!글자비교(부분.표식, String(공개.표식 || ''))) return { 됨: false, 다시: true };
      return { 됨: true, 사람: 공개, 만료: 만료, 표식: 부분.표식 };
    }
    return { 됨: false };
  }

  return { 입구: 입구 };
})();
