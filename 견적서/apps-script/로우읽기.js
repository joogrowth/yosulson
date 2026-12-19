/**
 * 작업지시서 파일의 「*로우」 시트만 읽고, 새 메뉴 한 줄만 그 탭에 넣는다.
 * 날짜 이름 시트와 주문 탭은 열지 않는다.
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
      목록.push({ 분류: 분류, 이름: 이름, 전처리: 전처리읽기(줄[3]) });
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

  function 시트열기(의존) {
    if (의존 && 의존.시트) return 의존.시트;
    var 책 = SpreadsheetApp.openById(파일번호);
    return 탭찾기(책);
  }

  function 분류행읽기(시트) {
    var 끝 = Math.max(시트.getLastRow ? 시트.getLastRow() : 5, 5);
    if (끝 < 6) return [];
    return 시트.getRange(6, 2, 끝 - 5, 5).getDisplayValues();
  }

  function 시트값(의존) {
    var 시트 = 시트열기(의존);
    return {
      종류행: 시트.getRange('B2:K2').getDisplayValues()[0],
      분류행: 분류행읽기(시트)
    };
  }

  function 읽기(의존) {
    try {
      var 값 = 의존 && 의존.값읽기 ? 의존.값읽기() : 시트값(의존);
      var 메뉴 = 메뉴목록(값 && 값.분류행);
      return { 됨: true, 종류: 종류목록(값 && 값.종류행), 분류: 분류모으기(값 && 값.분류행), 메뉴: 메뉴, 분류줄: 분류줄(메뉴) };
    } catch (e) {
      var 글 = e && e.message ? String(e.message) : '로우 시트를 읽지 못했습니다.';
      return { 됨: false, 이유: 글 };
    }
  }

  function 같은이름(메뉴들, 이름) {
    var 글 = 칸글(이름);
    var 메뉴 = 메뉴들 || [];
    for (var i = 0; i < 메뉴.length; i++) {
      if (칸글(메뉴[i] && 메뉴[i].이름) === 글) return true;
    }
    return false;
  }

  function 넣을자리(행들, 분류) {
    var 행 = 행들 || [];
    var 마지막분류 = -1;
    var 마지막메뉴 = -1;
    for (var i = 0; i < 행.length; i++) {
      var 줄 = 행[i] || [];
      var 줄분류 = 칸글(줄[0]);
      var 이름 = 칸글(줄[1]);
      if (줄분류 || 이름) 마지막메뉴 = i;
      if (줄분류 === 분류 && 이름) 마지막분류 = i;
    }
    if (마지막분류 >= 0) return 6 + 마지막분류 + 1;
    if (마지막메뉴 >= 0) return 6 + 마지막메뉴 + 1;
    return 6;
  }

  function 메뉴쓰기(시트, 자리, 분류, 이름, 전처리) {
    if (자리 <= (시트.getLastRow ? 시트.getLastRow() : 0)) 시트.insertRowsBefore(자리, 1);
    else if (시트.insertRowsAfter) 시트.insertRowsAfter(Math.max(자리 - 1, 1), 1);
    시트.getRange(자리, 2, 1, 4).setValues([[분류, 이름, 분류, 전처리 || '']]);
  }

  function 메뉴줄찾기(행들, 이름) {
    var 글 = 칸글(이름);
    var 행 = 행들 || [];
    for (var i = 0; i < 행.length; i++) {
      if (칸글(행[i] && 행[i][1]) === 글) return 6 + i;
    }
    return 0;
  }

  function 전처리글(값) {
    return String(값 == null ? '' : 값).replace(/\r\n/g, '\n').trim();
  }

  function 전처리읽기(값) {
    return String(값 == null ? '' : 값).replace(/\r\n/g, '\n').trim();
  }

  function 메뉴추가(요청, 의존) {
    var 이름 = 칸글(요청 && 요청.이름);
    var 분류 = 칸글(요청 && 요청.분류);
    var 전처리 = 전처리글(요청 && 요청.전처리);
    if (!이름) return { 됨: false, 이유: '메뉴 이름을 적어 주세요.' };
    if (이름.length > 80) return { 됨: false, 이유: '메뉴 이름이 너무 깁니다.' };
    if (전처리.length > 1000) return { 됨: false, 이유: '전처리 글이 너무 깁니다.' };
    if (!분류 || 분류 === '스프레드') return { 됨: false, 이유: '분류를 골라 주세요.' };
    var 잠금 = null;
    try {
      if (!(의존 && 의존.잠금없음) && typeof LockService !== 'undefined') {
        잠금 = LockService.getScriptLock();
        잠금.waitLock(10000);
      }
      var 읽음 = 읽기(의존);
      if (!읽음.됨) return 읽음;
      if (읽음.분류줄.indexOf(분류) < 0) return { 됨: false, 이유: '분류를 골라 주세요.' };
      if (같은이름(읽음.메뉴, 이름)) return { 됨: false, 이유: '같은 이름의 메뉴가 있습니다.' };
      if (의존 && 의존.메뉴추가) {
        의존.메뉴추가(분류, 이름);
      } else {
        var 시트 = 시트열기(의존);
        var 행들 = 분류행읽기(시트);
        메뉴쓰기(시트, 넣을자리(행들, 분류), 분류, 이름, 전처리);
      }
      var 다시;
      if (의존 && 의존.메뉴추가 && 의존.값읽기) {
        다시 = 읽기({
          값읽기: function () {
            var 값 = 의존.값읽기();
            var 행 = (값.분류행 || []).slice();
            행.push([분류, 이름, 분류, 전처리]);
            return { 종류행: 값.종류행, 분류행: 행 };
          }
        });
      } else {
        다시 = 읽기(의존);
      }
      if (!다시.됨) return 다시;
      다시.이름 = 이름;
      다시.분류 = 분류;
      다시.전처리 = 전처리;
      return 다시;
    } catch (e) {
      var 글 = e && e.message ? String(e.message) : '메뉴를 넣지 못했습니다.';
      return { 됨: false, 이유: 글 };
    } finally {
      if (잠금) 잠금.releaseLock();
    }
  }

  function 메뉴고치기(요청, 의존) {
    var 이전이름 = 칸글(요청 && 요청.이전이름);
    var 이름 = 칸글(요청 && 요청.이름);
    var 분류 = 칸글(요청 && 요청.분류);
    var 전처리 = 전처리글(요청 && 요청.전처리);
    if (!이전이름) return { 됨: false, 이유: '고칠 메뉴를 찾지 못했습니다.' };
    if (!이름) return { 됨: false, 이유: '메뉴 이름을 적어 주세요.' };
    if (이름.length > 80) return { 됨: false, 이유: '메뉴 이름이 너무 깁니다.' };
    if (전처리.length > 1000) return { 됨: false, 이유: '전처리 글이 너무 깁니다.' };
    if (!분류 || 분류 === '스프레드') return { 됨: false, 이유: '분류를 골라 주세요.' };
    var 잠금 = null;
    try {
      if (!(의존 && 의존.잠금없음) && typeof LockService !== 'undefined') {
        잠금 = LockService.getScriptLock();
        잠금.waitLock(10000);
      }
      var 읽음 = 읽기(의존);
      if (!읽음.됨) return 읽음;
      if (읽음.분류줄.indexOf(분류) < 0) return { 됨: false, 이유: '분류를 골라 주세요.' };
      if (이름 !== 이전이름 && 같은이름(읽음.메뉴, 이름)) return { 됨: false, 이유: '같은 이름의 메뉴가 있습니다.' };
      var 시트 = 시트열기(의존);
      var 행들 = 분류행읽기(시트);
      var 자리 = 메뉴줄찾기(행들, 이전이름);
      if (!자리) return { 됨: false, 이유: '고칠 메뉴를 찾지 못했습니다.' };
      var 이전분류 = 칸글(행들[자리 - 6] && 행들[자리 - 6][0]);
      var 제작 = 칸글(행들[자리 - 6] && 행들[자리 - 6][4]);
      if (이전분류 === 분류) {
        시트.getRange(자리, 2, 1, 4).setValues([[분류, 이름, 분류, 전처리]]);
      } else {
        시트.deleteRows(자리, 1);
        행들 = 분류행읽기(시트);
        var 새자리 = 넣을자리(행들, 분류);
        메뉴쓰기(시트, 새자리, 분류, 이름, 전처리);
        if (제작) 시트.getRange(새자리, 6).setValue(제작);
      }
      var 다시 = 읽기(의존);
      if (!다시.됨) return 다시;
      다시.이름 = 이름;
      다시.분류 = 분류;
      다시.전처리 = 전처리;
      return 다시;
    } catch (e) {
      return { 됨: false, 이유: e && e.message ? String(e.message) : '메뉴를 고치지 못했습니다.' };
    } finally {
      if (잠금) 잠금.releaseLock();
    }
  }

  function 메뉴지우기(요청, 의존) {
    var 이름 = 칸글(요청 && 요청.이름);
    if (!이름) return { 됨: false, 이유: '지울 메뉴를 찾지 못했습니다.' };
    var 잠금 = null;
    try {
      if (!(의존 && 의존.잠금없음) && typeof LockService !== 'undefined') {
        잠금 = LockService.getScriptLock();
        잠금.waitLock(10000);
      }
      var 시트 = 시트열기(의존);
      var 자리 = 메뉴줄찾기(분류행읽기(시트), 이름);
      if (!자리) return { 됨: false, 이유: '지울 메뉴를 찾지 못했습니다.' };
      시트.deleteRows(자리, 1);
      var 다시 = 읽기(의존);
      if (!다시.됨) return 다시;
      다시.이름 = 이름;
      return 다시;
    } catch (e) {
      return { 됨: false, 이유: e && e.message ? String(e.message) : '메뉴를 지우지 못했습니다.' };
    } finally {
      if (잠금) 잠금.releaseLock();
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
      if (요청.종류 === '자리') {
        return { 됨: true, 자리: 넣을자리(요청.분류행, 칸글(요청.분류)) };
      }
      if (요청.종류 === '추가') return 메뉴추가(요청, 의존);
      if (요청.종류 === '고치기') return 메뉴고치기(요청, 의존);
      if (요청.종류 === '지우기') return 메뉴지우기(요청, 의존);
      return 읽기(의존);
    }
  };
})();
