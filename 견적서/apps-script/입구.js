/**
 * 웹 입구
 *
 * 화면은 doPost 하나만 부른다.
 * 비밀번호는 스크립트 속성에서만 읽고, 다른 블록은 각 입구로만 부른다.
 * 견적서화면 블록이 없어도 로그인과 메인은 그대로 동작한다.
 *
 * 팀장님이 등록하는 스크립트 속성 (값은 코드에 없다)
 *   견적서_비밀번호_팀장님
 *   견적서_비밀번호_대표님
 * 견적서_토큰비밀은 비밀번호가 아니다. 처음 토큰을 만들 때 스크립트가 채운다.
 */

var 토큰속성 = '견적서_토큰비밀';

function 로그인실패키(이름) {
  var s = String(이름 == null ? '' : 이름);
  var hex = '';
  for (var i = 0; i < s.length; i++) {
    hex += ('0000' + s.charCodeAt(i).toString(16)).slice(-4);
  }
  return ('견적서_로그인실패_' + hex).slice(0, 250);
}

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

function 기본의존() {
  return {
    지금: function () { return Date.now(); },
    속성읽기: function (키) {
      return PropertiesService.getScriptProperties().getProperty(키);
    },
    서명: function (본문) {
      var props = PropertiesService.getScriptProperties();
      var 비밀 = props.getProperty(토큰속성);
      if (!비밀) {
        비밀 = Utilities.getUuid() + Utilities.getUuid();
        props.setProperty(토큰속성, 비밀);
      }
      return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(본문), 비밀));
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
    잠시: function () {
      Utilities.sleep(800);
    }
  };
}

function 실패응답(code, message) {
  return { ok: false, error: code, message: message };
}

function 토큰다시(이름, 의존) {
  var 발급 = 세션.입구({ 종류: '발급', 이름: 이름, 지금: 의존.지금(), 서명: 의존.서명 });
  return 발급.됨 ? 발급.토큰 : '';
}

function 들어온사람(의존, 토큰) {
  var 세션결과 = 세션.입구({
    종류: '확인',
    토큰: 토큰,
    지금: 의존.지금(),
    서명: 의존.서명
  });
  if (!세션결과.됨) return null;
  return {
    이름: 세션결과.사람.이름,
    화면: 세션결과.사람.화면,
    권한부여: !!세션결과.사람.권한부여
  };
}

function 처리(req, 의존) {
  req = req || {};
  의존 = 의존 || {};
  var action = String(req.action || '');
  if (action === '로그인') return 로그인처리(req, 의존);

  var 사람기록 = 들어온사람(의존, req.토큰);
  if (!사람기록) return 실패응답('auth', '로그인이 필요합니다.');

  if (action === '메인') {
    return { ok: true, 이름: 사람기록.이름, 토큰: 토큰다시(사람기록.이름, 의존) };
  }
  if (action === '금액이 있는 견적서 화면') {
    if (typeof 견적서화면 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
    var 열림 = 견적서화면.입구(사람기록);
    if (!열림.열림) return 실패응답('forbidden', '이 화면은 열 수 없습니다.');
    return {
      ok: true,
      이름: 사람기록.이름,
      화면: 열림.화면,
      비어있음: true,
      토큰: 토큰다시(사람기록.이름, 의존)
    };
  }
  if (action === '권한부여') {
    if (typeof 권한 === 'undefined') return 실패응답('error', '요청을 처리하지 못했습니다.');
    var 부여 = 권한.입구({ 종류: '부여', 사람: 사람기록 });
    if (!부여.허용) return 실패응답('forbidden', '권한 부여는 팀장님만 할 수 있습니다.');
    return 실패응답('later', '이번 단계에는 권한을 바꾸는 일이 없습니다.');
  }
  return 실패응답('bad', '알 수 없는 요청입니다.');
}

function 로그인처리(req, 의존) {
  var 결과 = 로그인.입구(
    { 이름: req.이름, 비밀번호: req.비밀번호 },
    { 속성읽기: 의존.속성읽기, 실패횟수: 의존.실패횟수 }
  );
  if (결과.잠김) {
    return 실패응답('locked', '로그인 시도가 너무 많습니다. 10분 뒤에 다시 해 주세요.');
  }
  if (!결과.됨) {
    var 횟수 = Number(의존.실패횟수 ? 의존.실패횟수(결과.이름) : 0) + 1;
    if (의존.실패기록) 의존.실패기록(결과.이름, 횟수);
    if (의존.잠시) 의존.잠시();
    return 실패응답('password', '이름 또는 비밀번호가 맞지 않습니다.');
  }
  if (의존.실패지움) 의존.실패지움(결과.이름);
  return { ok: true, 이름: 결과.사람.이름, 토큰: 토큰다시(결과.사람.이름, 의존) };
}
