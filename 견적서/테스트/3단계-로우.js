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
확인(글.indexOf('getDisplayValues') >= 0 && 글.indexOf("getRange('B2:K2')") >= 0 && 글.indexOf("getRange('B6:C277')") >= 0, '종류와 분류 범위만 읽는다');
확인(글.indexOf('setValue') < 0 && 글.indexOf('appendRow') < 0 && 글.indexOf('clear(') < 0, '로우 시트에 쓰는 호출이 없다');
확인(글.indexOf('getSheetByName') >= 0 && 글.indexOf("'로우'") >= 0, '로우 시트 이름으로만 연다');

var 화면글 = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
확인(화면글.indexOf('로우 읽기 시험') >= 0 && 화면글.indexOf("res && res.관리자 ? '<button class=\"btn sub\" id=\"rawBtn\"") >= 0, '로우 읽기 시험 단추는 관리자 화면에만 있다');

if (실패) {
  console.error('실패 ' + 실패);
  process.exit(1);
}
console.log('모두 통과');
