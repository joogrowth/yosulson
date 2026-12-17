/**
 * 금액 계산 블록
 *
 * 입구는 계산.입구 하나다.
 * 줄 금액은 수량 × 단가를 원 단위로 반올림한 값이다. 공급가액, 세액, 최종금액은 정수다.
 */
var 계산 = (function () {
  function 숫자(값) {
    var n = Number(값);
    return isFinite(n) ? n : 0;
  }

  function 반올림(값) {
    var n = 숫자(값);
    var 부호 = n < 0 ? -1 : 1;
    return 부호 * Math.round(Math.abs(n));
  }

  function 입구(요청) {
    요청 = 요청 || {};
    var 품목 = 요청.품목 || [];
    var 자유 = 요청.자유줄 || [];
    var 줄 = [];
    var 공급 = 0;
    for (var i = 0; i < 품목.length; i++) {
      var 금액 = 반올림(숫자(품목[i].수량) * 숫자(품목[i].단가));
      줄.push(금액);
      공급 += 금액;
    }
    for (var j = 0; j < 자유.length; j++) 공급 += 반올림(자유[j].금액);
    var 방식 = String(요청.부가세 || '10');
    var 세액 = null;
    if (방식 === '없음') 세액 = null;
    else if (방식 === '0') 세액 = 0;
    else 세액 = 반올림(공급 * 0.1);
    var 최종 = 공급 + (세액 == null ? 0 : 세액);
    return {
      됨: true,
      줄: 줄,
      공급가액: 공급,
      세액: 세액,
      최종금액: 최종,
      부가세: 방식 === '없음' || 방식 === '0' ? 방식 : '10'
    };
  }

  return { 입구: 입구 };
})();
