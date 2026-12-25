/**
 * 작업지시서 탭 만들기 블록
 *
 * 입구는 지시서.입구 하나다.
 * 기본양식만 복사하고, 만들 때는 인원 스케줄은 쓰지 않는다.
 * 만든 뒤에는 저절로 고치지 않는다. 다른 곳을 보여 주고 고른 것만 덮어쓴다(손으로 적은 값은 체크를 끈 채 보여 준다).
 * 재료가 비어 있거나 로우에 없는 메뉴가 있어도 확인 없이 탭을 만든다.
 * 지울 때는 연결된 탭만 지우고, 확인 창을 위해 스케줄과 출발시간이 있는지만 읽는다.
 * 다른 주문 탭은 고치지 않는다.
 */
var 지시서 = (function () {
  var 파일번호 = '1Ttv3dcO4qNnFIQ952MTY4aYlL0PoydX8B43eMBkiMyM';
  var 기본이름 = '기본양식';
  var 시트주소 = 'https://docs.google.com/spreadsheets/d/' + 파일번호 + '/edit';
  var 요일 = ['일', '월', '화', '수', '목', '금', '토'];
  var 분류순서 = ['빵', '밥', '국', '죽', '요리', '핑거', '안주', '샐러드', '사이드', '디저트', '과일', '음료', '서비스'];
  var 메뉴표 = [
    ['빵', '햄치즈 CW', '햄치즈 크로와상 샌드위치'],
    ['빵', '에그마요 CW', '에그마요 크로와상 샌드위치'],
    ['빵', '새우스크램블 CW', '새우스크램블 크로와상 샌드위치'],
    ['빵', '게살마요 CW', '게살마요 크로와상 샌드위치'],
    ['빵', '치킨 CW', '치킨 크로와상 샌드위치'],
    ['빵', '잠봉 cw', '잠봉 크로와상 샌드위치'],
    ['빵', '베이컨 에그 CW', '베이컨 에그 크로와상 샌드위치'],
    ['빵', '양파 새우 사워도우 SW', '양파 새우 사워도우 샌드위치'],
    ['빵', '에그마요 SW', '에그마요 샌드위치'],
    ['빵', '당근클럽 SW', '당근클럽 샌드위치'],
    ['빵', '당근 라즈베리 SW', '당근 라즈베리 샌드위치'],
    ['빵', '닭가슴 클럽 SW', '닭가슴 클럽 샌드위치'],
    ['빵', '치킨 클럽 SW', '치킨 클럽 샌드위치'],
    ['빵', '오픈 클럽 SW', '오픈 클럽 샌드위치'],
    ['빵', '치아바타 오픈 SW', '치아바타 오픈 샌드위치'],
    ['샐러드', '해물숙주 SL', '해물숙주 샐러드'],
    ['샐러드', '감자 라즈베리 SL', '감자 라즈베리 샐러드'],
    ['샐러드', '콥 SL', '콥 샐러드'],
    ['샐러드', '치킨 SL', '치킨 샐러드'],
    ['샐러드', '시트러스 SL', '시트러스 샐러드'],
    ['샐러드', '칙피콩 SL', '칙피콩 샐러드'],
    ['샐러드', '훈제연어 SL', '훈제연어 샐러드'],
    ['샐러드', '카프레제 SL', '카프레제 샐러드'],
    ['샐러드', '참나물 불고기 SL', '참나물 불고기 샐러드'],
    ['샐러드', '해물냉우동 SL', '해물냉우동 샐러드'],
    ['샐러드', '닭가슴살 SL', '닭가슴살 샐러드'],
    ['샐러드', '아보카도 닭가슴살 SL', '아보카도 닭가슴살 샐러드'],
    ['샐러드', '포테이토 SL', '포테이토 샐러드'],
    ['샐러드', '두부버섯 SL', '두부버섯 샐러드'],
    ['샐러드', '그릴새우 SL', '그릴새우 샐러드']
  ];
  var 종류표 = [
    ['원형도시락', '원형우드'],
    ['원형우드도시락', '원형우드']
  ];

  function 글(값) {
    return 값 == null ? '' : String(값);
  }

  function 칸글(값) {
    return 글(값).replace(/[\r\n]+/g, ' ').replace(/ +/g, ' ').trim();
  }

  function 날짜조각(행사일) {
    var 값 = 글(행사일).trim();
    var 해 = 값.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (해) return { 해: Number(해[1]), 월: Number(해[2]), 일: Number(해[3]) };
    var 점 = 값.match(/^(\d{2})\.(\d{1,2})\.(\d{1,2})$/);
    if (점) return { 해: 2000 + Number(점[1]), 월: Number(점[2]), 일: Number(점[3]) };
    return null;
  }

  function 날짜글(행사일) {
    var 조각 = 날짜조각(행사일);
    if (!조각) return '';
    var 때 = new Date(Date.UTC(조각.해, 조각.월 - 1, 조각.일));
    if (때.getUTCFullYear() !== 조각.해 || 때.getUTCMonth() !== 조각.월 - 1 || 때.getUTCDate() !== 조각.일) return '';
    var 두자리 = function (n) { return (n < 10 ? '0' : '') + n; };
    return String(조각.해).slice(-2) + '.' + 두자리(조각.월) + '.' + 두자리(조각.일) + '(' + 요일[때.getUTCDay()] + ')';
  }

  function 탭날짜글(행사일) {
    var 조각 = 날짜조각(행사일);
    var 앞 = 날짜글(행사일);
    if (!조각 || !앞) return '';
    var 두자리 = function (n) { return (n < 10 ? '0' : '') + n; };
    return 두자리(조각.월) + '.' + 두자리(조각.일) + 앞.slice(앞.indexOf('('));
  }

  function 탭이름(행사일, 고객) {
    var 앞 = 탭날짜글(행사일);
    var 이름 = 글(고객).replace(/[\\/?*\[\]:]/g, '').replace(/\s+/g, ' ').trim();
    if (!앞 || !이름) return '';
    return (앞 + 이름).slice(0, 100);
  }

  function 시간글(값) {
    var 글값 = 글(값).trim();
    var 맞음 = 글값.match(/^(\d{1,2}):(\d{2})$/);
    if (!맞음) return 글값;
    var 시 = Number(맞음[1]);
    var 분 = Number(맞음[2]);
    if (시 > 23 || 분 > 59) return 글값;
    return (시 < 10 ? '0' : '') + 시 + ':' + 맞음[2];
  }

  function 출발시각(값) {
    var 글값 = 시간글(값);
    return /^\d{2}:\d{2}$/.test(글값) ? 글값 : '';
  }

  function 행사시간글(머리) {
    var 시작 = 시간글(머리 && 머리.행사시간시작);
    var 끝 = 시간글(머리 && 머리.행사시간끝);
    if (시작 && 끝) return 시작 + ' ~ ' + 끝;
    return 시작 || 끝 || '';
  }

  function 분류키(분류) {
    var 값 = 칸글(분류);
    if (값 === '핑거푸드' || 값 === '핑거') return '핑거';
    if (값 === '스프레드') return '사이드';
    if (값 === '이유식') return '서비스';
    return 값;
  }

  function 분류자리(분류) {
    var 자리 = 분류순서.indexOf(분류키(분류));
    return 자리 < 0 ? 분류순서.length : 자리;
  }

  function 로우이름(분류, 이름) {
    var 찾는 = 칸글(이름);
    var 분류값 = 칸글(분류);
    var i;
    for (i = 0; i < 메뉴표.length; i++) {
      if (메뉴표[i][0] !== 분류값) continue;
      if (메뉴표[i][1].toLowerCase() === 찾는.toLowerCase() || 메뉴표[i][2] === 찾는) return 메뉴표[i][1];
    }
    return 찾는;
  }

  function 종류이름(종류, 종류행) {
    var 값 = 칸글(종류);
    var i;
    for (i = 0; i < 종류표.length; i++) {
      if (종류표[i][0] === 값) 값 = 종류표[i][1];
    }
    var 행 = 종류행 || [];
    for (i = 0; i < 행.length; i++) {
      if (칸글(행[i]) === 값) return 글(행[i]);
    }
    return 값;
  }

  function 왼쪽글(품목) {
    var 줄 = [];
    var 종류 = 칸글(품목 && 품목.종류);
    var 부연 = 글(품목 && 품목.부연).trim();
    var 수량 = 칸글(품목 && 품목.수량);
    if (종류) 줄.push(종류);
    if (부연) 줄.push(부연);
    if (수량) 줄.push(수량);
    return 줄.join('\n');
  }

  function 글너비(글, 크기) {
    var 너비 = 0;
    var 픽셀 = 크기 * 4 / 3;
    var i;
    글 = String(글 || '');
    for (i = 0; i < 글.length; i++) {
      너비 += 글.charCodeAt(i) > 255 ? Math.ceil(픽셀) : Math.ceil(픽셀 * 0.62);
    }
    return 너비;
  }

  function 왼쪽칸너비(계획값) {
    var 최대 = 글너비('전체인분', 18);
    var i;
    var 줄;
    var 조각;
    for (i = 0; i < (계획값.표 || []).length; i++) {
      조각 = String(계획값.표[i].왼쪽 || '').split('\n');
      for (줄 = 0; 줄 < 조각.length; 줄++) 최대 = Math.max(최대, 글너비(조각[줄], 18));
    }
    return Math.max(128, 최대 + 28);
  }

  function 왼쪽맞춤(시트, 행, 본행) {
    var 칸 = 시트.getRange(행, 2);
    var 본 = 본행 ? 시트.getRange(본행, 2) : null;
    if (본 && 본.getFontFamily && 칸.setFontFamily) {
      var 글꼴 = 본.getFontFamily();
      if (글꼴) 칸.setFontFamily(글꼴);
    }
    칸.setFontSize(18);
    if (칸.setWrap) 칸.setWrap(true);
    if (칸.setHorizontalAlignment) 칸.setHorizontalAlignment('center');
    if (칸.setVerticalAlignment) 칸.setVerticalAlignment('middle');
  }

  function 묶음높이기(시트, 첫, 줄수, 왼쪽) {
    var 줄 = String(왼쪽 || '').split('\n').filter(function (한줄) { return 한줄; }).length || 1;
    var 필요 = 줄 * 26 + 10;
    var 기본 = 시트.getRowHeight(첫) || 57.75;
    var 합 = 0;
    var r;
    for (r = 0; r < 줄수; r++) 합 += 시트.getRowHeight(첫 + r) || 기본;
    if (합 + 0.1 >= 필요) return;
    var 각 = Math.max(기본, Math.ceil(필요 / Math.max(줄수, 1)));
    for (r = 0; r < 줄수; r++) 시트.setRowHeight(첫 + r, 각);
  }

  function 메뉴모으기(품목) {
    var 목록 = [];
    (품목 && 품목.제품구성 || []).forEach(function (메뉴, 순서) {
      if (!메뉴 || !칸글(메뉴.이름)) return;
      목록.push({
        분류: 칸글(메뉴.분류),
        이름: 로우이름(메뉴.분류, 메뉴.이름),
        보이는이름: 칸글(메뉴.이름),
        개수: 칸글(메뉴.개수),
        순서: 순서
      });
    });
    목록.sort(function (가, 나) {
      var 차 = 분류자리(가.분류) - 분류자리(나.분류);
      if (차) return 차;
      return 가.순서 - 나.순서;
    });
    return 목록;
  }

  function 전달방식값(머리) {
    var 값 = 글(머리 && 머리.전달방식);
    if (값 === '출장' || 값 === '배송' || 값 === '픽업') return 값;
    return 글(머리 && 머리.행사유형) === '출장케이터링' ? '출장' : '배송';
  }

  function 목록에있음(목록, 값) {
    var 찾을 = 칸글(값);
    if (!찾을) return false;
    return (목록 || []).some(function (항) { return 칸글(항) === 찾을; });
  }

  function 계획(내용, 종류행) {
    var 머리 = (내용 && 내용.머리) || {};
    var 날짜 = 날짜글(머리.행사일자);
    var 고객 = 칸글(머리.고객명);
    var 이름 = 탭이름(머리.행사일자, 고객);
    if (!날짜 || !이름) return { 됨: false, 이유: '행사일이 없어 지시서를 만들 수 없습니다.' };
    if (!고객) return { 됨: false, 이유: '고객명이 없어 지시서를 만들 수 없습니다.' };
    var 품목 = 내용.품목 || [];
    var 표 = [];
    var 빠진 = [];
    var i;
    for (i = 0; i < 품목.length; i++) {
      var 메뉴 = 메뉴모으기(품목[i]);
      if (!메뉴.length && !칸글(품목[i] && 품목[i].종류) && !칸글(품목[i] && 품목[i].수량)) continue;
      표.push({ 왼쪽: 왼쪽글(품목[i]), 메뉴: 메뉴 });
    }
    if (!표.length) return { 됨: false, 이유: '메뉴가 없어 지시서를 만들 수 없습니다.' };
    var 첫종류 = '';
    for (i = 0; i < 품목.length; i++) {
      if (칸글(품목[i] && 품목[i].종류)) {
        첫종류 = 품목[i].종류;
        break;
      }
    }
    if (!첫종류) 첫종류 = 머리.행사유형;
    return {
      됨: true,
      탭이름: 이름,
      날짜: 날짜,
      고객: 고객,
      종류: 종류이름(첫종류, 종류행),
      종류있음: 목록에있음(종류행, 종류이름(첫종류, 종류행)),
      출발시간: 출발시각(내용.출발시간),
      도착시간: 시간글(머리.도착시간),
      행사시간: 행사시간글(머리),
      장소: 전달방식값(머리) === '픽업' ? '픽업' : 글(머리.행사장소).trim(),
      연락처: 칸글(머리.연락처),
      기물: 글(내용.아래글).trim(),
      표: 표,
      빠진: 빠진
    };
  }

  function 주소(시트번호) {
    return 시트주소 + '#gid=' + 시트번호;
  }

  function 책열기(의존) {
    if (의존 && 의존.책) return 의존.책;
    return SpreadsheetApp.openById(파일번호);
  }

  function 로우탭(책) {
    return 책.getSheetByName('*로우') || 책.getSheetByName('로우');
  }

  function 로우읽기값(책) {
    var 시트 = 로우탭(책);
    if (!시트) throw new Error('로우 시트를 찾지 못했습니다.');
    var 끝 = Math.max(시트.getLastRow(), 6);
    var 행 = 끝 < 6 ? [] : 시트.getRange(6, 2, 끝 - 5, 5).getDisplayValues();
    var 메뉴 = [];
    var i;
    for (i = 0; i < 행.length; i++) {
      var 이름 = 칸글(행[i][1]);
      if (!이름) continue;
      메뉴.push({
        분류: 칸글(행[i][0]),
        이름: 이름,
        전처리: 칸글(행[i][3]),
        제작: 칸글(행[i][4])
      });
    }
    return {
      종류행: 시트.getRange(2, 2, 1, 10).getValues()[0],
      메뉴: 메뉴
    };
  }

  function 메뉴찾기(목록, 이름) {
    var i;
    for (i = 0; i < 목록.length; i++) {
      if (목록[i].이름 === 이름 || 목록[i].이름.toLowerCase() === String(이름).toLowerCase()) return 목록[i];
    }
    return null;
  }

  function 긴이름(이름) {
    var 글값 = String(이름 || '');
    var 맞음 = 글값.match(/^(.*\S)\s+(cw|sw|sl)$/i) || 글값.match(/^(.*[가-힣)])(cw|sw|sl)$/i);
    if (!맞음) return 글값;
    var 풀이 = { cw: '크로와상 샌드위치', sw: '샌드위치', sl: '샐러드' };
    return 맞음[1] + ' ' + 풀이[맞음[2].toLowerCase()];
  }

  function 긴이름찾기(목록, 분류, 이름) {
    var i;
    for (i = 0; i < 목록.length; i++) {
      if (분류키(목록[i].분류) === 분류키(분류) && 긴이름(목록[i].이름) === 이름) return 목록[i];
    }
    return null;
  }

  function 검사(계획값, 로우) {
    var 없음 = [];
    var 빈재료 = [];
    var 본없음 = {};
    var 본빈 = {};
    계획값.표.forEach(function (표) {
      표.메뉴.forEach(function (메뉴) {
        var 찾음 = 메뉴찾기(로우.메뉴, 메뉴.이름) || 긴이름찾기(로우.메뉴, 메뉴.분류, 메뉴.보이는이름);
        if (!찾음) {
          메뉴.로우없음 = true;
          메뉴.이름 = 메뉴.보이는이름;
          if (!본없음[메뉴.보이는이름]) {
            본없음[메뉴.보이는이름] = true;
            없음.push(메뉴.보이는이름);
          }
          return;
        }
        메뉴.이름 = 찾음.이름;
        if (!찾음.전처리 && !찾음.제작 && !본빈[찾음.이름]) {
          본빈[찾음.이름] = true;
          빈재료.push(찾음.이름);
        }
      });
    });
    return { 없음: 없음, 빈재료: 빈재료 };
  }

  function 시트번호로찾기(책, 번호) {
    var 찾을 = String(번호 || '');
    if (!찾을) return null;
    var 시트들 = 책.getSheets();
    var i;
    for (i = 0; i < 시트들.length; i++) {
      if (String(시트들[i].getSheetId()) === 찾을) return 시트들[i];
    }
    return null;
  }

  function 칸쓰기(시트, 주소글, 값, 서식) {
    var 칸 = 시트.getRange(주소글);
    if (서식) 칸.setNumberFormat(서식);
    칸.setValue(값 == null ? '' : 값);
  }

  function 메뉴머리찾기(시트) {
    var 끝 = Math.min(시트.getLastRow(), 40);
    var r;
    for (r = 1; r <= 끝; r++) {
      if (칸글(시트.getRange(r, 2).getDisplayValue()) === '전체인분') return r;
    }
    return 0;
  }

  function 기물줄찾기(시트, 머리줄) {
    var 끝 = 시트.getLastRow();
    var r;
    for (r = 머리줄 + 1; r <= 끝; r++) {
      var 수식 = 글(시트.getRange(r, 2).getFormula());
      if (수식.indexOf('HLOOKUP') >= 0) return r;
    }
    return 0;
  }

  function 기본양식확인(시트) {
    if (칸글(시트.getRange('B4').getDisplayValue()) !== '출발시간') return false;
    if (칸글(시트.getRange('H4').getDisplayValue()) !== '도착시간') return false;
    if (칸글(시트.getRange('B5').getDisplayValue()) !== '연락처') return false;
    if (칸글(시트.getRange('H5').getDisplayValue()) !== '행사시간') return false;
    if (칸글(시트.getRange('B6').getDisplayValue()) !== '행사장소') return false;
    if (메뉴머리찾기(시트) < 1) return false;
    if (칸글(시트.getRange('B2').getDisplayValue()) || 칸글(시트.getRange('E2').getDisplayValue())) return false;
    return true;
  }

  function 메뉴줄맞추기(시트, 첫, 필요) {
    var 기물 = 기물줄찾기(시트, 첫 - 1);
    if (!기물) throw new Error('기본양식의 메뉴 줄을 찾지 못했습니다.');
    var 지금 = 기물 - 첫;
    if (필요 > 지금) {
      var 추가 = 필요 - 지금;
      var 본 = 첫 + Math.max(지금, 1) - 1;
      시트.insertRowsAfter(본, 추가);
      시트.getRange(첫, 3, 1, 11).copyTo(시트.getRange(본 + 1, 3, 추가, 11));
      var r;
      for (r = 1; r <= 추가; r++) 시트.setRowHeight(본 + r, 시트.getRowHeight(본));
      if (지금 > 0) 시트.getRange(첫, 2, 지금, 1).breakApart();
      시트.getRange(첫, 2, 필요, 1).merge();
      기물 += 추가;
    } else if (필요 < 지금) {
      시트.getRange(첫, 2, 지금, 1).breakApart();
      시트.deleteRows(첫 + 필요, 지금 - 필요);
      시트.getRange(첫, 2, 필요, 1).merge();
      기물 -= 지금 - 필요;
    }
    return { 첫: 첫, 기물: 기물, 줄수: 필요 };
  }

  // 새 탭 칸의 드롭다운 규칙을 「거부」에서 「경고만 표시」로 바꾼다.
  // 로우에 없는 메뉴·종류를 일부러 적어도 구글 시트가 거부해 탭이 지워지는 일이 없게 한다. 드롭다운 목록은 그대로 둔다.
  function 검증느슨히(시트, 행, 열, 줄수, 칸수) {
    var 범위 = 시트.getRange(행, 열, 줄수 || 1, 칸수 || 1);
    if (!범위.getDataValidations || !범위.setDataValidations) return;
    var 바뀜 = false;
    var 목록 = 범위.getDataValidations().map(function (줄) {
      return 줄.map(function (규칙) {
        if (!규칙 || !규칙.copy) return 규칙;
        바뀜 = true;
        return 규칙.copy().setAllowInvalid(true).build();
      });
    });
    if (바뀜) 범위.setDataValidations(목록);
  }

  function 표채우기(시트, 첫, 표) {
    var 자리 = 메뉴줄맞추기(시트, 첫, Math.max(표.메뉴.length, 1));
    // 기본양식의 드롭다운 모양을 지키려고 규칙은 건드리지 않는다. 로우에 없는 메뉴를 적는 그 칸만 「경고만」으로 푼다.
    var k;
    for (k = 0; k < 자리.줄수; k++) {
      if (표.메뉴[k] && 표.메뉴[k].로우없음) 검증느슨히(시트, 자리.첫 + k, 5, 1, 1);
    }
    칸쓰기(시트, 'B' + 자리.첫, 표.왼쪽, '@');
    왼쪽맞춤(시트, 자리.첫, 메뉴머리찾기(시트) + 1);
    묶음높이기(시트, 자리.첫, 자리.줄수, 표.왼쪽);
    var i;
    for (i = 0; i < 자리.줄수; i++) {
      var 메뉴 = 표.메뉴[i];
      칸쓰기(시트, 'C' + (자리.첫 + i), 메뉴 ? 메뉴.개수 : '', '@');
      칸쓰기(시트, 'E' + (자리.첫 + i), 메뉴 ? 메뉴.이름 : '', '@');
    }
    return 자리.기물;
  }

  function 묶음선(시트, 행) {
    var 칸 = 시트.getRange(행, 2, 1, 12);
    if (!칸.setBorder) return;
    var 굵게 = (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.BorderStyle) ? SpreadsheetApp.BorderStyle.SOLID_THICK : 'SOLID_THICK';
    칸.setBorder(true, null, null, null, null, null, '#000000', 굵게);
  }

  function 묶음더하기(시트, 기본, 기물줄, 메뉴높이) {
    var 원머리 = 메뉴머리찾기(기본);
    var 원첫 = 원머리 + 1;
    var 원기물 = 기물줄찾기(기본, 원머리);
    var 원줄 = 원기물 - 원첫;
    if (원머리 < 1 || 원줄 < 1 || 기물줄 < 1) throw new Error('기본양식의 메뉴 줄을 찾지 못했습니다.');
    시트.insertRowsBefore(기물줄, 원줄);
    기본.getRange(원첫, 1, 원줄, 13).copyTo(시트.getRange(기물줄, 1, 원줄, 13));
    var r;
    for (r = 0; r < 원줄; r++) 시트.setRowHeight(기물줄 + r, 메뉴높이 || 기본.getRowHeight(원첫));
    return 기물줄;
  }

  function 채우기(시트, 계획값, 기본) {
    칸쓰기(시트, 'B2', 계획값.날짜, '@');
    칸쓰기(시트, 'E2', 계획값.고객, '@');
    if (계획값.종류 && !계획값.종류있음) 검증느슨히(시트, 2, 10, 1, 1);
    if (계획값.종류) 칸쓰기(시트, 'J2', 계획값.종류, '@');
    if (계획값.출발시간) 칸쓰기(시트, 'D4', 계획값.출발시간, 'h:mm');
    칸쓰기(시트, 'J4', 계획값.도착시간, 'h:mm');
    칸쓰기(시트, 'D5', 계획값.연락처, '@');
    칸쓰기(시트, 'J5', 계획값.행사시간, '@');
    칸쓰기(시트, 'D6', 계획값.장소, '@');
    시트.setColumnWidth(2, 왼쪽칸너비(계획값));
    var 머리 = 메뉴머리찾기(시트);
    var 메뉴높이 = 시트.getRowHeight(머리 + 1);
    var 기물 = 표채우기(시트, 머리 + 1, 계획값.표[0]);
    var i;
    for (i = 1; i < 계획값.표.length; i++) {
      var 첫 = 묶음더하기(시트, 기본, 기물, 메뉴높이);
      기물 = 표채우기(시트, 첫, 계획값.표[i]);
      묶음선(시트, 첫);
    }
    기물 = 기물줄찾기(시트, 메뉴머리찾기(시트));
    if (계획값.기물) 칸쓰기(시트, 'G' + 기물, 계획값.기물, '@');
  }

  function 오류이유(오류) {
    var 글자 = 글(오류 && 오류.message ? 오류.message : 오류).trim();
    return 글자 ? ' (이유: ' + 글자.slice(0, 160) + ')' : '';
  }

  function 만들기(요청, 의존) {
    의존 = 의존 || {};
    var 책 = 책열기(의존);
    var 저장번호 = 글(요청.시트번호).trim();
    if (저장번호) {
      var 있는시트 = 시트번호로찾기(책, 저장번호);
      // 이미 만든 지시서는 여기서 고치지 않는다. 「비교」로 보여 준 뒤 「덮어쓰기」로만 고친다.
      if (있는시트) {
        var 있음 = 답머리(있는시트);
        있음.이미 = true;
        return 있음;
      }
    }
    var 로우 = 의존.로우 || 로우읽기값(책);
    var 계획값 = 계획(요청.내용, 로우.종류행);
    if (!계획값.됨) return 계획값;
    var 결과검사 = 검사(계획값, 로우);
    if (책.getSheetByName(계획값.탭이름)) {
      return { 됨: false, 이유: '같은 이름의 작업지시서 탭이 이미 있습니다.' };
    }
    var 기본 = 책.getSheetByName(기본이름);
    if (!기본) return { 됨: false, 이유: '기본양식 탭을 찾지 못했습니다.' };
    if (!기본양식확인(기본)) return { 됨: false, 이유: '기본양식이 비어 있지 않거나 모양이 다릅니다.' };
    var 복사 = 기본.copyTo(책);
    try {
      복사.setName(계획값.탭이름);
      채우기(복사, 계획값, 기본);
      if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();
      기억쓰기(복사, 지금값(복사));
    } catch (오류) {
      책.deleteSheet(복사);
      return { 됨: false, 이유: '지시서를 만들지 못했습니다. 다시 눌러 주세요.' + 오류이유(오류) };
    }
    return {
      됨: true,
      시트번호: String(복사.getSheetId()),
      탭이름: 계획값.탭이름,
      주소: 주소(복사.getSheetId()),
      빈재료: 결과검사.빈재료
    };
  }

  // 지시서 머리 칸 8곳 가운데 값이 있는 칸만 새 값으로 바꾼다. 비어 있는 새 값은 칸을 비우지 않는다.
  // 서식·테두리·합친 칸과 메뉴 표는 건드리지 않는다.
  function 머리칸바꾸기(시트, 계획값, 출발쓰기, 기본) {
    if (계획값.날짜) 칸쓰기(시트, 'B2', 계획값.날짜, '@');
    if (계획값.고객) 칸쓰기(시트, 'E2', 계획값.고객, '@');
    if (계획값.종류) {
      if (계획값.종류있음) 종류칸모양되살리기(시트, 기본);
      else 검증느슨히(시트, 2, 10, 1, 1);
      칸쓰기(시트, 'J2', 계획값.종류, '@');
    }
    if (출발쓰기 && 계획값.출발시간) 칸쓰기(시트, 'D4', 계획값.출발시간, 'h:mm');
    if (계획값.도착시간) 칸쓰기(시트, 'J4', 계획값.도착시간, 'h:mm');
    if (계획값.연락처) 칸쓰기(시트, 'D5', 계획값.연락처, '@');
    if (계획값.행사시간) 칸쓰기(시트, 'J5', 계획값.행사시간, '@');
    if (계획값.장소) 칸쓰기(시트, 'D6', 계획값.장소, '@');
  }

  // 종류 칸(J2)의 드롭다운 규칙을 기본양식 것으로 그대로 복사해 온다(색깔 단추 모양 포함). 값은 건드리지 않는다.
  function 종류칸모양되살리기(시트, 기본) {
    if (!기본 || typeof SpreadsheetApp === 'undefined' || !SpreadsheetApp.CopyPasteType) return;
    기본.getRange('J2').copyTo(시트.getRange('J2'), SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  }

  // 탭 이름은 날짜·고객 이름에서 나온다. 같은 이름의 다른 탭이 없을 때만 새 이름으로 바꾼다.
  function 탭이름맞추기(책, 시트, 새이름) {
    if (!새이름 || 시트.getName() === 새이름) return false;
    var 같은 = 책.getSheetByName(새이름);
    if (같은 && String(같은.getSheetId()) !== String(시트.getSheetId())) return false;
    시트.setName(새이름);
    return true;
  }

  // 지시서 메뉴 표(개수·이름)를 읽는다. 기물 줄 위쪽, 전체인분 머리 아래 줄들이다.
  function 시트표읽기(시트) {
    var 머리 = 메뉴머리찾기(시트);
    if (!머리) return null;
    var 기물 = 기물줄찾기(시트, 머리);
    if (!기물) return null;
    var 줄수 = 기물 - (머리 + 1);
    if (줄수 < 1) return [];
    var 값 = 시트.getRange(머리 + 1, 3, 줄수, 3).getDisplayValues();
    var 목록 = [];
    var i;
    for (i = 0; i < 값.length; i++) {
      var 이름 = 칸글(값[i][2]);
      if (!이름) continue;
      목록.push({ 이름: 이름, 개수: 칸글(값[i][0]) });
    }
    return 목록;
  }

  function 계획표목록(계획값) {
    var 목록 = [];
    계획값.표.forEach(function (표) {
      표.메뉴.forEach(function (메뉴) {
        if (칸글(메뉴.이름)) 목록.push({ 이름: 칸글(메뉴.이름), 개수: 칸글(메뉴.개수) });
      });
    });
    return 목록;
  }

  // 지시서 메뉴 표와 견적서 메뉴가 다른 곳을 줄 글로 돌려준다. 같으면 빈 목록이다.
  function 표다름(시트목록, 계획목록) {
    var 줄 = [];
    var 시트셈 = {};
    var 계획셈 = {};
    시트목록.forEach(function (항) { (시트셈[항.이름] = 시트셈[항.이름] || []).push(항.개수); });
    계획목록.forEach(function (항) { (계획셈[항.이름] = 계획셈[항.이름] || []).push(항.개수); });
    Object.keys(계획셈).forEach(function (이름) {
      var 새 = 계획셈[이름].slice().sort().join(', ');
      if (!시트셈[이름]) {
        줄.push('메뉴 추가: ' + 이름 + (새 ? ' ' + 새 : ''));
      } else {
        var 옛 = 시트셈[이름].slice().sort().join(', ');
        if (옛 !== 새) 줄.push('개수 변경: ' + 이름 + ' ' + (옛 || '-') + ' → ' + (새 || '-'));
      }
    });
    Object.keys(시트셈).forEach(function (이름) {
      if (!계획셈[이름]) 줄.push('메뉴 빠짐: ' + 이름);
    });
    return 줄;
  }

  // 이미 만든 지시서의 메뉴 표만 최신 견적서 내용으로 바꾼다. 탭은 지우지 않는다(링크 그대로).
  // 기본양식으로 임시 탭을 만들어 메뉴 표를 채운 뒤, 그 줄들을 지시서 메뉴 표 자리에 옮기고 임시 탭은 지운다.
  // 메뉴 표 위쪽(머리 칸·인원 스케줄)과 기물 줄부터 아래는 건드리지 않는다.
  function 메뉴표바꾸기(책, 시트, 계획값) {
    var 기본 = 책.getSheetByName(기본이름);
    if (!기본) throw new Error('기본양식 탭을 찾지 못했습니다.');
    var 머리 = 메뉴머리찾기(시트);
    var 기물 = 머리 ? 기물줄찾기(시트, 머리) : 0;
    if (!머리 || !기물) throw new Error('지시서의 메뉴 표를 찾지 못했습니다.');
    var 임시 = 기본.copyTo(책);
    try {
      임시.setName(('(갱신중)' + 시트.getSheetId() + ' ' + 시트.getName()).slice(0, 100));
      채우기(임시, 계획값, 기본);
      var 임머리 = 메뉴머리찾기(임시);
      var 임기물 = 기물줄찾기(임시, 임머리);
      var 새줄 = 임기물 - 임머리 - 1;
      var 옛줄 = 기물 - 머리 - 1;
      if (새줄 < 1) throw new Error('새 메뉴 표를 만들지 못했습니다.');
      var 칸수 = Math.min(시트.getMaxColumns(), 임시.getMaxColumns());
      시트.insertRowsBefore(기물, 새줄);
      임시.getRange(임머리 + 1, 1, 새줄, 칸수).copyTo(시트.getRange(기물, 1, 새줄, 칸수));
      var r;
      for (r = 0; r < 새줄; r++) 시트.setRowHeight(기물 + r, 임시.getRowHeight(임머리 + 1 + r));
      if (옛줄 > 0) 시트.deleteRows(머리 + 1, 옛줄);
      var 새기물 = 기물줄찾기(시트, 메뉴머리찾기(시트));
      if (계획값.기물 && 새기물) 칸쓰기(시트, 'G' + 새기물, 계획값.기물, '@');
      시트.setColumnWidth(2, 왼쪽칸너비(계획값));
    } finally {
      책.deleteSheet(임시);
    }
  }

  // 이미 만든 지시서는 저절로 고치지 않는다. 다른 곳을 먼저 보여 주고, 고른 것만 덮어쓴다.
  var 기억열쇠 = '요술손_적은값';
  var 머리항목 = [
    { 키: '날짜', 칸: 'B2', 값: '날짜' },
    { 키: '고객', 칸: 'E2', 값: '고객' },
    { 키: '종류', 칸: 'J2', 값: '종류' },
    { 키: '출발', 칸: 'D4', 값: '출발시간', 시간: true },
    { 키: '도착', 칸: 'J4', 값: '도착시간', 시간: true },
    { 키: '연락처', 칸: 'D5', 값: '연락처' },
    { 키: '행사시간', 칸: 'J5', 값: '행사시간' },
    { 키: '장소', 칸: 'D6', 값: '장소' }
  ];

  // 프로그램이 마지막에 적은 값. 탭에 눈에 보이지 않게 붙여 두므로 양식 모양은 그대로다.
  function 기억찾기(시트) {
    if (!시트.getDeveloperMetadata) return null;
    var 목록 = 시트.getDeveloperMetadata();
    var i;
    for (i = 0; i < 목록.length; i++) if (목록[i].getKey() === 기억열쇠) return 목록[i];
    return null;
  }

  function 기억읽기(시트) {
    try {
      var 항 = 기억찾기(시트);
      return 항 ? JSON.parse(항.getValue()) : null;
    } catch (오류) {
      return null;
    }
  }

  function 기억쓰기(시트, 값) {
    try {
      var 항 = 기억찾기(시트);
      if (항) 항.setValue(JSON.stringify(값));
      else if (시트.addDeveloperMetadata) 시트.addDeveloperMetadata(기억열쇠, JSON.stringify(값));
    } catch (오류) {
      // 기억하지 못하면 다음에 「다른 값이 있음」으로 체크를 끄고 보여 준다.
    }
  }

  function 줄인값(글값) {
    var h = 5381;
    var i;
    for (i = 0; i < 글값.length; i++) h = ((h * 33) ^ 글값.charCodeAt(i)) >>> 0;
    return String(글값.length) + ':' + h.toString(36);
  }

  function 머리칸값(시트, 항목) {
    var 값 = 칸표시(시트, 항목.칸);
    return 항목.시간 ? 시간글(값) : 값;
  }

  // 메뉴 표 줄 전체(손으로 적은 메모 포함)
  function 메뉴줄값(시트) {
    var 머리 = 메뉴머리찾기(시트);
    var 기물 = 머리 ? 기물줄찾기(시트, 머리) : 0;
    if (!머리 || !기물 || 기물 - 머리 < 2) return [];
    var 칸수 = 시트.getMaxColumns ? Math.min(시트.getMaxColumns(), 13) - 1 : 12;
    return 시트.getRange(머리 + 1, 2, 기물 - 머리 - 1, 칸수).getDisplayValues();
  }

  function 지금값(시트) {
    var 값 = {};
    머리항목.forEach(function (항목) { 값[항목.키] = 머리칸값(시트, 항목); });
    값.메뉴 = 줄인값(JSON.stringify(메뉴줄값(시트)));
    return 값;
  }

  function 다른곳(시트, 계획값) {
    var 기억 = 기억읽기(시트);
    var 지금 = 지금값(시트);
    var 목록 = [];
    function 넣기(키, 옛, 새, 줄) {
      var 앎 = !!기억 && 기억[키] !== undefined;
      var 비었음 = 키 !== '메뉴' && 지금[키] === '';
      var 손 = 앎 && !비었음 && 지금[키] !== 기억[키];
      var 모름 = !앎 && !비었음;
      var 항 = { 키: 키, 옛: 옛, 새: 새, 손: 손, 모름: 모름, 체크: !손 && !모름 };
      if (줄) 항.줄 = 줄;
      목록.push(항);
    }
    머리항목.forEach(function (항목) {
      var 새 = 항목.시간 ? 시간글(계획값[항목.값]) : 칸글(계획값[항목.값]);
      if (새 && 새 !== 지금[항목.키]) 넣기(항목.키, 지금[항목.키], 새);
    });
    var 시트표 = 시트표읽기(시트);
    if (시트표 !== null) {
      var 줄 = 표다름(시트표, 계획표목록(계획값));
      var 왼쪽시트 = 메뉴줄값(시트).map(function (한) { return 칸글(한[0]); }).filter(function (v) { return v; });
      var 왼쪽계획 = 계획값.표.map(function (표) { return 칸글(표.왼쪽); }).filter(function (v) { return v; });
      if (왼쪽시트.join('|') !== 왼쪽계획.join('|')) 줄.push('종류·수량 칸 변경');
      if (줄.length) 넣기('메뉴', '', '', 줄);
    }
    return 목록;
  }

  function 갱신준비(요청, 의존) {
    var 책 = 책열기(의존);
    var 시트 = 시트번호로찾기(책, 글(요청.시트번호).trim());
    if (!시트) return { 됨: false, 없음: true, 이유: '연결된 작업지시서 탭을 찾지 못했습니다.' };
    var 로우 = 의존.로우 || 로우읽기값(책);
    var 계획값 = 계획(요청.내용, 로우.종류행);
    if (!계획값.됨) return 계획값;
    검사(계획값, 로우);
    return { 됨: true, 책: 책, 시트: 시트, 계획값: 계획값 };
  }

  function 답머리(시트) {
    return { 됨: true, 시트번호: String(시트.getSheetId()), 탭이름: 시트.getName(), 주소: 주소(시트.getSheetId()) };
  }

  function 비교(요청, 의존) {
    var 준 = 갱신준비(요청, 의존);
    if (!준.됨) return 준;
    var 답 = 답머리(준.시트);
    답.항목 = 다른곳(준.시트, 준.계획값);
    return 답;
  }

  // 고른 것만 바꾼다. 인원 스케줄은 어느 경우에도 쓰지 않는다. 탭은 지우지 않는다(링크 그대로).
  function 덮어쓰기(요청, 의존) {
    var 준 = 갱신준비(요청, 의존);
    if (!준.됨) return 준;
    var 책 = 준.책;
    var 시트 = 준.시트;
    var 계획값 = 준.계획값;
    var 고른 = {};
    (요청.고른 || []).forEach(function (키) { 고른[키] = true; });
    var 다른 = 다른곳(시트, 계획값);
    var 바꿀 = 다른.filter(function (항) { return 고른[항.키]; }).map(function (항) { return 항.키; });
    var 옛기억 = 기억읽기(시트) || {};
    if (고른.메뉴 && 바꿀.indexOf('메뉴') >= 0) 메뉴표바꾸기(책, 시트, 계획값);
    var 쓸 = { 표: 계획값.표, 종류있음: 계획값.종류있음 };
    머리항목.forEach(function (항목) { 쓸[항목.값] = 바꿀.indexOf(항목.키) >= 0 ? 계획값[항목.값] : ''; });
    머리칸바꾸기(시트, 쓸, true, 책.getSheetByName(기본이름));
    if (typeof SpreadsheetApp !== 'undefined' && SpreadsheetApp.flush) SpreadsheetApp.flush();
    if (칸표시(시트, 'B2') === 칸글(계획값.날짜) && 칸표시(시트, 'E2') === 칸글(계획값.고객)) 탭이름맞추기(책, 시트, 계획값.탭이름);
    var 새값 = 지금값(시트);
    var 남음 = {};
    다른.forEach(function (항) { if (바꿀.indexOf(항.키) < 0) 남음[항.키] = true; });
    Object.keys(새값).forEach(function (키) { if (!남음[키]) 옛기억[키] = 새값[키]; });
    기억쓰기(시트, 옛기억);
    var 답 = 답머리(시트);
    답.바꾼 = 바꿀;
    return 답;
  }

  function 보호탭(이름) {
    return 이름 === 기본이름 || 이름 === '*로우' || 이름 === '로우';
  }

  function 칸표시(시트, 주소) {
    return 칸글(시트.getRange(주소).getDisplayValue());
  }

  function 스케줄있음(시트) {
    if (칸표시(시트, 'D4')) return true;
    var 행;
    var 열;
    for (행 = 9; 행 <= 16; 행++) {
      for (열 = 4; 열 <= 13; 열++) {
        var 글자 = '';
        var n = 열;
        while (n > 0) {
          var 남 = (n - 1) % 26;
          글자 = String.fromCharCode(65 + 남) + 글자;
          n = Math.floor((n - 1) / 26);
        }
        if (칸표시(시트, 글자 + 행)) return true;
      }
    }
    return false;
  }

  function 지시서찾기(요청, 의존) {
    var 책 = 책열기(의존);
    var 시트 = 시트번호로찾기(책, 요청 && 요청.시트번호);
    if (!시트) return { 됨: false, 이유: '연결된 작업지시서 탭을 찾지 못했습니다.' };
    if (보호탭(시트.getName())) return { 됨: false, 이유: '기본양식과 로우 탭은 지우지 않습니다.' };
    return { 됨: true, 책: 책, 시트: 시트, 탭이름: 시트.getName(), 스케줄있음: 스케줄있음(시트) };
  }

  function 살피기(요청, 의존) {
    var 찾음 = 지시서찾기(요청, 의존 || {});
    if (!찾음.됨) return 찾음;
    return { 됨: true, 탭이름: 찾음.탭이름, 스케줄있음: 찾음.스케줄있음, 시트번호: String(찾음.시트.getSheetId()) };
  }

  function 살아있는번호(요청, 의존) {
    var 책 = 책열기(의존 || {});
    var 있는 = {};
    var 시트들 = 책.getSheets();
    var i;
    for (i = 0; i < 시트들.length; i++) 있는[String(시트들[i].getSheetId())] = true;
    var 받은 = 요청 && 요청.시트번호;
    if (받은 && Object.prototype.toString.call(받은) !== '[object Array]') 받은 = [받은];
    받은 = 받은 || [];
    var 살아 = [];
    for (i = 0; i < 받은.length; i++) {
      var 번호 = String(받은[i] || '').trim();
      if (번호 && 있는[번호]) 살아.push(번호);
    }
    return { 됨: true, 번호: 살아 };
  }

  function 지우기(요청, 의존) {
    var 찾음 = 지시서찾기(요청, 의존 || {});
    if (!찾음.됨) return 찾음;
    var 이름 = 찾음.탭이름;
    var 번호 = String(찾음.시트.getSheetId());
    찾음.책.deleteSheet(찾음.시트);
    return { 됨: true, 탭이름: 이름, 시트번호: 번호 };
  }

  function 입구(요청, 의존) {
    요청 = 요청 || {};
    if (요청.종류 === '계획') return 계획(요청.내용, 요청.종류행);
    if (요청.종류 === '만들기') return 만들기(요청, 의존 || {});
    if (요청.종류 === '비교') return 비교(요청, 의존 || {});
    if (요청.종류 === '덮어쓰기') return 덮어쓰기(요청, 의존 || {});
    if (요청.종류 === '살피기') return 살피기(요청, 의존 || {});
    if (요청.종류 === '살아있는번호') return 살아있는번호(요청, 의존 || {});
    if (요청.종류 === '지우기') return 지우기(요청, 의존 || {});
    return { 됨: false, 이유: '입력' };
  }

  return { 입구: 입구, 날짜글: 날짜글, 탭이름: 탭이름, 파일번호: 파일번호 };
})();
