'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var 스크립트 = path.join(__dirname, '..', 'apps-script');
var 실패 = 0;

function 확인(cond, 메시지) {
  if (!cond) {
    실패++;
    console.error('FAIL ' + 메시지);
  } else {
    console.log('PASS ' + 메시지);
  }
}

function 불러오기(파일) {
  var crypto = require('crypto');
  var context = {
    Utilities: {
      DigestAlgorithm: { MD5: 'MD5' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest: function (알고리즘, 글자) {
        return Array.prototype.slice.call(crypto.createHash('md5').update(String(글자), 'utf8').digest());
      }
    }
  };
  vm.createContext(context);
  파일.forEach(function (이름) {
    vm.runInContext(fs.readFileSync(path.join(스크립트, 이름), 'utf8'), context, { filename: 이름 });
  });
  return context;
}

function 세상() {
  var 파일들 = [];
  var 휴지 = [];
  var 순번 = 0;
  var 시트번호 = 0;
  function 시트(이름) {
    시트번호 += 1;
    var 번호 = 시트번호;
    var 메타들 = [];
    var 지금 = 이름;
    var 만든 = {
      열: {},
      줄: {},
      병합: [],
      배경: {},
      서식: {},
      값: {},
      식: {},
      도장: null,
      이미지: [],
      지운그림: 0,
      풀림: 0,
      테두리: [],
      세로: {},
      줄바꿈: {},
      줄바꿈전략: {},
      글자: {},
      서식값: {},
      지운열: null,
      지운행: null,
      행수: 40,
      열수: 10,
      늘린행: null,
      늘린열: null,
      getName: function () { return 지금; },
      setName: function (값) { 지금 = 값; },
      getSheetId: function () { return 번호; },
      clear: function () {},
      setHiddenGridlines: function () {},
      setColumnWidth: function (열, 너비) {
        if (열 > 만든.열수) throw new Error('범위가 시트 밖');
        만든.열[열] = 너비;
      },
      setRowHeight: function (행, 높이) {
        if (행 > 만든.행수) throw new Error('범위가 시트 밖');
        만든.줄[행] = 높이;
      },
      getDataRange: function () { return 만든.getRange('A1'); },
      getImages: function () { return 만든.이미지.slice(); },
      getDeveloperMetadata: function () { return 메타들; },
      addDeveloperMetadata: function (키, 값) {
        메타들.push({ getKey: function () { return 키; }, getValue: function () { return 값; } });
      },
      getRange: function (주소) {
        var 행맞음 = String(주소).match(/(\d+)/);
        if (행맞음 && Number(행맞음[1]) > 만든.행수) throw new Error('범위가 시트 밖');
        var 곳 = {
          setValue: function (값) { 만든.값[주소] = 값; return 곳; },
          setFormula: function (값) { 만든.식[주소] = 값; return 곳; },
          getValue: function () { return 만든.값[주소]; },
          getFormula: function () { return 만든.식[주소] || ''; },
          setFontFamily: function () { return 곳; },
          setFontSize: function (값) { 만든.글자[주소] = 값; return 곳; },
          setRichTextValue: function (값) { 만든.서식값[주소] = 값; if (값 && 값.글 != null) 만든.값[주소] = 값.글; return 곳; },
          setFontWeight: function () { return 곳; },
          setHorizontalAlignment: function () { return 곳; },
          setVerticalAlignment: function (값) { 만든.세로[주소] = 값; return 곳; },
          setWrap: function (값) { 만든.줄바꿈[주소] = 값; return 곳; },
          setWrapStrategy: function (값) { 만든.줄바꿈전략[주소] = 값; return 곳; },
          setBackground: function (색) { 만든.배경[주소] = 색; return 곳; },
          setNumberFormat: function (형식) { 만든.서식[주소] = 형식; return 곳; },
          setBorder: function (위, 왼, 아래, 오른, 세로, 가로, 색, 스타일) {
            function 변(값) { return 값 == null ? null : !!값; }
            만든.테두리.push({ 주소: 주소, 위: 변(위), 왼: 변(왼), 아래: 변(아래), 오른: 변(오른), 스타일: 스타일 == null ? null : 스타일 });
            return 곳;
          },
          breakApart: function () { 만든.풀림 += 1; return 곳; },
          clearFormat: function () { return 곳; },
          setFontLine: function () { return 곳; },
          merge: function () { 만든.병합.push(주소); return 곳; }
        };
        return 곳;
      },
      getMaxColumns: function () { return 만든.열수; },
      getMaxRows: function () { return 만든.행수; },
      크기정하기: function (행, 열) { if (행 != null) 만든.행수 = 행; if (열 != null) 만든.열수 = 열; },
      insertRowsAfter: function (뒤, 개수) { 만든.늘린행 = { 뒤: 뒤, 개수: 개수 }; 만든.행수 = 뒤 + 개수; },
      insertColumnsAfter: function (뒤, 개수) { 만든.늘린열 = { 뒤: 뒤, 개수: 개수 }; 만든.열수 = 뒤 + 개수; },
      deleteColumns: function (시작, 개수) { 만든.지운열 = { 시작: 시작, 개수: 개수 }; 만든.열수 = 시작 - 1; },
      deleteRows: function (시작, 개수) { 만든.지운행 = { 시작: 시작, 개수: 개수 }; 만든.행수 = 시작 - 1; },
      insertImage: function (블롭, 열, 행, x, y) {
        만든.도장 = { 열: 열, 행: 행, x: x, y: y };
        var 그림 = { remove: function () { 만든.지운그림 += 1; var 자리 = 만든.이미지.indexOf(그림); if (자리 >= 0) 만든.이미지.splice(자리, 1); } };
        만든.이미지.push(그림);
        return {
          setWidth: function (값) { 만든.도장.너비 = 값; },
          setHeight: function (값) { 만든.도장.높이 = 값; }
        };
      }
    };
    return 만든;
  }
  function 껍질(원본) {
    var 밖 = {};
    Object.keys(원본).forEach(function (키) {
      if (typeof 원본[키] === 'function') 밖[키] = function () { return 원본[키].apply(원본, arguments); };
      else 밖[키] = 원본[키];
    });
    return 밖;
  }
  function 책(id, 이름) {
    var 시트들 = [];
    var 지운호출 = [];
    return {
      지운호출: 지운호출,
      getId: function () { return id; },
      getName: function () { return 이름; },
      getSheets: function () { return 시트들.map(껍질); },
      insertSheet: function (값) { var 만든 = 시트(값); 시트들.push(만든); return 만든; },
      deleteSheet: function (대상) {
        지운호출.push(대상.getName());
        var 번호 = 대상.getSheetId ? 대상.getSheetId() : null;
        시트들 = 시트들.filter(function (값) {
          if (번호 != null && 값.getSheetId) return 값.getSheetId() !== 번호;
          return 값 !== 대상;
        });
      }
    };
  }
  function 등록(만든) {
    var 파일 = {
      책: 만든,
      getId: function () { return 만든.getId(); },
      getName: function () { return 만든.getName(); }
    };
    파일들.push(파일);
    return 만든;
  }
  return {
    휴지: 휴지,
    파일들: 파일들,
    폴더: function () {
      return {
        getFiles: function () {
          var 목록 = 파일들.slice();
          var i = 0;
          return { hasNext: function () { return i < 목록.length; }, next: function () { return 목록[i++]; } };
        }
      };
    },
    책열기: function (id) {
      var 찾음 = 파일들.filter(function (파일) { return 파일.getId() === id; })[0];
      return 찾음 && 찾음.책;
    },
    책만들기: function (이름) { 순번++; var 만든 = 책('월-' + 순번, 이름); 만든.insertSheet('시트1'); return 등록(만든); },
    임시만들기: function () { 순번++; var 만든 = 책('임시-' + 순번, '임시'); 만든.insertSheet('시트1'); return 만든; },
    휴지통: function (id) {
      휴지.push(id);
      for (var i = 파일들.length - 1; i >= 0; i--) if (파일들[i].getId() === id) 파일들.splice(i, 1);
    },
    내보내기: function (id, gid, 확장) { return { base64: 'QQ==', mime: 확장 }; },
    도장블롭: function () { return {}; },
    잠그기: function (일) { return 일(); },
    반영횟수: 0,
    반영: function () { this.반영횟수 += 1; },
    계산: function () { return { 됨: true, 공급가액: 1000, 세액: 100, 최종금액: 1100 }; }
  };
}

function 내용(날짜, 고객) {
  return {
    문서이름: '견적서',
    머리: { 고객명: 고객 || '시험고객', 행사일자: 날짜 || '', 행사장소: '시험장소', 도착시간: '10:00', 행사시간시작: '11:00' },
    품목: [{ 내용: '시험', 제품구성: [{ 이름: '시험빵' }], 수량: 1, 단가: 1000 }],
    자유줄: [],
    부가세: '10'
  };
}

function 탭들(도구, 의존) {
  var 목록 = [];
  의존.파일들.forEach(function (파일) {
    파일.책.getSheets().forEach(function (시트) {
      목록.push({ 파일: 파일.getName(), 탭: 시트.getName(), 번호: (시트.getDeveloperMetadata()[0] || { getValue: function () { return ''; } }).getValue() });
    });
  });
  return 목록;
}

var 도구 = 불러오기(['계산.js', '견적시트.js']);
확인(도구.견적시트.입구({ 종류: '월이름', 행사일자: '2026-03-04' }).이름 === '상담중_2026-03', '행사일자로 월 파일 이름을 정한다');
확인(도구.견적시트.입구({ 종류: '월이름', 행사일자: '' }).이름 === '상담중_미정' && 도구.견적시트.입구({ 종류: '월이름', 행사일자: '없는날짜' }).이름 === '상담중_미정', '행사일자가 없거나 읽을 수 없으면 미정이다');
확인(도구.견적시트.투명도장아이디 === '1-aeeawQFvVpPEWDT5zXXuRVWExfpupJe', '투명 도장 아이디는 지정한 드라이브 파일이다');
var 빈도장 = 세상();
var 받은도장 = [];
빈도장.투명도장아이디 = '';
빈도장.도장블롭 = function (아이디) { 받은도장.push(아이디); return {}; };
도구.견적시트.입구({ 종류: '파일', 내부번호: '도장', 확장: 'xlsx', 내용: 내용('2026-03-04') }, 빈도장);
확인(받은도장.length > 0 && 받은도장.every(function (아이디) { return 아이디 === '1ZpxdFVrissqB1dpxpo0g6guddjrVtELW'; }), '투명 도장 아이디가 비어 있으면 기존 도장 파일을 쓴다');

var 의존 = 세상();
var 하나 = 도구.견적시트.입구({ 종류: '파일', 내부번호: 'A', 확장: 'xlsx', 내용: 내용('2026-03-04') }, 의존);
확인(하나.됨 && 하나.월 === '상담중_2026-03' && 하나.탭 === '시험고객_2026-03-04', '월 파일에 고객명_행사일자 탭을 만든다');
var 시트세상 = 세상();
var 보낸횟수 = 0;
시트세상.내보내기 = function () { 보낸횟수 += 1; return { base64: 'QQ==', mime: 'xlsx' }; };
var 시트결과 = 도구.견적시트.입구({ 종류: '파일', 내부번호: 'S', 확장: 'sheet', 내용: 내용('2026-03-04') }, 시트세상);
var 시트책 = 시트세상.파일들[0];
var 시트탭 = 시트책.책.getSheets()[0];
확인(시트결과.됨 && 보낸횟수 === 0 && 시트결과.주소 === 'https://docs.google.com/spreadsheets/d/' + 시트책.getId() + '/edit#gid=' + 시트탭.getSheetId(), '구글시트는 주소를 돌려주고 파일을 내보내지 않는다');
function 픽셀(px) { return Math.round(px * 0.45); }
var 모양 = 의존.파일들[0].책.getSheets()[0];
확인(의존.파일들[0].책.getSheets().every(function (시트) { return 시트.getName() !== '시트1'; }), '새 월 파일의 빈 첫 탭은 지운다');
확인(모양.열[1] === 픽셀(75) && 모양.열[2] === 픽셀(256) && 모양.열[2] >= 115 && 모양.열[3] === 픽셀(626) && 모양.열[4] === 픽셀(235) && 모양.열[5] === 픽셀(207) && 모양.열[6] === 픽셀(416) && 모양.열[7] === 픽셀(75) && 모양.열[1] === 모양.열[7], '좌우 여백 열은 같고 표 안쪽 열 너비는 그대로다');
var 옛열 = [75, 174, 708, 235, 207, 354, 74];
var 새열 = [75, 256, 626, 235, 207, 416, 75];
function 열합(목록) { return 목록.reduce(function (합, px) { return 합 + 픽셀(px); }, 0); }
확인(열합(새열) === 열합(옛열) + 픽셀(75) - 픽셀(12) && 모양.열[2] + 모양.열[3] === 픽셀(174) + 픽셀(708), '오른쪽 여백만 늘었고 표 안쪽 너비는 같다');
확인('개별다과박스'.length >= 5 && 모양.열[2] >= Math.ceil(78 * 6 / 5), '다섯 자가 넘는 내용도 내용 열 한 줄에 들어간다');
확인(모양.값.B7 === '도착시간' && 모양.값.C7 === '10:00' && 모양.값.B6 === '행사장소' && 모양.값.B8 === '행사시간' && 모양.값.E9 === '사업자등록번호', '도착시간은 행사장소 다음 줄이고 행사시간보다 앞이다');
확인(모양.병합.indexOf('E7:F7') < 0 && 모양.값.E7 === '사업장 소재지' && 모양.값.F7 === '경기도 고양시 덕양구 중앙로\n472번길 65 1층 (행신동)' && 모양.글자.E7 === 10 && 모양.글자.F7 === 9.5 && 모양.값.F7.split('\n').length === 2, '소재지 라벨은 10, 주소는 F7에서 두 줄 9.5다');
확인(모양.줄[1] === 픽셀(59) && 모양.줄[2] === 픽셀(275) && 모양.줄[11] === 픽셀(39) && 모양.줄[12] === 픽셀(88) && 모양.세로.B2 === 'middle' && 모양.세로.B12 === 'bottom' && 모양.줄[13] === 픽셀(46) && 모양.줄[14] === Math.max(픽셀(87), 1 * (24 + 7) + 36) && 모양.줄[15] === 픽셀(75), '줄 높이는 기준 픽셀에 0.45를 적용하고 제목은 세로 가운데, 안내 문장은 아래다');
확인(모양.줄[7] === 45, '사업장 소재지 줄은 두 줄 주소가 들어가게 키운다');
확인(모양.병합.indexOf('D15:E15') >= 0 && 모양.병합.indexOf('D16:E16') >= 0 && 모양.병합.indexOf('D17:E17') >= 0 && 모양.병합.indexOf('B15:C17') >= 0, '합계 라벨과 왼쪽 빈 칸을 병합한다');
확인(모양.배경.D17 === '#ffff00' && 모양.배경.E17 === '#ffff00' && 모양.배경.F17 !== '#ffff00', '노란색은 최종금액 라벨 칸만이다');
확인(모양.도장 && 모양.도장.열 === 6 && 모양.도장.행 === 3 && 모양.도장.x === 110 && 모양.도장.y === 15 && 모양.도장.너비 === 55 && 모양.도장.높이 === 55, '도장은 F열 3행에서 110, 15 위치에 55px로 둔다');
확인(['D14', 'E14', 'F14', 'D15', 'F15', 'D16', 'F16', 'D17', 'F17'].every(function (칸) { return 모양.세로[칸] === 'middle'; }), '수량·단가·금액과 합계 칸은 세로 가운데다');
function 선(목록, 주소) { return 목록.filter(function (값) { return 값.주소 === 주소; })[0]; }
function 네변(칸) { return 칸 && 칸.위 && 칸.왼 && 칸.아래 && 칸.오른; }
확인(!모양.테두리.some(function (값) { return 값.주소.charAt(0) === 'A' || 값.주소.charAt(0) === 'G'; }) && ['B13', 'F13', 'B14', 'C14', 'F14'].every(function (주소) { return 네변(선(모양.테두리, 주소)); }), '바깥 틀은 없고 품목 표는 네 변 모두 선이 있다');
var 빈블록 = 선(모양.테두리, 'B15:C17');
확인(빈블록 && 빈블록.왼 && 빈블록.아래 && 네변(선(모양.테두리, 'B14')), '빈 블록은 왼쪽과 맨 아래 선이 있고 그 위 줄은 네 변이다');
확인(['D15:E15', 'F15', 'D16:E16', 'F16', 'D17:E17', 'F17'].every(function (주소) { return 네변(선(모양.테두리, 주소)); }) && 빈블록.왼 && 빈블록.위 && 빈블록.아래 && 빈블록.오른 === null, '세액·공급가액·최종금액의 합친 칸과 금액 칸은 네 변이고 빈 블록 오른쪽은 지우지 않는다');
확인(['D15:E15', 'D16:E16', 'D17:E17'].every(function (주소) {
  return 모양.테두리.some(function (값) { return 값.주소 === 주소 && 값.위 === null && 값.왼 === true && 값.아래 === null && 값.오른 === null && 값.스타일 === 'SOLID'; });
}), '합친 칸 왼쪽 선은 실선으로 한 번 더 긋는다');
var 할인내용 = 내용('2026-03-04');
할인내용.자유줄 = [{ 종류: '할인', 이름: '할인', 금액: -100 }, { 종류: '할인', 이름: '추가할인', 금액: -50 }];
var 할인세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: '할인', 확장: 'xlsx', 내용: 할인내용 }, 할인세상);
var 할인시트 = 할인세상.파일들[0].책.getSheets()[0];
var 할인빈 = 선(할인시트.테두리, 'B17:C19');
확인(['B15', 'C15', 'D15', 'E15', 'F15', 'B16'].every(function (주소) { return 네변(선(할인시트.테두리, 주소)); }) && 할인빈 && 할인빈.왼 && 할인빈.아래, '할인 줄이 여러 개여도 마지막 할인 줄은 네 변이고 빈 블록 맨 아래 선이 있다');
var 없음내용 = 내용('2026-03-04');
없음내용.품목 = [];
없음내용.자유줄 = [];
var 없음세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: '없음', 확장: 'xlsx', 내용: 없음내용 }, 없음세상);
var 없음시트 = 없음세상.파일들[0].책.getSheets()[0];
확인(네변(선(없음시트.테두리, 'B14')) && 선(없음시트.테두리, 'B15:C17').아래, '품목과 할인이 없어도 마지막 줄 아래와 빈 블록 아래 선이 있다');
확인(모양.글자.B2 === 31 && 모양.글자.D17 === 15 && 모양.글자.F7 === 9.5 && ['B1', 'B4', 'C4', 'B5', 'C5', 'B11', 'B12', 'E4', 'F4', 'E5', 'F5', 'E7', 'B13', 'B14', 'C14', 'D14', 'F15', 'F17', 'B19'].every(function (칸) { return 모양.글자[칸] === 10; }), '제목 31, 최종금액 15, 주소 9.5 말고 머리와 표 글자는 10이다');
확인(모양.글자.E9 === 10 && 모양.글자.F9 === 11 && 모양.글자.F10 === 11 && 모양.글자.F11 === 10 && ['847-14-02025', '010 3922 6247'].every(function (글) { return Math.ceil(글.length * 6 * 11 / 9) <= 모양.열[6]; }) && Math.ceil('yosulson-food@naver.com'.length * 6 * 10 / 9) <= 모양.열[6] && Math.ceil('경기도 고양시 덕양구 중앙로'.length * 8 * 9.5 / 7.5) <= 모양.열[6] && ['F9', 'F10', 'F11'].every(function (칸) { return 모양.줄바꿈[칸] === false; }), '사업자번호·연락처는 11, 이메일은 10이고 F9~F11은 줄바꿈 없이 한 줄이다');
확인(모양.지운열 && 모양.지운열.시작 === 8 && 모양.지운열.개수 === 3 && 모양.지운행 && 모양.지운행.시작 === 모양.합계.최종행 + 6, '내용 밖 열과 행만 지운다');
var 시트원문 = fs.readFileSync(path.join(스크립트, '견적시트.js'), 'utf8');
확인(시트원문.indexOf('top_margin=0.4&bottom_margin=0.4&left_margin=0.4&right_margin=0.4&horizontal_alignment=CENTER') >= 0 && 시트원문.indexOf('size=A4&portrait=true&scale=4') >= 0 && 시트원문.indexOf('fitw=true') < 0 && 시트원문.indexOf("테두리(범위(시트, 'A'") < 0 && 시트원문.indexOf('시트.getMaxColumns && 시트.deleteColumns') >= 0 && 시트원문.indexOf('시트.getMaxRows && 시트.deleteRows') >= 0, 'PDF는 A4 세로, scale=4로 한 쪽에 맞추고 여백 0.4, 가운데 정렬로 내보낸다');
var 수식내용 = 내용('2026-03-04');
수식내용.머리.고객명 = '=시험';
수식내용.품목[0].내용 = '+내용';
수식내용.품목[0].제품구성 = [{ 이름: '@메뉴' }];
var 수식세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: '식', 확장: 'xlsx', 내용: 수식내용 }, 수식세상);
var 수식시트 = 수식세상.파일들[0].책.getSheets()[0];
확인(수식시트.서식.C4 === '@' && 수식시트.값.C4 === '=시험' && !수식시트.식.C4 && 수식시트.서식.B14 === '@' && 수식시트.값.B14 === '+내용' && 수식시트.서식.C14 === '@' && 수식시트.서식값.C14.글 === '@메뉴' && !수식시트.식.C14 && !!수식시트.식.F14, '등호로 시작하는 입력은 일반 텍스트로 쓰고 금액만 수식이다');
var 긴내용 = 내용('2026-03-04');
긴내용.품목[0].제품구성 = [1, 2, 3, 4, 5, 6].map(function (n) { return { 이름: '메뉴' + n }; });
var 긴세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: '긴', 확장: 'xlsx', 내용: 긴내용 }, 긴세상);
var 긴줄 = 긴세상.파일들[0].책.getSheets()[0].줄[14];
확인(긴줄 === Math.max(픽셀(87), 6 * (24 + 7) + 36) && 긴줄 > 픽셀(87), '메뉴 줄이 많으면 품목 칸이 잘리지 않게 높인다');
var 한줄서식 = 긴세상.파일들[0].책.getSheets()[0].서식값.C14;
확인(한줄서식 && 모양.서식값.C14.글 === '시험빵' && 모양.서식값.C14.구간.length === 0, '메뉴가 한 줄이면 빈 줄을 넣지 않는다');
확인(한줄서식.글 === '메뉴1\n\n메뉴2\n\n메뉴3\n\n메뉴4\n\n메뉴5\n\n메뉴6' && 한줄서식.구간.length === 5 && 한줄서식.구간.every(function (구간) { return 구간.크기 === 5; }) && 한줄서식.글.charAt(0) !== '\n' && 한줄서식.글.charAt(한줄서식.글.length - 1) !== '\n', '메뉴 사이마다 글자 크기 5인 빈 줄을 둔다');
var 빈내용 = 내용('2026-03-04');
빈내용.품목[0].제품구성 = [];
var 빈세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: '빈', 확장: 'xlsx', 내용: 빈내용 }, 빈세상);
var 빈서식 = 빈세상.파일들[0].책.getSheets()[0].서식값.C14;
확인(빈서식 && 빈서식.글 === '' && 빈서식.구간.length === 0, '메뉴가 없으면 빈 줄을 만들지 않는다');
var 갱신세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: '작', 확장: 'xlsx', 내용: 내용('2026-03-04') }, 갱신세상);
var 줄인시트 = 갱신세상.파일들[0].책.getSheets()[0];
var 남은행 = 줄인시트.행수;
줄인시트.크기정하기(null, 5);
var 큰내용 = 내용('2026-03-04');
큰내용.품목 = [];
for (var 줄번호 = 0; 줄번호 < 30; 줄번호++) 큰내용.품목.push({ 내용: '줄' + 줄번호, 제품구성: [{ 이름: '메뉴' }], 수량: 1, 단가: 1000 });
var 갱신됨 = false;
try {
  도구.견적시트.입구({ 종류: '파일', 내부번호: '작', 확장: 'xlsx', 내용: 큰내용 }, 갱신세상);
  갱신됨 = true;
} catch (e) { 갱신됨 = false; }
var 늘린시트 = 갱신세상.파일들[0].책.getSheets()[0];
확인(갱신됨 && 늘린시트.늘린행 && 늘린시트.늘린행.뒤 === 남은행 && 늘린시트.늘린행.개수 === 200 - 남은행 && 늘린시트.늘린열 && 늘린시트.늘린열.뒤 === 5 && 늘린시트.늘린열.개수 === 2, '지운 격자보다 긴 견적으로 갱신하면 칸을 먼저 늘린다');
확인(수식세상.반영횟수 >= 2 && fs.readFileSync(path.join(스크립트, '견적시트.js'), 'utf8').indexOf('SpreadsheetApp.flush') >= 0, '월 탭과 임시 시트를 쓴 뒤 flush를 부른다');
도구.견적시트.입구({ 종류: '파일', 내부번호: '식', 확장: 'xlsx', 내용: 수식내용 }, 수식세상);
수식시트 = 수식세상.파일들[0].책.getSheets()[0];
확인(수식시트.지운그림 >= 1 && 수식시트.풀림 >= 1, '같은 탭을 갱신하면 도장과 병합을 먼저 지운다');
var 첫장 = 수식세상.파일들[0].책.getSheets()[0];
var 두번째장 = 수식세상.파일들[0].책.getSheets()[0];
확인(첫장 !== 두번째장 && 첫장.getSheetId() === 두번째장.getSheetId(), '시트 목록은 부를 때마다 새 객체를 준다');
var 확인세상 = 세상();
var 확인결과 = 도구.견적시트.입구({ 종류: '확인' }, 확인세상);
확인(확인결과.됨 && 확인결과.글그대로 && 확인결과.도장수 === 1 && 확인결과.지움 >= 1 && 확인세상.파일들.length === 0 && 확인세상.휴지.some(function (아이디) { return String(아이디).indexOf('임시-') === 0; }), '확인은 등호 글을 그대로 두고 도장은 한 장이며 끝나면 지운다');
도구.견적시트.입구({ 종류: '파일', 내부번호: 'A', 확장: 'pdf', 내용: 내용('2026-03-04') }, 의존);
var 다시 = 탭들(도구, 의존);
확인(다시.length === 1 && 다시[0].번호 === 'A', '같은 내부번호는 새 탭을 만들지 않고 갱신한다');
도구.견적시트.입구({ 종류: '파일', 내부번호: 'B', 확장: 'xlsx', 내용: 내용('2026-03-04') }, 의존);
var 겹침 = 탭들(도구, 의존).map(function (행) { return 행.탭; }).sort();
확인(겹침.indexOf('시험고객_2026-03-04_2') >= 0, '다른 견적서와 탭 이름이 겹치면 _2를 붙인다');
도구.견적시트.입구({ 종류: '파일', 내부번호: 'A', 확장: 'xlsx', 내용: 내용('2026-04-01') }, 의존);
var 이동 = 탭들(도구, 의존).filter(function (행) { return 행.번호 === 'A'; });
var 삼월 = 탭들(도구, 의존).filter(function (행) { return 행.파일 === '상담중_2026-03'; });
확인(이동.length === 1 && 이동[0].파일 === '상담중_2026-04' && 삼월.length === 1 && 삼월[0].번호 === 'B', '월이 바뀌면 옛 탭을 지우고 새 월 파일에 만든다');
var 삼월책 = 의존.파일들.filter(function (파일) { return 파일.getName() === '상담중_2026-03'; })[0].책;
확인(삼월책.지운호출.indexOf('시험고객_2026-03-04') >= 0 && 삼월책.getSheets().length === 1 && 삼월책.getSheets()[0].getName() !== '시험고객_2026-03-04', '탭이 둘 이상이면 옮기는 탭만 지운다');
var 혼자 = 세상();
var 혼자책 = [];
var 원래만들기 = 혼자.책만들기;
혼자.책만들기 = function (이름) { var 만든 = 원래만들기(이름); 혼자책.push(만든); return 만든; };
도구.견적시트.입구({ 종류: '확인' }, 혼자);
var 혼자월 = 혼자책.filter(function (만든) { return 만든.getName().indexOf('상담중_') === 0; })[0];
확인(!!혼자월 && 혼자월.getSheets().length === 1 && 혼자월.지운호출.indexOf(혼자월.getSheets()[0].getName()) < 0 && 혼자.휴지.indexOf(혼자월.getId()) >= 0, '탭이 하나뿐이면 지우지 않고 휴지만 표시한다');
var 던지기 = 세상();
던지기.내보내기 = function () { throw new Error('fail'); };
var 던짐 = false;
try { 도구.견적시트.입구({ 종류: '파일', 내부번호: 'C', 확장: 'xlsx', 내용: 내용('2026-05-01') }, 던지기); } catch (e) { 던짐 = true; }
확인(던짐 && 던지기.휴지.some(function (id) { return id.indexOf('임시-') === 0; }), '내보내기가 실패해도 임시 파일은 휴지통으로 보낸다');
var 입구 = 불러오기(['권한.js', '입구.js']);
var 거절 = 입구.견적파일처리({ 이름: '직원', 화면: [] }, { 내부번호: 'A', 확장: 'xlsx' }, {}, {});
확인(거절.ok === false && 거절.error === 'forbidden', '금액 화면 권한이 없으면 거절한다');
var 해시세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: 'H', 확장: 'sheet', 내용: 내용('2026-03-04') }, 해시세상);
var 해시탭 = 해시세상.파일들[0].책.getSheets()[0];
var 지움전 = 해시탭.지운그림;
var 풀림전 = 해시탭.풀림;
var 저장해시 = '';
해시탭.getDeveloperMetadata().forEach(function (항목) { if (항목.getKey() === '견적내용해시') 저장해시 = 항목.getValue(); });
도구.견적시트.입구({ 종류: '파일', 내부번호: 'H', 확장: 'sheet', 내용: 내용('2026-03-04') }, 해시세상);
해시탭 = 해시세상.파일들[0].책.getSheets()[0];
확인(!!저장해시 && 해시탭.지운그림 === 지움전 && 해시탭.풀림 === 풀림전, '내용 해시가 같으면 시트를 다시 쓰지 않는다');
var 다른내용 = 내용('2026-03-04');
다른내용.머리.행사장소 = '다른장소';
도구.견적시트.입구({ 종류: '파일', 내부번호: 'H', 확장: 'sheet', 내용: 다른내용 }, 해시세상);
해시탭 = 해시세상.파일들[0].책.getSheets()[0];
var 새해시 = '';
해시탭.getDeveloperMetadata().forEach(function (항목) { if (항목.getKey() === '견적내용해시') 새해시 = 항목.getValue(); });
확인(해시탭.지운그림 > 지움전 && 새해시 && 새해시 !== 저장해시, '내용 해시가 다르면 시트를 다시 쓴다');
var 버전세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: 'V', 확장: 'sheet', 내용: 내용('2026-03-04') }, 버전세상);
var 버전탭 = 버전세상.파일들[0].책.getSheets()[0];
var 버전전 = 버전탭.지운그림;
var 다른버전 = 불러오기(['계산.js', '견적시트.js']);
다른버전.견적시트 = null;
vm.runInContext(fs.readFileSync(path.join(스크립트, '견적시트.js'), 'utf8').replace("var 양식버전 = '24'", "var 양식버전 = '25'"), 다른버전, { filename: '견적시트.js' });
다른버전.견적시트.입구({ 종류: '파일', 내부번호: 'V', 확장: 'sheet', 내용: 내용('2026-03-04') }, 버전세상);
버전탭 = 버전세상.파일들[0].책.getSheets()[0];
확인(버전탭.지운그림 > 버전전, '양식버전이 다르면 같은 내용이어도 시트를 다시 그린다');
var pdf세상 = 세상();
var pdf호출 = [];
var 원래내보내기 = pdf세상.내보내기;
var 원래임시 = pdf세상.임시만들기;
pdf세상.임시수 = 0;
pdf세상.내보내기 = function (id, gid, 확장) { pdf호출.push({ id: id, gid: gid, 확장: 확장 }); return 원래내보내기(id, gid, 확장); };
pdf세상.임시만들기 = function () { pdf세상.임시수 += 1; return 원래임시(); };
var pdf결과 = 도구.견적시트.입구({ 종류: '파일', 내부번호: 'P', 확장: 'pdf', 내용: 내용('2026-03-04') }, pdf세상);
var pdf탭 = pdf세상.파일들[0].책.getSheets()[0];
확인(pdf결과.됨 && pdf결과.mime === 'pdf' && pdf세상.임시수 === 0 && pdf호출.length === 1 && pdf호출[0].확장 === 'pdf' && pdf호출[0].id === pdf세상.파일들[0].getId() && pdf호출[0].gid === pdf탭.getSheetId(), 'PDF는 임시 책 없이 진짜 탭 gid로 내보낸다');
function 탭수(세상, 내부번호) {
  var 수 = 0;
  var 파일 = [];
  세상.파일들.forEach(function (하나) {
    하나.책.getSheets().forEach(function (시트) {
      var 맞음 = false;
      시트.getDeveloperMetadata().forEach(function (항목) { if (항목.getKey() === '견적내부번호' && 항목.getValue() === 내부번호) 맞음 = true; });
      if (맞음) { 수 += 1; 파일.push(하나.getName()); }
    });
  });
  return { 수: 수, 파일: 파일 };
}
var 확정세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: 'K', 확장: 'sheet', 내용: 내용('2026-03-04') }, 확정세상);
var 첫확정 = 도구.견적시트.입구({ 종류: '확정', 내부번호: 'K', 내용: 내용('2026-03-04'), 상태: '최종확정' }, 확정세상);
var 첫위치 = 탭수(확정세상, 'K');
확인(첫확정.됨 && 첫확정.월 === '견적서_2026-03' && 첫위치.수 === 1 && 첫위치.파일[0] === '견적서_2026-03', '최초 확정은 상담중 탭을 견적서 월 파일로 옮긴다');
var 수정본 = 내용('2026-03-04');
수정본.머리.행사장소 = '수정장소';
var 수정확정 = 도구.견적시트.입구({ 종류: '확정', 내부번호: 'K', 내용: 수정본, 상태: '진행중' }, 확정세상);
var 수정위치 = 탭수(확정세상, 'K');
var 수정탭 = 확정세상.파일들.filter(function (파일) { return 파일.getName() === '견적서_2026-03'; })[0].책.getSheets()[0];
확인(수정확정.됨 && 수정위치.수 === 1 && 수정위치.파일[0] === '견적서_2026-03' && 수정탭.값.C6 === '수정장소', '확정 후 수정은 새 탭을 만든 뒤 옛 탭만 남기지 않는다');
var 월변경 = 내용('2026-04-02');
var 월확정 = 도구.견적시트.입구({ 종류: '확정', 내부번호: 'K', 내용: 월변경, 상태: '최종확정' }, 확정세상);
var 월위치 = 탭수(확정세상, 'K');
확인(월확정.됨 && 월확정.월 === '견적서_2026-04' && 월위치.수 === 1 && 월위치.파일[0] === '견적서_2026-04', '행사월이 바뀌면 새 월 확정 파일에 둔다');
var 재시세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: 'R', 확장: 'sheet', 내용: 내용('2026-03-04') }, 재시세상);
var 상담책 = 재시세상.파일들[0].책;
상담책.insertSheet('다른견적');
var 원래삭제 = 상담책.deleteSheet;
var 한번막기 = true;
상담책.deleteSheet = function (시트) {
  if (한번막기) { 한번막기 = false; throw new Error('fail'); }
  return 원래삭제.call(상담책, 시트);
};
var 실패확정 = false;
try { 도구.견적시트.입구({ 종류: '확정', 내부번호: 'R', 내용: 내용('2026-03-04'), 상태: '최종확정' }, 재시세상); } catch (e) { 실패확정 = true; }
var 재시도 = 도구.견적시트.입구({ 종류: '확정', 내부번호: 'R', 내용: 내용('2026-03-04'), 상태: '최종확정' }, 재시세상);
var 재시위치 = 탭수(재시세상, 'R');
확인(실패확정 && 재시도.됨 && 재시위치.수 === 1 && 재시위치.파일[0] === '견적서_2026-03', '확정이 중간에 실패해도 다시 하면 탭이 하나다');
var 없는날 = 내용('2026-03-04');
없는날.머리.행사일자 = '';
var 보류 = 도구.견적시트.입구({ 종류: '확정', 내부번호: 'K', 내용: 없는날, 상태: '최종확정' }, 확정세상);
확인(!보류.됨 && 보류.이유 === '행사일' && 탭수(확정세상, 'K').파일[0] === '견적서_2026-04', '행사일이 없으면 확정 파일을 만들지 않는다');
var 되돌림세상 = 세상();
도구.견적시트.입구({ 종류: '파일', 내부번호: 'B', 확장: 'sheet', 내용: 내용('2026-03-04') }, 되돌림세상);
도구.견적시트.입구({ 종류: '확정', 내부번호: 'B', 내용: 내용('2026-03-04'), 상태: '최종확정' }, 되돌림세상);
var 되돌림본 = 내용('2026-03-04');
되돌림본.머리.행사장소 = '되돌림장소';
var 되돌림결과 = 도구.견적시트.입구({ 종류: '되돌림', 내부번호: 'B', 내용: 되돌림본, 상태: '진행중' }, 되돌림세상);
var 되돌림위치 = 탭수(되돌림세상, 'B');
var 되돌림탭 = 되돌림세상.파일들.filter(function (파일) { return 파일.getName() === '상담중_2026-03'; })[0].책.getSheets().filter(function (시트) {
  return 시트.getDeveloperMetadata().some(function (항목) { return 항목.getKey() === '견적내부번호' && 항목.getValue() === 'B'; });
})[0];
확인(되돌림결과.됨 && 되돌림결과.월 === '상담중_2026-03' && 되돌림위치.수 === 1 && 되돌림위치.파일[0] === '상담중_2026-03' && 되돌림탭.값.C6 === '되돌림장소', '입금으로 되돌리면 확정 탭을 상담중 월 파일로 옮긴다');

if (실패) {
  console.error('실패 ' + 실패);
  process.exit(1);
}
console.log('모두 통과');
