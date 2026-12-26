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

var 화면 = {};
vm.createContext(화면);
vm.runInContext(fs.readFileSync(path.join(스크립트, '로우읽기.js'), 'utf8'), 화면, { filename: '로우읽기.js' });

var 종류 = 화면.로우읽기.입구({
  종류: '정리',
  종류행: ['시험종류', '', '시험종류\n둘', '  ', '시험 종류']
});
확인(종류.됨 && 종류.종류.join('|') === '시험종류|시험종류 둘|시험 종류', '종류 목록은 빈칸을 빼고 줄바꿈을 공백으로 바꾼다');

var 분류 = 화면.로우읽기.입구({
  종류: '정리',
  분류행: [
    ['핑거', '시험메뉴'],
    ['핑거', '시험메뉴둘'],
    ['핑거푸드', '시험메뉴셋'],
    ['', '시험메뉴넷'],
    ['빵', ''],
    ['빵', '시험메뉴다섯']
  ]
});
확인(분류.분류.length === 3, '분류는 겹치지 않게 모은다');
확인(분류.분류[0].분류 === '핑거' && 분류.분류[0].메뉴수 === 2, '핑거는 메뉴 수를 센다');
확인(분류.분류[1].분류 === '핑거푸드' && 분류.분류[1].메뉴수 === 1, '핑거푸드는 핑거와 따로 둔다');
확인(분류.분류[2].분류 === '빵' && 분류.분류[2].메뉴수 === 1, '메뉴 이름이 없는 줄은 개수에 넣지 않는다');

var 읽음 = 화면.로우읽기.입구({ 종류: '읽기' }, {
  값읽기: function () {
    return { 종류행: ['시험종류'], 분류행: [['시험분류', '시험메뉴']] };
  }
});
확인(읽음.됨 && 읽음.종류[0] === '시험종류' && 읽음.분류[0].메뉴수 === 1, '읽기 의존으로 가짜 값을 정리한다');

var 막힘 = 화면.로우읽기.입구({ 종류: '읽기' }, {
  값읽기: function () { throw new Error('시험 권한으로 열 수 없습니다'); }
});
확인(막힘.됨 === false && 막힘.이유 === '시험 권한으로 열 수 없습니다', '읽기 실패 이유를 비우지 않고 돌려준다');

var 글 = fs.readFileSync(path.join(스크립트, '로우읽기.js'), 'utf8');
확인(글.indexOf('getDisplayValues') >= 0 && 글.indexOf("getRange('B2:K2')") >= 0 && 글.indexOf('getLastRow') >= 0 && 글.indexOf('getRange(6, 2') >= 0 && 글.indexOf('끝 - 5, 5)') >= 0, '종류와 메뉴 줄은 전처리까지 마지막 줄까지 읽는다');
확인(글.indexOf('setValues') >= 0 && 글.indexOf('insertRowsBefore') >= 0 && 글.indexOf('deleteRows') >= 0 && 글.indexOf('clear(') < 0 && 글.indexOf('getSheetByName(요청') < 0, '메뉴는 *로우에서만 넣고 고치고 지운다');
확인(글.indexOf('getSheetByName') >= 0 && 글.indexOf("'*로우'") >= 0 && 글.indexOf("'로우'") >= 0, '*로우를 먼저 찾고 없으면 로우를 찾는다');
function 가짜책(있는) {
  var 부른 = [];
  return {
    부른: 부른,
    getSheetByName: function (이름) {
      부른.push(이름);
      return Object.prototype.hasOwnProperty.call(있는, 이름) ? 있는[이름] : null;
    }
  };
}
var 별책 = 가짜책({ '*로우': { 표시: '별' }, '로우': { 표시: '일반' } });
var 별탭 = 화면.로우읽기.입구({ 종류: '탭', 책: 별책 });
확인(별탭.됨 && 별탭.시트.표시 === '별' && 별책.부른.join('|') === '*로우', '*로우가 있으면 그 탭을 쓴다');
var 일반책 = 가짜책({ '로우': { 표시: '일반' } });
var 일반탭 = 화면.로우읽기.입구({ 종류: '탭', 책: 일반책 });
확인(일반탭.됨 && 일반탭.시트.표시 === '일반' && 일반책.부른.join('|') === '*로우|로우', '*로우가 없으면 로우를 쓴다');
var 빈책 = 가짜책({});
var 없음 = 화면.로우읽기.입구({ 종류: '탭', 책: 빈책 });
확인(없음.됨 === false && 없음.이유 === '로우 시트를 찾지 못했습니다.' && 빈책.부른.join('|') === '*로우|로우', '둘 다 없으면 같은 오류만 보여 준다');

var 화면글 = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
확인(화면글.indexOf('id="rawBtn"') < 0 && 화면글.indexOf('>상담견적</button>') >= 0, '메인에는 로우 읽기 시험이 없고 상담견적 단추가 있다');
var 메뉴정리 = 화면.로우읽기.입구({
  종류: '정리',
  종류행: ['시험종류', ''],
  분류행: [
    ['빵', '시험메뉴\n하나'],
    ['스프레드', '시험메뉴둘'],
    ['핑거푸드', '시험메뉴셋'],
    ['빵', '']
  ]
});
확인(메뉴정리.메뉴.length === 3 && 메뉴정리.메뉴[0].이름 === '시험메뉴 하나' && 메뉴정리.메뉴[0].분류 === '빵', '메뉴는 분류와 이름만 읽고 줄바꿈은 공백이다');
확인(메뉴정리.분류줄.indexOf('핑거푸드') === 5 && 메뉴정리.분류줄[메뉴정리.분류줄.length - 1] === '스프레드', '순서에 없는 분류는 맨 끝이다');
var 입구글 = fs.readFileSync(path.join(스크립트, '입구.js'), 'utf8');
확인(입구글.indexOf("action === '로우 메뉴'") >= 0 && 입구글.indexOf("action === '로우 메뉴 추가'") >= 0 && 입구글.indexOf("action === '로우 메뉴 고치기'") >= 0 && 입구글.indexOf("action === '로우 메뉴 지우기'") >= 0 && 입구글.indexOf("화면: '금액이 있는 견적서 화면'") >= 0, '메뉴 읽기와 추가와 고치기와 지우기는 금액 화면 권한이 있어야 한다');
var 입력글 = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
확인(입력글.indexOf('개별다과박스') >= 0 && 입력글.indexOf('로우에 없음') >= 0 && 입력글.indexOf('새 메뉴 등록') >= 0 && 입력글.indexOf('새 메뉴로 등록') < 0 && 입력글.indexOf('를 새 메뉴로 등록') < 0 && 입력글.indexOf('케이터링 종류') >= 0 && 입력글.indexOf('+ 유형 추가') < 0, '종류와 없는 메뉴 표시와 새 메뉴 등록이 있고 행사유형 추가 단추는 없다');
var 날짜규칙 = 입력글.slice(입력글.indexOf('input[type=date]'), 입력글.indexOf('input[type=date]') + 280);
확인(입력글.indexOf('padding-right:32px') >= 0 && 입력글.indexOf("stroke='%236b7280'") >= 0 && 입력글.indexOf('select:disabled{opacity:.55') >= 0 && 날짜규칙.indexOf('background-image') < 0 && 입력글.indexOf('.timerow select{padding:0 28px 0 8px') >= 0, '고르는 칸에만 화살표와 오른쪽 여백이 있다');
확인(입력글.indexOf('@supports (-webkit-touch-callout: none)') >= 0 && 입력글.indexOf('input[type=date]::-webkit-date-and-time-value{display:flex;align-items:center;height:48px') >= 0, '아이폰 날짜 칸은 세로 가운데다');
확인(입력글.indexOf("선택.className = 'kindpick'") >= 0 && 입력글.indexOf('select.kindpick{padding-right:16px') >= 0, '종류 칸만 화살표 여백을 줄인다');
확인(입력글.indexOf('minmax(16rem,2.4fr) minmax(8.5rem,1.1fr)') >= 0 && 입력글.indexOf('.typepeople{display:grid;grid-template-columns:5.75rem minmax(0,1fr) 4.75rem') >= 0, '종류 칸과 아래에 적는 글 칸의 폭을 바꿨고 전달 방식·종류·인원은 한 줄이다');
var 머리시작 = 입력글.indexOf('function 견적머리그리기');
var 머리끝 = 입력글.indexOf('function 행사요약', 머리시작);
var 머리글 = 입력글.slice(머리시작, 머리끝);
확인(머리글.indexOf("접힌제목('고객정보'") < 0 && 머리글.indexOf("textContent = '고객정보'") < 0 && 머리글.indexOf("접힌제목('행사정보', 행사요약(머리값))") >= 0 && 머리글.indexOf("행사이름.className = 'desktitle'") >= 0 && 입력글.indexOf('h2.desktitle{display:none}') >= 0, '카드 제목은 행사정보 하나이고 폰에서는 한 번만 보인다');
확인(머리글.indexOf('matchMedia') < 0 && 머리글.indexOf("상자.querySelector('details.fold')") < 머리글.indexOf("상자.textContent = ''") && 머리글.indexOf('행사.open = 열림') >= 0 && 입력글.indexOf('.fold.desk[open] > summary{display:none}') >= 0 && 입력글.indexOf('.typepeople{display:grid;grid-template-columns:5.75rem minmax(0,1fr) 4.75rem') >= 0, '행사정보는 펼친 채로 시작하고 접으면 다시 그려도 유지된다');
확인(머리글.indexOf("넣기(이름줄, '고객명'") < 머리글.indexOf("넣기(이름줄, '소속'") && 머리글.indexOf("넣기(이름줄, '소속'") < 머리글.indexOf("넣기(이름줄, '연락처'") && 머리글.indexOf("넣기(담당줄, '직함'") >= 0 && 머리글.indexOf("담당단추.textContent = 염 ? '담당자 접기' : '담당자 적기'") >= 0 && 입력글.indexOf('.headname{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.6fr) minmax(0,1.1fr)') >= 0 && 입력글.indexOf('.staffrow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))') >= 0 && 입력글.indexOf('.staffrow[hidden]{display:none !important}') >= 0, '첫 줄은 고객 이름·소속·연락처이고 담당자 이름·직함·연락처는 필요할 때만 연다');
확인(머리글.indexOf("유형줄.appendChild(전달칸)") < 머리글.indexOf("textContent = '케이터링 종류'") && 머리글.indexOf("textContent = '케이터링 종류'") < 머리글.indexOf("날짜줄.className = 'when4'") && 머리글.indexOf("날짜줄.className = 'when4'") < 머리글.indexOf("장소줄.className = 'placepark'") && 머리글.indexOf("넣기(장소줄, '행사장소'") < 머리글.indexOf("장소줄.appendChild(주차칸)") && 머리글.indexOf("textContent = '주차가능여부'") >= 0 && 입력글.indexOf('.placepark{display:grid;grid-template-columns:minmax(0,1fr) 6.25rem') >= 0, '합친 카드는 전달 방식·종류·인원, 날짜 다음 줄에 행사장소와 주차가능여부를 둔다');
확인(머리글.indexOf('머리값.고객명') < 0, '접힌 줄에는 고객 이름을 넣지 않는다');
확인(입력글.indexOf('상담 메모') < 0 && 입력글.indexOf("칸('메모', 머리값.메모") < 0 && 입력글.indexOf("칸('아래 글'") < 0 && 입력글.indexOf("칸('품목·특이사항', 머리값.품목특이사항") >= 0 && 입력글.indexOf("textContent = '더 보기'") < 0 && 입력글.indexOf('배송 견적 문의와 네이버 캘린더의 내용은 동일하다') >= 0, '아래 글과 메모 칸은 없고 행사정보에 품목·특이사항 칸과 안내 문구가 있다');
확인(입력글.indexOf('notehint') < 0 && 입력글.indexOf('특이안내열림') < 0 && 입력글.indexOf('특이안내.hidden') < 0 && 입력글.indexOf('.notehead .hint{min-width:0;font-size:11px;font-weight:400;color:var(--accent)') >= 0 && 입력글.indexOf('.notehead .hint{font-size:10px}') >= 0 && 입력글.indexOf('margin-left:auto') < 0 && 입력글.indexOf("칸('품목·특이사항'") === 입력글.lastIndexOf("칸('품목·특이사항'"), '품목·특이사항 칸은 그대로이고 안내 문구는 바로 옆에 작은 분홍 글씨로 항상 보인다');
var 요약시작 = 입력글.indexOf('function 행사요약');
var 요약끝 = 입력글.indexOf('function 접힌제목', 요약시작);
var 행사요약 = new Function('function 입력값(종류, 값){ return 값 || ""; } function 요일글(){ return "금"; } function 시간글(값){ return 값 || ""; }\n' + 입력글.slice(요약시작, 요약끝) + '\nreturn 행사요약;')();
확인(행사요약({ 행사일자: '', 도착시간: '', 행사장소: '' }) === '눌러서 열기 ›', '행사정보가 비면 눌러서 열기로 나온다');
확인(행사요약({ 행사일자: '2026-12-18', 도착시간: '', 행사장소: '시험장소' }).indexOf('시험장소') >= 0, '날짜와 장소가 있으면 그 내용이 나온다');
var 행사구간 = 입력글.slice(입력글.indexOf("행사이름.textContent = '행사정보'"), 입력글.indexOf("날짜줄.className = 'when4'"));
확인(행사구간.indexOf("textContent = '케이터링 종류'") >= 0 && 행사구간.indexOf('종류선택만들기') >= 0 && 행사구간.indexOf("넣기(유형줄, '행사유형'") < 0 && 행사구간.indexOf("'인원'") >= 0 && 행사구간.indexOf('줄 수량 합계') < 0 && 행사구간.indexOf("textContent = '전달 방식'") >= 0, '행사정보는 전달 방식과 케이터링 종류와 인원이고 줄 수량 합계는 없다');
var 종류시작 = 입력글.indexOf('function 첫줄종류채우기');
var 종류끝 = 입력글.indexOf('function 종류선택만들기', 종류시작);
var 종류도구 = new Function('function 내용맞추기(품목){ 품목.내용 = 품목.종류 || ""; }\n' + 입력글.slice(종류시작, 종류끝) + '\nreturn { 첫줄종류채우기: 첫줄종류채우기, 위줄종류: 위줄종류 };')();
var 빈첫 = [{ 종류: '', 직접: false }];
확인(종류도구.첫줄종류채우기(빈첫, '시험종류', false) && 빈첫[0].종류 === '시험종류', '행사정보 종류는 첫 줄이 비었을 때만 채운다');
var 찬첫 = [{ 종류: '시험빵', 직접: false }];
확인(!종류도구.첫줄종류채우기(찬첫, '시험종류', false) && 찬첫[0].종류 === '시험빵', '첫 줄에 종류가 있으면 덮어쓰지 않는다');
확인(종류도구.위줄종류({ 종류: '시험종류', 직접: true }).종류 === '시험종류' && 종류도구.위줄종류({ 종류: '시험종류', 직접: true }).직접 === true, '새 줄은 위 줄의 종류와 직접 입력을 가져온다');
확인(종류도구.위줄종류(null).종류 === '' && 종류도구.위줄종류(null).직접 === false, '위 줄이 없으면 새 줄 종류는 비어 있다');
var 줄콜백 = 입력글.slice(입력글.indexOf('종류선택만들기({ 값: 품목.종류'), 입력글.indexOf('if (만든종류.모드'));
확인(줄콜백.indexOf('첫줄종류채우기') < 0 && 줄콜백.indexOf('행사유형') < 0, '줄의 종류를 고쳐도 행사정보 값은 바뀌지 않는다');
var 직접칸 = 행사구간.slice(행사구간.indexOf("칸('종류 이름'"), 행사구간.indexOf("종류이름.classList.add"));
확인(직접칸.indexOf('첫줄종류채우기') >= 0 && 직접칸.indexOf('true') >= 0, '직접 입력으로 적은 종류도 빈 첫 줄을 채운다');
var 따라 = 직접칸.slice(직접칸.indexOf('if (첫줄따라옴 &&'), 직접칸.indexOf('첫줄종류채우기'));
확인(행사구간.indexOf('첫.종류 ===') < 0 && 따라.indexOf('첫줄종류글맞추기') >= 0 && 따라.indexOf('견적품목그리기') < 0, '행사정보가 채운 줄은 글자 비교 없이 기억하고, 따라오는 중에는 전체를 다시 그리지 않는다');
확인(입력글.indexOf('if (index === 0) 첫줄따라옴 = false') >= 0, '줄에서 종류를 고치면 그 기억이 풀린다');
var 검색함수 = 입력글.slice(입력글.indexOf('function 검색유지'), 입력글.indexOf('function 견적품목그리기'));
확인(직접칸.indexOf('검색유지') >= 0 && 검색함수.indexOf('.dashinput') >= 0 && 검색함수.indexOf('setSelectionRange') >= 0, '종류 칸을 다시 그릴 때는 검색칸 글과 커서를 되돌린다');
확인(검색함수.indexOf('selectionStart') >= 0 && 검색함수.indexOf('selectionEnd') >= 0 && 검색함수.indexOf('setSelectionRange(끝') < 0 && 검색함수.indexOf('후보닫힘') >= 0, '검색칸 커서는 중간 자리를 되돌리고 닫아 둔 후보는 열지 않는다');
var 행사콜백 = 행사구간.slice(행사구간.indexOf('종류선택만들기({ 값: 머리값.행사유형'), 행사구간.indexOf('if (만든.모드'));
확인(행사콜백.indexOf('견적품목그리기()') >= 0 && 행사콜백.indexOf('금액상자그리기()') > 행사콜백.indexOf('견적품목그리기()') && 행사콜백.indexOf('견적금액그리기()') > 행사콜백.indexOf('금액상자그리기()'), '첫 줄을 채운 뒤 금액 표시를 다시 그린다');
확인(행사콜백.indexOf('else if (!다음.직접) 첫줄따라옴 = false') >= 0, '목록으로 바꾸면 첫 줄 따라오기를 끈다');
var 세금 = 입력글.slice(입력글.indexOf("['10', '세액 10%']"), 입력글.indexOf("합계글.className"));
확인(세금.indexOf('금액상자그리기()') >= 0 && 세금.indexOf('금액상자그리기()') < 세금.indexOf('견적금액그리기()'), '세액 버튼은 금액 상자를 먼저 그리고 금액을 나중에 채운다');
확인(입력글.indexOf('이어서 쓰기') < 0 && 입력글.indexOf('지우고 시작') < 0, '이어서 쓰기 안내는 없다');
확인(입력글.indexOf('총예산') < 0 && 입력글.indexOf('1인당 예산') < 0 && 입력글.indexOf('budgetShow') < 0, '인원 카드와 예산 칸은 없다');
var 줄추가 = 입력글.slice(입력글.indexOf("더.textContent = '+ 줄 추가'"), 입력글.indexOf('requestAnimationFrame'));
확인(줄추가.indexOf('견적품목그리기()') >= 0 && 줄추가.indexOf('견적금액그리기()') > 줄추가.indexOf('견적품목그리기()'), '줄을 추가하면 금액을 바로 다시 계산한다');
확인(입력글.indexOf('줄 수량 합계') < 0 && 입력글.indexOf('qtySum') < 0, '줄 수량 합계는 없다');
확인(Math.round((0.1 + 0.2) * 100) / 100 === 0.3 && Math.round((2 + 10) * 100) / 100 === 12, '0.1과 0.2의 합은 0.3이고 2와 10의 합은 12다');
확인(Math.round((0.004 + 0.004) * 100) / 100 === 0.01, '0.004 두 줄의 합은 0.01이다');
확인(입력글.indexOf("--block:18px") >= 0 && 입력글.indexOf("--after-title:12px") >= 0 && 입력글.indexOf("--label:6px") >= 0 && 입력글.indexOf('margin-top:var(--block)') >= 0, '간격은 변수와 여백으로 둔다');
var 머리시작 = 입력글.indexOf('function 머리열기');
var 머리끝 = 입력글.indexOf('function 견적표기', 머리시작);
var 머리열기 = new Function(입력글.slice(머리시작, 머리끝) + '\nreturn 머리열기;')();
var 옛머리 = 머리열기({ 고객명: '시험고객', 연락처: '000' });
확인(옛머리.고객명 === '시험고객' && 옛머리.소속 === '' && 옛머리.담당자이름 === '' && 옛머리.직함 === '' && 옛머리.담당자연락처 === '' && 옛머리.주차가능여부 === '' && 옛머리.연락처 === '000', '소속과 직함과 주차와 담당자 칸이 없는 옛 견적서도 연다');
확인(입력글.indexOf("이름 !== '스프레드'") >= 0, '스프레드 분류는 입력 화면에 넣지 않는다');
확인(입력글.indexOf("칸('아래에 적는 글 (비워도 됨)', 품목.부연") >= 0 && 입력글.indexOf("설명제목.textContent = '아래에 적는 글 '") >= 0 && 입력글.indexOf("덧글.textContent = '(비워도 됨)'") >= 0 && 입력글.indexOf('.hint{font-size:11px') >= 0 && 입력글.indexOf('종류 설명') < 0, '종류 아래 칸 이름은 아래에 적는 글이고 괄호만 작다');
var 모드시작 = 입력글.indexOf('function 종류모드');
var 모드끝 = 입력글.indexOf('function 종류후보', 모드시작);
var 종류모드 = new Function(입력글.slice(모드시작, 모드끝) + '\nreturn 종류모드;')();
확인(종류모드({ 종류: '시험종류', 직접: false }, ['개별다과박스'], false) === '대기', '로우 응답 전에는 저장된 종류를 직접 입력으로 바꾸지 않는다');
확인(종류모드({ 종류: '시험종류', 직접: false }, ['시험종류'], true) === '목록', '목록에 있는 종류는 선택 상태다');
확인(종류모드({ 종류: '없는이름', 직접: false }, ['시험종류'], true) === '직접', '응답 뒤 목록에 없는 종류만 직접 입력이다');
var 읽기모드 = new Function('var 견적편집 = { 읽기전용: true };\n' + 입력글.slice(모드시작, 모드끝) + '\nreturn 종류모드;')();
확인(읽기모드({ 종류: '옛유형', 직접: false }, ['개별다과박스'], false) === '직접', '읽기 전용은 목록에 없는 예전 종류를 직접 입력으로 보여 준다');
var 응답구간 = 입력글.slice(입력글.indexOf("요청('로우 메뉴')"), 입력글.indexOf('function 견적품목그리기'));
확인(응답구간.indexOf('견적품목그리기()') >= 0 && 응답구간.indexOf('setSelectionRange') >= 0 && 응답구간.indexOf("dispatchEvent(new Event('input'))") >= 0 && 응답구간.indexOf('견적금액그리기()') > 응답구간.indexOf('로우불러옴 = true'), '읽기가 끝나면 종류와 경고를 다시 그리고 치던 글과 커서를 되돌린다');
확인(입력글.indexOf('없음알림.hidden = 없음숨김(로우불러옴, 글, 찾은.length)') >= 0 && 입력글.indexOf('이미 넣은 메뉴입니다') >= 0 && 입력글.indexOf('중복알림.hidden = 중복알림숨김(후보닫음, 글, 찾은.length, 거른.length)') >= 0, '로우에 없음은 검색 결과가 없을 때만 보이고 중복은 따로 알린다');
var 중복시작 = 입력글.indexOf('function 메뉴이미있음');
var 중복끝 = 입력글.indexOf('function 분류메뉴', 중복시작);
var 중복 = new Function(입력글.slice(중복시작, 중복끝) + '\nreturn { 메뉴이미있음: 메뉴이미있음, 줄후보: 줄후보, 없음숨김: 없음숨김, 중복보임: 중복보임, 중복알림숨김: 중복알림숨김, 이름확정: 이름확정, 이름반영: 이름반영 };')();
var 한줄 = [{ 분류: '구이', 이름: '버터 전복구이' }];
var 찾은 = [{ 분류: '구이', 이름: '버터 전복구이' }, { 분류: '음료', 이름: '사과주스' }];
확인(중복.줄후보(한줄, 찾은).length === 1 && 중복.줄후보(한줄, 찾은)[0].이름 === '사과주스', '같은 줄에 있는 메뉴는 후보에서 빠진다');
var 넣은 = 한줄.slice();
if (!중복.메뉴이미있음(넣은, 한줄[0])) 넣은.push(한줄[0]);
확인(넣은.length === 1, '같은 줄에 같은 메뉴를 다시 넣어도 1개다');
var 다른줄 = [];
if (!중복.메뉴이미있음(다른줄, 한줄[0])) 다른줄.push(한줄[0]);
확인(다른줄.length === 1 && 다른줄[0].이름 === '버터 전복구이', '다른 줄에는 같은 메뉴가 들어간다');
확인(중복.없음숨김(true, '버터', 1) === true && 중복.중복보임('버터', 1, 0) === true, '후보가 전부 걸러지면 로우에 없음은 숨고 이미 넣은 메뉴가 보인다');
확인(중복.없음숨김(true, '없는메뉴', 0) === false && 중복.중복보임('없는메뉴', 0, 0) === false, '검색 결과가 없을 때만 로우에 없음이 보인다');
확인(중복.중복알림숨김(true, '사과', 1, 1) === true && 중복.중복보임('사과', 1, 1) === false, 'Esc로 닫았고 중복 메뉴가 아닌 경우 중복 알림이 안 뜬다');
var 자신 = { 분류: '구이', 이름: '간장 전복구이' };
var 되돌림 = 중복.이름확정([{ 분류: '구이', 이름: '버터 전복구이' }, 자신], 자신, '버터 전복구이', '간장 전복구이');
확인(되돌림.이름 === '간장 전복구이' && 되돌림.알림 === true, '이름을 같은 줄의 다른 메뉴와 똑같이 고치면 원래 이름으로 돌아간다');
var 다른분류 = { 분류: '음료', 이름: '콜라' };
var 분류허용 = 중복.이름확정([{ 분류: '구이', 이름: '사과주스' }, 다른분류], 다른분류, '사과주스', '콜라');
var 다른줄 = { 분류: '음료', 이름: '콜라' };
var 줄허용 = 중복.이름확정([다른줄], 다른줄, '사과주스', '콜라');
var 빈칸 = 중복.이름확정([{ 분류: '구이', 이름: '버터 전복구이' }, 자신], 자신, '  ', '간장 전복구이');
확인(분류허용.이름 === '사과주스' && 분류허용.알림 === false && 줄허용.이름 === '사과주스' && 줄허용.알림 === false && 빈칸.알림 === false, '다른 줄이나 다른 분류에서는 같은 이름이 허용된다');
var 초안 = { 분류: '구이', 이름: '간장 전복구이' };
var 초안줄 = [{ 분류: '구이', 이름: '버터 전복구이' }, 초안];
초안.이름 = 중복.이름반영(초안줄, 초안, '버터 전복구이', '간장 전복구이');
확인(초안줄.filter(function (줄) { return 줄.이름 === '버터 전복구이'; }).length === 1, '중복 이름을 친 상태에서 초안 저장 데이터에 중복이 없다');
초안.이름 = 중복.이름반영(초안줄, 초안, '새 메뉴', 초안.이름);
확인(초안.이름 === '새 메뉴', '중복이 아닌 글로 바뀌면 다시 반영된다');
var 이스케이프 = 입력글.slice(입력글.indexOf("이벤트.key === 'Escape'"), 입력글.indexOf("카드.appendChild(입력)"));
확인(이스케이프.indexOf('중복알림.hidden = true') >= 0, 'Esc 후 안내가 숨겨진다');
확인(입력글.indexOf('function 줄요약') < 0 && 입력글.indexOf('줄열림') < 0 && 입력글.indexOf('linehead') < 0 && 입력글.indexOf("줄삭제.className = 'btn sub x linex'") >= 0 && 입력글.indexOf('품목.length > 1') >= 0, '견적 줄은 제목 없이 펼쳐 있고 삭제는 두 줄부터다');
var 유지 = 입력글.slice(입력글.indexOf('function 메뉴뒤유지'), 입력글.indexOf('function 첫줄종류글맞추기'));
확인(유지.indexOf('줄열림') < 0 && 유지.indexOf('견적금액그리기()') > 유지.indexOf('견적품목그리기()') && 유지.indexOf('입력칸.focus()') > 유지.indexOf("입력칸.value = ''"), '메뉴를 넣은 뒤에도 금액 표시와 커서가 남는다');
확인(입력글.indexOf('없음.hidden = !로우불러옴 || !구성.이름 || !구성.로우없음') >= 0, '메뉴 이름을 고치면 로우에 없음 표시가 바뀐다');
var 속성 = 화면.로우읽기.입구({ 종류: '정리', 종류행: ['직접'], 분류행: [['constructor', '시험메뉴']] });
확인(속성.종류.indexOf('직접') >= 0, '시트 종류 이름이 직접이어도 목록에 남는다');
확인(속성.분류줄.indexOf('constructor') >= 0, 'constructor 분류는 분류 줄에서 빠지지 않는다');
확인(입력글.indexOf('Object.create(null)') >= 0 && 입력글.indexOf("직접항.value = 직접값") >= 0, '화면 분류 확인은 빈 객체를 쓰고 직접 입력 값은 종류 이름과 겹치지 않는다');
var 연결시작 = 입력글.indexOf('function 메뉴연결');
var 연결끝 = 입력글.indexOf('function 메뉴찾기', 연결시작);
var 메뉴연결 = new Function(입력글.slice(연결시작, 연결끝) + '\nreturn 메뉴연결;')();
var 연결표 = 메뉴연결({ 종류: '표' });
확인(연결표.length === 30, '연결표는 30개다');
var 가짜메뉴 = 연결표.map(function (줄) { return { 분류: 줄.분류, 이름: 줄.로우 }; }).concat([{ 분류: '빵', 이름: '시험메뉴' }]);
연결표.forEach(function (줄) {
  확인(연결표.filter(function (다른) { return 다른.견적 === 줄.견적; }).length === 1, 줄.견적 + '은 견적서 이름이 하나다');
  확인(연결표.filter(function (다른) { return 다른.로우 === 줄.견적; }).length === 0, 줄.견적 + '은 다른 로우 이름과 겹치지 않는다');
  var 풀어 = 메뉴연결({ 종류: '후보', 글: 줄.견적, 메뉴: 가짜메뉴 });
  확인(풀어.filter(function (항) { return 항.이름 === 줄.견적 && 항.분류 === 줄.분류; }).length === 1, 줄.견적 + '은 그 로우 메뉴 하나로 이어진다');
  var 줄임 = 메뉴연결({ 종류: '후보', 글: 줄.로우, 메뉴: 가짜메뉴 });
  확인(줄임.some(function (항) { return 항.이름 === 줄.견적 && 항.분류 === 줄.분류; }), 줄.로우 + '를 쳐도 견적서 이름이 나온다');
  확인(!메뉴연결({ 종류: '판단', 분류: 줄.분류, 이름: 줄.견적, 메뉴: 가짜메뉴 }).로우없음, 줄.견적 + '은 로우에 있다');
  확인(!메뉴연결({ 종류: '판단', 분류: 줄.분류, 이름: 줄.로우, 메뉴: 가짜메뉴 }).로우없음, 줄.로우 + '로 저장된 옛 견적서도 로우에 있다');
});
var 새것 = [{ 분류: '빵', 이름: '하몽 SW' }, { 분류: '빵', 이름: '루꼴라CW' }, { 분류: '샐러드', 이름: '무화과 sl' }, { 분류: '요리', 이름: 'LA 갈비구이' }, { 분류: '사이드', 이름: 'Coleslaw' }];
function 보임(분류, 이름) { return 메뉴연결({ 종류: '보이는', 분류: 분류, 이름: 이름 }); }
확인(보임('빵', '하몽 SW') === '하몽 샌드위치' && 보임('빵', '루꼴라CW') === '루꼴라 크로와상 샌드위치' && 보임('샐러드', '무화과 sl') === '무화과 샐러드', '새 CW·SW·SL 메뉴도 긴 이름으로 보인다');
확인(보임('요리', 'LA 갈비구이') === 'LA 갈비구이' && 보임('사이드', 'Coleslaw') === 'Coleslaw', '줄임말이 아닌 영어는 그대로 둔다');
확인(메뉴연결({ 종류: '후보', 글: '하몽', 메뉴: 새것 })[0].이름 === '하몽 샌드위치', '하몽을 치면 긴 이름이 나온다');
확인(메뉴연결({ 종류: '후보', 글: '하몽 sw', 메뉴: 새것 })[0].이름 === '하몽 샌드위치', '줄임말로 쳐도 긴 이름이 나온다');
확인(!메뉴연결({ 종류: '판단', 분류: '빵', 이름: '하몽 샌드위치', 메뉴: 새것 }).로우없음, '긴 이름도 로우에 있다고 본다');
var 씨더블유 = 메뉴연결({ 종류: '후보', 글: 'cw', 메뉴: 가짜메뉴 });
확인(씨더블유.length === 7 && 씨더블유.every(function (항) { return 항.이름.indexOf('크로와상') >= 0; }), 'cw를 치면 크로와상 샌드위치 이름만 나온다');
var 베이컨 = 연결표.filter(function (줄) { return 줄.로우 === '베이컨 에그 CW'; });
확인(베이컨.length === 1 && 베이컨[0].분류 === '빵' && 베이컨[0].견적 === '베이컨 에그 크로와상 샌드위치', '베이컨 에그 CW는 풀어 쓴 이름으로 이어진다');
확인(메뉴연결({ 종류: '후보', 글: '베이컨 에그 cw', 메뉴: 가짜메뉴 }).some(function (항) { return 항.이름 === '베이컨 에그 크로와상 샌드위치'; }), '베이컨 에그 cw를 쳐도 같은 메뉴가 나온다');
확인(!메뉴연결({ 종류: '판단', 분류: '빵', 이름: '베이컨 에그 크로와상 샌드위치', 메뉴: 가짜메뉴 }).로우없음, '베이컨 에그 크로와상 샌드위치는 로우에 있다');
확인(메뉴연결({ 종류: '판단', 분류: '빵', 이름: '시험없는', 메뉴: 가짜메뉴 }).로우없음, '연결표에 없는 이름은 로우에 없다');
확인(!메뉴연결({ 종류: '판단', 분류: '빵', 이름: '', 메뉴: 가짜메뉴 }).로우없음, '이름이 비면 로우에 없음이 아니다');
var 대소 = 가짜메뉴.concat([{ 분류: '빵', 이름: 'Plain Bun' }]);
확인(메뉴연결({ 종류: '후보', 글: 'plain', 메뉴: 대소 }).length === 0, '연결표 밖 메뉴는 소문자로 찾지 않는다');
확인(메뉴연결({ 종류: '후보', 글: 'Plain', 메뉴: 대소 }).some(function (항) { return 항.이름 === 'Plain Bun'; }), '연결표 밖 메뉴는 적힌 글 그대로 찾는다');
var 분류메뉴들 = [
  { 분류: '시험분류', 이름: '시험메뉴' },
  { 분류: '시험분류', 이름: '다른메뉴' },
  { 분류: '다른분류', 이름: '시험메뉴' },
  { 분류: '스프레드', 이름: '시험스프레드' }
];
var 분류만 = 메뉴연결({ 종류: '후보', 글: '시험분류', 메뉴: 분류메뉴들 });
확인(분류만.length === 2 && 분류만[0].이름 === '시험메뉴' && 분류만[1].이름 === '다른메뉴' && 분류만.every(function (항) { return 항.분류 === '시험분류'; }), '분류 이름을 치면 그 분류의 메뉴가 나온다');
var 겹침 = 메뉴연결({ 종류: '후보', 글: '시험', 메뉴: 분류메뉴들 });
확인(겹침.filter(function (항) { return 항.분류 === '시험분류' && 항.이름 === '시험메뉴'; }).length === 1, '이름이 맞는 메뉴와 분류가 맞은 메뉴가 겹쳐도 한 번만 나온다');
확인(겹침[0].이름 === '시험메뉴' && 겹침[겹침.length - 1].이름 === '다른메뉴', '이름에 맞는 메뉴가 먼저고 분류만 맞는 메뉴는 뒤에 나온다');
확인(메뉴연결({ 종류: '후보', 글: '시험분류', 메뉴: [{ 분류: '시험분류', 이름: '다른메뉴' }] }).length > 0, '분류가 맞으면 후보가 있어 로우에 없음이 아니다');
확인(입력글.indexOf("이벤트.key === 'ArrowDown'") >= 0 && 입력글.indexOf('Math.min(고름 + 1') >= 0 && 입력글.indexOf('Math.max(고름 - 1, 0)') >= 0, '화살표는 후보 안에서 위아래로 움직이고 끝에서 멈춘다');
확인(입력글.indexOf("이벤트.key === 'Enter'") >= 0 && 입력글.indexOf('제안.children[고름].click()') >= 0 && 입력글.indexOf('!제안.children.length) return') >= 0, '엔터는 선택된 후보만 등록하고 후보가 없으면 등록하지 않는다');
확인(입력글.indexOf("이벤트.key === 'Escape'") >= 0 && 입력글.indexOf('isComposing') >= 0, 'Esc는 후보를 닫고 한글 조합 중 엔터는 등록하지 않는다');
확인(입력글.indexOf('.comphead{display:flex;flex-direction:column;gap:2px') >= 0 && 입력글.indexOf('.catgrid:empty{display:none}') >= 0 && 입력글.indexOf('.item > .suggest:empty{display:none}') >= 0 && 입력글.indexOf('.menufind + .suggest{margin-top:16px}') >= 0, '제품구성 제목과 안내 글은 붙이고 빈 칸은 높이를 차지하지 않는다');
확인(입력글.indexOf('제안.getBoundingClientRect()') >= 0 && 입력글.indexOf('칸.top - 목록.top') >= 0, '선택된 후보 위치는 목록 기준으로 계산한다');
확인(입력글.indexOf('function 목록열기') >= 0 && 입력글.indexOf('if (!유지 || 비었음) 목록열기()') >= 0 && 입력글.indexOf('else 선택보이기()') >= 0, '후보는 처음 열 때 창을 맞추고 화살표는 선택만 옮긴다');
var 선택함수 = 입력글.slice(입력글.indexOf('function 선택보이기'), 입력글.indexOf('function 목록열기'));
확인(선택함수.indexOf('scrollBy') < 0 && 선택함수.indexOf('maxHeight') < 0, '후보가 처음 나온 직후의 창 높이가 화살표를 누른 뒤와 같다');
var 열기함수 = 입력글.slice(입력글.indexOf('function 목록열기'), 입력글.indexOf('function 제안그리기'));
확인(열기함수.indexOf('document.activeElement === 입력') >= 0 && 열기함수.indexOf('scrollBy') > 열기함수.indexOf('document.activeElement === 입력'), '포커스 없는 줄의 후보 복원은 스크롤을 부르지 않는다');
확인(입력글.indexOf("입력.addEventListener('focus'") >= 0 && 입력글.indexOf('if (제안.children.length) 목록열기()') >= 0, '포커스 없이 복원된 줄에 포커스가 오면 창을 다시 맞춘다');
확인(입력글.indexOf('후보기억[index]') >= 0 && 입력글.indexOf('메뉴.이름 === 기억.이름 && 메뉴.분류 === 기억.분류') >= 0, '로우를 다시 그린 뒤에도 고르던 이름과 분류를 유지한다');
var 계산글 = 입력글.slice(입력글.indexOf('var 안전한계'), 입력글.indexOf('function 숫자안내'));
var 시간계산 = 입력글.slice(입력글.indexOf('function 입력값'), 입력글.indexOf('function 시간값'));
var 분류순서글 = 입력글.match(/var 분류순서 = \[[^\]]*\];/)[0];
var 양식도구 = new Function(분류순서글 + '\n' + 계산글 + '\n' + 시간계산 + '\nreturn { 금액미리보기: 금액미리보기, 견적서꾸미기: 견적서꾸미기, 행사시간표시: 행사시간표시 };')();
var 시험내용 = {
  부가세: '10',
  머리: { 고객명: '시험고객', 행사일자: '2026-12-21', 행사장소: '시험장소', 행사시간시작: '09:00', 행사시간끝: '14:30', 연락처: '01000000000', 메모: '시험메모', 도착시간: '08:00', 인원: '3', 담당자이름: '시험담당', 행사유형: '시험유형' },
  품목: [{ 내용: '시험도시락', 제품구성: [{ 분류: '시험', 이름: '시험메뉴', 개수: '2' }], 수량: '2', 단가: '1000' }],
  자유줄: [
    { 종류: '할인', 이름: '시험할인', 할인율: '10', 금액: '' },
    { 종류: '직접', 이름: '시험직접', 수량: '1', 단가: '500', 금액: '' }
  ],
  입금: { 상태: '입금', 금액: '999', 방법: '시험' }
};
var 복사 = JSON.parse(JSON.stringify(시험내용));
var 미리 = 양식도구.견적서꾸미기(시험내용);
var 합계 = 양식도구.금액미리보기(복사);
확인(미리.최종금액 === 합계.최종금액 && 미리.세액 === 합계.세액 && 미리.공급가액 === 합계.공급가액, '최종금액이 합계 칸과 같은 숫자다');
확인(미리.줄.map(function (줄) { return 줄.구분; }).join('|') === '견적|할인|직접' && 미리.줄[1].금액 < 0 && 미리.줄[0].구성.join(',') === '시험메뉴', '순서는 견적 줄, 할인(마이너스), 직접 입력 줄이다');
var 맞춤보기 = 양식도구.견적서꾸미기({
  부가세: '10',
  머리: 시험내용.머리,
  품목: [{ 내용: '출장케이터링', 제품구성: [{ 이름: '시험메뉴' }], 수량: '30', 단가: '44939' }],
  자유줄: [
    { 종류: '직접', 이름: '테이블대여', 수량: '1', 단가: '100000', 금액: '' },
    { 종류: '직접', 이름: '출장비', 수량: '1', 단가: '370000', 금액: '' }
  ],
  맞출금액: '2000000'
});
확인(맞춤보기.줄.length === 3 && 맞춤보기.줄[0].단가 === '44939' && 맞춤보기.줄[0].금액 === 1348182 && 맞춤보기.최종금액 === 2000000, '견적서 보기 첫 줄 금액만 맞추고 단가는 금액÷수량 정수다');
var 빈단가보기 = 양식도구.견적서꾸미기({
  부가세: '10',
  머리: 시험내용.머리,
  품목: [{ 내용: '출장케이터링', 제품구성: [{ 이름: '시험메뉴' }], 수량: '30', 단가: '' }],
  자유줄: [
    { 종류: '직접', 이름: '테이블대여', 수량: '1', 단가: '100000', 금액: '' },
    { 종류: '직접', 이름: '출장비', 수량: '1', 단가: '370000', 금액: '' },
    { 종류: '직접', 이름: '배송비', 수량: '1', 단가: '50000', 금액: '' }
  ],
  맞출금액: '2000000'
});
확인(빈단가보기.줄[0].단가 === '43272' && 빈단가보기.줄[0].금액 === 1298182 && 빈단가보기.최종금액 === 2000000, '맞출 때 견적서 보기 단가도 금액÷수량으로 채운다');
var 보기지움본 = {
  부가세: '10',
  머리: 시험내용.머리,
  품목: [{ 내용: '출장케이터링', 제품구성: [{ 이름: '시험메뉴' }], 수량: '30', 단가: '' }],
  자유줄: [
    { 종류: '직접', 이름: '테이블대여', 수량: '1', 단가: '100000', 금액: '' },
    { 종류: '직접', 이름: '출장비', 수량: '1', 단가: '370000', 금액: '' },
    { 종류: '직접', 이름: '배송비', 수량: '1', 단가: '50000', 금액: '' }
  ],
  맞출금액: '2000000'
};
양식도구.견적서꾸미기(보기지움본);
보기지움본.맞출금액 = '';
var 보기지움 = 양식도구.견적서꾸미기(보기지움본);
확인(보기지움.줄[0].단가 === '' && 보기지움.줄[0].금액 == null && 보기지움.최종금액 === 572000, '맞출 금액을 지우면 견적서 보기 단가와 금액도 비운다');
var 할인맞춤보기 = 양식도구.견적서꾸미기({
  부가세: '10',
  머리: 시험내용.머리,
  품목: [{ 내용: '출장케이터링', 제품구성: [{ 이름: '시험메뉴' }], 수량: '30', 단가: '81669' }],
  자유줄: [
    { 종류: '할인', 이름: '할인', 할인율: '10', 금액: '' },
    { 종류: '직접', 이름: '테이블대여', 수량: '2', 단가: '50000', 금액: '' },
    { 종류: '직접', 이름: '테이블대여 서비스', 수량: '1', 단가: '0', 금액: '' },
    { 종류: '직접', 이름: '출장비', 수량: '1', 단가: '370000', 금액: '' },
    { 종류: '직접', 이름: '배송비', 수량: '1', 단가: '50000', 금액: '' }
  ],
  맞출금액: '3000000'
});
확인(할인맞춤보기.줄[0].금액 === 2452526 && 할인맞춤보기.줄[0].단가 === '81750' && 할인맞춤보기.줄[1].금액 === -245253 && 할인맞춤보기.최종금액 === 3000000, '견적서 보기 할인 10%는 맞춘 뒤 견적 줄의 10%다');
확인(맞춤보기.줄.every(function (줄) { return 줄.구성.join(',').indexOf('맞춤') < 0 && 줄.구성.join(',').indexOf('단수조정') < 0; }) && 입력글.indexOf("칸('맞출 금액'") >= 0 && 입력글.indexOf('.matchrow[hidden]{display:none !important}') >= 0 && 입력글.indexOf("'금액 맞추기'") >= 0, '견적서 보기에는 맞춤 줄을 넣지 않고 화면만 금액 맞추기를 둔다');
확인(JSON.stringify(미리).indexOf('예약금') < 0 && JSON.stringify(미리).indexOf('999') < 0 && 미리.행사시간 === '오전 9:00 ~ 오후 2:30', '예약금이 안 나오고 행사시간은 시작과 끝이다');
var 창함수 = 입력글.slice(입력글.indexOf('function 견적서창열기'), 입력글.indexOf('function 되돌리기묻기'));
var 창키 = 입력글.slice(입력글.indexOf('function 견적서창키'), 입력글.indexOf('function 견적서창열기'));
확인(창함수.indexOf("닫기.textContent = '✕ 닫기'") >= 0 && 창함수.indexOf('견적서창닫기') >= 0 && 창키.indexOf("이벤트.key === 'Escape'") >= 0 && 창키.indexOf('견적서창닫기()') >= 0 && 창함수.indexOf("document.body.style.overflow = 'hidden'") >= 0, '닫기·Esc로 닫힌다');
var 가둠글 = 입력글.slice(입력글.indexOf('function 견적서수'), 입력글.indexOf('function 견적서칸'));
var 가둠 = new Function(가둠글 + '\nreturn { 견적서수: 견적서수, 견적서탭가둠: 견적서탭가둠 };')();
var 앞 = { 이름: '닫기' };
var 뒤 = { 이름: '끝' };
var 닫기함수 = 입력글.slice(입력글.indexOf('function 견적서보기포커스'), 입력글.indexOf('function 견적서창키'));
확인(가둠.견적서탭가둠(false, 뒤, [앞, 뒤]) === 앞 && 가둠.견적서탭가둠(true, 앞, [앞, 뒤]) === 뒤 && 가둠.견적서탭가둠(false, 앞, [앞, 뒤]) === null && 창함수.indexOf("setAttribute('inert', '')") >= 0 && 닫기함수.indexOf("removeAttribute('inert')") >= 0 && 창함수.indexOf("aria-modal") >= 0 && 창함수.indexOf("aria-label', '견적서'") >= 0 && 창함수.indexOf('닫기.focus()') >= 0 && 닫기함수.indexOf('견적서 보기') >= 0, '창이 열린 동안 포커스가 창 안에 갇히고 닫으면 풀린다');
확인(가둠.견적서수('0.5') === '0.5' && 가둠.견적서수('1000.5') === '1,000.5' && 가둠.견적서수('1,000.5') === '1,000.5' && 창함수.indexOf('견적서수(항목.수량)') >= 0 && 창함수.indexOf('견적서수(항목.단가)') >= 0 && 창함수.indexOf('견적서돈(항목.금액)') >= 0, '소수 수량·단가가 반올림 없이 표시된다');
var 안내함수 = 입력글.slice(입력글.indexOf('function 안내지우기'), 입력글.indexOf('function 화면안붙이기'));
var 전환됨 = ['로그인그리기', '견적목록그리기', '견적화면', '메인그리기', '불러오는중'].every(function (이름) {
  var 시작 = 입력글.indexOf('function ' + 이름);
  return 입력글.slice(시작, 시작 + 180).indexOf('안내지우기()') >= 0;
});
확인(안내함수.indexOf('견적서창닫기()') >= 0 && 전환됨 && 닫기함수.indexOf("textContent === '견적서 보기'") >= 0, '화면 전환 함수가 견적서창닫기를 부른다');
var 이름묶음 = new Function(입력글.slice(입력글.indexOf('function 문서이름정리'), 입력글.indexOf('function 도장위치')) + '\nreturn { 견적서파일이름: 견적서파일이름, 문서제목: 문서제목 };')();
var 이름함수 = 이름묶음.견적서파일이름;
확인(이름함수({ 고객명: '시험고객', 행사일자: '2026-12-21' }, 'png') === '견적서_시험고객_2026-12-21.png', '파일 이름은 견적서_고객명_행사일자다');
확인(이름함수({ 고객명: '', 행사일자: '' }, 'jpg') === '견적서.jpg' && 이름함수({ 고객명: '시험/고객', 행사일자: '2026:12\n01' }, 'png') === '견적서_시험고객_20261201.png', '빈 칸은 빼고 파일 이름에 못 쓰는 글자는 지운다');
확인(이름묶음.문서제목('견적서') === '견 적 서' && 이름함수({ 고객명: '시험고객', 행사일자: '2026-12-21' }, 'png', '견적서') === '견적서_시험고객_2026-12-21.png', '견적서 이름은 띄운 제목과 견적서 파일 이름이다');
확인(이름묶음.문서제목('거래명세서') === '거 래 명 세 서' && 이름함수({ 고객명: '시험고객', 행사일자: '2026-12-21' }, 'jpg', '거래명세서') === '거래명세서_시험고객_2026-12-21.jpg', '거래명세서 이름은 띄운 제목과 거래명세서 파일 이름이다');
확인(이름묶음.문서제목('INVOICE') === 'INVOICE' && 이름함수({ 고객명: '시험고객', 행사일자: '2026-12-21' }, 'png', 'INVOICE') === 'INVOICE_시험고객_2026-12-21.png', 'INVOICE는 띄우지 않고 파일 이름도 INVOICE다');
확인(이름묶음.문서제목('기타') === '견 적 서' && 이름함수({ 고객명: '시험고객', 행사일자: '2026-12-21' }, 'png', '기타') === '견적서_시험고객_2026-12-21.png', '허용 밖 문서 이름은 견적서로 보인다');
확인(창함수.indexOf("createTextNode('문서 이름')") >= 0 && 창함수.indexOf("제목.textContent = 문서제목(문서선택.value)") >= 0 && 창함수.indexOf('문서이름반영(견적편집.내용.문서이름, 문서선택.value, 초안예약)') >= 0, '문서 이름을 고르면 제목이 바뀌고 내용에 남는다');
var 반영함수 = new Function(입력글.slice(입력글.indexOf('function 문서이름정리'), 입력글.indexOf('function 문서제목')) + '\nreturn 문서이름반영;')();
var 초안횟수 = 0;
var 바뀐이름 = 반영함수('견적서', 'INVOICE', function () { 초안횟수 += 1; });
확인(바뀐이름.이름 === 'INVOICE' && 바뀐이름.예약 === true && 초안횟수 === 1 && 입력글.indexOf('setTimeout(초안쓰기, 1000)') >= 0, '문서 이름을 바꾸면 1초 뒤 초안 저장을 예약한다');
var 같은이름 = 반영함수('INVOICE', 'INVOICE', function () { 초안횟수 += 1; });
확인(같은이름.이름 === 'INVOICE' && 같은이름.예약 === false && 초안횟수 === 1, '문서 이름이 그대로면 초안을 다시 저장하지 않는다');
var 도장자리 = new Function(입력글.slice(입력글.indexOf('function 도장위치'), 입력글.indexOf('function 도장알파')) + '\nreturn 도장위치;')();
var 표너비 = 856;
var 자리 = 도장자리(표너비);
확인(Math.abs(자리.지름 / 표너비 - 0.0722) < 1e-9 && Math.abs(자리.가로중심 / 표너비 - 0.031) < 1e-9 && Math.abs(자리.세로올림 / 표너비 - 0.0087) < 1e-9, '도장 지름과 가로·세로 중심이 표 너비 비율을 지킨다');
확인(입력글.indexOf('대표자줄.appendChild(도장그림)') >= 0 && 입력글.indexOf('grid-template-columns:1fr 286px') >= 0 && 입력글.indexOf('grid-template-columns:106px 180px') >= 0 && 입력글.indexOf("라벨 === '고객명'") >= 0, '오른쪽 머리 칸은 106px와 180px이고 도장은 대표자 줄에 있다');
확인(입력글.indexOf('.preview-head{display:grid;grid-template-columns:1fr 286px;gap:8px 16px;margin-bottom:0;align-items:start;font-size:13px;line-height:1.35}') >= 0 && 입력글.indexOf('.preview-head .preview-pair b{font-size:13px;font-weight:700;line-height:1.35;text-align:center}') >= 0 && 입력글.indexOf('.preview-head .preview-pair span{font-size:13px;font-weight:400;line-height:1.35;white-space:pre-line}') >= 0 && 입력글.indexOf('.preview-biz .biz-rep{min-height:30px;margin:0 0 12px}') >= 0 && 입력글.indexOf('font-size:10.5px') < 0 && 입력글.indexOf('font-size:9.5px') < 0, '머리 라벨은 모두 굵게, 값은 모두 보통이고 글자 크기가 같다');
확인(입력글.indexOf('.preview-pair{display:grid;grid-template-columns:108px 1fr;gap:4px 8px;align-items:center;margin:0;min-height:44px;padding:6px 0;box-sizing:border-box}') >= 0 && 입력글.indexOf('.preview-biz .preview-pair{position:relative;grid-template-columns:106px 180px;gap:0;margin:0;min-height:40px;') >= 0 && 입력글.indexOf('.preview-head .preview-pair:has(b.gray){min-height:30px;margin:0 0 12px;padding:0}') >= 0 && 입력글.indexOf('.preview-table th,.preview-table td{border:1px solid #404040;padding:12px 14px;') >= 0 && 입력글.indexOf('.preview-table tr{height:44px}') >= 0 && 입력글.indexOf('.preview-table .left{line-height:1.7}') >= 0 && 입력글.indexOf('.preview-note{margin:18px 0 10px;font-weight:700}') >= 0 && 입력글.indexOf("if (!메모.textContent) 메모.hidden = true") >= 0 && 입력글.indexOf('.preview-noline{width:150px;height:1px;background:#404040;margin:6px 0 61px}') >= 0 && 입력글.indexOf('.preview-title{margin:0 0 65px;text-align:center;font-size:32px;font-weight:400;text-decoration:underline;text-underline-offset:6px}') >= 0, '왼쪽 머리 줄은 최소 44px, 오른쪽은 40px, 회색 줄 아래는 12px이다');
확인(입력글.indexOf('function 고객명사이맞춤') >= 0 && 입력글.indexOf('고객명사이맞춤();') >= 0 && 입력글.indexOf('.preview-pair span.center{text-align:left}') >= 0, '견적서 보기 고객명 값은 대표자 이름과 같은 간격으로 왼쪽에 둔다');
var 탭노드 = new Function(입력글.slice(입력글.indexOf('function 견적서탭노드'), 입력글.indexOf('function 견적서파일이름')) + '\nreturn 견적서탭노드;')();
var 탭목록 = 탭노드({ querySelectorAll: function () {
  return [
    { disabled: false, textContent: '이미지 저장 (PNG)' },
    { disabled: false, textContent: '이미지 저장 (JPG)' },
    { disabled: false, textContent: '닫기' }
  ];
} });
확인(탭목록.length === 3 && 탭목록[0].textContent === '이미지 저장 (PNG)' && 탭목록[1].textContent === '이미지 저장 (JPG)', '새 버튼이 포커스 가두기 목록에 들어간다');
var 막음 = 창함수.slice(창함수.indexOf('if (!도장통함.캐시 || !도장통함.캐시.됨)'), 창함수.indexOf('견적서내려받기'));
확인(막음.indexOf('return') >= 0 && 창함수.indexOf('도장을 불러오지 못했습니다') >= 0 && 창함수.indexOf('버튼.disabled = true') >= 0, '도장 실패 때 저장 막기');
확인(창함수.indexOf("파일단추('구글시트 열기', 'sheet')") >= 0 && 창함수.indexOf("파일단추('엑셀 저장'") < 0 && 창함수.indexOf("파일단추('PDF 저장', 'pdf')") >= 0 && 창함수.indexOf("window.open('', '_blank')") >= 0 && 입력글.indexOf("요청('견적 파일'") >= 0 && 입력글.indexOf('링크.download = 이름') >= 0, '구글시트 열기와 PDF 저장이 있고 엑셀 저장 문구는 없다');
확인(창함수.indexOf("빈창.document.title = '구글시트 준비 중'") >= 0 && 창함수.indexOf('구글시트를 만들고 있습니다. 10~20초 걸릴 수 있어요. 이 창을 닫지 말고 기다려 주세요.') >= 0 && 창함수.indexOf('catch (e) {}') >= 0 && 창함수.indexOf('빈창.location.href = res.주소') >= 0 && 창함수.indexOf('빈창.close()') >= 0, '구글시트를 만드는 동안 빈 창에 안내를 쓰고 실패하면 닫는다');
var 창선언 = {};
var 선언식 = /(?:var|let|const)\s+([A-Za-z0-9_\u3131-\uD7A3]+)/g;
var 선언맞음;
while ((선언맞음 = 선언식.exec(창함수))) 창선언[선언맞음[1]] = true;
var 인자식 = /function\s*(?:[A-Za-z0-9_\u3131-\uD7A3]+)?\s*\(([^)]*)\)/g;
while ((선언맞음 = 인자식.exec(창함수))) 선언맞음[1].split(',').forEach(function (이름) { 이름 = 이름.trim(); if (이름) 창선언[이름] = true; });
var 붙임없는 = [];
var 붙임식 = /\.appendChild\(\s*([A-Za-z_\u3131-\uD7A3][A-Za-z0-9_\u3131-\uD7A3]*)\s*\)/g;
while ((선언맞음 = 붙임식.exec(창함수))) if (!창선언[선언맞음[1]]) 붙임없는.push(선언맞음[1]);
확인(붙임없는.length === 0 && 창함수.indexOf('파일줄.appendChild(시트열기)') >= 0, '견적서 보기 창에서 붙이는 변수는 모두 그 함수 안에서 선언된다');
확인(창함수.indexOf('버튼.disabled = !!견적편집.읽기전용') >= 0 && 입력글.indexOf('이전 버전에서는 파일을 받을 수 없습니다.') >= 0, '이전 버전을 보는 중에는 엑셀과 PDF 저장을 잠근다');
var 판단함수 = new Function(입력글.slice(입력글.indexOf('function 파일요청판단'), 입력글.indexOf('function 견적파일받기')) + '\nreturn 파일요청판단;')();
var 실패응답 = 판단함수({ 실패: true, message: '저장하지 못했습니다.' });
var 번호없음 = 판단함수({});
var 정상응답 = 판단함수({ 내부번호: 'A1' });
var 받기글 = 입력글.slice(입력글.indexOf('function 견적파일받기'), 입력글.indexOf('function 견적서창열기'));
확인(실패응답.요청 === false && 실패응답.문구 === '저장하지 못했습니다.' && 번호없음.요청 === false && 정상응답.요청 === true && 정상응답.내부번호 === 'A1' && 받기글.indexOf('판단.내부번호') >= 0 && 받기글.indexOf('|| 견적편집.내부번호') < 0, '저장이 실패하거나 내부번호가 없으면 파일 요청을 하지 않는다');
var 도장글 = 입력글.slice(입력글.indexOf('function 도장통만들기'), 입력글.indexOf('var 도장통함'));
var 도장도구 = new Function(도장글 + '\nreturn { 도장통만들기: 도장통만들기, 도장비우기: 도장비우기, 도장요청시작: 도장요청시작, 도장응답적용: 도장응답적용 };')();
var 세션상자 = { 값: 1 };
var 통 = 도장도구.도장통만들기();
var 첫요청 = 도장도구.도장요청시작(통, 세션상자);
도장도구.도장응답적용(통, 첫요청.세션, true, 'fake', 세션상자.값);
도장도구.도장비우기(통, 세션상자);
var 다시 = 도장도구.도장요청시작(통, 세션상자);
확인(다시.다시 === true && 다시.세션 !== 첫요청.세션 && !(통.캐시 && 통.캐시.됨), '도장을 받은 뒤 로그아웃하면 다시 열 때 서버에 새로 요청한다');
var 늦은 = 도장도구.도장응답적용(통, 첫요청.세션, true, 'late', 세션상자.값);
확인(늦은.버림 === true && !(통.캐시 && 통.캐시.됨), '로그아웃 전에 보낸 늦은 응답은 새 세션 캐시에 들어가지 않는다');
var 실패응답 = 도장도구.도장응답적용(통, 다시.세션, false, '', 세션상자.값);
확인(실패응답.캐시 === false && !(통.캐시 && 통.캐시.됨), '새 요청이 실패하면 이미지 저장이 막히고 경고가 뜬다');
var 판단함수 = new Function(입력글.slice(입력글.indexOf('function 응답판단'), 입력글.indexOf('function 요청')) + '\nreturn 응답판단;')();
var 가진토큰 = '새토큰';
var 화면바뀜 = false;
function 토큰반영(판단) {
  if (판단.버림) return;
  if (판단.토큰저장) 가진토큰 = '이전토큰';
  if (판단.토큰삭제) { 가진토큰 = ''; 화면바뀜 = true; }
}
var 늦은성공 = 판단함수(1, 2, { ok: true, 토큰: '이전토큰' });
토큰반영(늦은성공);
확인(늦은성공.버림 === true && 가진토큰 === '새토큰' && 화면바뀜 === false, '이전 세션의 늦은 성공 응답은 새 토큰을 바꾸지 않는다');
var 늦은만료 = 판단함수(1, 2, { ok: false, error: 'expired' });
토큰반영(늦은만료);
확인(늦은만료.버림 === true && 늦은만료.토큰삭제 === false && 가진토큰 === '새토큰' && 화면바뀜 === false, '이전 세션의 늦은 만료 응답은 새 토큰을 지우지 않는다');
var 정상 = 판단함수(2, 2, { ok: true, 토큰: '갱신토큰' });
확인(정상.버림 === false && 정상.토큰저장 === true && 정상.토큰삭제 === false, '같은 세션의 정상 응답은 토큰을 갱신한다');
var 재시도함수 = new Function(입력글.slice(입력글.indexOf('function 재시도판단'), 입력글.indexOf('function 요청')) + '\nreturn 재시도판단;')();
var 계정바꿈 = 재시도함수(1, 2, true, false);
확인(계정바꿈.나감 === false && 계정바꿈.버림 === true, '재시도 대기 중 계정이 바뀌면 예약된 재시도는 나가지 않는다');
var 같은세션 = 재시도함수(2, 2, true, false);
확인(같은세션.나감 === true && 같은세션.버림 === false, '같은 세션에서는 읽기 요청을 한 번 다시 보낸다');
확인(창함수.indexOf("빈.colSpan = 2") >= 0 && 창함수.indexOf("className = 'blank'") >= 0 && 입력글.indexOf('.preview-final .label{background:#ffff00}') >= 0 && 입력글.indexOf('.preview-sum td.blank{border-top:none;border-right:none;border-bottom:none') >= 0, '합계 왼쪽은 안쪽 선이 없고 노란색은 최종금액 라벨만이다');
확인(입력글.indexOf('function 로그인그리기') >= 0 && 입력글.slice(입력글.indexOf('function 로그인그리기'), 입력글.indexOf('function 로그인그리기') + 220).indexOf('도장세션비우기()') >= 0, '로그인 화면으로 돌아가면 도장 세션을 비운다');
확인(창함수.indexOf("견적서칸(왼쪽, '행사장소'") < 창함수.indexOf("견적서칸(왼쪽, '도착시간'") && 창함수.indexOf("견적서칸(왼쪽, '도착시간'") < 창함수.indexOf("견적서칸(왼쪽, '행사시간'") && 창함수.indexOf('행사유형') < 0 && 창함수.indexOf('전달방식') < 0 && 창함수.indexOf('예약금') < 0 && 창함수.indexOf('입금') < 0 && 창함수.indexOf("견적서칸(왼쪽, '소속'") < 0 && 창함수.indexOf("견적서칸(왼쪽, '직함'") < 0 && 창함수.indexOf("견적서칸(왼쪽, '주차가능여부'") < 0, '견적서 보기는 행사장소와 행사시간 사이에 도착시간을 두고 소속·직함·주차·행사유형·전달방식·예약금은 없다');
var 동작 = 입력글.slice(입력글.indexOf("단추(조회, '배송 견적 문의'"), 입력글.indexOf('function 견적서돈'));
확인(동작.indexOf("단추(조회, '견적서 보기', 'btn sub line-strong', function () { 견적서창열기(); })") >= 0 && 동작.indexOf("단추(조회, '견적서 보기', 'btn sub line-strong', function () { 견적서창열기(); })") < 동작.indexOf('if (!견적편집.읽기전용)'), '견적서 보기는 잠긴 견적에서도 열린다');
확인(동작.indexOf("단추(조회, '배송 견적 문의', 'btn sub line-strong', 배송문의보내기)") >= 0 && 동작.indexOf("단추(조회, '배송 견적 문의', 'btn sub line-strong', 배송문의보내기)") < 동작.indexOf("단추(조회, '견적서 보기', 'btn sub line-strong', function () { 견적서창열기(); })") && 동작.indexOf("단추(조회, '견적서 보기', 'btn sub line-strong', function () { 견적서창열기(); })") < 동작.indexOf('if (!견적편집.읽기전용)') && 입력글.indexOf("요청('견적 배송문의'") >= 0, '배송 견적 문의 단추는 견적서 보기보다 앞에 있고 미입금과 입금과 최종확정과 잠긴 견적에서도 보인다');

var 자리빵 = 화면.로우읽기.입구({
  종류: '자리',
  분류: '빵',
  분류행: [['빵', '시험빵'], ['빵', '시험빵둘'], ['밥', '시험밥']]
});
확인(자리빵.자리 === 8, '새 빵 메뉴는 빵 묶음 바로 다음에 넣는다');
var 자리새분류 = 화면.로우읽기.입구({
  종류: '자리',
  분류: '국',
  분류행: [['빵', '시험빵'], ['밥', '시험밥']]
});
확인(자리새분류.자리 === 8, '없는 분류는 메뉴 맨 아래에 넣는다');

var 가짜줄 = [['빵', '시험빵'], ['밥', '시험밥']];
var 가짜시트 = {
  넣은: [],
  getLastRow: function () { return 5 + 가짜줄.length; },
  getRange: function (행, 열, 행수, 열수) {
    var 시트 = this;
    if (행 === 'B2:K2' || (행 === 2 && 열 == null)) {
      return { getDisplayValues: function () { return [['시험종류']]; } };
    }
    if (typeof 행 === 'string') {
      return { getDisplayValues: function () { return [['시험종류']]; } };
    }
    return {
      getDisplayValues: function () {
        var 결과 = [];
        for (var i = 0; i < 행수; i++) {
          var 줄 = 가짜줄[행 - 6 + i] || ['', ''];
          결과.push([줄[0] || '', 줄[1] || '', 줄[2] || 줄[0] || '', 줄[3] || '', 줄[4] || '']);
        }
        return 결과;
      },
      setValues: function (값) {
        시트.넣은.push({ 자리: 행, 값: 값[0] });
        var 이전제작 = 가짜줄[행 - 6] && !시트.방금넣음 ? (가짜줄[행 - 6][4] || '') : '';
        var 다음 = [값[0][0], 값[0][1], 값[0][2] || 값[0][0], 값[0][3] || '', 이전제작];
        if (시트.방금넣음 || !가짜줄[행 - 6]) 가짜줄.splice(행 - 6, 0, 다음);
        else 가짜줄[행 - 6] = 다음;
        시트.방금넣음 = false;
      },
      setValue: function (값) {
        if (!가짜줄[행 - 6]) return;
        가짜줄[행 - 6][열 - 2] = 값;
      }
    };
  },
  insertRowsBefore: function () { 가짜시트.방금넣음 = true; },
  insertRowsAfter: function () {},
  deleteRows: function (자리, 수) { 가짜줄.splice(자리 - 6, 수); }
};
var 추가됨 = 화면.로우읽기.입구({ 종류: '추가', 이름: '새시험빵', 분류: '빵', 전처리: '밀가루' }, { 시트: 가짜시트, 잠금없음: true });
확인(추가됨.됨 && 추가됨.이름 === '새시험빵' && 가짜시트.넣은[0].자리 === 7 && 가짜시트.넣은[0].값.join('|') === '빵|새시험빵|빵|밀가루', '새 메뉴는 같은 분류 묶음 끝에 분류와 이름과 전처리를 넣는다');
확인(추가됨.메뉴.some(function (메뉴) { return 메뉴.이름 === '새시험빵' && 메뉴.전처리 === '밀가루'; }), '넣은 전처리는 다시 읽은 목록에 있다');
var 고침 = 화면.로우읽기.입구({ 종류: '고치기', 이전이름: '새시험빵', 이름: '새시험빵', 분류: '빵', 전처리: '버터' }, { 시트: 가짜시트, 잠금없음: true });
확인(고침.됨 && 고침.전처리 === '버터' && 가짜줄.some(function (줄) { return 줄[1] === '새시험빵' && 줄[3] === '버터'; }), '메뉴 이름과 분류는 두고 전처리만 고칠 수 있다');
var 지움 = 화면.로우읽기.입구({ 종류: '지우기', 이름: '새시험빵' }, { 시트: 가짜시트, 잠금없음: true });
확인(지움.됨 && !가짜줄.some(function (줄) { return 줄[1] === '새시험빵'; }), '메뉴 줄을 로우에서 지운다');
확인(추가됨.메뉴.some(function (메뉴) { return 메뉴.이름 === '새시험빵' && 메뉴.분류 === '빵'; }), '넣은 메뉴는 다시 읽은 목록에 있다');
var 같은메뉴 = 화면.로우읽기.입구({ 종류: '추가', 이름: '시험밥', 분류: '밥' }, { 시트: 가짜시트, 잠금없음: true });
확인(같은메뉴.됨 === false && 같은메뉴.이유 === '같은 이름의 메뉴가 있습니다.', '같은 이름은 로우에 다시 넣지 않는다');
var 빈분류 = 화면.로우읽기.입구({ 종류: '추가', 이름: '다른메뉴', 분류: '' }, { 시트: 가짜시트, 잠금없음: true });
확인(빈분류.됨 === false && 빈분류.이유 === '분류를 골라 주세요.', '분류가 없으면 넣지 않는다');
확인(입력글.indexOf("요청('로우 메뉴 추가'") >= 0 && 입력글.indexOf("빈칸.textContent = '분류'") >= 0 && 입력글.indexOf('분류 고르기') < 0 && 입력글.indexOf("이름 !== '스프레드'") >= 0 && 입력글.indexOf("등록열기.textContent = '새 메뉴 등록'") >= 0 && 입력글.indexOf("등록닫기.textContent = '닫기'") >= 0 && 입력글.indexOf('등록상자.hidden = true') >= 0 && 입력글.indexOf('등록상자.hidden = 없음알림.hidden') < 0 && 입력글.indexOf('등록줄.appendChild(등록분류)') >= 0 && 입력글.indexOf('전처리 재료') >= 0 && 입력글.indexOf("id=\"menuBtn\"") >= 0 && 입력글.indexOf('.newmenu-row select{flex:0 0 7.6rem') >= 0, '견적서에서 분류와 전처리를 적어 새 메뉴를 등록하고 메뉴 관리가 있다');
확인(입력글.indexOf('id="menuAddOpen"') >= 0 && 입력글.indexOf('새메뉴 추가') >= 0 && 입력글.indexOf('id="menuFind"') >= 0 && 입력글.indexOf("수정.textContent = '수정'") >= 0 && 입력글.indexOf("삭제.textContent = '삭제'") >= 0 && 입력글.indexOf("고치기.textContent = '고치기'") < 0 && 입력글.indexOf('메뉴 이름을 검색하거나 분류를 고르세요.') >= 0, '메뉴 관리는 검색한 메뉴만 보여 주고 수정과 삭제를 둔다');
확인(입력글.indexOf('.dock{') >= 0 && 입력글.indexOf('position:static;width:100%') >= 0 && 입력글.indexOf('position:fixed;left:0;right:0;bottom:0') < 0 && 입력글.indexOf('<div id="quotePay"></div>') >= 0 && 입력글.indexOf('id="quoteActions"') > 입력글.indexOf('<div id="quotePay"></div>') && 입력글.indexOf('.dock-actions{display:flex;flex-direction:column;gap:12px;min-width:0}') >= 0 && 입력글.indexOf('.action-row{display:flex;flex-wrap:wrap;gap:8px;min-width:0}') >= 0 && 입력글.indexOf('1fr 1.15fr 1fr 0.8fr') < 0, '견적서 보기와 최종확정 줄은 금액 창 아래에서 함께 스크롤되고 단추가 넘치면 줄을 바꾼다');

// 견적서 화면, 저장 견적서, 작업지시서의 메뉴 순서가 같은지 본다.
(function () {
  var vm = require('vm');
  function 읽기(이름) {
    var 방 = { console: console };
    vm.createContext(방);
    vm.runInContext(require('fs').readFileSync(require('path').join(__dirname, '..', 'apps-script', 이름), 'utf8'), 방);
    return 방;
  }
  var 구성 = [['빵', '빵1'], ['핑거푸드', '핑1'], ['디저트', '디1'], ['과일', '과1'], ['음료', '음1'], ['', '빈1'], ['핑거', '핑2'], ['새분류', '새1'], ['스프레드', '스1'], ['이유식', '유1'], ['핑거푸드', '핑3']]
    .map(function (짝) { return { 분류: 짝[0], 이름: 짝[1] }; });
  var 기대 = '빵1,핑1,핑2,핑3,스1,디1,과1,음1,유1,빈1,새1';
  var 원본 = JSON.stringify(구성);
  var 화면순 = 양식도구.견적서꾸미기({ 머리: {}, 품목: [{ 제품구성: 구성, 수량: '1', 단가: '1000' }] }).줄[0].구성.join(',');
  확인(화면순 === 기대, '견적서 화면은 메뉴를 분류끼리 모은다: ' + 화면순);
  확인(JSON.stringify(구성) === 원본, '보여 주기만 하고 저장 내용의 순서는 바꾸지 않는다');
  var 시트원문 = require('fs').readFileSync(require('path').join(__dirname, '..', 'apps-script', '견적시트.js'), 'utf8');
  var 시트조각 = 시트원문.slice(시트원문.indexOf('var 분류순서'), 시트원문.indexOf('function 양식채우기'));
  var 시트순 = new Function(시트조각 + 'return 분류순메뉴;')()(구성).map(function (m) { return m.이름; }).join(',');
  확인(시트순 === 기대, '저장 견적서도 같은 순서다: ' + 시트순);
  var 지시 = 읽기('지시서.js').지시서.입구({ 종류: '계획', 내용: { 머리: { 고객명: '테스트순서', 행사일자: '2026-12-26' }, 품목: [{ 제품구성: 구성, 수량: '1' }] }, 종류행: [] });
  var 지시순 = 지시.표[0].메뉴.map(function (m) { return m.보이는이름; }).join(',');
  확인(지시순 === 기대, '작업지시서도 같은 순서다: ' + 지시순);
})();

if (실패) {
  console.error('실패 ' + 실패);
  process.exit(1);
}
console.log('모두 통과');
