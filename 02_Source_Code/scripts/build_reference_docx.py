import json
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "src/data/network-data.json").read_text(encoding="utf-8"))
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "中国高铁八纵八横线路资料.docx"
BLUE = "2E74B5"
NAVY = "1F4D78"
PALE = "E8EEF5"
MUTED = "657482"
STATUS = {"operating": "运营中", "construction": "建设中", "planned": "规划中"}
station = {item["id"]: item for item in DATA["stations"]}
corridor = {item["id"]: item for item in DATA["corridors"]}


def shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=120, bottom=80, end=120):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for name, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = tc_mar.find(qn(f"w:{name}"))
        if node is None:
            node = OxmlElement(f"w:{name}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def set_table_geometry(table, widths_dxa, indent=120):
    table.autofit = False
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    tbl_pr = table._tbl.tblPr
    tbl_w = tbl_pr.first_child_found_in("w:tblW")
    tbl_w.set(qn("w:w"), str(sum(widths_dxa)))
    tbl_w.set(qn("w:type"), "dxa")
    tbl_ind = tbl_pr.first_child_found_in("w:tblInd")
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), str(indent))
    tbl_ind.set(qn("w:type"), "dxa")
    grid = table._tbl.tblGrid
    for child in list(grid):
        grid.remove(child)
    for width in widths_dxa:
        col = OxmlElement("w:gridCol")
        col.set(qn("w:w"), str(width))
        grid.append(col)
    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            tc_w = cell._tc.get_or_add_tcPr().get_or_add_tcW()
            tc_w.set(qn("w:w"), str(widths_dxa[idx]))
            tc_w.set(qn("w:type"), "dxa")
            set_cell_margins(cell)


def set_repeat_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    marker = OxmlElement("w:tblHeader")
    marker.set(qn("w:val"), "true")
    tr_pr.append(marker)


def set_font(run, size=None, bold=None, color=None, east_asia="Microsoft YaHei"):
    run.font.name = "Calibri"
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), "Calibri")
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), "Calibri")
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), east_asia)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color:
        run.font.color.rgb = RGBColor.from_string(color)


def style_table_text(table, size=8.4):
    for row_i, row in enumerate(table.rows):
        for cell in row.cells:
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for p in cell.paragraphs:
                p.paragraph_format.space_before = Pt(0)
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.05
                for run in p.runs:
                    set_font(run, size=size, bold=(row_i == 0), color=NAVY if row_i == 0 else None)


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = paragraph.add_run("第 ")
    set_font(run, 8, color=MUTED)
    begin = OxmlElement("w:fldChar"); begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText"); instr.set(qn("xml:space"), "preserve"); instr.text = " PAGE "
    end = OxmlElement("w:fldChar"); end.set(qn("w:fldCharType"), "end")
    run._r.extend([begin, instr, end])
    tail = paragraph.add_run(" 页")
    set_font(tail, 8, color=MUTED)


doc = Document()
section = doc.sections[0]
section.page_width, section.page_height = Inches(8.5), Inches(11)
section.top_margin = section.bottom_margin = Inches(0.75)
section.left_margin = section.right_margin = Inches(1)
section.header_distance = Inches(0.35)
section.footer_distance = Inches(0.35)

normal = doc.styles["Normal"]
normal.font.name = "Calibri"; normal.font.size = Pt(11)
normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
normal.paragraph_format.space_before = Pt(0)
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.25
for name, size, color, before, after in (("Heading 1",16,BLUE,18,10),("Heading 2",13,BLUE,14,7),("Heading 3",12,NAVY,10,5)):
    style = doc.styles[name]
    style.font.name = "Calibri"; style.font.size = Pt(size); style.font.bold = True; style.font.color.rgb = RGBColor.from_string(color)
    style._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    style.paragraph_format.space_before = Pt(before); style.paragraph_format.space_after = Pt(after)
    style.paragraph_format.keep_with_next = True

for sec in doc.sections:
    add_page_number(sec.footer.paragraphs[0])

# Editorial cover: generous whitespace and a centered title stack.
for _ in range(5):
    p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("轨道交通参考资料"); set_font(r, 11, True, "C78B2A")
p.paragraph_format.space_after = Pt(18)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("中国高铁八纵八横"); set_font(r, 30, True, "203748")
p.paragraph_format.space_after = Pt(8)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run("通道与独立区段资料册"); set_font(r, 15, False, "2B5163")
p.paragraph_format.space_after = Pt(18)
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run(f"数据快照 {DATA['meta']['snapshotDate']}  ·  16 条大通道  ·  {len(DATA['segments'])} 个独立区段"); set_font(r, 10, False, MUTED)
doc.add_page_break()

doc.add_heading("使用说明与数据口径", level=1)
doc.add_paragraph("本资料册与互动 HTML 使用同一份 network-data.json 生成。大通道定义依据《中长期铁路网规划》（发改基础〔2016〕1536号）；区段按实际铁路项目或具有明确运营边界的线路拆分，便于逐段检索和维护。")
for text in (DATA["meta"]["geometryNote"], DATA["meta"]["statusNote"], "同一物理区段可能同时属于多个大通道；总表只在主归属通道下收录一次，并在‘所属通道’列列出全部归属。"):
    p = doc.add_paragraph(style="List Bullet"); p.add_run(text)

doc.add_heading("大通道索引", level=1)
table = doc.add_table(rows=1, cols=4)
table.style = "Table Grid"
headers = ["方向", "通道", "规划主径路", "区段数"]
for i, h in enumerate(headers): table.rows[0].cells[i].text = h; shade(table.rows[0].cells[i], PALE)
for item in DATA["corridors"]:
    cells = table.add_row().cells
    cells[0].text = "八纵" if item["axis"] == "vertical" else "八横"
    cells[1].text = item["name"]
    cells[2].text = item["route"]
    cells[3].text = str(sum(item["id"] in s["corridorIds"] for s in DATA["segments"]))
set_table_geometry(table, [720, 1260, 6480, 900])
set_repeat_header(table.rows[0]); style_table_text(table, 8.7)

doc.add_page_break()
doc.add_heading("16 条大通道资料", level=1)
for idx, item in enumerate(DATA["corridors"], 1):
    p = doc.add_heading(f"{idx}. {item['name']}（{'八纵' if item['axis']=='vertical' else '八横'}）", level=2)
    p.runs[0].font.color.rgb = RGBColor.from_string(item["color"].lstrip("#"))
    doc.add_paragraph(item["summary"])
    p = doc.add_paragraph(); r = p.add_run("规划主径路："); set_font(r, 10.5, True, NAVY); p.add_run(item["route"])
    segs = [s["name"] for s in DATA["segments"] if item["id"] in s["corridorIds"]]
    p = doc.add_paragraph(); r = p.add_run("构成区段："); set_font(r, 10.5, True, NAVY); p.add_run("、".join(segs))

doc.add_page_break()
doc.add_heading("独立区段总表", level=1)
doc.add_paragraph("以下 133 个区段与 HTML 地图中的可点击对象一一对应。为控制篇幅，采用 8.4 磅密集表格（本资料册的命名排版例外）。")

primary_groups = {item["id"]: [] for item in DATA["corridors"]}
for seg in DATA["segments"]:
    primary_groups[seg["corridorIds"][0]].append(seg)

serial = 1
for item in DATA["corridors"]:
    doc.add_heading(item["name"], level=2)
    table = doc.add_table(rows=1, cols=7)
    table.style = "Table Grid"
    headers = ["序号", "线路 / 区段", "起讫", "状态", "速度", "开通", "所属通道与说明"]
    for i, h in enumerate(headers): table.rows[0].cells[i].text = h; shade(table.rows[0].cells[i], PALE)
    for seg in primary_groups[item["id"]]:
        cells = table.add_row().cells
        cells[0].text = f"{serial:03d}"
        aliases = f"\n别名：{'、'.join(seg.get('aliases', []))}" if seg.get("aliases") else ""
        cells[1].text = seg["name"] + aliases
        cells[2].text = f"{station[seg['from']]['name']}—{station[seg['to']]['name']}"
        cells[3].text = STATUS[seg["status"]]
        cells[4].text = seg["speed"]
        cells[5].text = seg["opened"]
        names = "、".join(corridor[c]["short"] for c in seg["corridorIds"])
        cells[6].text = f"{names}｜{seg['note']}"
        serial += 1
    set_table_geometry(table, [540, 1800, 1260, 720, 870, 900, 3270])
    set_repeat_header(table.rows[0]); style_table_text(table, 8.4)

doc.add_heading("线路所索引", level=1)
table = doc.add_table(rows=1, cols=4); table.style = "Table Grid"
for i, h in enumerate(["名称", "纬度", "经度", "说明"]): table.rows[0].cells[i].text = h; shade(table.rows[0].cells[i], PALE)
for post in DATA["junctionPosts"]:
    cells = table.add_row().cells
    cells[0].text = post["name"]; cells[1].text = f"{post['lat']:.4f}"; cells[2].text = f"{post['lng']:.4f}"; cells[3].text = post["description"]
set_table_geometry(table, [1800, 1080, 1080, 5400]); set_repeat_header(table.rows[0]); style_table_text(table, 9)

doc.add_heading("主要参考资料", level=1)
for text in (
    "国家发展改革委：《中长期铁路网规划》（发改基础〔2016〕1536号）。",
    "国家发展改革委：‘十四五’现代综合交通运输体系发展规划相关铁路网说明。",
    "运营主体、国家铁路局及各级政府公开的项目建设与开通公告（状态维护时应优先复核最新公告）。",
):
    p = doc.add_paragraph(style="List Bullet"); p.add_run(text)

doc.core_properties.title = "中国高铁八纵八横通道与独立区段资料册"
doc.core_properties.subject = "与互动 HTML 同源的线路资料"
doc.core_properties.author = "Codex"
OUT.parent.mkdir(parents=True, exist_ok=True)
doc.save(OUT)
print(OUT)
