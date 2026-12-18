/**
 * 로그인한 화면이 도장 그림을 받을 때만 쓴다.
 * 파일 내용은 저장소에 두지 않고, 드라이브 파일만 읽는다.
 */
var 도장 = (function () {
  var 파일아이디 = '1ZpxdFVrissqB1dpxpo0g6guddjrVtELW';

  function 입구(요청, 의존) {
    의존 = 의존 || {};
    var 읽기 = 의존.파일읽기;
    if (!읽기 && typeof DriveApp !== 'undefined') {
      읽기 = function (아이디) { return DriveApp.getFileById(아이디); };
    }
    var 인코드 = 의존.인코드;
    if (!인코드 && typeof Utilities !== 'undefined') {
      인코드 = function (바이트) { return Utilities.base64Encode(바이트); };
    }
    if (!읽기 || !인코드) return { 됨: false, 이유: '도장 파일을 읽지 못했습니다.' };
    try {
      var 파일 = 읽기(파일아이디);
      var blob = 파일.getBlob();
      var mime = blob.getContentType() || 'image/png';
      var 글 = 인코드(blob.getBytes());
      if (!글) return { 됨: false, 이유: '도장 파일을 읽지 못했습니다.' };
      return { 됨: true, base64: 글, mime: mime };
    } catch (e) {
      return { 됨: false, 이유: '도장 파일을 읽지 못했습니다.' };
    }
  }

  return { 입구: 입구 };
})();
