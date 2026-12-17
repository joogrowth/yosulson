/**
 * 작업지시서 파일의 「로우」 시트만 읽는다.
 * 쓰는 함수는 없다. 날짜 이름 시트는 열지 않는다.
 */
var 로우읽기 = (function () {
  var 파일번호 = '1Ttv3dcO4qNnFIQ952MTY4aYlL0PoydX8B43eMBkiMyM';
  var 시트이름 = ['*로우', '로우'];

  function 칸글(값) {
    return String(값 == null ? '' : 값).replace(/[\r\n]+/g, ' ').replace(/ +/g, ' ').trim();
  }

  function 종류목록(행) {
    var 목록 = [];
    var 칸 = 행 || [];
    var 끝 = Math.min(칸.length, 10);
    for (var i = 0; i < 끝; i++) {
      var 글 = 칸글(칸[i]);
      if (글) 목록.push(글);
    }
    return 목록;
  }

  var 분류기본 = ['빵', '밥', '국', '죽', '요리', '핑거푸드', '안주', '샐러드', '사이드', '디저트', '과일', '음료', '서비스'];

  function 메뉴목록(행들) {
    var 목록 = [];
    var 행 = 행들 || [];
    for (var i = 0; i < 행.length; i++) {
      var 줄 = 행[i] || [];
      var 분류 = 칸글(줄[0]);
      var 이름 = 칸글(줄[1]);
      if (!분류 || !이름) continue;
      목록.push({ 분류: 분류, 이름: 이름 });
    }
    return 목록;
  }

  function 분류줄(메뉴들) {
    var 줄 = 분류기본.slice();
    var 본 = Object.create(null);
    for (var i = 0; i < 줄.length; i++) 본[줄[i]] = true;
    var 메뉴 = 메뉴들 || [];
    for (var j = 0; j < 메뉴.length; j++) {
      var 분류 = 칸글(메뉴[j] && 메뉴[j].분류);
      if (분류 && !본[분류]) {
        본[분류] = true;
        줄.push(분류);
      }
    }
    return 줄;
  }

  function 분류모으기(행들) {
    var 순서 = [];
    var 수 = {};
    var 행 = 행들 || [];
    for (var i = 0; i < 행.length; i++) {
      var 줄 = 행[i] || [];
      var 분류 = 칸글(줄[0]);
      var 메뉴 = 칸글(줄[1]);
      if (!분류) continue;
      if (!Object.prototype.hasOwnProperty.call(수, 분류)) {
        수[분류] = 0;
        순서.push(분류);
      }
      if (메뉴) 수[분류] += 1;
    }
    var 목록 = [];
    for (var j = 0; j < 순서.length; j++) {
      목록.push({ 분류: 순서[j], 메뉴수: 수[순서[j]] });
    }
    return 목록;
  }

  function 탭찾기(책) {
    for (var i = 0; i < 시트이름.length; i++) {
      var 시트 = 책.getSheetByName(시트이름[i]);
      if (시트) return 시트;
    }
    throw new Error('로우 시트를 찾지 못했습니다.');
  }

  function 시트값() {
    var 책 = SpreadsheetApp.openById(파일번호);
    var 시트 = 탭찾기(책);
    return {
      종류행: 시트.getRange('B2:K2').getDisplayValues()[0],
      분류행: 시트.getRange('B6:C277').getDisplayValues()
    };
  }

  function 읽기(의존) {
    try {
      var 값 = 의존 && 의존.값읽기 ? 의존.값읽기() : 시트값();
      var 메뉴 = 메뉴목록(값 && 값.분류행);
      return { 됨: true, 종류: 종류목록(값 && 값.종류행), 분류: 분류모으기(값 && 값.분류행), 메뉴: 메뉴, 분류줄: 분류줄(메뉴) };
    } catch (e) {
      var 글 = e && e.message ? String(e.message) : '로우 시트를 읽지 못했습니다.';
      return { 됨: false, 이유: 글 };
    }
  }

  return {
    입구: function (요청, 의존) {
      요청 = 요청 || {};
      if (요청.종류 === '정리') {
        var 메뉴 = 메뉴목록(요청.분류행);
        return { 됨: true, 종류: 종류목록(요청.종류행), 분류: 분류모으기(요청.분류행), 메뉴: 메뉴, 분류줄: 분류줄(요청.분류줄 || 메뉴) };
      }
      if (요청.종류 === '탭') {
        try {
          return { 됨: true, 시트: 탭찾기(요청.책) };
        } catch (e) {
          return { 됨: false, 이유: e && e.message ? String(e.message) : '로우 시트를 찾지 못했습니다.' };
        }
      }
      return 읽기(의존);
    }
  };
})();
