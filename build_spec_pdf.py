from pathlib import Path
import re
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle,
)

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "系統規格書.md"
OUT = ROOT / "output" / "pdf" / "研途 GradPath 最終系統規格書.pdf"
OUT.parent.mkdir(parents=True, exist_ok=True)

FONT_BODY = "/System/Library/Fonts/STHeiti Light.ttc"
FONT_BOLD = "/System/Library/Fonts/STHeiti Medium.ttc"
pdfmetrics.registerFont(TTFont("GPBody", FONT_BODY, subfontIndex=0))
pdfmetrics.registerFont(TTFont("GPBold", FONT_BOLD, subfontIndex=0))
pdfmetrics.registerFontFamily("GPBody", normal="GPBody", bold="GPBold", italic="GPBody", boldItalic="GPBold")

NAVY = colors.HexColor("#172742")
BLUE = colors.HexColor("#5268E8")
MUTED = colors.HexColor("#69798F")
LINE = colors.HexColor("#DDE5EF")
PALE = colors.HexColor("#F2F5FC")

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="CoverKicker", fontName="GPBold", fontSize=9, leading=14, textColor=BLUE, tracking=1.0, spaceAfter=14))
styles.add(ParagraphStyle(name="CoverTitleGP", fontName="GPBold", fontSize=28, leading=39, textColor=NAVY, spaceAfter=8, wordWrap="CJK"))
styles.add(ParagraphStyle(name="CoverSub", fontName="GPBody", fontSize=13, leading=20, textColor=MUTED, spaceAfter=20, wordWrap="CJK"))
styles.add(ParagraphStyle(name="H1GP", fontName="GPBold", fontSize=17, leading=24, textColor=NAVY, spaceBefore=15, spaceAfter=9, keepWithNext=True, wordWrap="CJK"))
styles.add(ParagraphStyle(name="H2GP", fontName="GPBold", fontSize=12, leading=18, textColor=BLUE, spaceBefore=9, spaceAfter=5, keepWithNext=True, wordWrap="CJK"))
styles.add(ParagraphStyle(name="BodyGP", fontName="GPBody", fontSize=9.1, leading=15.2, textColor=colors.HexColor("#26364A"), spaceAfter=5, wordWrap="CJK"))
styles.add(ParagraphStyle(name="SmallGP", fontName="GPBody", fontSize=7.9, leading=12.3, textColor=colors.HexColor("#33445A"), wordWrap="CJK"))
styles.add(ParagraphStyle(name="SmallHeaderGP", fontName="GPBold", fontSize=7.9, leading=12.3, textColor=colors.white, wordWrap="CJK"))
styles.add(ParagraphStyle(name="BulletGP", parent=styles["BodyGP"], leftIndent=12, firstLineIndent=-8, bulletIndent=0, spaceAfter=3))
styles.add(ParagraphStyle(name="MetaGP", fontName="GPBody", fontSize=9.4, leading=15, textColor=NAVY, wordWrap="CJK"))


def inline(text):
    text = escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"`(.+?)`", r'<font name="Courier">\1</font>', text)
    return text


def make_table(rows):
    cooked = []
    for row_index, row in enumerate(rows):
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if cells and all(re.fullmatch(r":?-{3,}:?", c.replace(" ", "")) for c in cells):
            continue
        cell_style = styles["SmallHeaderGP"] if row_index == 0 else styles["SmallGP"]
        cooked.append([Paragraph(inline(c), cell_style) for c in cells])
    if not cooked:
        return None
    cols = max(len(r) for r in cooked)
    for row in cooked:
        row.extend([Paragraph("", styles["SmallGP"])] * (cols - len(row)))
    usable = A4[0] - 36 * mm
    weights = {2: [0.33, 0.67], 3: [0.2, 0.36, 0.44], 4: [0.12, 0.26, 0.36, 0.26]}.get(cols, [1 / cols] * cols)
    if len(weights) != cols:
        weights = [1 / cols] * cols
    table = Table(cooked, colWidths=[usable * w for w in weights], repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "GPBold"),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), .35, LINE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return table


def cover(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, A4[1] - 11 * mm, A4[0], 11 * mm, stroke=0, fill=1)
    canvas.setFillColor(BLUE)
    canvas.rect(0, 0, 5 * mm, A4[1], stroke=0, fill=1)
    canvas.setFillColor(colors.HexColor("#E9EDFF"))
    canvas.circle(A4[0] - 15 * mm, 31 * mm, 24 * mm, stroke=0, fill=1)
    canvas.restoreState()


def later_pages(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(.5)
    canvas.line(18 * mm, A4[1] - 14 * mm, A4[0] - 18 * mm, A4[1] - 14 * mm)
    canvas.setFont("GPBody", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, A4[1] - 11 * mm, "研途 GradPath  |  最終系統規格書 v1.0")
    canvas.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
    canvas.drawString(18 * mm, 9 * mm, "W13 前端開發原型・2026 年 12 月 4 日")
    canvas.drawRightString(A4[0] - 18 * mm, 9 * mm, f"{doc.page}")
    canvas.restoreState()


def build_story():
    source_lines = SOURCE.read_text(encoding="utf-8").splitlines()
    story = [Spacer(1, 26 * mm), Paragraph("GRADPATH  /  PRODUCT SPECIFICATION", styles["CoverKicker"]),
             Paragraph("研途 GradPath", styles["CoverTitleGP"]),
             Paragraph("AI 研究所考試進度規劃系統", styles["CoverSub"]),
             HRFlowable(width="100%", thickness=2, color=BLUE, spaceBefore=3, spaceAfter=18)]
    meta = Table([
        [Paragraph("文件版本", styles["SmallGP"]), Paragraph("最終系統規格書 v1.0", styles["MetaGP"])],
        [Paragraph("版本日期", styles["SmallGP"]), Paragraph("2026 年 12 月 4 日", styles["MetaGP"])],
        [Paragraph("專案階段", styles["SmallGP"]), Paragraph("W13 前端開發原型", styles["MetaGP"])],
        [Paragraph("交付內容", styles["SmallGP"]), Paragraph("可操作響應式網站 + Firebase 整合規格", styles["MetaGP"])],
    ], colWidths=[38 * mm, 112 * mm])
    meta.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), PALE), ("BOX", (0, 0), (-1, -1), .6, LINE), ("INNERGRID", (0, 0), (-1, -1), .3, LINE), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 9), ("RIGHTPADDING", (0, 0), (-1, -1), 9), ("TOPPADDING", (0, 0), (-1, -1), 8), ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
    story += [meta, Spacer(1, 18 * mm), Paragraph("本文件定義 GradPath 的第一版產品範圍、操作流程、介面、資料結構、技術架構與驗收條件，供前端原型及後續 Firebase 整合使用。", styles["BodyGP"]), Spacer(1, 18 * mm), Paragraph("文件來源", styles["H2GP"]), Paragraph("需求定義書、初版系統規劃書，以及 W13 課程開發規範。附件文字已轉化為本文件列出的系統需求與技術條件。", styles["BodyGP"]), PageBreak()]

    # Skip source title/subtitle/date since they appear on the designed cover.
    lines = source_lines[5:]
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line or line == "---":
            i += 1
            continue
        if line.startswith("## "):
            story.append(Paragraph(inline(line[3:]), styles["H1GP"]))
            i += 1
            continue
        if line.startswith("### "):
            story.append(Paragraph(inline(line[4:]), styles["H2GP"]))
            i += 1
            continue
        if line.startswith("| "):
            rows = []
            while i < len(lines) and lines[i].lstrip().startswith("|"):
                rows.append(lines[i])
                i += 1
            table = make_table(rows)
            if table:
                story.extend([Spacer(1, 3), table, Spacer(1, 7)])
            continue
        if line.startswith("- "):
            story.append(Paragraph("• " + inline(line[2:]), styles["BulletGP"]))
            i += 1
            continue
        if re.match(r"\d+\. ", line):
            number, content = line.split(". ", 1)
            story.append(Paragraph(f"{number}. " + inline(content), styles["BulletGP"]))
            i += 1
            continue
        story.append(Paragraph(inline(line), styles["BodyGP"]))
        i += 1
    return story


doc = SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=18 * mm, leftMargin=18 * mm, topMargin=21 * mm, bottomMargin=20 * mm, title="研途 GradPath 最終系統規格書 v1.0", author="GradPath")
doc.build(build_story(), onFirstPage=cover, onLaterPages=later_pages)
print(OUT)
