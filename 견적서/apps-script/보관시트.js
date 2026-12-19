/**
 * 견적서 보관 시트 블록
 *
 * 입구는 보관시트.입구 하나다.
 * 시트 번호는 스크립트 속성 견적서_보관함시트에만 둔다.
 */
var 보관시트 = (function () {
  var 속성 = '견적서_보관함시트';

  function 이름같음(파일, 이름) {
    return 파일.getName() === 이름;
  }

  function 칸맞추기(책) {
    function 탭(이름, 칸) {
      var 시트 = 책.getSheetByName(이름);
      if (!시트) 시트 = 책.insertSheet(이름);
      var 너비 = Math.max(시트.getLastColumn(), 칸.length);
      var 머리 = 시트.getRange(1, 1, 1, 너비).getValues()[0];
      var 다름 = false;
      for (var i = 0; i < 칸.length; i++) if (String(머리[i] || '') !== 칸[i]) 다름 = true;
      if (다름) 시트.getRange(1, 1, 1, 칸.length).setValues([칸]);
      return 시트;
    }
    탭('견적서', 보관.견적칸);
    탭('이력', 보관.이력칸);
    var 기본 = 책.getSheetByName('시트1') || 책.getSheets()[0];
    if (기본 && 기본.getName() !== '견적서' && 기본.getName() !== '이력' && 기본.getLastRow() === 0) {
      책.deleteSheet(기본);
    }
  }

  function 모으기(이터, 이름) {
    var 목록 = [];
    while (이터.hasNext()) {
      var 항목 = 이터.next();
      if (!이름 || 이름같음(항목, 이름)) 목록.push(항목);
    }
    return 목록;
  }

  function 책찾기() {
    var 속성들 = PropertiesService.getScriptProperties();
    var 저장된 = 속성들.getProperty(속성);
    if (저장된) {
      var 연책 = SpreadsheetApp.openById(저장된);
      칸맞추기(연책);
      return 연책;
    }
    var 요술손 = 모으기(DriveApp.getFoldersByName('요술손'), '요술손');
    if (요술손.length !== 1) return null;
    var 보관폴더 = 모으기(요술손[0].getFoldersByName('견적서 보관함'), '견적서 보관함');
    if (보관폴더.length !== 1) return null;
    var 파일 = 모으기(보관폴더[0].getFilesByName('견적서 보관함'), '견적서 보관함').filter(function (값) {
      return 값.getMimeType() === MimeType.GOOGLE_SHEETS;
    });
    if (파일.length !== 1) return null;
    속성들.setProperty(속성, 파일[0].getId());
    var 새책 = SpreadsheetApp.openById(파일[0].getId());
    칸맞추기(새책);
    return 새책;
  }

  function 숫자칸(탭, 인덱스) {
    if (탭 === '견적서') return 인덱스 === 2 || 인덱스 === 3 || 인덱스 === 7;
    if (탭 === '이력') return 인덱스 === 2;
    return false;
  }

  function 칸값(탭, 인덱스, 값) {
    if (숫자칸(탭, 인덱스)) {
      if (값 === '' || 값 == null) return '';
      var 수 = Number(값);
      return isFinite(수) ? 수 : 값;
    }
    if (값 == null) return '';
    if (Object.prototype.toString.call(값) === '[object Date]' && !isNaN(값.getTime())) return 값.toISOString();
    return String(값);
  }

  function 행값(탭, 행) {
    return 행.map(function (값, 인덱스) { return 칸값(탭, 인덱스, 값); });
  }

  function 서식이름(탭, 인덱스) {
    return 숫자칸(탭, 인덱스) ? '0' : '@';
  }

  function 서식먼저(시트, 탭, 줄, 칸수) {
    for (var i = 0; i < 칸수; i++) 시트.getRange(줄, i + 1).setNumberFormat(서식이름(탭, i));
  }

  function 읽기행(시트, 탭) {
    var 끝 = 시트.getLastRow();
    if (끝 < 2) return [];
    return 시트.getRange(2, 1, 끝 - 1, 시트.getLastColumn()).getValues().map(function (행) {
      return 행.map(function (값, 인덱스) { return 칸값(탭, 인덱스, 값); });
    });
  }

  function 붙이기(시트, 탭, 행) {
    var 쓸값 = 행값(탭, 행);
    var 줄 = 시트.getLastRow() + 1;
    서식먼저(시트, 탭, 줄, 쓸값.length);
    시트.getRange(줄, 1, 1, 쓸값.length).setValues([쓸값]);
  }

  function 행고치기(시트, 탭, 인덱스, 행) {
    var 쓸값 = 행값(탭, 행);
    var 줄 = 인덱스 + 2;
    서식먼저(시트, 탭, 줄, 쓸값.length);
    시트.getRange(줄, 1, 1, 쓸값.length).setValues([쓸값]);
  }

  function 칸고치기(시트, 탭, 인덱스, 칸, 값) {
    var 셀 = 시트.getRange(인덱스 + 2, 칸 + 1);
    셀.setNumberFormat(서식이름(탭, 칸));
    셀.setValue(칸값(탭, 칸, 값));
  }

  function 행지우기(시트, 인덱스) {
    시트.deleteRow(인덱스 + 2);
  }

  function 의존() {
    var 책 = 책찾기();
    if (!책) return null;
    return {
      잠그기: function (일) {
        var 잠금 = LockService.getScriptLock();
        잠금.waitLock(20000);
        var 결과;
        var 작업오류 = null;
        try {
          결과 = 일();
        } catch (오류) {
          작업오류 = 오류;
        }
        var 반영실패 = false;
        try {
          SpreadsheetApp.flush();
        } catch (오류) {
          반영실패 = true;
        }
        잠금.releaseLock();
        if (반영실패) return { 됨: false, 이유: '저장' };
        if (작업오류) throw 작업오류;
        return 결과;
      },
      읽기: function (탭) {
        return 읽기행(책.getSheetByName(탭), 탭);
      },
      붙이기: function (탭, 행) {
        붙이기(책.getSheetByName(탭), 탭, 행);
      },
      행고치기: function (탭, 인덱스, 행) {
        행고치기(책.getSheetByName(탭), 탭, 인덱스, 행);
      },
      칸고치기: function (탭, 인덱스, 칸, 값) {
        칸고치기(책.getSheetByName(탭), 탭, 인덱스, 칸, 값);
      },
      행지우기: function (탭, 인덱스) {
        행지우기(책.getSheetByName(탭), 인덱스);
      },
      지금: function () {
        return Utilities.formatDate(new Date(), 'Asia/Seoul', "yyyy-MM-dd'T'HH:mm:ssXXX");
      },
      새키: function () {
        return Utilities.getUuid();
      }
    };
  }

  function 입구(요청) {
    요청 = 요청 || {};
    if (요청.종류 === '의존') return 의존();
    if (요청.종류 === '붙이기') {
      붙이기(요청.시트, 요청.탭, 요청.행);
      return { 됨: true };
    }
    if (요청.종류 === '행고치기') {
      행고치기(요청.시트, 요청.탭, 요청.인덱스, 요청.행);
      return { 됨: true };
    }
    if (요청.종류 === '칸고치기') {
      칸고치기(요청.시트, 요청.탭, 요청.인덱스, 요청.칸, 요청.값);
      return { 됨: true };
    }
    return { 됨: false, 이유: '입력' };
  }

  return { 입구: 입구 };
})();
