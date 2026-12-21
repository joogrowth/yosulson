/**
 * 금액 계산 블록
 *
 * 입구는 계산.입구 하나다.
 * 줄 금액은 수량 × 단가를 원 단위로 반올림한 값이다. 공급가액, 세액, 최종금액은 정수다.
 */
var 계산 = (function () {
  var 안전한계 = 9007199254740991;

  function 반각(값) {
    return String(값 == null ? '' : 값)
      .replace(/[０-９]/g, function (글자) { return String.fromCharCode(글자.charCodeAt(0) - 0xFEE0); })
      .replace(/，/g, ',').replace(/．/g, '.').replace(/－/g, '-').trim();
  }

  function 숫자(값) {
    var 글 = 반각(값);
    if (!글) return 0;
    var 소수 = '';
    var 본문 = 글;
    var 점 = 글.indexOf('.');
    if (점 >= 0) {
      소수 = 글.slice(점);
      본문 = 글.slice(0, 점);
      if (!/^\.\d+$/.test(소수)) return 0;
    }
    if (!/^-?\d{1,3}(,\d{3})+$/.test(본문) && !/^-?\d+$/.test(본문)) return 0;
    var n = Number(본문.replace(/,/g, '') + 소수);
    return isFinite(n) ? n : 0;
  }

  function 안전(값) {
    return isFinite(값) && Math.abs(값) <= 안전한계;
  }

  function 반올림(값) {
    if (!안전(값)) return null;
    var 부호 = 값 < 0 ? -1 : 1;
    return 부호 * Math.round(Math.abs(값));
  }

  function 맞출공급(목표, 방식) {
    if (방식 === '현금가' || 방식 === '없음' || 방식 === '0') return 목표;
    var 기준 = 반올림(목표 / 1.1);
    if (기준 == null) return null;
    var i;
    for (i = 0; i <= 8; i++) {
      var 시도 = i === 0 ? [기준] : [기준 + i, 기준 - i];
      var t;
      for (t = 0; t < 시도.length; t++) {
        var 공급 = 시도[t];
        var 세 = 반올림(공급 * 0.1);
        if (세 != null && 공급 + 세 === 목표) return 공급;
      }
    }
    return null;
  }

  function 맞출넣기(줄, 공급, 맞출금액, 방식) {
    var 글 = String(맞출금액 == null ? '' : 맞출금액).replace(/,/g, '').trim();
    if (!글) return { 공급: 공급, 됨: true };
    var 목표 = 반올림(숫자(글));
    if (목표 == null) return { 공급: 공급, 됨: true };
    if (!줄.length) return { 공급: 공급, 됨: false, 이유: '줄' };
    var 목표공급 = 맞출공급(목표, 방식);
    if (목표공급 == null) return { 공급: 공급, 됨: false, 이유: '세액' };
    var 차 = 목표공급 - 공급;
    if (!안전(줄[0] + 차) || 줄[0] + 차 < 0) return { 공급: 공급, 됨: false, 이유: '줄' };
    줄[0] += 차;
    return { 공급: 목표공급, 됨: true };
  }

  function 맞출단가(품목, 줄, 맞출금액, 됨) {
    if (!됨) return;
    var 글 = String(맞출금액 == null ? '' : 맞출금액).replace(/,/g, '').trim();
    if (!글) return;
    if (!품목.length || !줄.length) return;
    var 수량 = 숫자(품목[0].수량);
    if (!수량) return;
    품목[0].단가 = String(Math.floor(줄[0] / 수량));
  }

  function 입구(요청) {
    요청 = 요청 || {};
    var 품목 = 요청.품목 || [];
    var 자유 = 요청.자유줄 || [];
    var 줄 = [];
    var 공급 = 0;
    for (var i = 0; i < 품목.length; i++) {
      var 곱 = 숫자(품목[i].수량) * 숫자(품목[i].단가);
      var 금액 = 반올림(곱);
      if (금액 == null || !안전(공급 + 금액)) return { 됨: false, 이유: '큼' };
      줄.push(금액);
      공급 += 금액;
    }
    for (var j = 0; j < 자유.length; j++) {
      var 자유금액 = 반올림(숫자(자유[j].금액));
      if (자유금액 == null || !안전(공급 + 자유금액)) return { 됨: false, 이유: '큼' };
      공급 += 자유금액;
    }
    var 방식 = String(요청.부가세 || '10');
    var 맞춤 = 맞출넣기(줄, 공급, 요청.맞출금액, 방식);
    if (맞춤.됨) 공급 = 맞춤.공급;
    맞출단가(품목, 줄, 요청.맞출금액, 맞춤.됨);
    if (방식 === '현금가') {
      return { 됨: true, 줄: 줄, 공급가액: null, 세액: null, 최종금액: 공급, 부가세: '현금가' };
    }
    var 세액 = null;
    if (방식 === '없음') 세액 = null;
    else if (방식 === '0') 세액 = 0;
    else {
      세액 = 반올림(공급 * 0.1);
      if (세액 == null) return { 됨: false, 이유: '큼' };
    }
    var 최종 = 공급 + (세액 == null ? 0 : 세액);
    if (!안전(최종)) return { 됨: false, 이유: '큼' };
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
