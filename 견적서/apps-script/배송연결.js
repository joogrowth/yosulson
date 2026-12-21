/**
 * 견적서와 배송견적 연결
 *
 * 입구는 배송연결.입구 하나다.
 * 견적서를 저장하면 배송견적에 견적의뢰가 아니라 견적의뢰 전 단계인 견적문의를 만든다.
 * 배송견적 견적완료 화면이 보낸 금액은 견적서의 운송비 줄에 넣는다.
 * 출발시간은 견적서 칸이 아니라 내용에만 기억하고, 지시서 출발 칸에 쓴다.
 */
var 배송연결 = (function () {
  var 비밀속성 = '견적서_배송연결비밀';
  var 배송웹앱속성 = '견적서_배송웹앱';

  function 글(값) {
    return 값 == null ? '' : String(값);
  }

  function 숫자만(값) {
    return 글(값).replace(/\D/g, '');
  }

  function 비밀맞나(요청, 의존) {
    var 저장 = 글(의존.속성읽기 ? 의존.속성읽기(비밀속성) : '');
    var 받음 = 글(요청 && 요청.비밀);
    return !!저장 && 저장 === 받음;
  }

  function 배송비줄(내용) {
    var 줄들 = (내용 && 내용.자유줄) || [];
    var 옛 = null;
    for (var i = 0; i < 줄들.length; i++) {
      if (!줄들[i] || 줄들[i].종류 !== '직접') continue;
      var 이름 = 글(줄들[i].이름).trim();
      if (이름 === '운송비') return 줄들[i];
      if (이름 === '배송비' && !옛) 옛 = 줄들[i];
    }
    return 옛;
  }

  function 현재배송비(내용) {
    var 줄 = 배송비줄(내용);
    if (!줄) return '';
    if (줄.단가 !== '' && 줄.단가 != null) return 글(줄.단가);
    return 글(줄.금액);
  }

  function 배송비넣기(내용, 금액) {
    내용.자유줄 = 내용.자유줄 || [];
    var 줄 = 배송비줄(내용);
    if (!줄) {
      줄 = { 종류: '직접', 이름: '운송비', 수량: '1', 단가: String(금액), 금액: String(금액) };
      내용.자유줄.push(줄);
    } else {
      줄.이름 = '운송비';
      줄.수량 = '1';
      줄.단가 = String(금액);
      줄.금액 = String(금액);
    }
    (내용.자유줄 || []).forEach(function (항목) {
      if (!항목 || 항목.종류 !== '직접') return;
      var 수량 = Number(String(항목.수량 == null ? '' : 항목.수량).replace(/,/g, ''));
      var 단가 = Number(String(항목.단가 == null ? '' : 항목.단가).replace(/,/g, ''));
      if (!isFinite(수량) || !isFinite(단가)) return;
      항목.금액 = String(Math.round(수량 * 단가));
    });
    return 내용;
  }

  function 금액읽기(값) {
    var 글값 = 글(값).replace(/,/g, '').trim();
    if (!/^\d+$/.test(글값)) return null;
    var 수 = Number(글값);
    if (!isFinite(수) || 수 < 0) return null;
    return 수;
  }

  function 날짜(값) {
    var 글값 = 글(값).trim();
    var 점 = 글값.match(/^(\d{2})\.(\d{2})\.(\d{2})$/);
    if (점) return '20' + 점[1] + '-' + 점[2] + '-' + 점[3];
    return /^\d{4}-\d{2}-\d{2}$/.test(글값) ? 글값 : '';
  }

  function 시각(값) {
    var 맞음 = 글(값).trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!맞음) return '';
    return (맞음[1].length === 1 ? '0' : '') + 맞음[1] + ':' + 맞음[2];
  }

  function 행사시간(머리) {
    var 시작 = 시각(머리.행사시간시작);
    var 끝 = 시각(머리.행사시간끝);
    if (시작 && 끝) return 시작 + ' ~ ' + 끝;
    return 시작 || 끝;
  }

  function 문의초안(내용) {
    var 머리 = (내용 && 내용.머리) || {};
    var 전달 = 글(머리.전달방식);
    var 종류 = (전달 === '출장' || 전달 === '배송' || 전달 === '픽업') ? 전달 : '';
    return {
      sang: '아니오',
      type: 종류,
      name: 글(머리.고객명).trim(),
      org: 글(머리.소속).trim(),
      date: 날짜(머리.행사일자),
      arrive: 시각(머리.도착시간),
      eventTime: 행사시간(머리),
      place: 글(머리.행사장소).trim(),
      contactName: 글(머리.담당자이름).trim(),
      phone: 글(머리.연락처).trim() || 글(머리.담당자연락처).trim(),
      notes: 글(머리.품목특이사항)
    };
  }

  function 문의보낼까(내용) {
    var 초안 = 문의초안(내용);
    return !!(초안.name || 초안.phone || 초안.date);
  }

  function 견적찾기(요청, 의존) {
    var 저장 = 의존.견적저장;
    var 견적 = 저장.읽기('견적서') || [];
    var 이력 = 저장.읽기('이력') || [];
    var 내부 = 글(요청.내부번호).trim();
    var 전화 = 숫자만(요청.연락처);
    var 날짜요청 = 글(요청.행사일).trim();
    var 후보 = [];
    for (var i = 0; i < 견적.length; i++) {
      var 키 = 글(견적[i][0]);
      var 줄 = [];
      for (var h = 0; h < 이력.length; h++) if (글(이력[h][0]) === 키) 줄.push(이력[h]);
      var 내용 = {};
      try { 내용 = JSON.parse((줄.length ? 줄[줄.length - 1][8] : '') || '{}') || {}; } catch (e) { 내용 = {}; }
      var 머리 = 내용.머리 || {};
      var 맞음 = false;
      if (내부) 맞음 = 키 === 내부;
      else if (전화 && 날짜(날짜요청)) {
        var 같은날 = 날짜(머리.행사일자) === 날짜(날짜요청) || 날짜(견적[i][6]) === 날짜(날짜요청);
        var 같은전화 = 숫자만(머리.연락처) === 전화 || 숫자만(머리.담당자연락처) === 전화 || 숫자만(견적[i][11]) === 전화 || 숫자만(견적[i][12]) === 전화;
        맞음 = 같은날 && 같은전화;
      }
      if (!맞음) continue;
      후보.push({
        내부번호: 키,
        상태: 글(견적[i][1]),
        행사일: 글(머리.행사일자 || 견적[i][6]),
        견적번호: 글(견적[i][4]),
        가견적: 글(견적[i][1]) !== '최종확정',
        현재배송비: 현재배송비(내용),
        내용: 내용
      });
    }
    return 후보;
  }

  function 확인(요청, 의존) {
    if (!비밀맞나(요청, 의존)) return { ok: false, error: 'auth', message: '연결을 확인하지 못했습니다.' };
    var 후보 = 견적찾기(요청, 의존);
    return {
      ok: true,
      후보: 후보.map(function (항) {
        return { 내부번호: 항.내부번호, 상태: 항.상태, 행사일: 항.행사일, 견적번호: 항.견적번호, 가견적: 항.가견적, 현재배송비: 항.현재배송비 };
      })
    };
  }

  function 반영(요청, 의존) {
    if (!비밀맞나(요청, 의존)) return { ok: false, error: 'auth', message: '연결을 확인하지 못했습니다.' };
    var 금액 = 금액읽기(요청.배송비);
    if (금액 == null) return { ok: false, error: 'bad', message: '운송비를 숫자로 적어 주세요.' };
    var 후보 = 견적찾기(요청, 의존);
    if (!후보.length) return { ok: false, error: 'none', message: '맞는 견적서를 찾지 못했습니다.' };
    if (후보.length > 1 && !글(요청.내부번호).trim()) {
      return {
        ok: false,
        error: 'many',
        message: '맞는 견적서가 여러 건입니다. 한 건을 골라 주세요.',
        후보: 후보.map(function (항) {
          return { 내부번호: 항.내부번호, 상태: 항.상태, 행사일: 항.행사일, 견적번호: 항.견적번호, 가견적: 항.가견적, 현재배송비: 항.현재배송비 };
        })
      };
    }
    var 대상 = 후보[0];
    if (대상.가견적 && !요청.확인) {
      return { ok: false, error: 'draft', message: '이 견적서는 가견적입니다.', 가견적: true, 내부번호: 대상.내부번호, 현재배송비: 대상.현재배송비 };
    }
    var 열림 = 의존.보관입구({ 종류: '열기', 내부번호: 대상.내부번호 }, 의존.견적저장);
    if (!열림 || !열림.됨) return { ok: false, error: 'none', message: '맞는 견적서를 찾지 못했습니다.' };
    var 내용 = 배송비넣기(열림.내용 || {}, 금액);
    var 새출발 = 시각(요청.출발시간);
    var 지금출발 = 시각(내용.출발시간);
    var 출발다름 = false;
    if (새출발) {
      if (!지금출발 || 지금출발 === 새출발 || 요청.출발확인) 내용.출발시간 = 새출발;
      else 출발다름 = true;
    }
    var 상태 = 열림.상태 === '최종확정' ? '최종확정' : '진행중';
    var 저장결과 = 의존.보관입구({
      종류: '저장',
      내부번호: 대상.내부번호,
      상태: 상태,
      내용: 내용,
      사람이름: '배송견적'
    }, 의존.견적저장);
    if (!저장결과 || !저장결과.됨) return { ok: false, error: 'save', message: '견적서에 운송비를 넣지 못했습니다.' };
    return {
      ok: true,
      내부번호: 대상.내부번호,
      상태: 저장결과.상태,
      가견적: 저장결과.상태 !== '최종확정',
      배송비: 금액,
      최종금액: 저장결과.계산 && 저장결과.계산.최종금액,
      출발시간: 시각(내용.출발시간),
      출발다름: 출발다름,
      현재출발: 지금출발,
      새출발: 새출발,
      내용: 내용
    };
  }

  function 문의보내기(내부번호, 내용, 의존) {
    if (!문의보낼까(내용)) return { 됨: true, 건너뜀: true };
    var 비밀 = 글(의존.속성읽기 ? 의존.속성읽기(비밀속성) : '');
    var 주소 = 글(의존.속성읽기 ? 의존.속성읽기(배송웹앱속성) : '');
    if (!비밀 || !주소 || !의존.부르기) return { 됨: true, 건너뜀: true };
    var 응답 = 의존.부르기(주소, {
      action: 'quoteInquiry',
      secret: 비밀,
      quoteId: 내부번호,
      draft: 문의초안(내용)
    });
    if (!응답 || !응답.ok || !응답.id) return { 됨: false, 이유: '문의' };
    return { 됨: true, 번호: 응답.id };
  }

  function 입구(요청, 의존) {
    요청 = 요청 || {};
    의존 = 의존 || {};
    if (요청.종류 === '확인') return 확인(요청, 의존);
    if (요청.종류 === '반영') return 반영(요청, 의존);
    if (요청.종류 === '문의') return 문의보내기(요청.내부번호, 요청.내용 || {}, 의존);
    return { ok: false, error: 'bad', message: '알 수 없는 요청입니다.' };
  }

  return { 입구: 입구, 배송비넣기: 배송비넣기, 문의초안: 문의초안 };
})();
