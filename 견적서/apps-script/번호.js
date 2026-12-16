/**
 * 견적 번호 블록
 *
 * 입구는 번호.입구 하나다.
 * 번호는 행사일 6자리와 그날 순서 두 자리다. 한번 쓴 번호는 다시 쓰지 않는다.
 */
var 번호 = (function () {
  function 날짜키(행사일) {
    var 글 = String(행사일 == null ? '' : 행사일).trim();
    if (!글) return '';
    var 점 = 글.match(/^(\d{2})\.(\d{2})\.(\d{2})$/);
    if (점) return 점[1] + 점[2] + 점[3];
    var 줄 = 글.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (줄) return 줄[1].slice(2) + 줄[2] + 줄[3];
    if (/^\d{6}$/.test(글)) return 글;
    return '';
  }

  function 입구(요청) {
    요청 = 요청 || {};
    var 키 = 날짜키(요청.행사일);
    if (!키) return { 됨: true, 번호: '' };
    var 최대 = 0;
    var 쓴것 = 요청.쓴번호 || [];
    for (var i = 0; i < 쓴것.length; i++) {
      var 번호값 = String(쓴것[i] || '');
      if (번호값.length !== 8 || 번호값.slice(0, 6) !== 키) continue;
      var 순 = Number(번호값.slice(6));
      if (순 > 최대) 최대 = 순;
    }
    var 다음 = 최대 + 1;
    if (다음 > 99) return { 됨: false, 이유: '한도' };
    var 두자리 = 다음 < 10 ? '0' + 다음 : String(다음);
    var 유지 = String(요청.유지번호 || '');
    if (유지.length === 8 && 유지.slice(0, 6) === 키) return { 됨: true, 번호: 유지 };
    return { 됨: true, 번호: 키 + 두자리 };
  }

  return { 입구: 입구 };
})();
