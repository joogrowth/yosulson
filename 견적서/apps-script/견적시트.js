/**
 * 견적서 월별 시트와 엑셀·PDF 내보내기.
 * 입구는 견적시트.입구 하나다.
 * 투명도장아이디가 비어 있으면 기존 도장 파일을 쓴다.
 */
var 견적시트 = (function () {
  var 투명도장아이디 = '1-aeeawQFvVpPEWDT5zXXuRVWExfpupJe';
  var 도장아이디 = '1ZpxdFVrissqB1dpxpo0g6guddjrVtELW';
  var 메타키 = '견적내부번호';
  var 해시키 = '견적내용해시';
  var 양식버전 = '25';

  function 글(값) {
    return 값 == null ? '' : String(값);
  }

  function 월이름(행사일자) {
    var 값 = 글(행사일자).trim();
    var 해 = 값.match(/^(\d{4})-(\d{1,2})/);
    if (해) return '상담중_' + 해[1] + '-' + ('0' + 해[2]).slice(-2);
    var 점 = 값.match(/^(\d{2})\.(\d{1,2})/);
    if (점) return '상담중_20' + 점[1] + '-' + ('0' + 점[2]).slice(-2);
    return '상담중_미정';
  }

  function 기본탭이름(내용) {
    var 머리 = (내용 && 내용.머리) || {};
    var 고객 = 글(머리.고객명).trim() || '고객';
    var 날짜 = 글(머리.행사일자).trim() || '날짜없음';
    return (고객 + '_' + 날짜).replace(/[\\/?*[\]:]/g, '').slice(0, 90);
  }

  function 같은시트(가, 나) {
    if (가 && 나 && 가.getSheetId && 나.getSheetId) return 가.getSheetId() === 나.getSheetId();
    return 가 === 나;
  }

  function 탭이름고르기(기본, 시트들, 자기) {
    function 씀(이름) {
      for (var i = 0; i < 시트들.length; i++) {
        if (!같은시트(시트들[i], 자기) && 시트들[i].getName() === 이름) return true;
      }
      return false;
    }
    if (!씀(기본)) return 기본;
    var 번호 = 2;
    while (씀(기본 + '_' + 번호)) 번호++;
    return 기본 + '_' + 번호;
  }

  function 메타하나(시트, 키) {
    if (!시트 || !시트.getDeveloperMetadata) return '';
    var 목록 = 시트.getDeveloperMetadata() || [];
    var 값 = '';
    for (var i = 0; i < 목록.length; i++) {
      if (목록[i].getKey() === 키) 값 = 글(목록[i].getValue());
    }
    return 값;
  }

  function 메타넣기(시트, 키, 값) {
    var 문자값 = 글(값);
    if (시트.createDeveloperMetadataFinder) {
      var 찾은 = 시트.createDeveloperMetadataFinder().withKey(키).find() || [];
      if (찾은.length) {
        if (글(찾은[0].getValue()) !== 문자값 && 찾은[0].setValue) 찾은[0].setValue(문자값);
        return;
      }
    }
    if (메타하나(시트, 키) === 문자값) return;
    if (시트.addDeveloperMetadata) 시트.addDeveloperMetadata(키, 문자값);
  }

  function 내용해시(내용) {
    var 글자 = JSON.stringify([양식버전, 내용 == null ? {} : 내용]);
    if (typeof Utilities === 'undefined' || !Utilities.computeDigest || !Utilities.DigestAlgorithm) return '';
    var 바이트 = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, 글자, Utilities.Charset && Utilities.Charset.UTF_8);
    var 결과 = '';
    for (var i = 0; i < 바이트.length; i++) {
      var n = 바이트[i];
      if (n < 0) n += 256;
      결과 += ('0' + n.toString(16)).slice(-2);
    }
    return 결과;
  }

  function 메타값(시트) {
    return 메타하나(시트, 메타키);
  }

  function 메타쓰기(시트, 내부번호) {
    if (메타값(시트) === 글(내부번호)) return;
    sheetMetaAdd(시트, 내부번호);
  }

  function sheetMetaAdd(시트, 내부번호) {
    if (시트.addDeveloperMetadata) 시트.addDeveloperMetadata(메타키, 글(내부번호));
  }

  function 책안찾기(책, 내부번호) {
    var 시트들 = 책.getSheets();
    for (var i = 0; i < 시트들.length; i++) {
      if (메타값(시트들[i]) === 글(내부번호)) return 시트들[i];
    }
    return null;
  }

  function 폴더안책(폴더, 접두) {
    var 앞 = 접두 || '상담중_';
    var 목록 = [];
    var 이터 = 폴더.getFiles();
    while (이터.hasNext()) {
      var 파일 = 이터.next();
      if (글(파일.getName()).indexOf(앞) !== 0) continue;
      목록.push(파일);
    }
    return 목록;
  }

  function 칸(시트) {
    var 값 = {};
    return {
      setValue: function (v) { 값.값 = v; return this; },
      setFormula: function (v) { 값.식 = v; return this; },
      setFontFamily: function () { return this; },
      setFontSize: function () { return this; },
      setFontWeight: function () { return this; },
      setHorizontalAlignment: function () { return this; },
      setVerticalAlignment: function () { return this; },
      setWrap: function () { return this; },
      setBackground: function (색) { 값.배경 = 색; return this; },
      setNumberFormat: function () { return this; },
      setBorder: function () { return this; },
      merge: function () { return this; }
    };
  }

  function 범위(시트, 주소) {
    if (시트.getRange) {
      try { return 시트.getRange(주소); } catch (e) { /* 가짜 시트 */ }
    }
    시트.기록 = 시트.기록 || {};
    시트.기록[주소] = 시트.기록[주소] || 칸(시트);
    return 시트.기록[주소];
  }

  function 합치기(시트, 주소) {
    var 곳 = 범위(시트, 주소);
    if (곳.merge) 곳.merge();
  }

  function 픽셀(px) {
    return Math.round(px * 0.45);
  }

  function 제목글(이름) {
    if (이름 === 'INVOICE') return 'INVOICE';
    if (이름 === '거래명세서') return '거 래 명 세 서';
    return '견 적 서';
  }

  function 문자(곳, 값) {
    if (곳.setNumberFormat) 곳.setNumberFormat('@');
    곳.setValue(값 == null ? '' : String(값));
    return 곳;
  }

  function 구성서식(원문) {
    var 글원문 = 원문 == null ? '' : String(원문);
    var 줄들 = 글원문 ? 글원문.split('\n') : [];
    var 글 = '';
    var 구간 = [];
    줄들.forEach(function (줄, i) {
      if (i > 0) {
        글 += '\n';
        var 시작 = 글.length;
        글 += '\n';
        구간.push({ 시작: 시작, 끝: 글.length, 크기: 5 });
      }
      글 += 줄;
    });
    return { 글: 글, 구간: 구간, 줄수: 줄들.length || 1 };
  }

  function 구성쓰기(곳, 서식) {
    if (곳.setNumberFormat) 곳.setNumberFormat('@');
    if (곳.setRichTextValue) {
      var 값 = 서식;
      if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.newRichTextValue) {
        var 만듦 = SpreadsheetApp.newRichTextValue().setText(서식.글);
        var 스타일 = SpreadsheetApp.newTextStyle().setFontSize(5).build();
        서식.구간.forEach(function (구간) {
          만듦.setTextStyle(구간.시작, 구간.끝, 스타일);
        });
        값 = 만듦.build();
      }
      곳.setRichTextValue(값);
      return 곳;
    }
    return 문자(곳, 서식.글);
  }

  function 글꼴(곳, 크기, 굵게) {
    if (곳.setFontFamily) 곳.setFontFamily('Noto Sans KR');
    if (곳.setFontSize) 곳.setFontSize(크기);
    if (곳.setFontWeight) 곳.setFontWeight(굵게 ? 'bold' : 'normal');
    return 곳;
  }

  function 테두리(곳, 위, 왼, 아래, 오른, 스타일) {
    if (!곳.setBorder) return;
    function 변(값) { return 값 == null ? null : !!값; }
    var 안 = 스타일 ? null : false;
    곳.setBorder(변(위), 변(왼), 변(아래), 변(오른), 안, 안, '#404040', 스타일 || null);
  }

  function 칸늘리기(시트) {
    if (시트.getMaxRows && 시트.insertRowsAfter) {
      var 행 = 시트.getMaxRows();
      if (행 < 200) 시트.insertRowsAfter(행, 200 - 행);
    }
    if (시트.getMaxColumns && 시트.insertColumnsAfter) {
      var 열 = 시트.getMaxColumns();
      if (열 < 7) 시트.insertColumnsAfter(열, 7 - 열);
    }
  }

  // 메뉴는 분류끼리 모아서 적는다. 견적서 화면(index.html 분류순메뉴)과 같은 순서다.
  var 분류순서 = ['빵', '밥', '국', '죽', '요리', '핑거푸드', '안주', '샐러드', '사이드', '디저트', '과일', '음료', '서비스'];
  function 분류순메뉴(제품구성) {
    // 작업지시서(지시서.js 분류자리)와 같은 규칙. 목록에 없는 분류는 맨 뒤에 넣은 차례로 둔다.
    function 자리(분류) {
      var 값 = String(분류 || '').trim();
      if (값 === '핑거') 값 = '핑거푸드';
      if (값 === '스프레드') 값 = '사이드';
      if (값 === '이유식') 값 = '서비스';
      var 번째 = 분류순서.indexOf(값);
      return 번째 < 0 ? 분류순서.length : 번째;
    }
    return (제품구성 || []).map(function (메뉴, 차례) {
      return { 메뉴: 메뉴, 차례: 차례, 자리: 자리(메뉴 && 메뉴.분류) };
    }).sort(function (가, 나) { return 가.자리 - 나.자리 || 가.차례 - 나.차례; })
      .map(function (줄) { return 줄.메뉴; });
  }

  function 양식채우기(시트, 내용, 돈) {
    칸늘리기(시트);
    var 머리 = (내용 && 내용.머리) || {};
    var 문서 = 내용 && (내용.문서이름 === '거래명세서' || 내용.문서이름 === 'INVOICE') ? 내용.문서이름 : '견적서';
    [75, 256, 626, 235, 207, 416, 75].forEach(function (px, i) {
      if (시트.setColumnWidth) 시트.setColumnWidth(i + 1, 픽셀(px));
    });
    if (시트.setHiddenGridlines) 시트.setHiddenGridlines(true);
    var 줄높이 = { 1: 59, 2: 275, 3: 66, 4: 70, 5: 104, 6: 79, 7: 100, 8: 74, 9: 64, 10: 38, 11: 39, 12: 88, 13: 46 };
    Object.keys(줄높이).forEach(function (행) {
      if (시트.setRowHeight) 시트.setRowHeight(Number(행), 픽셀(줄높이[행]));
    });
    글꼴(범위(시트, 'B1').setValue('N0.').setHorizontalAlignment('center'), 10, false);
    합치기(시트, 'B2:F2');
    var 제목 = 글꼴(범위(시트, 'B2').setValue(제목글(문서)).setHorizontalAlignment('center').setVerticalAlignment('middle'), 31, false);
    if (제목.setFontLine) 제목.setFontLine('underline');
    function 쌍(라벨칸, 라벨, 값칸, 값, 라벨크기, 값크기, 라벨정렬, 값정렬) {
      글꼴(문자(범위(시트, 라벨칸), 라벨).setHorizontalAlignment(라벨정렬).setVerticalAlignment('middle'), 라벨크기, true);
      글꼴(문자(범위(시트, 값칸), 값 || '').setWrap(true).setHorizontalAlignment(값정렬).setVerticalAlignment('middle'), 값크기, false);
    }
    쌍('B4', '고객명', 'C4', 머리.고객명, 10, 10, 'center', 'center');
    범위(시트, 'B4').setBackground('#ededed');
    쌍('B5', '행사일자', 'C5', 머리.행사일자, 10, 10, 'center', 'left');
    쌍('B6', '행사장소', 'C6', 머리.행사장소, 10, 10, 'center', 'left');
    쌍('B7', '도착시간', 'C7', 머리.도착시간, 10, 10, 'center', 'left');
    var 시간 = (머리.행사시간시작 || '') + (머리.행사시간끝 ? ' ~ ' + 머리.행사시간끝 : '');
    쌍('B8', '행사시간', 'C8', 시간, 10, 10, 'center', 'left');
    쌍('B9', '연락처', 'C9', 머리.연락처, 10, 10, 'center', 'left');
    합치기(시트, 'B11:C11');
    글꼴(문자(범위(시트, 'B11'), 머리.메모 || '').setHorizontalAlignment('left').setVerticalAlignment('middle'), 10, false);
    쌍('E4', '대표자', 'F4', '윤지민', 10, 10, 'center', 'center');
    범위(시트, 'E4').setBackground('#ededed');
    쌍('E5', '상호', 'F5', 'YOSULSON', 10, 10, 'center', 'center');
    쌍('E7', '사업장 소재지', 'F7', '경기도 고양시 덕양구 중앙로\n472번길 65 1층 (행신동)', 10, 9.5, 'center', 'center');
    쌍('E9', '사업자등록번호', 'F9', '847-14-02025', 10, 11, 'center', 'center');
    쌍('E10', '연락처', 'F10', '010 3922 6247', 10, 11, 'center', 'center');
    쌍('E11', '이메일', 'F11', 'yosulson-food@naver.com', 10, 10, 'center', 'center');
    ['F9', 'F10', 'F11'].forEach(function (칸) {
      var 곳 = 범위(시트, 칸);
      if (곳.setWrap) 곳.setWrap(false);
      if (곳.setWrapStrategy && typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.WrapStrategy) 곳.setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
    });
    합치기(시트, 'B12:F12');
    글꼴(범위(시트, 'B12').setValue('상기 주문에 관한 거래내역 아래와 같습니다.').setHorizontalAlignment('left').setVerticalAlignment('bottom'), 10, true);
    ['내용', '제품구성', '수량', '단가', '금액'].forEach(function (이름, i) {
      var 칸 = 글꼴(범위(시트, 'BCDEF'.charAt(i) + '13').setValue(이름).setBackground('#fef7ed').setHorizontalAlignment('center').setVerticalAlignment('middle'), 10, true);
      테두리(칸, true, true, true, true);
    });
    var 행 = 14;
    var 첫 = 행;
    function 품목줄(구성, 수량, 단가, 내용글, 금액식) {
      function 줄수(값) {
        var 글 = 값 == null ? '' : String(값);
        if (!글) return 1;
        return 글.split('\n').length;
      }
      var 서식 = 구성서식(구성);
      var 줄 = Math.max(서식.줄수, 줄수(내용글));
      if (시트.setRowHeight) 시트.setRowHeight(행, Math.max(픽셀(87), 줄 * (24 + 7) + 36));
      글꼴(문자(범위(시트, 'B' + 행), 내용글 || '').setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true), 10, false);
      구성쓰기(글꼴(범위(시트, 'C' + 행).setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true), 10, false), 서식);
      var 수량칸 = 글꼴(범위(시트, 'D' + 행).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
      var 단가칸 = 글꼴(범위(시트, 'E' + 행).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
      var 금액칸 = 글꼴(범위(시트, 'F' + 행).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
      if (수량 === '' || 수량 == null) 수량칸.setValue('');
      else 수량칸.setValue(Number(수량));
      if (단가 === '' || 단가 == null) 단가칸.setValue('');
      else 단가칸.setValue(Number(단가));
      if (수량칸.setNumberFormat) 수량칸.setNumberFormat('#,##0');
      if (단가칸.setNumberFormat) 단가칸.setNumberFormat('#,##0');
      if (금액칸.setNumberFormat) 금액칸.setNumberFormat('#,##0');
      if (금액식) 금액칸.setFormula(금액식);
      'BCDEF'.split('').forEach(function (열) { 테두리(범위(시트, 열 + 행), true, true, true, true); });
      행++;
    }
    (내용.품목 || []).forEach(function (품목) {
      var 구성 = 분류순메뉴(품목.제품구성).map(function (메뉴) {
        return 메뉴 && 메뉴.이름 ? 메뉴.이름 : '';
      }).filter(Boolean).join('\n');
      품목줄(구성, 품목.수량, 품목.단가, 품목.내용, '=IF(OR(D' + 행 + '="",E' + 행 + '=""),"",ROUND(D' + 행 + '*E' + 행 + ',0))');
    });
    (내용.자유줄 || []).forEach(function (줄) {
      if (!줄 || 줄.종류 !== '할인') return;
      if (시트.setRowHeight) 시트.setRowHeight(행, 픽셀(87));
      글꼴(문자(범위(시트, 'B' + 행), '').setHorizontalAlignment('center').setVerticalAlignment('middle'), 10, false);
      글꼴(문자(범위(시트, 'C' + 행), 줄.이름 || '할인').setHorizontalAlignment('center').setVerticalAlignment('middle'), 10, false);
      글꼴(범위(시트, 'D' + 행).setVerticalAlignment('middle'), 10, false);
      글꼴(범위(시트, 'E' + 행).setVerticalAlignment('middle'), 10, false);
      var 금액칸 = 글꼴(범위(시트, 'F' + 행).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
      if (줄.금액 === '' || 줄.금액 == null) 문자(금액칸, '');
      else 금액칸.setValue(Number(줄.금액));
      if (금액칸.setNumberFormat) 금액칸.setNumberFormat('#,##0');
      'BCDEF'.split('').forEach(function (열) { 테두리(범위(시트, 열 + 행), true, true, true, true); });
      행++;
    });
    (내용.자유줄 || []).forEach(function (줄) {
      if (!줄 || 줄.종류 !== '직접') return;
      품목줄(줄.이름 || '직접 입력', 줄.수량, 줄.단가, '', '=IF(OR(D' + 행 + '="",E' + 행 + '=""),"",ROUND(D' + 행 + '*E' + 행 + ',0))');
    });
    if (행 === 첫) 품목줄('', '', '', '', '=IF(OR(D' + 행 + '="",E' + 행 + '=""),"",ROUND(D' + 행 + '*E' + 행 + ',0))');
    var 끝 = 행 - 1;
    var 세액행 = 행;
    var 공급행 = 행 + 1;
    var 최종행 = 행 + 2;
    var 방식 = 글(내용.부가세 || '10');
    [75, 74, 75].forEach(function (px, i) {
      if (시트.setRowHeight) 시트.setRowHeight(세액행 + i, 픽셀(px));
    });
    합치기(시트, 'B' + 세액행 + ':C' + 최종행);
    합치기(시트, 'D' + 세액행 + ':E' + 세액행);
    합치기(시트, 'D' + 공급행 + ':E' + 공급행);
    합치기(시트, 'D' + 최종행 + ':E' + 최종행);
    글꼴(범위(시트, 'D' + 세액행).setValue('세액').setHorizontalAlignment('center').setVerticalAlignment('middle'), 10, true);
    글꼴(범위(시트, 'D' + 공급행).setValue('공급가액').setHorizontalAlignment('center').setVerticalAlignment('middle'), 10, true);
    글꼴(범위(시트, 'D' + 최종행).setValue('최종금액').setHorizontalAlignment('center').setVerticalAlignment('middle').setBackground('#ffff00'), 15, true);
    범위(시트, 'E' + 최종행).setBackground('#ffff00');
    var 공급식 = '=SUM(F' + 첫 + ':F' + 끝 + ')';
    var 공급칸 = 글꼴(범위(시트, 'F' + 공급행).setFormula(공급식).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
    var 세액칸 = 글꼴(범위(시트, 'F' + 세액행).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
    var 최종칸 = 글꼴(범위(시트, 'F' + 최종행).setHorizontalAlignment('right').setVerticalAlignment('middle'), 10, false);
    if (방식 === '없음' || 방식 === '현금가') 세액칸.setValue('');
    else if (방식 === '0') 세액칸.setValue(0);
    else 세액칸.setFormula('=ROUND(F' + 공급행 + '*0.1,0)');
    if (방식 === '현금가' || 방식 === '없음') 최종칸.setFormula('=F' + 공급행);
    else 최종칸.setFormula('=F' + 공급행 + '+N(F' + 세액행 + ')');
    [공급칸, 세액칸, 최종칸].forEach(function (칸) {
      if (칸.setNumberFormat) 칸.setNumberFormat('#,##0');
    });
    'BCDEF'.split('').forEach(function (열) { 테두리(범위(시트, 열 + 끝), true, true, true, true); });
    테두리(범위(시트, 'B' + 세액행 + ':C' + 최종행), true, true, true, null);
    [세액행, 공급행, 최종행].forEach(function (번호) {
      테두리(범위(시트, 'D' + 번호 + ':E' + 번호), true, true, true, true);
      테두리(범위(시트, 'F' + 번호), true, true, true, true);
      var 실선 = (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.BorderStyle) ? SpreadsheetApp.BorderStyle.SOLID : 'SOLID';
      테두리(범위(시트, 'D' + 번호 + ':E' + 번호), null, true, null, null, 실선);
    });
    if (시트.setRowHeight) 시트.setRowHeight(최종행 + 1, 픽셀(48));
    ['저희 yosulson 에서는 정성을 다해 엄선된 재료와 청결을 가장 1순위로', '창의적이고 신선한 푸드스타일링을 해드립니다.', '항상 저희 yosulson을 믿어주시고 이용해주셔서 감사합니다.'].forEach(function (문장, i) {
      var 번호 = 최종행 + 2 + i;
      if (시트.setRowHeight) 시트.setRowHeight(번호, 픽셀(29));
      합치기(시트, 'B' + 번호 + ':F' + 번호);
      글꼴(범위(시트, 'B' + 번호).setValue(문장).setHorizontalAlignment('center'), 10, false);
    });
    var 끝행 = 최종행 + 5;
    if (시트.setRowHeight) 시트.setRowHeight(끝행, 픽셀(49));
    if (시트.getMaxColumns && 시트.deleteColumns) {
      var 열수 = 시트.getMaxColumns();
      if (열수 > 7) 시트.deleteColumns(8, 열수 - 7);
    }
    if (시트.getMaxRows && 시트.deleteRows) {
      var 행수 = 시트.getMaxRows();
      if (행수 > 끝행) 시트.deleteRows(끝행 + 1, 행수 - 끝행);
    }
    시트.합계 = { 세액행: 세액행, 공급행: 공급행, 최종행: 최종행, 방식: 방식, 계산: 돈 };
    return 시트;
  }

  function 도장고르기(의존) {
    var 투명 = 의존 && Object.prototype.hasOwnProperty.call(의존, '투명도장아이디') ? 의존.투명도장아이디 : 투명도장아이디;
    var 기본 = (의존 && 의존.기본도장아이디) || 도장아이디;
    return 글(투명) || 기본;
  }

  function 도장붙이기(시트, 블롭) {
    if (!블롭 || !시트.insertImage) return;
    var 그림 = 시트.insertImage(블롭, 6, 3, 110, 15);
    if (그림 && 그림.setWidth) 그림.setWidth(55);
    if (그림 && 그림.setHeight) 그림.setHeight(55);
  }

  function 빈탭지우기(책) {
    var 시트들 = 책.getSheets();
    if (시트들.length < 2) return;
    시트들.forEach(function (시트) {
      var 이름 = 시트.getName();
      if ((이름 === '시트1' || 이름 === 'Sheet1') && !메타값(시트) && 책.getSheets().length > 1) 책.deleteSheet(시트);
    });
  }

  function 시트비우기(시트) {
    if (시트.getImages) {
      var 그림들 = 시트.getImages() || [];
      for (var i = 0; i < 그림들.length; i++) if (그림들[i].remove) 그림들[i].remove();
    }
    var 전체 = 시트.getDataRange ? 시트.getDataRange() : null;
    if (전체 && 전체.breakApart) 전체.breakApart();
    if (전체 && 전체.clearFormat) 전체.clearFormat();
    if (시트.clear) 시트.clear();
  }

  function 반영(의존) {
    if (의존 && 의존.반영) 의존.반영();
    if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();
  }

  function 시트확보(책, 내용, 내부번호) {
    var 있던 = 책안찾기(책, 내부번호);
    var 이름 = 탭이름고르기(기본탭이름(내용), 책.getSheets(), 있던);
    if (!있던) {
      있던 = 책.insertSheet(이름);
      메타쓰기(있던, 내부번호);
    } else if (있던.getName() !== 이름) {
      있던.setName(이름);
    }
    시트비우기(있던);
    return 있던;
  }

  function 옛탭지우기(책) {
    var 시트 = 책.시트;
    var 남음 = 책.책.getSheets().filter(function (값) { return !같은시트(값, 시트); });
    if (!남음.length) {
      책.휴지 = true;
      return;
    }
    책.책.deleteSheet(시트);
  }

  function 폴더찾기() {
    if (typeof DriveApp === 'undefined') return null;
    var 요술손 = [];
    var 이터 = DriveApp.getFoldersByName('요술손');
    while (이터.hasNext()) 요술손.push(이터.next());
    if (요술손.length !== 1) return null;
    var 보관 = [];
    var 하위 = 요술손[0].getFoldersByName('견적서 보관함');
    while (하위.hasNext()) 보관.push(하위.next());
    return 보관.length === 1 ? 보관[0] : null;
  }

  function 실의존(의존) {
    의존 = 의존 || {};
    if (!의존.폴더) 의존.폴더 = 폴더찾기;
    if (!의존.책열기 && typeof SpreadsheetApp !== 'undefined') {
      의존.책열기 = function (id) { return SpreadsheetApp.openById(id); };
    }
    if (!의존.책만들기 && typeof SpreadsheetApp !== 'undefined') {
      의존.책만들기 = function (이름) {
        var 책 = SpreadsheetApp.create(이름);
        var 폴더 = 의존.폴더();
        if (폴더) DriveApp.getFileById(책.getId()).moveTo(폴더);
        return 책;
      };
    }
    if (!의존.임시만들기 && typeof SpreadsheetApp !== 'undefined') {
      의존.임시만들기 = function (이름) { return SpreadsheetApp.create(이름); };
    }
    if (!의존.휴지통 && typeof DriveApp !== 'undefined') {
      의존.휴지통 = function (id) { DriveApp.getFileById(id).setTrashed(true); };
    }
    if (!의존.도장블롭 && typeof DriveApp !== 'undefined') {
      의존.도장블롭 = function (id) { return DriveApp.getFileById(id).getBlob(); };
    }
    if (!의존.내보내기 && typeof UrlFetchApp !== 'undefined') {
      의존.내보내기 = function (id, gid, 확장) {
        var 주소 = 'https://docs.google.com/spreadsheets/d/' + id + '/export?format=' + 확장;
        if (확장 === 'pdf') 주소 += '&size=A4&portrait=true&scale=4&gridlines=false&top_margin=0.4&bottom_margin=0.4&left_margin=0.4&right_margin=0.4&horizontal_alignment=CENTER&gid=' + gid;
        var 응답 = UrlFetchApp.fetch(주소, {
          headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
          muteHttpExceptions: true
        });
        if (응답.getResponseCode() !== 200) return null;
        return {
          base64: Utilities.base64Encode(응답.getContent()),
          mime: 확장 === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        };
      };
    }
    if (!의존.잠그기 && typeof LockService !== 'undefined') {
      의존.잠그기 = function (일) {
        var 잠금 = LockService.getScriptLock();
        잠금.waitLock(30000);
        try { return 일(); } finally { 잠금.releaseLock(); }
      };
    }
    return 의존;
  }

  function 파일처리(요청, 의존) {
    의존 = 실의존(의존);
    var 확장 = 요청.확장 === 'pdf' ? 'pdf' : (요청.확장 === 'xlsx' ? 'xlsx' : (요청.확장 === 'sheet' ? 'sheet' : ''));
    if (!확장) return { 됨: false, 이유: '입력' };
    var 내용 = 요청.내용 || {};
    var 돈 = (의존.계산 || (typeof 계산 !== 'undefined' ? 계산.입구 : function () { return { 됨: false }; }))({
      품목: 내용.품목 || [],
      자유줄: 내용.자유줄 || [],
      부가세: 내용.부가세,
      맞출금액: 내용.맞출금액
    });
    if (!돈.됨) return 돈;
    var 월 = 월이름(내용.머리 && 내용.머리.행사일자);
    var 잠그기 = 의존.잠그기 || function (일) { return 일(); };
    return 잠그기(function () {
      var 폴더 = 의존.폴더();
      if (!폴더) return { 됨: false, 이유: '폴더' };
      var 목표 = null;
      var 옛 = null;
      폴더안책(폴더).forEach(function (파일) {
        var 책 = 의존.책열기(파일.getId());
        var 시트 = 책안찾기(책, 요청.내부번호);
        if (!시트) return;
        if (파일.getName() === 월) 목표 = { 파일: 파일, 책: 책, 시트: 시트 };
        else 옛 = { 파일: 파일, 책: 책, 시트: 시트 };
      });
      var 확정있는 = null;
      폴더안책(폴더, '견적서_').forEach(function (파일) {
        var 책 = 의존.책열기(파일.getId());
        var 시트 = 책안찾기(책, 요청.내부번호);
        if (시트) 확정있는 = { 파일: 파일, 책: 책, 시트: 시트 };
      });
      if (확정있는) {
        목표 = 확정있는;
        옛 = null;
      }
      if (!목표) {
        var 찾은 = 폴더안책(폴더).filter(function (파일) { return 파일.getName() === 월; })[0];
        var 책 = 찾은 ? 의존.책열기(찾은.getId()) : 의존.책만들기(월);
        목표 = { 파일: 찾은 || { getId: function () { return 책.getId(); }, getName: function () { return 월; } }, 책: 책 };
      }
      var 시트 = null;
      var 해시 = 내용해시(내용);
      var 그대로 = false;
      if (확장 === 'sheet' && 목표.시트 && !옛) {
        var 그대로이름 = 탭이름고르기(기본탭이름(내용), 목표.책.getSheets(), 목표.시트);
        var 그림수 = 목표.시트.getImages ? (목표.시트.getImages() || []).length : 0;
        if (목표.시트.getName() === 그대로이름 && 메타하나(목표.시트, 해시키) === 해시 && 해시 && 그림수 >= 1) {
          시트 = 목표.시트;
          그대로 = true;
        }
      }
      if (!그대로) {
        시트 = 시트확보(목표.책, 내용, 요청.내부번호);
        빈탭지우기(목표.책);
        양식채우기(시트, 내용, 돈);
        var 도장파일 = 도장고르기(의존);
        if (의존.도장블롭) 도장붙이기(시트, 의존.도장블롭(도장파일));
        반영(의존);
        메타넣기(시트, 해시키, 해시);
        if (옛) 옛탭지우기(옛);
        if (옛 && 옛.휴지 && 의존.휴지통) 의존.휴지통(옛.파일.getId());
      }
      if (확장 === 'sheet') {
        var 책번호 = 목표.책.getId();
        var 탭번호 = 시트.getSheetId ? 시트.getSheetId() : 0;
        return { 됨: true, 주소: 'https://docs.google.com/spreadsheets/d/' + 책번호 + '/edit#gid=' + 탭번호, 월: 월, 탭: 시트.getName() };
      }
      if (확장 === 'pdf') {
        var 책번호 = 목표.책.getId();
        var 탭번호 = 시트.getSheetId ? 시트.getSheetId() : 0;
        var pdf내보냄 = 의존.내보내기(책번호, 탭번호, 'pdf');
        if (!pdf내보냄 || !pdf내보냄.base64) return { 됨: false, 이유: '내보내기' };
        return { 됨: true, base64: pdf내보냄.base64, mime: pdf내보냄.mime, 월: 월, 탭: 시트.getName() };
      }
      var 임시 = null;
      var 도장파일 = 도장고르기(의존);
      try {
        임시 = 의존.임시만들기('견적임시');
        var 임시시트 = 임시.getSheets()[0];
        임시시트.setName('견적서');
        양식채우기(임시시트, 내용, 돈);
        if (의존.도장블롭) 도장붙이기(임시시트, 의존.도장블롭(도장파일));
        반영(의존);
        var 내보냄 = 의존.내보내기(임시.getId(), 임시시트.getSheetId ? 임시시트.getSheetId() : 0, 확장);
        if (!내보냄 || !내보냄.base64) return { 됨: false, 이유: '내보내기' };
        return { 됨: true, base64: 내보냄.base64, mime: 내보냄.mime, 월: 월, 탭: 시트.getName() };
      } finally {
        if (임시 && 의존.휴지통) 의존.휴지통(임시.getId());
      }
    });
  }

  function 시험탭(의존, 번호) {
    var 찾음 = null;
    if (!의존.폴더) return null;
    폴더안책(의존.폴더()).forEach(function (파일) {
      var 시트 = 책안찾기(의존.책열기(파일.getId()), 번호);
      if (시트) 찾음 = 시트;
    });
    return 찾음;
  }

  function 글칸(시트, 주소, 원문) {
    var 곳 = 범위(시트, 주소);
    var 식 = 곳.getFormula ? 곳.getFormula() : '';
    var 값 = 곳.getValue ? 곳.getValue() : '';
    return { 식: 식 || '', 값: 값, 그대로: !식 && 값 === 원문 };
  }

  function 확인(의존) {
    var 원문 = '=1+1';
    var 내용 = {
      문서이름: '견적서',
      머리: { 고객명: 원문, 메모: 원문, 행사일자: '2026-01-02', 행사장소: '시험장소', 행사시간시작: '11:00', 연락처: '000' },
      품목: [{ 내용: '시험', 제품구성: [{ 이름: 원문 }], 수량: 1, 단가: 1000 }],
      자유줄: [],
      부가세: '10'
    };
    var 엑셀 = 파일처리({ 내부번호: '확인-시험', 내용: 내용, 확장: 'xlsx' }, 의존);
    var 탭 = 시험탭(의존, '확인-시험');
    var 글결과 = 탭 ? { 고객명: 글칸(탭, 'C4', 원문), 메모: 글칸(탭, 'B11', 원문), 메뉴: 글칸(탭, 'C14', 원문) } : null;
    var 글그대로 = !!(글결과 && 글결과.고객명.그대로 && 글결과.메모.그대로 && 글결과.메뉴.그대로);
    var pdf = 파일처리({ 내부번호: '확인-시험', 내용: 내용, 확장: 'pdf' }, 의존);
    탭 = 시험탭(의존, '확인-시험');
    var 도장수 = 탭 && 탭.getImages ? (탭.getImages() || []).length : 0;
    var 지움 = 0;
    if (의존.폴더) {
      폴더안책(의존.폴더()).forEach(function (파일) {
        var 책 = 의존.책열기(파일.getId());
        var 시트 = 책안찾기(책, '확인-시험');
        if (!시트) return;
        var 하나 = { 책: 책, 시트: 시트, 파일: 파일 };
        옛탭지우기(하나);
        if (하나.휴지 && 의존.휴지통) 의존.휴지통(파일.getId());
        else if (의존.휴지통 && 책.getSheets().length === 0) 의존.휴지통(파일.getId());
        지움++;
      });
    }
    return { 됨: !!(엑셀 && 엑셀.됨 && pdf && pdf.됨 && 글그대로 && 도장수 === 1), 지움: 지움, 글: 글결과, 글그대로: 글그대로, 도장수: 도장수 };
  }

  function 확정이름(행사일자) {
    var 월 = 월이름(행사일자);
    if (월 === '상담중_미정') return '';
    return '견적서_' + 월.slice('상담중_'.length);
  }

  function 번호탭들(폴더, 내부번호, 의존) {
    var 목록 = [];
    ['상담중_', '견적서_'].forEach(function (접두) {
      폴더안책(폴더, 접두).forEach(function (파일) {
        var 책 = 의존.책열기(파일.getId());
        책.getSheets().forEach(function (시트) {
          if (메타값(시트) === 글(내부번호)) 목록.push({ 파일: 파일, 책: 책, 시트: 시트 });
        });
      });
    });
    return 목록;
  }

  function 탭채우기(시트, 내용, 돈, 의존, 내부번호) {
    시트비우기(시트);
    메타쓰기(시트, 내부번호);
    양식채우기(시트, 내용, 돈);
    var 도장파일 = 도장고르기(의존);
    if (의존.도장블롭) 도장붙이기(시트, 의존.도장블롭(도장파일));
    반영(의존);
    메타넣기(시트, 해시키, 내용해시(내용));
    return 시트;
  }

  function 탭정리(목록, 남길, 의존) {
    목록.forEach(function (하나) {
      if (같은시트(하나.시트, 남길)) return;
      옛탭지우기(하나);
      if (하나.휴지 && 의존.휴지통) 의존.휴지통(하나.파일.getId());
    });
  }

  function 확정처리(요청, 의존) {
    의존 = 실의존(의존);
    var 내용 = 요청.내용 || {};
    var 목표이름 = 확정이름(내용.머리 && 내용.머리.행사일자);
    if (!목표이름) return { 됨: false, 이유: '행사일' };
    var 돈 = (의존.계산 || (typeof 계산 !== 'undefined' ? 계산.입구 : function () { return { 됨: false }; }))({
      품목: 내용.품목 || [],
      자유줄: 내용.자유줄 || [],
      부가세: 내용.부가세,
      맞출금액: 내용.맞출금액
    });
    if (!돈.됨) return 돈;
    var 잠그기 = 의존.잠그기 || function (일) { return 일(); };
    return 잠그기(function () {
      var 폴더 = 의존.폴더();
      if (!폴더) return { 됨: false, 이유: '폴더' };
      var 있는 = 번호탭들(폴더, 요청.내부번호, 의존);
      if (요청.상태 !== '최종확정' && !있는.some(function (하나) { return 글(하나.파일.getName()).indexOf('견적서_') === 0; })) {
        return { 됨: true, 이유: '건너뜀' };
      }
      var 찾은 = 폴더안책(폴더, '견적서_').filter(function (파일) { return 파일.getName() === 목표이름; })[0];
      var 책 = 찾은 ? 의존.책열기(찾은.getId()) : 의존.책만들기(목표이름);
      var 파일 = 찾은 || { getId: function () { return 책.getId(); }, getName: function () { return 목표이름; } };
      var 목적지 = 있는.filter(function (하나) { return 하나.파일.getId() === 파일.getId(); });
      목적지.sort(function (가, 나) { return 가.시트.getSheetId() - 나.시트.getSheetId(); });
      var 밖 = 있는.filter(function (하나) { return 하나.파일.getId() !== 파일.getId(); });
      var 시트 = null;
      var 다시 = true;
      if (목적지.length >= 2 || (목적지.length === 1 && 밖.length)) {
        시트 = 목적지[목적지.length - 1];
        if (메타하나(시트.시트, 해시키) === 내용해시(내용) && 시트.시트.getImages && (시트.시트.getImages() || []).length >= 1) 다시 = false;
        else 탭채우기(시트.시트, 내용, 돈, 의존, 요청.내부번호);
        시트 = 시트.시트;
      } else if (목적지.length === 1 && 메타하나(목적지[0].시트, 해시키) !== 내용해시(내용)) {
        var 이름 = 탭이름고르기(기본탭이름(내용), 책.getSheets(), null);
        시트 = 책.insertSheet(이름);
        탭채우기(시트, 내용, 돈, 의존, 요청.내부번호);
      } else if (목적지.length === 1) {
        시트 = 목적지[0].시트;
        다시 = false;
      } else {
        var 새이름 = 탭이름고르기(기본탭이름(내용), 책.getSheets(), null);
        시트 = 책.insertSheet(새이름);
        탭채우기(시트, 내용, 돈, 의존, 요청.내부번호);
      }
      if (다시) 빈탭지우기(책);
      탭정리(번호탭들(폴더, 요청.내부번호, 의존), 시트, 의존);
      return { 됨: true, 월: 목표이름, 탭: 시트.getName() };
    });
  }

  function 되돌림처리(요청, 의존) {
    의존 = 실의존(의존);
    var 내용 = 요청.내용 || {};
    var 목표이름 = 월이름(내용.머리 && 내용.머리.행사일자);
    var 돈 = (의존.계산 || (typeof 계산 !== 'undefined' ? 계산.입구 : function () { return { 됨: false }; }))({
      품목: 내용.품목 || [],
      자유줄: 내용.자유줄 || [],
      부가세: 내용.부가세,
      맞출금액: 내용.맞출금액
    });
    if (!돈.됨) return 돈;
    var 잠그기 = 의존.잠그기 || function (일) { return 일(); };
    return 잠그기(function () {
      var 폴더 = 의존.폴더();
      if (!폴더) return { 됨: false, 이유: '폴더' };
      var 있는 = 번호탭들(폴더, 요청.내부번호, 의존);
      if (!있는.some(function (하나) { return 글(하나.파일.getName()).indexOf('견적서_') === 0; })) {
        return { 됨: true, 이유: '건너뜀' };
      }
      var 찾은 = 폴더안책(폴더).filter(function (파일) { return 파일.getName() === 목표이름; })[0];
      var 책 = 찾은 ? 의존.책열기(찾은.getId()) : 의존.책만들기(목표이름);
      var 파일 = 찾은 || { getId: function () { return 책.getId(); }, getName: function () { return 목표이름; } };
      var 목적지 = 있는.filter(function (하나) { return 하나.파일.getId() === 파일.getId(); });
      목적지.sort(function (가, 나) { return 가.시트.getSheetId() - 나.시트.getSheetId(); });
      var 밖 = 있는.filter(function (하나) { return 하나.파일.getId() !== 파일.getId(); });
      var 시트 = null;
      if (목적지.length >= 1) {
        시트 = 목적지[목적지.length - 1].시트;
        탭채우기(시트, 내용, 돈, 의존, 요청.내부번호);
      } else {
        var 새이름 = 탭이름고르기(기본탭이름(내용), 책.getSheets(), null);
        시트 = 책.insertSheet(새이름);
        탭채우기(시트, 내용, 돈, 의존, 요청.내부번호);
      }
      if (밖.length || 목적지.length) 빈탭지우기(책);
      탭정리(번호탭들(폴더, 요청.내부번호, 의존), 시트, 의존);
      return { 됨: true, 월: 목표이름, 탭: 시트.getName() };
    });
  }

  function 견적탭지우기(요청, 의존) {
    의존 = 실의존(의존);
    var 폴더 = 의존.폴더 && 의존.폴더();
    if (!폴더) return { 됨: true, 지운수: 0 };
    var 있는 = 번호탭들(폴더, 요청.내부번호, 의존);
    있는.forEach(function (하나) {
      옛탭지우기(하나);
      if (하나.휴지 && 의존.휴지통) 의존.휴지통(하나.파일.getId());
    });
    return { 됨: true, 지운수: 있는.length };
  }

  function 입구(요청, 의존) {
    요청 = 요청 || {};
    의존 = 의존 || {};
    if (요청.종류 === '월이름') return { 됨: true, 이름: 월이름(요청.행사일자) };
    if (요청.종류 === '파일') return 파일처리(요청, 의존);
    if (요청.종류 === '확정') return 확정처리(요청, 의존);
    if (요청.종류 === '되돌림') return 되돌림처리(요청, 의존);
    if (요청.종류 === '확인') return 확인(의존);
    if (요청.종류 === '지우기') return 견적탭지우기(요청, 의존);
    return { 됨: false, 이유: '입력' };
  }

  return { 입구: 입구, 투명도장아이디: 투명도장아이디 };
})();

function 견적파일확인() {
  if (typeof 견적시트 === 'undefined') return { 됨: false };
  return 견적시트.입구({ 종류: '확인' });
}
