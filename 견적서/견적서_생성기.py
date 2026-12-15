from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill
from openpyxl.drawing.image import Image as XLImage
from openpyxl.drawing.spreadsheet_drawing import OneCellAnchor, AnchorMarker
from openpyxl.drawing.xdr import XDRPositiveSize2D
from openpyxl.utils.units import pixels_to_EMU
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.properties import PageSetupProperties

# ===== 사용법 =====
#   python 견적서_생성기.py 입력.json [설정.json] [출력.xlsx]
#   입력.json : 고객명, 행사일자 등과 품목(내용/제품구성/수량/단가). 예시는 견적서_입력_예시.json
#   설정.json : 업체 고정 정보(대표자, 사업자번호 등), 맺음말, 도장 파일 경로. 기본값은 이 파일과 같은 폴더의 견적서_설정.json
# 이 파일의 숫자(열 너비, 줄 높이, 글자 크기, 색)는 기준 이미지를 재서 맞춘 값이다. 임의로 바꾸지 않는다.
import io, json, os, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_args = sys.argv[1:]
if not _args:
    sys.exit("사용법: python 견적서_생성기.py 입력.json [설정.json] [출력.xlsx]")
INPUT = json.load(open(_args[0], encoding="utf-8"))
CONF_PATH = _args[1] if len(_args) > 1 else os.path.join(HERE, "견적서_설정.json")
CONF = json.load(open(CONF_PATH, encoding="utf-8"))
OUT = _args[2] if len(_args) > 2 else "견적서_출력.xlsx"
HEAD = INPUT["머리"]
ITEMS = INPUT["품목"]

def line_png():  # 1px 가는 선 (404040). 파일 없이 코드로 만든다.
    b = io.BytesIO(); Image.new("RGB", (236, 1), (64, 64, 64)).save(b, "PNG"); b.seek(0); return b

def stamp_png(path):  # 도장 파일(jpg/png)을 배경 투명 PNG로 바꾼다. 흰 배경은 투명, 빨간 글씨는 그대로.
    im = Image.open(path).convert("RGBA")
    px = im.load()
    for y in range(im.size[1]):
        for x in range(im.size[0]):
            r, g, b, a = px[x, y]
            m = min(r, g, b)
            if a == 0 or m >= 235:
                px[x, y] = (r, g, b, 0)
            else:
                px[x, y] = (r, g, b, min(255, int((235 - m) / 60 * 255)))
    out = io.BytesIO(); im.save(out, "PNG"); out.seek(0); return out

# ============================================================
# 기준 이미지(1827px 폭)를 pt로 옮기는 배율
S = 0.45
FONT = "Noto Sans KR"
LINE = Side(style="thin", color="404040")
GRAY = PatternFill("solid", fgColor="EDEDED")
PEACH = PatternFill("solid", fgColor="FEF7ED")
YELLOW = PatternFill("solid", fgColor="FFFF00")

def f(size=10, bold=False, u=None, color="000000"):
    return Font(name=FONT, size=size, bold=bold, underline=u, color=color)

def colw(px):  # 기준 px -> 엑셀 열 너비
    return round((px * S * 0.97 / 0.75 - 5) / 7, 2)

C = Alignment(horizontal="center", vertical="center", wrap_text=True)
L = Alignment(horizontal="left", vertical="center", wrap_text=True)
R = Alignment(horizontal="right", vertical="center")

wb = Workbook()
ws = wb.active
ws.title = "견적서"
for col, px in zip("ABCDEFG", [75, 174, 708, 235, 207, 354, 74]):
    ws.column_dimensions[col].width = colw(px)

def rh(row, px):
    ws.row_dimensions[row].height = round(px * S, 1)

# 행 구성
rh(1, 59)    # N0
rh(2, 189)   # 제목
rh(3, 66)    # 여백
hdr = {4: 70, 5: 104, 6: 79, 7: 65, 8: 74, 9: 64, 10: 38, 11: 39}
for r, px in hdr.items():
    rh(r, px)
rh(12, 44)   # 상기 문장
rh(13, 46)   # 표 머리

# N0.
ws["B1"] = "N0."; ws["B1"].font = f(10); ws["B1"].alignment = C
ln = XLImage(line_png())
ln.anchor = OneCellAnchor(_from=AnchorMarker(col=1, colOff=0, row=0, rowOff=pixels_to_EMU(33)),
                          ext=XDRPositiveSize2D(pixels_to_EMU(236), pixels_to_EMU(1)))
ws.add_image(ln)

# 제목
ws.merge_cells("B2:F2"); ws["B2"] = "견 적 서"
ws["B2"].font = f(31, False, u="single"); ws["B2"].alignment = C

# 머리글 왼쪽: (행, 라벨, 값, 라벨굵게)
left = [(4, "고객명", HEAD["고객명"], False), (5, "행사일자", HEAD["행사일자"], True),
        (6, "행사장소", HEAD["행사장소"], False), (8, "행사시간", HEAD["행사시간"], False),
        (9, "연락처", HEAD["연락처"], False)]
for r, k, v, b in left:
    ws[f"B{r}"] = k; ws[f"C{r}"] = v
    ws[f"B{r}"].font = f(9.5 if r == 4 else 11.5, b); ws[f"C{r}"].font = f(9.5 if r == 4 else 11)
    ws[f"B{r}"].alignment = C if r == 4 else L
    ws[f"C{r}"].alignment = C if r == 4 else L
ws["B4"].fill = GRAY
# 메모 줄 (자유 입력)
ws.merge_cells("B11:C11"); ws["B11"] = HEAD["메모"] or None
ws["B11"].font = f(9); ws["B11"].alignment = L

# 머리글 오른쪽
BIZ = CONF["업체"]
right = [(4, "대표자", BIZ["대표자"], 9.5, False, 9.5), (5, "상호", BIZ["상호"], 9.5, True, 9),
         (7, "사업장 소재지", BIZ["사업장소재지"], 8, True, 7.5),
         (9, "사업자등록번호", BIZ["사업자등록번호"], 8, True, 7.5),
         (10, "연락처", BIZ["연락처"], 8, True, 7.5),
         (11, "이메일", BIZ["이메일"], 8, True, 7.5)]
for r, k, v, lsz, lb, vsz in right:
    ws[f"E{r}"] = k; ws[f"F{r}"] = v
    ws[f"E{r}"].font = f(lsz, lb); ws[f"F{r}"].font = f(vsz, k == "상호")
    ws[f"E{r}"].alignment = C; ws[f"F{r}"].alignment = C
ws["E4"].fill = GRAY
ws["F11"].font = f(7, color="0563C1", u="single")

# 안내 문장
ws.merge_cells("B12:F12")
ws["B12"] = CONF["안내문장"]
ws["B12"].font = f(9.5, True); ws["B12"].alignment = L

# 표 머리
H = 13
for col, t in zip("BCDEF", ["내용", "제품구성", "수량", "단가", "금액"]):
    ws[f"{col}{H}"] = t; ws[f"{col}{H}"].font = f(9)
    ws[f"{col}{H}"].alignment = C; ws[f"{col}{H}"].fill = PEACH

# 품목 줄
N = len(ITEMS)
first, last = H + 1, H + N
for r in range(first, last + 1):
    ws[f"F{r}"] = f'=IF(OR(D{r}="",E{r}=""),"",D{r}*E{r})'
    for col in "BCDEF":
        ws[f"{col}{r}"].font = f(9 if col in "DEF" else 9.5); ws[f"{col}{r}"].alignment = C
    for col in "DEF":
        ws[f"{col}{r}"].number_format = "#,##0_)_)_)"
        ws[f"{col}{r}"].alignment = R
    ws[f"D{r}"].alignment = Alignment(horizontal="right", vertical="center"); ws[f"D{r}"].number_format = "#,##0_)_)_)_)_)_)_)_)"
    rh(r, 87)
for i, it in enumerate(ITEMS):
    r = first + i
    ws[f"B{r}"] = it["내용"] or None
    ws[f"C{r}"] = "\n".join(it["제품구성"])
    ws[f"D{r}"] = it["수량"]; ws[f"E{r}"] = it["단가"]
    lines = max(len(it["제품구성"]), it["내용"].count("\n") + 1)
    ws.row_dimensions[r].height = max(round(87 * S, 1), round(lines * 13 + 41, 1))

# 합계
T = last + 1
tot = [("세액", f"=ROUND(F{T+1}*0.1,0)", 9.5, False, 75),
       ("공급가액", f"=SUM(F{first}:F{last})", 9.5, False, 74),
       ("최종금액", f"=F{T+1}+F{T}", 15, True, 75)]
for i, (k, v, sz, b, px) in enumerate(tot):
    r = T + i
    ws.merge_cells(f"D{r}:E{r}")
    ws[f"D{r}"] = k; ws[f"F{r}"] = v
    ws[f"D{r}"].font = f(sz, b); ws[f"F{r}"].font = f(9)
    ws[f"D{r}"].alignment = C; ws[f"F{r}"].alignment = R
    ws[f"F{r}"].number_format = "#,##0_)_)_)"
    rh(r, px)
ws[f"D{T+2}"].fill = YELLOW; ws[f"E{T+2}"].fill = YELLOW

# 표 테두리: 머리~품목, 합계, 바깥선
for r in range(H, last + 1):
    for col in "BCDEF":
        ws[f"{col}{r}"].border = Border(top=LINE, bottom=LINE, left=LINE, right=LINE)
for r in range(T, T + 3):
    ws[f"D{r}"].border = Border(top=LINE, bottom=LINE, left=LINE)
    ws[f"E{r}"].border = Border(top=LINE, bottom=LINE, right=LINE)
    ws[f"F{r}"].border = Border(top=LINE, bottom=LINE, left=LINE, right=LINE)
    ws[f"B{r}"].border = Border(left=LINE, bottom=LINE if r == T + 2 else None)
    ws[f"C{r}"].border = Border(bottom=LINE if r == T + 2 else None)

# 맺음말
rh(T + 3, 48)
for k in range(3):
    r = T + 4 + k
    rh(r, 29)
    ws.merge_cells(f"B{r}:F{r}")
lines = CONF["맺음말"]
for k, t in enumerate(lines):
    ws[f"B{T+4+k}"] = t
    ws[f"B{T+4+k}"].font = f(9.5); ws[f"B{T+4+k}"].alignment = C
end = T + 7
rh(end, 49)

# 바깥 프레임
for r in range(1, end + 1):
    for col in "ABCDEFG":
        c = ws[f"{col}{r}"]; b = c.border
        c.border = Border(left=LINE if col == "A" else b.left, right=LINE if col == "G" else b.right,
                          top=LINE if r == 1 else b.top, bottom=LINE if r == end else b.bottom)

ws.print_area = f"A1:G{end}"
ws.page_setup.paperSize = 9
ws.page_setup.orientation = "portrait"
ws.page_setup.fitToWidth = 1
ws.page_setup.fitToHeight = 1
ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
ws.sheet_view.showGridLines = False

# 내용 칸 선택 목록 (다른 값도 직접 입력 가능)
dv = DataValidation(type="list",
                    formula1='"케이터링박스,케이터링박스(세팅),출장케이터링,원형도시락,개별도시락,개별박스,개별다과박스"',
                    allow_blank=True, showErrorMessage=False)
ws.add_data_validation(dv)
dv.add(f"B{first}:B{last}")

# 도장 (기준 이미지: 오른쪽 위, 대표자 이름 옆)
_sp = CONF.get("도장파일")
if _sp and not os.path.isabs(_sp):
    _sp = os.path.join(os.path.dirname(os.path.abspath(CONF_PATH)), _sp)
if _sp and os.path.exists(_sp):
    img = XLImage(stamp_png(_sp))
    img.anchor = OneCellAnchor(
        _from=AnchorMarker(col=5, colOff=pixels_to_EMU(230), row=1, rowOff=pixels_to_EMU(140)),
        ext=XDRPositiveSize2D(pixels_to_EMU(77), pixels_to_EMU(77)))
else:
    print("주의: 도장 파일이 없어 도장 없이 만듭니다." + (f" (찾은 경로: {_sp})" if _sp else ""))
    img = None
if img is not None:
    ws.add_image(img)

# 사용법
g = wb.create_sheet("사용법")
g.column_dimensions["A"].width = 3; g.column_dimensions["B"].width = 100
txt = ["견적서 사용법", "",
       "· 직접 고치는 칸: 고객명, 행사일자/장소/시간, 연락처, 메모 줄, 표의 내용/제품구성/수량/단가.",
       "· 금액, 세액(10%), 공급가액, 최종금액은 자동 계산됩니다.",
       "· 내용 칸은 선택 목록이 있고, 목록에 없는 값도 직접 쓸 수 있습니다.",
       "· 내용 칸에서 줄을 바꾸려면 Alt+Enter (예: 원형도시락 / 4단).",
       "· 배송비는 기존 견적서처럼 제품구성 칸에 적습니다.",
       "· 줄 추가: 표 안의 줄을 우클릭해 행 삽입을 하면 합계(공급가액)가 자동으로 포함됩니다.",
       "· 크기/여백/글자/색은 기존 견적서 이미지의 비율을 따라 맞췄습니다."]
for i, t in enumerate(txt, start=2):
    g[f"B{i}"] = t; g[f"B{i}"].font = f(11, i == 2)

wb.save(OUT)
print(first, last, T, end)
