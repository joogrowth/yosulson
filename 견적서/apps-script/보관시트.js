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
      if (String(시트.getRange(1, 1).getValue()) !== 칸[0]) 시트.getRange(1, 1, 1, 칸.length).setValues([칸]);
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

  function 읽기행(시트) {
    var 끝 = 시트.getLastRow();
    if (끝 < 2) return [];
    return 시트.getRange(2, 1, 끝 - 1, 시트.getLastColumn()).getValues();
  }

  function 쓰기행(시트, 행들, 칸수) {
    var 끝 = 시트.getLastRow();
    if (끝 > 1) 시트.getRange(2, 1, 끝 - 1, 칸수).clearContent();
    if (!행들.length) return;
    시트.getRange(2, 1, 행들.length, 칸수).setValues(행들);
  }

  function 의존() {
    var 책 = 책찾기();
    if (!책) return null;
    return {
      잠그기: function (일) {
        var 잠금 = LockService.getScriptLock();
        잠금.waitLock(20000);
        try {
          return 일();
        } finally {
          잠금.releaseLock();
        }
      },
      읽기: function (탭) {
        return 읽기행(책.getSheetByName(탭));
      },
      쓰기: function (탭, 행들) {
        var 칸수 = 탭 === '견적서' ? 보관.견적칸.length : 보관.이력칸.length;
        쓰기행(책.getSheetByName(탭), 행들, 칸수);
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
    return { 됨: false, 이유: '입력' };
  }

  return { 입구: 입구 };
})();
