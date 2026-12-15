# 두 견적서 xlsx가 같은지 칸마다 비교한다. (값, 글꼴, 크기, 굵기, 숫자 서식, 정렬, 배경색, 테두리, 열 너비, 줄 높이, 병합)
# 사용법: python 견적서_비교.py 기준.xlsx 새파일.xlsx
# 차이가 없으면 "차이 없음"으로 끝난다. 차이가 있으면 칸 이름과 내용을 보여 준다.
import sys
from openpyxl import load_workbook

def st(s): return s.style if s is not None else None
def sig(c):
    return (c.value, c.font.name, c.font.sz, bool(c.font.b), c.font.u, c.number_format, c.alignment.horizontal,
            c.alignment.vertical, c.fill.fgColor.rgb, st(c.border.left), st(c.border.right), st(c.border.top), st(c.border.bottom))

a = load_workbook(sys.argv[1])["견적서"]
b = load_workbook(sys.argv[2])["견적서"]
n = 0
rows = max(a.max_row, b.max_row)
for r in range(1, rows + 1):
    for col in "ABCDEFG":
        k = f"{col}{r}"
        if sig(a[k]) != sig(b[k]):
            n += 1; print("다름:", k, "기준", sig(a[k]), "/ 새것", sig(b[k]))
for col in "ABCDEFG":
    wa, wb_ = a.column_dimensions[col].width, b.column_dimensions[col].width
    if round(wa or 0, 2) != round(wb_ or 0, 2): n += 1; print("열 너비 다름:", col, wa, wb_)
for r in range(1, rows + 1):
    ha, hb = a.row_dimensions[r].height, b.row_dimensions[r].height
    if round(ha or 0, 1) != round(hb or 0, 1): n += 1; print("줄 높이 다름:", r, ha, hb)
if sorted(map(str, a.merged_cells.ranges)) != sorted(map(str, b.merged_cells.ranges)):
    n += 1; print("병합 칸 다름")
print("차이 없음" if n == 0 else f"차이 {n}건")
