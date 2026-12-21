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

  function 할인율판정(값) {
    if (값 == null || String(값).trim() === '') return { 됨: true, 값: '' };
    var 글 = String(값).trim();
    if (/e/i.test(글) || !/^\d+(\.\d{1,2})?$/.test(글)) return { 됨: false, 값: '' };
    var 수 = Number(글);
    if (!isFinite(수) || 수 < 0 || 수 > 100) return { 됨: false, 값: '' };
    return { 됨: true, 값: 수.toFixed(2).replace(/\.?0+$/, '') };
  }

  function 맞출품목합(목표순, 율들) {
    var 비율 = 1;
    var i;
    for (i = 0; i < 율들.length; i++) 비율 -= Number(율들[i]) / 100;
    if (!(비율 > 0) || !안전(목표순)) return null;
    var 기준 = 반올림(목표순 / 비율);
    if (기준 == null) return null;
    for (i = 0; i <= 30; i++) {
      var 시도 = i === 0 ? [기준] : [기준 + i, 기준 - i];
      var t;
      for (t = 0; t < 시도.length; t++) {
        var 합계 = 시도[t];
        if (합계 < 0 || !안전(합계)) continue;
        var 순 = 합계;
        var k;
        for (k = 0; k < 율들.length; k++) {
          var 할인 = 반올림(-합계 * Number(율들[k]) / 100);
          if (할인 == null) { 순 = null; break; }
          순 += 할인;
        }
        if (순 === 목표순) return 합계;
      }
    }
    return null;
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
    var 품목합 = 공급;
    var 직접합 = 0;
    var 할인들 = [];
    for (var j = 0; j < 자유.length; j++) {
      if (자유[j].종류 === '할인') {
        할인들.push(자유[j]);
        continue;
      }
      var 자유금액 = 반올림(숫자(자유[j].금액));
      if (자유금액 == null || !안전(직접합 + 자유금액)) return { 됨: false, 이유: '큼' };
      직접합 += 자유금액;
    }
    var 방식 = String(요청.부가세 || '10');
    var 맞춤됨 = true;
    var 율들 = [];
    for (var d = 0; d < 할인들.length; d++) {
      var 율 = 할인율판정(할인들[d].할인율);
      if (율.됨 && 율.값 !== '') 율들.push(율.값);
    }
    var 글 = String(요청.맞출금액 == null ? '' : 요청.맞출금액).replace(/,/g, '').trim();
    if (글) {
      var 목표 = 반올림(숫자(글));
      if (목표 != null) {
        if (!줄.length) 맞춤됨 = false;
        else {
          var 목표공급 = 맞출공급(목표, 방식);
          if (목표공급 == null) 맞춤됨 = false;
          else {
            var 맞춘합 = 맞출품목합(목표공급 - 직접합, 율들);
            var 차 = 맞춘합 == null ? null : 맞춘합 - 품목합;
            if (맞춘합 == null || !안전(줄[0] + 차) || 줄[0] + 차 < 0) 맞춤됨 = false;
            else {
              줄[0] += 차;
              품목합 = 맞춘합;
            }
          }
        }
      }
    }
    var 할인합 = 0;
    for (d = 0; d < 할인들.length; d++) {
      var 할인율 = 할인율판정(할인들[d].할인율);
      var 할인금액 = (!할인율.됨 || 할인율.값 === '') ? 0 : 반올림(-품목합 * Number(할인율.값) / 100);
      if (할인금액 != null) 할인들[d].금액 = 할인금액;
      if (할인금액 == null || !안전(할인합 + 할인금액)) return { 됨: false, 이유: '큼' };
      할인합 += 할인금액;
    }
    공급 = 품목합 + 할인합 + 직접합;
    if (!안전(공급)) return { 됨: false, 이유: '큼' };
    맞출단가(품목, 줄, 요청.맞출금액, 맞춤됨);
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
