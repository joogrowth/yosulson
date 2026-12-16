/**
 * 사람 블록
 *
 * 입구는 사람.입구 하나다.
 * 목록은 코드에 없다. 부르는 쪽이 넘긴 저장소를 읽고 쓴다.
 * 비밀번호 원래 값은 받지 않는다. 해시와 소금만 저장한다.
 */
var 사람 = (function () {
  var 화면후보 = ['메뉴 관리', '작업지시서 보기', '금액이 있는 견적서 화면'];
  var 대기한도 = 30;

  function 정리(이름) {
    return String(이름 == null ? '' : 이름).trim();
  }

  function 관리자인가(이름) {
    return 정리(이름).toLowerCase() === 'admin';
  }

  function 읽기(의존) {
    var raw = 의존 && 의존.읽기 ? 의존.읽기() : '';
    if (!raw) return [];
    try {
      var data = JSON.parse(String(raw));
      return Object.prototype.toString.call(data) === '[object Array]' ? data : [];
    } catch (e) {
      return [];
    }
  }

  function 화면정리(화면) {
    var out = [];
    var src = 화면 || [];
    for (var i = 0; i < src.length; i++) {
      if (화면후보.indexOf(src[i]) >= 0 && out.indexOf(src[i]) < 0) out.push(src[i]);
    }
    return out;
  }

  function 공개(기록) {
    return {
      이름: 기록.이름,
      화면: 화면정리(기록.화면),
      상태: 기록.상태
    };
  }

  function 표식만들기(소금) {
    var s = String(소금 || '');
    var n = 2166136261;
    for (var i = 0; i < s.length; i++) {
      n ^= s.charCodeAt(i);
      n = Math.imul(n, 16777619);
    }
    return (n >>> 0).toString(16);
  }

  function 자리(목록, 이름) {
    for (var i = 0; i < 목록.length; i++) {
      if (목록[i].이름 === 이름) return i;
    }
    return -1;
  }

  function 입구(요청, 의존) {
    요청 = 요청 || {};
    의존 = 의존 || {};
    if (요청.종류 === '화면후보') return { 화면: 화면후보.slice() };

    var 목록 = 읽기(의존);
    if (요청.종류 === '목록') {
      var 결과 = [];
      for (var i = 0; i < 목록.length; i++) 결과.push(공개(목록[i]));
      return { 됨: true, 목록: 결과 };
    }

    var 이름 = 정리(요청.이름);
    if (요청.종류 === '찾기' || 요청.종류 === '공개') {
      if (관리자인가(이름)) {
        var 관리자답 = {
          있음: true,
          관리자: true,
          이름: 'admin',
          화면: 화면후보.slice(),
          상태: '승인'
        };
        if (요청.종류 === '찾기') {
          var 관리자소금 = 의존.관리자소금 ? 의존.관리자소금() : '';
          관리자답.표식 = 표식만들기(관리자소금);
        }
        return 관리자답;
      }
      var at = 자리(목록, 이름);
      if (at < 0) return { 있음: false };
      var 기록 = 목록[at];
      if (요청.종류 === '공개') return { 있음: true, 이름: 기록.이름, 화면: 화면정리(기록.화면), 상태: 기록.상태 };
      return {
        있음: true,
        이름: 기록.이름,
        해시: 기록.해시,
        소금: 기록.소금,
        화면: 화면정리(기록.화면),
        상태: 기록.상태,
        표식: 표식만들기(기록.소금)
      };
    }

    if (요청.종류 === '넣기') {
      if (!이름 || 관리자인가(이름)) return { 됨: false, 이유: 'admin' };
      if (이름.length > 50) return { 됨: false, 이유: '입력' };
      if (!요청.해시 || !요청.소금) return { 됨: false, 이유: '입력' };
      if (자리(목록, 이름) >= 0) return { 됨: false, 이유: '중복' };
      var 대기 = 0;
      for (var j = 0; j < 목록.length; j++) if (목록[j].상태 === '승인대기') 대기++;
      if (대기 >= 대기한도) return { 됨: false, 이유: '한도' };
      목록.push({
        이름: 이름,
        해시: String(요청.해시),
        소금: String(요청.소금),
        화면: [],
        상태: '승인대기'
      });
      의존.쓰기(JSON.stringify(목록));
      return { 됨: true, 상태: '승인대기' };
    }

    var 대상 = 자리(목록, 이름);
    if (요청.종류 === '승인') {
      if (대상 < 0 || 목록[대상].상태 !== '승인대기') return { 됨: false, 이유: '없음' };
      목록[대상].상태 = '승인';
      목록[대상].화면 = 화면정리(요청.화면);
      의존.쓰기(JSON.stringify(목록));
      return { 됨: true, 사람: 공개(목록[대상]) };
    }
    if (요청.종류 === '화면') {
      if (대상 < 0 || 목록[대상].상태 !== '승인') return { 됨: false, 이유: '없음' };
      목록[대상].화면 = 화면정리(요청.화면);
      의존.쓰기(JSON.stringify(목록));
      return { 됨: true, 사람: 공개(목록[대상]) };
    }
    if (요청.종류 === '거절') {
      if (대상 < 0 || 목록[대상].상태 !== '승인대기') return { 됨: false, 이유: '없음' };
      목록.splice(대상, 1);
      의존.쓰기(JSON.stringify(목록));
      return { 됨: true };
    }
    if (요청.종류 === '삭제') {
      if (관리자인가(이름)) return { 됨: false, 이유: 'admin' };
      if (대상 < 0 || 목록[대상].상태 !== '승인') return { 됨: false, 이유: '없음' };
      목록.splice(대상, 1);
      의존.쓰기(JSON.stringify(목록));
      return { 됨: true };
    }
    return { 됨: false, 있음: false };
  }

  return { 입구: 입구 };
})();
