/**
 * 웹 입구
 *
 * 화면은 doPost 하나만 부른다.
 * 다른 블록은 각 입구로만 부른다.
 *
 * 팀장님이 한 번 등록하는 스크립트 속성 (값은 코드에 없다)
 *   견적서_비밀번호_admin
 * 처음 요청 때 서버가 해시로 바꾸고 이 속성은 지운다.
 * 견적서_관리자해시, 견적서_관리자소금, 견적서_사람은 서버가 채운다.
 * 견적서_토큰비밀은 비밀번호가 아니다.
 * 견적서_배송연결비밀, 견적서_배송웹앱은 배송견적 연결용이며 값은 스크립트 속성에만 둔다.
 */

var 토큰속성 = '견적서_토큰비밀';
var 사람속성 = '견적서_사람';
var 관리자원문 = '견적서_비밀번호_admin';
var 관리자해시 = '견적서_관리자해시';
var 관리자소금 = '견적서_관리자소금';
var 가입열쇠 = '견적서_가입횟수';

function doGet() {
  return json_({ ok: true, service: '견적서' });
}

function doPost(e) {
  var res;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    res = 처리(req, 기본의존());
  } catch (err) {
    res = { ok: false, error: 'error', message: '요청을 처리하지 못했습니다.' };
  }
  return json_(res);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function 로그인실패키(이름) {
  var s = String(이름 == null ? '' : 이름);
  var hex = '';
  for (var i = 0; i < s.length; i++) {
    hex += ('0000' + s.charCodeAt(i).toString(16)).slice(-4);
  }
  return ('견적서_로그인실패_' + hex).slice(0, 250);
}

function 기본의존() {
  return {
    지금: function () { return Date.now(); },
    속성읽기: function (키) {
      return PropertiesService.getScriptProperties().getProperty(키);
    },
    속성쓰기: function (키, 값) {
      PropertiesService.getScriptProperties().setProperty(키, String(값));
    },
    속성지우기: function (키) {
      PropertiesService.getScriptProperties().deleteProperty(키);
    },
    해시: function (값, 소금) {
      return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(값), String(소금)));
    },
    소금: function () { return Utilities.getUuid(); },
    서명: function (본문) {
      var props = PropertiesService.getScriptProperties();
      var 비밀 = props.getProperty(토큰속성);
      if (!비밀) {
        비밀 = Utilities.getUuid() + Utilities.getUuid();
        props.setProperty(토큰속성, 비밀);
      }
      return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(본문), 비밀));
    },
    부르기: function (주소, 본문) {
      var 응답 = UrlFetchApp.fetch(주소, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(본문),
        muteHttpExceptions: true,
        followRedirects: true
      });
      try { return JSON.parse(응답.getContentText() || '{}'); } catch (e) { return { ok: false }; }
    },
    실패횟수: function (이름) {
      return Number(CacheService.getScriptCache().get(로그인실패키(이름)) || 0);
    },
    실패기록: function (이름, n) {
      CacheService.getScriptCache().put(로그인실패키(이름), String(n), 600);
    },
    실패지움: function (이름) {
      CacheService.getScriptCache().remove(로그인실패키(이름));
    },
    가입횟수: function () {
      return Number(CacheService.getScriptCache().get(가입열쇠) || 0);
    },
    가입기록: function (n) {
      CacheService.getScriptCache().put(가입열쇠, String(n), 600);
    },
    잠시: function () { Utilities.sleep(800); }
  };
}

function 실패응답(code, message) {
  return { ok: false, error: code, message: message };
}

function 사람저장(의존) {
  return {
    읽기: function () { return 의존.속성읽기(사람속성); },
    쓰기: function (글) { 의존.속성쓰기(사람속성, 글); },
    해시: 의존.해시,
    소금: 의존.소금,
    횟수: 의존.가입횟수,
    횟수기록: 의존.가입기록,
    실패횟수: 의존.실패횟수,
    관리자해시: function () { return 의존.속성읽기(관리자해시); },
    관리자소금: function () { return 의존.속성읽기(관리자소금); }
  };
}

function 관리자준비(의존) {
  var 원문 = 의존.속성읽기(관리자원문);
  var 해시 = 의존.속성읽기(관리자해시);
  if (원문 && !해시) {
    var 만든 = 비밀번호.입구({
      종류: '만들기',
      값: 원문,
      해시함수: 의존.해시,
      소금함수: 의존.소금
    });
    if (만든.됨) {
      의존.속성쓰기(관리자해시, 만든.해시);
      의존.속성쓰기(관리자소금, 만든.소금);
    }
  }
  if (원문) 의존.속성지우기(관리자원문);
}

function 사람찾기(의존, 이름) {
  var 기록 = 사람.입구({ 종류: '찾기', 이름: 이름 }, 사람저장(의존));
  if (!기록.있음 || 기록.상태 !== '승인') return { 있음: false };
  return {
    있음: true,
    이름: 기록.이름,
    화면: 기록.화면,
    상태: 기록.상태,
    관리자: !!기록.관리자,
    표식: 기록.표식
  };
}

function 토큰다시(이름, 의존, 만료유지, 표식) {
  var 발급 = 세션.입구({
    종류: '발급',
    이름: 이름,
    지금: 의존.지금(),
    만료유지: 만료유지,
    표식: 표식,
    서명: 의존.서명
  });
  return 발급.됨 ? 발급.토큰 : '';
}

function 들어온사람(의존, 토큰) {
  var 세션결과 = 세션.입구({
    종류: '확인',
    토큰: 토큰,
    지금: 의존.지금(),
    서명: 의존.서명,
    찾기: function (이름) { return 사람찾기(의존, 이름); }
  });
  if (!세션결과.됨) {
    if (세션결과.만료) return { 실패: '만료' };
    if (세션결과.다시) return { 실패: '다시' };
    return { 실패: '없음' };
  }
  return { 사람: 세션결과.사람, 만료: 세션결과.만료, 표식: 세션결과.표식 };
}

function 처리(req, 의존) {
  req = req || {};
  의존 = 의존 || {};
  var 받은때 = Date.now();
  관리자준비(의존);
  var action = String(req.action || '');
  if (action === '로그인') return 로그인처리(req, 의존);
  if (action === '가입 신청') return 가입처리(req, 의존);
  if (action === '배송비 확인' || action === '배송비 반영') return 배송비연결처리(req, 의존);
  if (action === '품목특이 반영') return 품목특이연결처리(req, 의존);
  if (action === '최신 반영') return 최신정보연결처리(req, 의존);
  if (action === '지시서 반영') return 지시서연결처리(req, 의존);

  var 입장 = 들어온사람(의존, req.토큰);
  if (!입장.사람) {
    if (입장.실패 === '만료') return 실패응답('expired', '밤 12시가 지나 로그아웃되었습니다. 다시 로그인해 주세요.');
    if (입장.실패 === '다시') return 실패응답('auth', '다시 로그인해 주세요.');
    return 실패응답('auth', '로그인이 필요합니다. 로그인 화면에서 다시 들어가 주세요.');
  }
  var 사람기록 = 입장.사람;

  if (action === '메인') {
    return 메인응답(사람기록, 의존, 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식));
  }
  if (action === '금액이 있는 견적서 화면') {
    if (typeof 견적서화면 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
    var 열림 = 견적서화면.입구(사람기록);
    if (!열림.열림) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
    return {
      ok: true,
      이름: 사람기록.이름,
      화면: 열림.화면,
      비어있음: true,
      토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
    };
  }
  if (action === '승인 목록' || action === '승인' || action === '거절' || action === '화면 권한' || action === '삭제') {
    if (typeof 승인 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
    var 종류 = action === '승인 목록' ? '목록' : (action === '화면 권한' ? '화면' : action);
    var 결과 = 승인.입구({
      종류: 종류,
      사람: 사람기록,
      이름: req.이름,
      화면: req.화면
    }, 사람저장(의존));
    if (!결과.됨 && 결과.이유 === 'forbidden') return 실패응답('forbidden', '관리자만 이 화면을 열 수 있습니다.');
    if (!결과.됨) return 실패응답('bad', '처리하지 못했습니다. 다시 눌러 주세요.');
    var 응답 = { ok: true, 토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식) };
    if (결과.목록) 응답.목록 = 결과.목록;
    if (결과.사람) 응답.사람 = 결과.사람;
    return 응답;
  }
  if (action === '로우 읽기') return 로우읽기처리(사람기록, 의존, 입장);
  if (action === '로우 메뉴') return 로우메뉴처리(사람기록, 의존, 입장);
  if (action === '로우 메뉴 추가') return 로우메뉴추가처리(사람기록, req, 의존, 입장);
  if (action === '로우 메뉴 고치기') return 로우메뉴고치기처리(사람기록, req, 의존, 입장);
  if (action === '로우 메뉴 지우기') return 로우메뉴지우기처리(사람기록, req, 의존, 입장);
  if (action === '도장') return 도장처리(사람기록, 의존, 입장);
  if (action === '견적 파일') return 견적파일처리(사람기록, req, 의존, 입장);
  if (action === '지시서 만들기') return 지시서만들기처리(사람기록, req, 의존, 입장);
  if (action === '지시서 비교') return 지시서갱신처리(사람기록, req, 의존, 입장, '비교');
  if (action === '지시서 덮어쓰기') return 지시서갱신처리(사람기록, req, 의존, 입장, '덮어쓰기');
  if (action === '지시서 확인') return 지시서확인처리(사람기록, req, 의존, 입장);
  if (action === '지시서 삭제') return 지시서삭제처리(사람기록, req, 의존, 입장);
  if (action === '견적 삭제') return 견적삭제처리(사람기록, req, 의존, 입장, false);
  if (action === '견적과 지시서 삭제') return 견적삭제처리(사람기록, req, 의존, 입장, true);
  if (action.indexOf('견적 ') === 0) return 견적처리(action, req, 사람기록, 의존, 입장, 받은때);
  return 실패응답('bad', '알 수 없는 요청입니다.');
}

function 로우읽기처리(사람기록, 의존, 입장) {
  if (사람기록.이름 !== 'admin') return 실패응답('forbidden', '관리자만 이 화면을 열 수 있습니다.');
  if (typeof 로우읽기 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 결과 = 로우읽기.입구({ 종류: '읽기' }, 의존.로우값 ? { 값읽기: 의존.로우값 } : null);
  if (!결과.됨) return 실패응답('read', 결과.이유 || '로우 시트를 읽지 못했습니다.');
  return {
    ok: true,
    종류: 결과.종류,
    분류: 결과.분류,
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 메뉴권한있음(사람기록) {
  var 견적 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (견적.허용) return true;
  var 메뉴 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '메뉴 관리' });
  return !!메뉴.허용;
}

function 로우메뉴처리(사람기록, 의존, 입장) {
  if (!메뉴권한있음(사람기록)) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 로우읽기 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 결과 = 로우읽기.입구({ 종류: '읽기' }, 의존.로우값 ? { 값읽기: 의존.로우값 } : null);
  if (!결과.됨) return 실패응답('read', 결과.이유 || '로우 시트를 읽지 못했습니다.');
  return {
    ok: true,
    종류: 결과.종류,
    메뉴: 결과.메뉴 || [],
    분류줄: 결과.분류줄 || [],
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 로우메뉴추가처리(사람기록, req, 의존, 입장) {
  if (!메뉴권한있음(사람기록)) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 로우읽기 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 결과 = 로우읽기.입구({ 종류: '추가', 이름: req && req.이름, 분류: req && req.분류, 전처리: req && req.전처리 }, {
    값읽기: 의존.로우값,
    메뉴추가: 의존.메뉴추가,
    시트: 의존.로우시트,
    잠금없음: !!의존.메뉴추가 || !!의존.로우시트
  });
  if (!결과.됨) return 실패응답('bad', 결과.이유 || '메뉴를 넣지 못했습니다.');
  return {
    ok: true,
    이름: 결과.이름,
    분류: 결과.분류,
    전처리: 결과.전처리 || '',
    종류: 결과.종류,
    메뉴: 결과.메뉴 || [],
    분류줄: 결과.분류줄 || [],
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 로우메뉴고치기처리(사람기록, req, 의존, 입장) {
  if (!메뉴권한있음(사람기록)) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 로우읽기 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 결과 = 로우읽기.입구({
    종류: '고치기',
    이전이름: req && req.이전이름,
    이름: req && req.이름,
    분류: req && req.분류,
    전처리: req && req.전처리
  }, {
    값읽기: 의존.로우값,
    시트: 의존.로우시트,
    잠금없음: !!의존.로우시트
  });
  if (!결과.됨) return 실패응답('bad', 결과.이유 || '메뉴를 고치지 못했습니다.');
  return {
    ok: true,
    이름: 결과.이름,
    분류: 결과.분류,
    전처리: 결과.전처리 || '',
    종류: 결과.종류,
    메뉴: 결과.메뉴 || [],
    분류줄: 결과.분류줄 || [],
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 로우메뉴지우기처리(사람기록, req, 의존, 입장) {
  if (!메뉴권한있음(사람기록)) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 로우읽기 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 결과 = 로우읽기.입구({ 종류: '지우기', 이름: req && req.이름 }, {
    값읽기: 의존.로우값,
    시트: 의존.로우시트,
    잠금없음: !!의존.로우시트
  });
  if (!결과.됨) return 실패응답('bad', 결과.이유 || '메뉴를 지우지 못했습니다.');
  return {
    ok: true,
    이름: 결과.이름,
    종류: 결과.종류,
    메뉴: 결과.메뉴 || [],
    분류줄: 결과.분류줄 || [],
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 도장처리(사람기록, 의존, 입장) {
  var 허용 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (!허용.허용) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 도장 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 결과 = 도장.입구({}, {
    파일읽기: 의존.도장읽기,
    인코드: 의존.도장인코드
  });
  if (!결과.됨) return 실패응답('read', '도장 파일을 읽지 못했습니다.');
  return {
    ok: true,
    base64: 결과.base64,
    mime: 결과.mime,
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 견적저장소(의존) {
  if (의존 && 의존.보관읽기) {
    return {
      잠그기: 의존.잠그기,
      읽기: 의존.읽기,
      붙이기: 의존.붙이기,
      행고치기: 의존.행고치기,
      칸고치기: 의존.칸고치기,
      행지우기: 의존.행지우기,
      지금: 의존.보관지금 || 의존.지금,
      새키: 의존.새키
    };
  }
  if (typeof 보관시트 === 'undefined') return null;
  return 보관시트.입구({ 종류: '의존' });
}

function 배송비연결처리(req, 의존) {
  if (typeof 배송연결 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  var 결과 = 배송연결.입구({
    종류: req.action === '배송비 반영' ? '반영' : '확인',
    비밀: req.비밀,
    내부번호: req.내부번호,
    연락처: req.연락처,
    행사일: req.행사일,
    배송비: req.배송비,
    확인: req.확인,
    출발시간: req.출발시간,
    출발확인: req.출발확인
  }, {
    속성읽기: 의존.속성읽기,
    견적저장: 저장,
    보관입구: function (요청, 저장소) { return 보관.입구(요청, 저장소); }
  });
  if (결과 && 결과.ok && req.action === '배송비 반영') {
    목록기억지우기();
    if (typeof 견적시트 !== 'undefined' && 결과.내용) {
      var 옮김 = 견적시트.입구({
        종류: '확정',
        내부번호: 결과.내부번호,
        내용: 결과.내용,
        상태: 결과.상태
      }, 의존.견적시트 || {});
      if (옮김 && !옮김.됨 && 옮김.이유 !== '건너뜀' && 옮김.이유 !== '행사일') 결과.시트반영 = false;
    }
    delete 결과.내용;
  }
  return 결과;
}

function 최신정보연결처리(req, 의존) {
  if (typeof 배송연결 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  var 결과 = 배송연결.입구({
    종류: '최신',
    비밀: req.비밀,
    내부번호: req.내부번호,
    연락처: req.연락처,
    행사일: req.행사일,
    머리: req.머리,
    배송비: req.배송비,
    출발시간: req.출발시간,
    확인: req.확인,
    출발확인: req.출발확인
  }, {
    속성읽기: 의존.속성읽기,
    견적저장: 저장,
    보관입구: function (요청, 저장소) { return 보관.입구(요청, 저장소); },
    지시서입구: function (요청) {
      if (typeof 지시서 === 'undefined') return { 됨: false, 이유: '작업지시서를 열지 못했습니다.' };
      return 지시서부르기(요청, 의존);
    }
  });
  if (결과 && 결과.ok) {
    목록기억지우기();
    if (typeof 견적시트 !== 'undefined' && 결과.내용) {
      var 옮김 = 견적시트.입구({
        종류: '확정',
        내부번호: 결과.내부번호,
        내용: 결과.내용,
        상태: 결과.상태
      }, 의존.견적시트 || {});
      if (옮김 && !옮김.됨 && 옮김.이유 !== '건너뜀' && 옮김.이유 !== '행사일') 결과.시트반영 = false;
    }
    delete 결과.내용;
  }
  return 결과;
}

// 배송견적 화면의 창에서 고른 것만 작업지시서에 덮어쓴다. 로그인 대신 두 프로그램의 연결 비밀을 확인한다.
function 지시서연결처리(req, 의존) {
  if (typeof 배송연결 === 'undefined' || typeof 보관 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  return 배송연결.입구({ 종류: '지시서', 비밀: req.비밀, 내부번호: req.내부번호, 고른: req.고른 }, {
    속성읽기: 의존.속성읽기,
    견적저장: 저장,
    보관입구: function (요청, 저장소) { return 보관.입구(요청, 저장소); },
    지시서입구: function (요청) {
      if (typeof 지시서 === 'undefined') return { 됨: false, 이유: '작업지시서를 열지 못했습니다.' };
      return 지시서부르기(요청, 의존);
    }
  });
}

function 품목특이연결처리(req, 의존) {
  if (typeof 배송연결 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  var 결과 = 배송연결.입구({
    종류: '메모',
    비밀: req.비밀,
    내부번호: req.내부번호,
    연락처: req.연락처,
    행사일: req.행사일,
    품목특이사항: req.품목특이사항
  }, {
    속성읽기: 의존.속성읽기,
    견적저장: 저장,
    보관입구: function (요청, 저장소) { return 보관.입구(요청, 저장소); }
  });
  if (결과 && 결과.ok) 목록기억지우기();
  return 결과;
}

function 견적이유(이유) {
  if (이유 === '없음') return 실패응답('bad', '견적서를 찾지 못했습니다.');
  if (이유 === '날짜') return 실패응답('bad', '행사일자를 입력해 주세요.');
  if (이유 === '입력') return 실패응답('bad', '입력한 내용을 확인해 주세요.');
  if (이유 === '한도') return 실패응답('bad', '그날 견적 번호가 가득 찼습니다. 관리자에게 알려 주세요.');
  if (이유 === '폴더') return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  return 실패응답('error', '요청을 처리하지 못했습니다.');
}

function 견적파일처리(사람기록, req, 의존, 입장) {
  var 허용 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (!허용.허용) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 견적시트 === 'undefined' || typeof 보관 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  var 열림 = 보관.입구({ 종류: '열기', 내부번호: req.내부번호 }, 저장);
  if (!열림.됨) return 견적이유(열림.이유);
  var 결과 = 견적시트.입구({
    종류: '파일',
    내부번호: 열림.내부번호,
    내용: 열림.내용,
    확장: req.확장
  }, 의존.견적시트 || {});
  if (!결과.됨) return 견적이유(결과.이유);
  return {
    ok: true,
    base64: 결과.base64,
    mime: 결과.mime,
    주소: 결과.주소,
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

var 목록기억초 = 300;
var 목록기억열쇠 = '견적서_목록';
var 목록기억한도 = 90000;

function 목록기억칸() {
  try {
    if (typeof CacheService === 'undefined' || !CacheService.getScriptCache) return null;
    return CacheService.getScriptCache();
  } catch (e) {
    return null;
  }
}

function 목록기억지우기() {
  var 칸 = 목록기억칸();
  if (!칸) return;
  try { 칸.remove(목록기억열쇠); } catch (e) { /* 기억 지우기 실패는 다음 읽기로 넘긴다 */ }
}

function 목록기억읽기() {
  var 칸 = 목록기억칸();
  if (!칸) return null;
  try {
    var 글 = 칸.get(목록기억열쇠);
    if (!글) return null;
    var 값 = JSON.parse(글);
    if (!값 || Object.prototype.toString.call(값.목록) !== '[object Array]') return null;
    return 값.목록;
  } catch (e) {
    return null;
  }
}

function 목록기억쓰기(목록) {
  var 칸 = 목록기억칸();
  if (!칸) return;
  try {
    var 글 = JSON.stringify({ 목록: 목록 || [] });
    if (글.length > 목록기억한도) return;
    칸.put(목록기억열쇠, 글, 목록기억초);
  } catch (e) { /* 기억이 안 되면 다음에도 시트를 읽는다 */ }
}

function 읽기재기(저장, 기록) {
  return {
    잠그기: 저장.잠그기,
    읽기: function (탭) {
      var 때 = Date.now();
      var 값 = 저장.읽기(탭);
      기록.읽기ms += Date.now() - 때;
      return 값;
    },
    붙이기: 저장.붙이기,
    행고치기: 저장.행고치기,
    칸고치기: 저장.칸고치기,
    지금: 저장.지금,
    새키: 저장.새키
  };
}

function 지시서만들기처리(사람기록, req, 의존, 입장) {
  var 허용 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (!허용.허용) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 지시서 === 'undefined' || typeof 보관 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  var 연 = 보관.입구({ 종류: '열기', 내부번호: req && req.내부번호, 사람이름: 사람기록.이름 }, 저장);
  if (!연.됨) return 견적이유(연.이유);
  if (연.상태 !== '최종확정') return 실패응답('bad', '최종확정한 견적서에서만 지시서를 만들 수 있습니다.');
  var 잠금 = null;
  if (!의존.지시서잠금없음) {
    잠금 = LockService.getScriptLock();
    잠금.waitLock(20000);
  }
  var 결과;
  try {
    결과 = 지시서.입구({
      종류: '만들기',
      내용: 연.내용,
      시트번호: 연.지시서번호,
      확인함: !!(req && req.확인함),
      출발확인: !!(req && req.출발확인),
      선택: req && req.선택
    }, 의존.지시서 || {});
    if (결과 && 결과.됨 && 결과.시트번호 && String(연.지시서번호 || '') !== String(결과.시트번호)) {
      var 견적 = 저장.읽기('견적서') || [];
      var 곳 = -1;
      var i;
      for (i = 0; i < 견적.length; i++) if (String(견적[i][0]) === String(연.내부번호)) 곳 = i;
      if (곳 >= 0) 저장.칸고치기('견적서', 곳, 16, String(결과.시트번호));
      목록기억지우기();
    }
  } catch (오류) {
    결과 = { 됨: false, 이유: '지시서를 만들지 못했습니다. 다시 눌러 주세요.' + (오류 && 오류.message ? ' (이유: ' + String(오류.message).slice(0, 160) + ')' : '') };
  } finally {
    if (잠금) 잠금.releaseLock();
  }
  if (!결과 || !결과.됨) return 실패응답('bad', (결과 && 결과.이유) || '지시서를 만들지 못했습니다.');
  return {
    ok: true,
    이미: !!결과.이미,
    시트번호: 결과.시트번호 || '',
    탭이름: 결과.탭이름 || '',
    주소: 결과.주소 || '',
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

// 이미 만든 지시서와 견적서가 다른 곳을 알려 주거나(비교), 고른 것만 덮어쓴다(덮어쓰기).
function 지시서갱신처리(사람기록, req, 의존, 입장, 종류) {
  var 준비 = 견적권한저장(사람기록, 의존);
  if (준비.실패) return 준비.실패;
  if (typeof 지시서 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 연 = 보관.입구({ 종류: '열기', 내부번호: req && req.내부번호, 사람이름: 사람기록.이름 }, 준비.저장);
  if (!연.됨) return 견적이유(연.이유);
  var 결과 = 연.지시서번호
    ? 지시서부르기({ 종류: 종류, 내용: 연.내용, 시트번호: 연.지시서번호, 고른: req && req.고른 }, 의존)
    : { 됨: false, 없음: true };
  if (결과 && 결과.없음) {
    if (연.지시서번호) {
      지시서번호비우기(준비.저장, 연.내부번호);
      목록기억지우기();
    }
    return { ok: true, 지시서없음: true, 토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식) };
  }
  if (!결과 || !결과.됨) return 실패응답('bad', (결과 && 결과.이유) || '작업지시서를 고치지 못했습니다.');
  return {
    ok: true,
    항목: 결과.항목 || [],
    바꾼: 결과.바꾼 || [],
    탭이름: 결과.탭이름 || '',
    주소: 결과.주소 || '',
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 지시서부르기(요청, 의존) {
  var 잠금 = null;
  try {
    if (!의존.지시서잠금없음) {
      잠금 = LockService.getScriptLock();
      잠금.waitLock(20000);
    }
    return 지시서.입구(요청, 의존.지시서 || {});
  } catch (오류) {
    return { 됨: false, 이유: '작업지시서를 고치지 못했습니다. 다시 눌러 주세요.' };
  } finally {
    if (잠금) 잠금.releaseLock();
  }
}

function 견적권한저장(사람기록, 의존) {
  var 허용 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (!허용.허용) return { 실패: 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.') };
  if (typeof 보관 === 'undefined') return { 실패: 실패응답('error', '요청을 처리하지 못했습니다.') };
  var 저장 = 견적저장소(의존);
  if (!저장) return { 실패: 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.') };
  return { 저장: 저장 };
}

function 지시서확인처리(사람기록, req, 의존, 입장) {
  var 준비 = 견적권한저장(사람기록, 의존);
  if (준비.실패) return 준비.실패;
  if (typeof 지시서 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 연 = 보관.입구({ 종류: '열기', 내부번호: req && req.내부번호, 사람이름: 사람기록.이름 }, 준비.저장);
  if (!연.됨) return 견적이유(연.이유);
  var 고객 = 연.내용 && 연.내용.머리 ? String(연.내용.머리.고객명 || '') : '';
  if (!연.지시서번호) {
    return { ok: true, 고객: 고객, 지시서없음: true, 토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식) };
  }
  var 살핌 = 지시서.입구({ 종류: '살피기', 시트번호: 연.지시서번호 }, 의존.지시서 || {});
  if (!살핌.됨 && String(살핌.이유 || '').indexOf('찾지 못했습니다') >= 0) {
    지시서번호비우기(준비.저장, 연.내부번호);
    목록기억지우기();
    return { ok: true, 고객: 고객, 탭없음: true, 지시서없음: true, 토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식) };
  }
  if (!살핌.됨) return 실패응답('bad', 살핌.이유 || '작업지시서를 찾지 못했습니다.');
  return {
    ok: true,
    고객: 고객,
    탭이름: 살핌.탭이름 || '',
    스케줄있음: !!살핌.스케줄있음,
    시트번호: 살핌.시트번호 || '',
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 지시서삭제처리(사람기록, req, 의존, 입장) {
  var 준비 = 견적권한저장(사람기록, 의존);
  if (준비.실패) return 준비.실패;
  if (typeof 지시서 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 연 = 보관.입구({ 종류: '열기', 내부번호: req && req.내부번호, 사람이름: 사람기록.이름 }, 준비.저장);
  if (!연.됨) return 견적이유(연.이유);
  if (!연.지시서번호) return 실패응답('bad', '연결된 작업지시서가 없습니다.');
  var 잠금 = null;
  if (!의존.지시서잠금없음) {
    잠금 = LockService.getScriptLock();
    잠금.waitLock(20000);
  }
  var 결과;
  try {
    결과 = 지시서.입구({ 종류: '지우기', 시트번호: 연.지시서번호 }, 의존.지시서 || {});
    if (결과 && 결과.됨) {
      var 견적 = 준비.저장.읽기('견적서') || [];
      var 곳 = -1;
      var i;
      for (i = 0; i < 견적.length; i++) if (String(견적[i][0]) === String(연.내부번호)) 곳 = i;
      if (곳 >= 0) 준비.저장.칸고치기('견적서', 곳, 16, '');
      목록기억지우기();
    }
  } catch (오류) {
    결과 = { 됨: false, 이유: '작업지시서를 지우지 못했습니다. 다시 눌러 주세요.' };
  } finally {
    if (잠금) 잠금.releaseLock();
  }
  if (!결과 || !결과.됨) return 실패응답('bad', (결과 && 결과.이유) || '작업지시서를 지우지 못했습니다.');
  return {
    ok: true,
    탭이름: 결과.탭이름 || '',
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 지시서번호비우기(저장, 내부번호) {
  var 견적 = 저장.읽기('견적서') || [];
  var 곳 = -1;
  var i;
  for (i = 0; i < 견적.length; i++) if (String(견적[i][0]) === String(내부번호)) 곳 = i;
  if (곳 >= 0) 저장.칸고치기('견적서', 곳, 16, '');
}

function 죽은지시서번호맞추기(저장, 행들, 의존) {
  if (typeof 지시서 === 'undefined' || !저장 || !행들) return;
  var 번호들 = [];
  var i;
  for (i = 0; i < 행들.length; i++) {
    var 번호 = String((행들[i] && 행들[i].지시서번호) || '').trim();
    if (번호) 번호들.push(번호);
  }
  if (!번호들.length) return;
  var 살핌;
  try {
    살핌 = 지시서.입구({ 종류: '살아있는번호', 시트번호: 번호들 }, (의존 && 의존.지시서) || {});
  } catch (오류) {
    return;
  }
  if (!살핌 || !살핌.됨) return;
  var 살아 = {};
  var 산 = 살핌.번호 || [];
  for (i = 0; i < 산.length; i++) 살아[String(산[i])] = true;
  var 지움 = false;
  for (i = 0; i < 행들.length; i++) {
    var 항 = 행들[i];
    if (!항) continue;
    var 지금 = String(항.지시서번호 || '').trim();
    if (!지금 || 살아[지금]) continue;
    항.지시서번호 = '';
    지시서번호비우기(저장, 항.내부번호);
    지움 = true;
  }
  if (지움) 목록기억지우기();
}

function 견적삭제처리(사람기록, req, 의존, 입장, 지시서도) {
  var 준비 = 견적권한저장(사람기록, 의존);
  if (준비.실패) return 준비.실패;
  var 연 = 보관.입구({ 종류: '열기', 내부번호: req && req.내부번호, 사람이름: 사람기록.이름 }, 준비.저장);
  if (!연.됨) return 견적이유(연.이유);
  var 잠금 = null;
  if (!의존.지시서잠금없음) {
    잠금 = LockService.getScriptLock();
    잠금.waitLock(20000);
  }
  try {
    if (지시서도 && 연.지시서번호) {
      if (typeof 지시서 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
      var 지시결과 = 지시서.입구({ 종류: '지우기', 시트번호: 연.지시서번호 }, 의존.지시서 || {});
      if (!지시결과.됨 && String(지시결과.이유 || '').indexOf('찾지 못했습니다') < 0) {
        return 실패응답('bad', 지시결과.이유 || '작업지시서를 지우지 못했습니다.');
      }
      지시서번호비우기(준비.저장, 연.내부번호);
    }
    if (typeof 견적시트 !== 'undefined') {
      var 파일결과;
      try {
        파일결과 = 견적시트.입구({ 종류: '지우기', 내부번호: 연.내부번호 }, 의존.견적시트 || {});
      } catch (파일오류) {
        파일결과 = { 됨: false };
      }
      if (파일결과 && !파일결과.됨) return 실패응답('bad', '견적서 파일을 지우지 못했습니다.');
    }
    var 삭제 = 보관.입구({ 종류: '삭제', 내부번호: 연.내부번호, 사람이름: 사람기록.이름 }, 준비.저장);
    if (!삭제.됨) return 견적이유(삭제.이유);
    목록기억지우기();
    return {
      ok: true,
      고객: 삭제.고객 || '',
      토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
    };
  } finally {
    if (잠금) 잠금.releaseLock();
  }
}

function 견적처리(action, req, 사람기록, 의존, 입장, 받은때) {
  var 시작 = 받은때 || Date.now();
  var 허용 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (!허용.허용) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  var 확인끝 = Date.now();
  if (typeof 보관 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  if (action === '견적 배송문의') return 견적배송문의(req, 사람기록, 의존, 입장);
  var 종류 = { '견적 목록': '목록', '견적 열기': '열기', '견적 저장': '저장', '견적 이력': '이력보기', '견적 되돌리기': '되돌리기', '견적 보냄': '보냄' }[action];
  if (!종류) return 실패응답('bad', '알 수 없는 요청입니다.');
  if (종류 === '목록') {
    var 읽기시작 = Date.now();
    var 기억목록 = 목록기억읽기();
    var 읽기끝 = Date.now();
    if (기억목록) {
      죽은지시서번호맞추기(저장, 기억목록, 의존);
      return {
        ok: true,
        됨: true,
        목록: 기억목록,
        시간: { 기억사용: true, 확인ms: 확인끝 - 시작, 읽기ms: 읽기끝 - 읽기시작, 정리ms: 0, 합계ms: Date.now() - 시작 },
        토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
      };
    }
  }
  var 읽기록 = { 읽기ms: 0 };
  var 정리시작 = Date.now();
  var 결과 = 보관.입구({
    종류: 종류,
    내부번호: req.내부번호,
    버전: req.버전,
    상태: req.상태,
    내용: req.내용,
    사람이름: 사람기록.이름
  }, 종류 === '목록' ? 읽기재기(저장, 읽기록) : 저장);
  var 정리끝 = Date.now();
  if (!결과.됨) {
    if (종류 === '저장' || 종류 === '되돌리기' || 종류 === '보냄' || 종류 === '목록') 목록기억지우기();
    return 견적이유(결과.이유);
  }
  if (종류 === '저장' || 종류 === '되돌리기' || 종류 === '보냄') 목록기억지우기();
  if (종류 === '목록') 죽은지시서번호맞추기(저장, 결과.목록, 의존);
  if (종류 === '열기') 죽은지시서번호맞추기(저장, [결과], 의존);
  // 저장하면 이미 연결된 배송견적 건(문의·의뢰·완료)도 같이 바꾼다. 작업지시서는 「지시서 생성·저장」을 눌렀을 때만 고친다.
  // 연결된 건이 없으면 새로 만들지 않는다. 새 견적문의는 「배송 견적 문의」 단추로만 만든다.
  if (종류 === '저장') 저장뒤반영(결과, 저장, 의존);
  if (종류 === '목록') {
    목록기억지우기();
    목록기억쓰기(결과.목록);
    결과.시간 = {
      기억사용: false,
      확인ms: 확인끝 - 시작,
      읽기ms: 읽기록.읽기ms,
      정리ms: Math.max(0, (정리끝 - 정리시작) - 읽기록.읽기ms),
      합계ms: Date.now() - 시작
    };
  }
  if (typeof 견적시트 !== 'undefined') {
    var 옮김 = 견적시트.입구({
      종류: (종류 === '저장' && req.되돌림 && 결과.상태 !== '최종확정') ? '되돌림' : '확정',
      내부번호: 결과.내부번호,
      내용: req.내용,
      상태: 결과.상태
    }, 의존.견적시트 || {});
    if (옮김 && 옮김.이유 === '행사일') 결과.확정보류 = true;
    else if (옮김 && !옮김.됨 && 옮김.이유 !== '건너뜀') {
      결과.파일이동실패 = true;
      결과.월 = '';
      결과.탭 = '';
    } else if (옮김 && 옮김.됨 && 옮김.월) {
      결과.월 = 옮김.월;
      결과.탭 = 옮김.탭 || 결과.탭;
    }
  }
  결과.ok = true;
  결과.토큰 = 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식);
  return 결과;
}

// 견적서 저장이 끝난 뒤 부른다. 실패해도 저장은 그대로 두고, 결과.배송반영에 알림만 남긴다.
function 저장뒤반영(결과, 저장, 의존) {
  var 열림 = null;
  try {
    열림 = 보관.입구({ 종류: '열기', 내부번호: 결과.내부번호 }, 저장);
  } catch (오류) {
    열림 = null;
  }
  if (!열림 || !열림.됨) return;
  if (typeof 배송연결 !== 'undefined' && !의존.저장배송반영없음) {
    try {
      var 배송 = 배송연결.입구({ 종류: '저장반영', 내부번호: 결과.내부번호, 내용: 열림.내용 || {} }, {
        속성읽기: 의존.속성읽기,
        부르기: 의존.부르기
      });
      if (배송 && !배송.건너뜀 && !배송.없음) {
        결과.배송반영 = { 됨: !!배송.됨, 의뢰로돌림: !!배송.의뢰로돌림 };
      }
    } catch (오류) {
      결과.배송반영 = { 됨: false };
    }
  }
}

function 견적배송문의(req, 사람기록, 의존, 입장) {
  var 허용 = 권한.입구({ 종류: '화면', 사람: 사람기록, 화면: '금액이 있는 견적서 화면' });
  if (!허용.허용) return 실패응답('forbidden', '이 화면을 볼 권한이 없습니다. 관리자에게 알려 주세요.');
  if (typeof 보관 === 'undefined' || typeof 배송연결 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
  var 저장 = 견적저장소(의존);
  if (!저장) return 실패응답('error', '보관함을 열지 못했습니다. 관리자에게 알려 주세요.');
  var 내부번호 = String(req.내부번호 || '').trim();
  if (!내부번호) return 실패응답('bad', '견적서를 먼저 저장해 주세요.');
  var 열림 = 보관.입구({ 종류: '열기', 내부번호: 내부번호 }, 저장);
  if (!열림 || !열림.됨) return 견적이유(열림 && 열림.이유);
  var 문의 = 배송연결.입구({ 종류: '문의', 내부번호: 내부번호, 내용: 열림.내용 || {}, 확인: !!req.확인 }, {
    속성읽기: 의존.속성읽기,
    부르기: 의존.부르기
  });
  if (문의 && 문의.건너뜀) return 실패응답('bad', '고객 이름, 연락처, 행사일자 중 하나를 적어 주세요.');
  if (문의 && 문의.확인필요) {
    return {
      ok: true,
      확인필요: true,
      변경: 문의.변경 || [],
      토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
    };
  }
  if (!문의 || !문의.됨 || !문의.번호) return 실패응답('bad', '배송견적 견적문의를 만들지 못했습니다.');
  return {
    ok: true,
    배송문의번호: 문의.번호,
    의뢰로돌림: !!문의.의뢰로돌림,
    토큰: 토큰다시(사람기록.이름, 의존, 입장.만료, 입장.표식)
  };
}

function 대기수세기(의존) {
  var 목록 = 사람.입구({ 종류: '목록' }, 사람저장(의존));
  var 행 = (목록 && 목록.목록) || [];
  var 수 = 0;
  for (var i = 0; i < 행.length; i++) if (행[i].상태 === '승인대기') 수++;
  return 수;
}

function 메인응답(사람기록, 의존, 토큰) {
  var 관리자 = 사람기록.이름 === 'admin';
  return {
    ok: true,
    이름: 사람기록.이름,
    관리자: 관리자,
    화면: (사람기록.화면 || []).slice(),
    대기수: 관리자 ? 대기수세기(의존) : 0,
    토큰: 토큰 || 토큰다시(사람기록.이름, 의존)
  };
}

function 로그인처리(req, 의존) {
  var 결과 = 로그인.입구(
    { 이름: req.이름, 비밀번호: req.비밀번호 },
    사람저장(의존)
  );
  if (결과.잠김) return 실패응답('locked', '로그인을 여러 번 틀려 잠시 막혀 있습니다. 10분 뒤에 다시 해 주세요.');
  if (결과.대기) return 실패응답('pending', '아직 승인 전입니다. 관리자에게 알려 주세요.');
  if (!결과.됨) {
    var 횟수 = Number(의존.실패횟수 ? 의존.실패횟수(결과.이름) : 0) + 1;
    if (의존.실패기록) 의존.실패기록(결과.이름, 횟수);
    if (의존.잠시) 의존.잠시();
    return 실패응답('password', '이름 또는 비밀번호가 맞지 않습니다. 다시 입력해 주세요.');
  }
  if (의존.실패지움) 의존.실패지움(결과.이름);
  var 찾은 = 사람.입구({ 종류: '찾기', 이름: 결과.사람.이름 }, 사람저장(의존));
  return 메인응답(결과.사람, 의존, 토큰다시(결과.사람.이름, 의존, null, 찾은.표식));
}

function 가입처리(req, 의존) {
  var 결과 = 가입.입구(
    { 이름: req.이름, 비밀번호: req.비밀번호 },
    사람저장(의존)
  );
  if (!결과.됨) {
    if (결과.이유 === '제한') return 실패응답('limited', '신청이 너무 많습니다. 10분 뒤에 다시 눌러 주세요.');
    if (결과.이유 === '중복') return 실패응답('duplicate', '이미 신청한 이름입니다. 로그인하거나 관리자에게 알려 주세요.');
    if (결과.이유 === 'admin') return 실패응답('admin', '이 이름으로는 가입할 수 없습니다. 본인 이름으로 다시 적어 주세요.');
    if (결과.이유 === '한도') return 실패응답('full', '신청이 많아 지금은 받을 수 없습니다. 관리자에게 알려 주세요.');
    if (결과.이유 === '짧음') return 실패응답('short', '비밀번호는 4글자 이상으로 해 주세요.');
    return 실패응답('bad', '이름과 비밀번호를 입력해 주세요.');
  }
  return { ok: true, 상태: '승인대기' };
}
