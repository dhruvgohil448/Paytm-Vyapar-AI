#!/usr/bin/env python3
"""Build the Stage 1 deck and the spoken pitch for Paytm Vyapar AI.

Numbers in both files come from the running demo: Ramesh Kirana, the sugar
forecast, the escrowed restock loan, the Paytm-only voucher, and the 15/85 split.
"""

import math
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor as DocxRGB
from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn as aqn
from pptx.util import Emu, Inches as PInches, Pt as PPt

ROOT = Path(__file__).resolve().parent
DECK_PATH = ROOT / "Paytm Vyapar AI - Pitch Deck.pptx"
PITCH_PATH = ROOT / "Paytm Vyapar AI - Spoken Pitch.docx"

FONT = "Noto Sans"
FONT_DIR = ROOT / ".fonts"
W = 13.333
H = 7.5

NAVY = RGBColor(0x04, 0x26, 0x3A)
NAVY_DEEP = RGBColor(0x03, 0x1C, 0x2C)
CYAN = RGBColor(0x00, 0xBA, 0xF2)
CYAN_INK = RGBColor(0x04, 0x66, 0x8F)
INK = RGBColor(0x10, 0x2A, 0x43)
MUTED = RGBColor(0x3E, 0x55, 0x68)
FOOT = RGBColor(0x5C, 0x72, 0x84)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BG = RGBColor(0xF4, 0xF7, 0xFB)
CARD = RGBColor(0xFF, 0xFF, 0xFF)
LINE = RGBColor(0xD5, 0xDE, 0xE6)
BAND = RGBColor(0x04, 0x26, 0x3A)
SOFT = RGBColor(0xE7, 0xEE, 0xF4)
PALE = RGBColor(0xE5, 0xF6, 0xFC)
HAIR = RGBColor(0xD3, 0xE4, 0xEE)

WARNINGS = []


def rgb_docx(color):
    return DocxRGB(color[0], color[1], color[2])


def force_font(run, name):
    run.font.name = name
    rpr = run.font._element
    for tag in ("a:latin", "a:ea", "a:cs"):
        node = rpr.find(aqn(tag))
        if node is None:
            node = etree.SubElement(rpr, aqn(tag))
        node.set("typeface", name)


def paint(slide, color):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def rect(slide, x, y, w, h, fill, line=None):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, PInches(x), PInches(y), PInches(w), PInches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    if line is None:
        shape.line.fill.background()
    else:
        shape.line.color.rgb = line
        shape.line.width = PPt(1)
    return shape


def estimate(paragraphs, width):
    usable = max(0.4, width - 0.06)
    total = 0.0
    for para in paragraphs:
        size = para.get("size", 16)
        bold = para.get("bold", False)
        factor = 0.54 if bold else 0.48
        cpl = max(8, int(usable * 72 / (size * factor)))
        text = para.get("text")
        if text is None:
            text = "".join(run["text"] for run in para.get("runs", []))
        lines = 0
        for chunk in str(text).split("\n"):
            lines += max(1, int(math.ceil(len(chunk) / float(cpl)))) if chunk else 1
        leading = para.get("leading", 1.08)
        total += lines * size * leading / 72.0
        total += para.get("before", 0) / 72.0
        total += para.get("after", 0) / 72.0
    return total


def textbox(slide, x, y, w, h, paragraphs, anchor="top", align="left", name=""):
    need = estimate(paragraphs, w)
    if name and need > h + 0.02:
        WARNINGS.append("%s needs %.2fin inside %.2fin" % (name, need, h))
    shape = slide.shapes.add_textbox(PInches(x), PInches(y), PInches(w), PInches(h))
    frame = shape.text_frame
    frame.word_wrap = True
    frame.auto_size = None
    frame.margin_left = Emu(0)
    frame.margin_right = Emu(0)
    frame.margin_top = Emu(0)
    frame.margin_bottom = Emu(0)
    frame.vertical_anchor = {"top": MSO_ANCHOR.TOP, "middle": MSO_ANCHOR.MIDDLE, "bottom": MSO_ANCHOR.BOTTOM}[anchor]
    align_map = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}
    for index, para in enumerate(paragraphs):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.alignment = align_map[para.get("align", align)]
        paragraph.space_before = PPt(para.get("before", 0))
        paragraph.space_after = PPt(para.get("after", 0))
        paragraph.line_spacing = para.get("leading", 1.08)
        runs = para.get("runs")
        if runs is None:
            runs = [para]
        for spec in runs:
            run = paragraph.add_run()
            run.text = spec.get("text", "")
            run.font.size = PPt(spec.get("size", para.get("size", 16)))
            run.font.bold = spec.get("bold", para.get("bold", False))
            run.font.italic = spec.get("italic", para.get("italic", False))
            run.font.color.rgb = spec.get("color", para.get("color", INK))
            force_font(run, FONT)
    return shape


def write(slide, x, y, w, h, text, size=16, bold=False, color=INK, align="left", anchor="top", leading=1.08, name="", before=0, after=0, italic=False):
    return textbox(
        slide,
        x,
        y,
        w,
        h,
        [{"text": text, "size": size, "bold": bold, "color": color, "align": align, "leading": leading, "before": before, "after": after, "italic": italic}],
        anchor=anchor,
        align=align,
        name=name,
    )


def footer(slide, number, total=9):
    write(slide, 0.55, 7.12, 6.5, 0.28, "Vyapar AI", size=12, bold=True, color=FOOT, name="footer-l")
    write(slide, 9.3, 7.12, 3.5, 0.28, "%02d  /  %02d" % (number, total), size=12, bold=True, color=FOOT, align="right", name="footer-r")


def kicker(slide, label):
    rect(slide, 0, 0, W, 0.08, CYAN)
    write(slide, 0.55, 0.28, 9.2, 0.28, label, size=13, bold=True, color=CYAN_INK, name="kicker-" + label[:18])
    write(slide, 8.4, 0.28, 4.4, 0.28, "PAYTM  ·  MUMBAI", size=12, bold=True, color=FOOT, align="right", name="wordmark")


def notes(slide, say, extra=""):
    body = say.strip()
    if extra:
        body += "\n\nNOTE — " + extra.strip()
    slide.notes_slide.notes_text_frame.text = body


def new_slide(prs, dark=False):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    paint(slide, NAVY if dark else BG)
    return slide


# Spoken words. These are what he says. The slides do the reading.
BEATS = [
    {
        "label": "Slide 1  ·  Title",
        "say": (
            "Ramesh runs a kirana in Dadar. The Soundbox is already on his counter. "
            "Tonight it can say the useful thing: sugar has eighteen hours left. "
            "Vyapar AI is Paytm acting on that sentence."
        ),
        "note": "",
    },
    {
        "label": "Slide 2  ·  Problem statement",
        "say": (
            "This shop did one lakh twenty thousand rupees in thirty days. He is not waiting for customers. "
            "He is waiting on himself. A weekend lifts staples twenty percent, Diwali twenty-five, and he still finds out when someone asks. "
            "Cash in the till rarely becomes the next sack. And a WhatsApp offer can be paid on any QR. Three gaps. That is the whole problem."
        ),
        "note": "",
    },
    {
        "label": "Slide 3  ·  Proposed solution",
        "say": (
            "Every item gets a runway in hours. Under a day is red, under two is yellow, and the Soundbox says the red ones in Hindi. "
            "The loan is the smallest of four numbers: this purchase, the value on the shelf, fifteen percent of the last thirty days, and a cap of fifteen thousand. "
            "He accepts, and the money is escrowed to Dadar Super Stockist. "
            "One Hinglish line goes to a hundred and twenty neighbours who opted in. He can send it twice this week. The third send is refused."
        ),
        "note": "If they flash a three-minute card, drop the sentence about ten wholesalers if you added it, and do not add one.",
    },
    {
        "label": "Slide 4  ·  The receipt",
        "say": (
            "One basket. Two hundred rupees, of which one hundred is sugar. Forty percent off the sugar, only in the Paytm app. "
            "Payable amount, one hundred and sixty. Fifteen percent of that, twenty-four rupees, retires the loan. One hundred and thirty-six stays with Ramesh. "
            "The same voucher on PhonePe pays two hundred, and the Soundbox says the discount was not applied. "
            "The link is signed. It lasts two minutes. It works once."
        ),
        "note": (
            "Optional, only if you have said it aloud once today: "
            "“Paytm par chaalis rupaye discount ke saath, ek sau saath rupaye prapt hue.” "
            "It means: on Paytm, with a forty-rupee discount, one hundred and sixty rupees received. "
            "That is the exact Soundbox line in the code for this bill."
        ),
    },
    {
        "label": "Slide 5  ·  Technology / tech stack",
        "say": (
            "The shop is Expo, iOS and Android. The API is FastAPI, with a contract for inventory, WhatsApp, the NBFC, and payments. "
            "PostgreSQL holds the ledger. Redis holds the Soundbox and burns each link once. "
            "Pytest walks the loop. Locust has run two hundred users. "
            "Paytm, WhatsApp, and the lender are sandbox adapters on those contracts. Going live is a swap of adapters."
        ),
        "note": "If time is short, skip the Redis sentence. Keep the adapter sentence. That is the one they will ask about.",
    },
    {
        "label": "Slide 6  ·  USP",
        "say": (
            "You can buy a forecast, a loan, or a broadcast anywhere. "
            "The product is that Ramesh does all three before the customer leaves, and the cheaper price exists only in Paytm."
        ),
        "note": "Do not read the four cards. One sentence, then let the room read.",
    },
    {
        "label": "Slide 7  ·  Impact and benefits",
        "say": (
            "He gets the sack in time. The neighbour gets a real discount and a quiet week. "
            "The distributor gets escrow on a named SKU, after his price was compared with nine others. "
            "Paytm gets a payment no other QR is allowed to discount, said out loud in the shop."
        ),
        "note": "",
    },
    {
        "label": "Slide 8  ·  Business model",
        "say": (
            "Fifteen percent of each Paytm receipt clears the principal. On this shop's sales, fifteen thousand is gone inside a month. "
            "The discount cannot be redeemed off Paytm, so the volume stays. "
            "The Soundbox is now how he restocks, which is why it stays on the counter. "
            "And he only gets two WhatsApp sends in seven days, so the list survives."
        ),
        "note": (
            "Do not say 58.4 percent unless they ask. It is on the slide for a reader. "
            "If they ask: the offer quotes 58.4 percent a year, which the app shows as twenty-four rupees a day on fifteen thousand. "
            "That twenty-four is the price of the money. The twenty-four on the demo receipt is fifteen percent of one hundred and sixty, paying principal down. Same figure, different job."
        ),
    },
    {
        "label": "Slide 9  ·  Close",
        "say": (
            "See the stockout. Fund the distributor. Sell it on Paytm. Collect on the way out. "
            "The shop is seeded, the sugar is red, and we can open Ramesh Kirana if you want to see it."
        ),
        "note": "Say the last sentence only if the API is up and the phone is on the demo. Otherwise stop after “Collect on the way out.”",
    },
]


def build_deck():
    prs = Presentation()
    prs.slide_width = Emu(12192000)
    prs.slide_height = Emu(6858000)
    prs.core_properties.title = "Paytm Vyapar AI"
    prs.core_properties.author = "Dhruv Gohil"
    prs.core_properties.subject = "Stage 1 pitch · Paytm Build for India AI Hackathon · Mumbai"
    prs.core_properties.category = "Pitch deck"

    title(prs)
    problem(prs)
    solution(prs)
    receipt(prs)
    stack(prs)
    usp(prs)
    impact(prs)
    model(prs)
    close(prs)

    for slide, beat in zip(prs.slides, BEATS):
        notes(slide, beat["say"], beat["note"])

    prs.save(DECK_PATH)
    embed_noto(DECK_PATH)


def title(prs):
    slide = new_slide(prs, dark=True)
    rect(slide, 0, 0, 0.12, H, CYAN)
    write(slide, 0.7, 0.42, 10, 0.3, "PAYTM BUILD FOR INDIA AI HACKATHON", size=13, bold=True, color=CYAN, name="t-eye")
    write(slide, 0.68, 1.15, 11, 0.42, "Paytm", size=22, bold=True, color=CYAN, name="t-paytm")
    write(slide, 0.66, 1.55, 12, 1.05, "Vyapar AI", size=66, bold=True, color=WHITE, name="t-name")
    write(
        slide,
        0.7,
        2.85,
        10.6,
        1.15,
        "See the stockout early. Pay the distributor in escrow.\nCut the price only inside Paytm. Collect the loan from the receipt.",
        size=22,
        color=WHITE,
        leading=1.15,
        name="t-promise",
    )
    write(slide, 0.7, 4.55, 7, 0.32, "Dhruv Gohil", size=15, bold=True, color=HAIR, name="t-who")
    write(slide, 7.2, 4.55, 5.4, 0.32, "Stage 1   ·   Mumbai", size=15, bold=True, color=HAIR, align="right", name="t-stage")
    rect(slide, 0.7, 5.15, 11.9, 0.015, CYAN)
    stats = [
        ("18 hours", "Sugar runway at open"),
        ("₹15,000", "Escrowed to the distributor"),
        ("₹1.2 lakh", "Sales in the last 30 days"),
    ]
    for index, (big, small) in enumerate(stats):
        x = 0.7 + index * 4.05
        write(slide, x, 5.45, 3.7, 0.55, big, size=28, bold=True, color=WHITE, name="t-stat-%d" % index)
        write(slide, x, 6.1, 3.7, 0.4, small, size=14, color=HAIR, name="t-stat-l-%d" % index)


def problem(prs):
    slide = new_slide(prs)
    kicker(slide, "PROBLEM STATEMENT")
    write(slide, 0.55, 0.64, 12.2, 0.55, "Eighteen hours until the sugar is gone.", size=30, bold=True, color=NAVY, name="p-title")
    write(slide, 0.55, 1.28, 12, 0.34, "Ramesh Kirana, Dadar. ₹1.2 lakh of sales in the last 30 days.", size=16, color=MUTED, name="p-sub")

    cards = [
        ("01", "The shelf is a memory", "Burn rate lives in his head. Weekends lift staples 20%. Diwali lifts them 25%. He hears it from the customer.", "He finds out too late."),
        ("02", "Cash misses the sack", "The sack has to be paid today. Money that lands in the till is spent on anything but the tin that is running out.", "The sack is never bought."),
        ("03", "Any QR can take it", "The neighbour has the WhatsApp, and a row of QR codes. Today the price does not care which one he picks.", "The payment can leave."),
    ]
    card_w = 3.95
    gap = 0.16
    x0 = 0.55
    y = 1.82
    ch = 3.15
    for index, (num, head, body, punch) in enumerate(cards):
        x = x0 + index * (card_w + gap)
        rect(slide, x, y, card_w, ch, CARD, LINE)
        rect(slide, x, y, card_w, 0.08, CYAN)
        write(slide, x + 0.24, y + 0.28, card_w - 0.48, 0.3, num, size=14, bold=True, color=CYAN_INK, name="p-n-%d" % index)
        write(slide, x + 0.24, y + 0.62, card_w - 0.48, 0.7, head, size=20, bold=True, color=NAVY, name="p-h-%d" % index)
        write(slide, x + 0.24, y + 1.4, card_w - 0.48, 1.15, body, size=15, color=INK, leading=1.12, name="p-b-%d" % index)
        write(slide, x + 0.24, y + 2.62, card_w - 0.48, 0.36, punch, size=14, bold=True, color=CYAN_INK, name="p-p-%d" % index)

    rect(slide, 0, 5.2, W, 2.3, NAVY)
    rect(slide, 0, 5.2, W, 0.06, CYAN)
    band = [
        ("Ramesh Kirana", "Dadar  ·  400028"),
        ("₹1.2 lakh", "Sales in 30 days"),
        ("18 hours", "Sugar, on red"),
        ("120", "Neighbours opted in"),
    ]
    for index, (big, small) in enumerate(band):
        x = 0.55 + index * 3.2
        write(slide, x, 5.6, 3.0, 0.5, big, size=24, bold=True, color=WHITE, name="p-band-%d" % index)
        write(slide, x, 6.2, 3.0, 0.36, small, size=14, color=HAIR, name="p-band-s-%d" % index)
    write(slide, 9.3, 7.05, 3.5, 0.28, "02  /  09", size=12, bold=True, color=HAIR, align="right", name="p-num")


def solution(prs):
    slide = new_slide(prs)
    kicker(slide, "PROPOSED SOLUTION")
    write(slide, 0.55, 0.64, 12.2, 0.55, "Four moves, on rails he already trusts.", size=30, bold=True, color=NAVY, name="s-title")
    rows = [
        ("01", "See it coming", "Hours of runway on every SKU. Red under a day, yellow under two, spoken in Hindi on the Soundbox."),
        ("02", "Fund the sack", "Smallest of the purchase, the shelf, 15% of sales, and ₹15,000. Escrowed to Dadar Super Stockist."),
        ("03", "Sell it on Paytm", "A Hinglish line to 120 neighbours. The discount applies in the Paytm app. Two sends a week, then a stop."),
        ("04", "Collect from the receipt", "15% of each Paytm receipt retires principal. 85% stays with the shop. Then the radar runs again."),
    ]
    y = 1.5
    for index, (num, head, body) in enumerate(rows):
        rect(slide, 0.55, y, 12.23, 1.22, CARD, LINE)
        rect(slide, 0.55, y, 0.08, 1.22, CYAN)
        write(slide, 0.85, y + 0.18, 1.0, 0.4, num, size=18, bold=True, color=CYAN_INK, name="s-n-%d" % index)
        write(slide, 1.85, y + 0.16, 10.5, 0.38, head, size=20, bold=True, color=NAVY, name="s-h-%d" % index)
        write(slide, 1.85, y + 0.58, 10.5, 0.5, body, size=15, color=INK, name="s-b-%d" % index)
        y += 1.34
    footer(slide, 3)


def receipt(prs):
    slide = new_slide(prs)
    kicker(slide, "THE RECEIPT")
    write(slide, 0.55, 0.64, 12.2, 0.5, "One basket. Two apps. Two prices.", size=30, bold=True, color=NAVY, name="r-title")

    rect(slide, 0.55, 1.4, 7.7, 5.45, CARD, LINE)
    rect(slide, 0.55, 1.4, 7.7, 0.5, NAVY)
    write(slide, 0.8, 1.5, 5, 0.32, "PAYTM APP", size=14, bold=True, color=WHITE, anchor="middle", name="r-k1")
    write(slide, 0.85, 2.05, 6.8, 1.0, "₹160", size=60, bold=True, color=NAVY, name="r-amt")
    write(slide, 0.88, 2.95, 3, 0.3, "payable", size=16, color=MUTED, name="r-pay")
    write(
        slide,
        0.88,
        3.4,
        6.9,
        0.7,
        "Basket ₹200. Sugar in it, ₹100. Forty percent off, on the sugar only.",
        size=16,
        color=INK,
        name="r-body",
    )
    rect(slide, 0.88, 4.25, 3.2, 0.95, PALE)
    rect(slide, 4.22, 4.25, 3.55, 0.95, PALE)
    write(slide, 1.02, 4.32, 2.9, 0.42, "₹24", size=22, bold=True, color=NAVY, name="r-24")
    write(slide, 1.02, 4.76, 2.9, 0.32, "15% retires the loan", size=13, color=MUTED, name="r-24l")
    write(slide, 4.38, 4.32, 3.2, 0.42, "₹136", size=22, bold=True, color=NAVY, name="r-136")
    write(slide, 4.38, 4.76, 3.2, 0.32, "stays with Ramesh", size=13, color=MUTED, name="r-136l")
    write(
        slide,
        0.88,
        5.38,
        6.9,
        0.7,
        "Soundbox: “Paytm par chaalis rupaye discount ke saath, ek sau saath rupaye prapt hue.”",
        size=14,
        italic=True,
        color=INK,
        name="r-quote",
    )
    write(slide, 0.88, 6.2, 6.9, 0.4, "Signed    ·    2 minutes    ·    single use    ·    minimum ₹200", size=13, bold=True, color=CYAN_INK, name="r-guards")

    rect(slide, 8.45, 1.4, 4.33, 5.45, SOFT, LINE)
    rect(slide, 8.45, 1.4, 4.33, 0.5, RGBColor(0xD5, 0xDE, 0xE6))
    write(slide, 8.65, 1.5, 3.9, 0.32, "PHONEPE", size=14, bold=True, color=MUTED, anchor="middle", name="r-k2")
    write(slide, 8.7, 2.05, 3.9, 1.0, "₹200", size=60, bold=True, color=MUTED, name="r-200")
    write(slide, 8.72, 2.95, 3.8, 0.3, "payable", size=16, color=FOOT, name="r-pay2")
    write(
        slide,
        8.72,
        3.45,
        3.85,
        1.15,
        "Same basket. Same voucher. The discount is refused.",
        size=16,
        color=INK,
        name="r-body2",
    )
    write(
        slide,
        8.72,
        5.38,
        3.85,
        1.15,
        "Soundbox: “Payment received at full price. Paytm discount was not applied.”",
        size=14,
        italic=True,
        color=INK,
        name="r-quote2",
    )
    footer(slide, 4)


def stack(prs):
    slide = new_slide(prs)
    kicker(slide, "TECHNOLOGY / TECH STACK USED")
    write(slide, 0.55, 0.64, 12.2, 0.55, "Running code, with a door for the live rails.", size=30, bold=True, color=NAVY, name="k-title")
    cells = [
        ("Merchant app", "Expo SDK 58 and React Native, in TypeScript. Shelf, ten Mumbai wholesalers, credit, and the offer. iOS and Android."),
        ("Four contracts", "FastAPI and Pydantic. OpenAPI for inventory, WhatsApp, the NBFC, and payments. Sandbox adapters speak that JSON."),
        ("Ledger and Soundbox", "PostgreSQL 16 stores the shop, the stock, the loan, the campaign, and every settlement line. Redis 7 stores Soundbox state and burns each nonce once."),
        ("Demand and defence", "Weekends at 1.2×. Diwali at 1.25×, with Holi, Eid, Janmashtami, Dussehra, and Chhath. Gemini 2.0 Flash writes the line. A Hinglish template covers an outage. Pytest walks the loop. Locust has run 200 users."),
    ]
    grid(slide, cells, 5)
    footer(slide, 5)


def usp(prs):
    slide = new_slide(prs)
    kicker(slide, "USP")
    write(slide, 0.55, 0.64, 12.2, 0.55, "What only the whole loop can do.", size=30, bold=True, color=NAVY, name="u-title")
    cells = [
        ("The loan is the purchase", "The amount is the smallest of this order, the shelf, 15% of thirty-day sales, and the ₹15,000 cap. On accept, escrow moves at Dadar Super Stockist."),
        ("The price moves in Paytm", "A signed link, a two-minute life, one use, a ₹200 minimum, and a live campaign. Miss one, and the basket stays ₹200. The Soundbox says which price landed."),
        ("The receipt collects", "15% of a settled Paytm receipt retires principal. 85% stays with the shop. The ledger line is the collection. Nobody dials the shop."),
        ("The shop keeps its habits", "Hindi on the Soundbox he already owns. WhatsApp only to people who opted in. One phone screen for the shelf, the wholesaler, and the loan."),
    ]
    grid(slide, cells, 6)
    footer(slide, 6)


def impact(prs):
    slide = new_slide(prs)
    kicker(slide, "IMPACT & BENEFITS")
    write(slide, 0.55, 0.64, 12.2, 0.55, "A gain on every side of the counter.", size=30, bold=True, color=NAVY, name="i-title")
    cells = [
        ("Merchant", "The stockout becomes a restock before the customer gives up. He accepts credit in the app. The balance shrinks while he sells, and he can read every line."),
        ("Neighbour", "Forty percent off the staple, only when he pays in Paytm. Two messages in seven days. The third is refused, so he has no reason to mute the shop."),
        ("Distributor", "Dadar Super Stockist receives the principal in escrow, against the SKU that opened the loan. Ramesh has already priced that sack at ten Mumbai counters."),
        ("Paytm", "A redeemed offer is a Paytm consumer payment. Another QR cannot offer that price. The Soundbox says the saving in the shop, where the next customer can hear it."),
    ]
    grid(slide, cells, 7)
    footer(slide, 7)


def model(prs):
    slide = new_slide(prs)
    kicker(slide, "BUSINESS MODEL")
    write(slide, 0.55, 0.64, 12.2, 0.5, "Three yields from the same evening.", size=30, bold=True, color=NAVY, name="m-title")
    rows = [
        (
            "01",
            "Credit that turns",
            "The offer quotes 58.4% a year. In the ledger, 15% of each Paytm receipt retires the disbursed principal until it hits zero. On ₹1.2 lakh of monthly sales, ₹15,000 clears inside the month.",
            "₹15,000",
            "clears inside the month",
        ),
        (
            "02",
            "Volume that stays",
            "The discount lands only when the payment comes from the Paytm consumer app. PhonePe, a bad signature, a replay, or an expired link all settle at the full ₹200.",
            "₹160",
            "on Paytm  ·  ₹200 off it",
        ),
        (
            "03",
            "A device with a job",
            "Restock, the Hindi receipt, and the settlement sit on the Soundbox already on the counter. Two WhatsApp sends in seven days, so the 120 neighbours still open the next one.",
            "2",
            "sends in 7 days",
        ),
    ]
    y = 1.4
    for index, (num, head, body, metric, label) in enumerate(rows):
        rect(slide, 0.55, y, 12.23, 1.72, CARD, LINE)
        rect(slide, 0.55, y, 0.08, 1.72, CYAN)
        write(slide, 0.85, y + 0.18, 0.7, 0.32, num, size=14, bold=True, color=CYAN_INK, name="m-n-%d" % index)
        write(slide, 1.6, y + 0.16, 7.6, 0.38, head, size=20, bold=True, color=NAVY, name="m-h-%d" % index)
        write(slide, 1.6, y + 0.6, 7.7, 0.95, body, size=15, color=INK, leading=1.1, name="m-b-%d" % index)
        rect(slide, 9.7, y + 0.28, 0.015, 1.16, LINE)
        write(slide, 9.9, y + 0.32, 2.65, 0.55, metric, size=26, bold=True, color=NAVY, align="center", name="m-met-%d" % index)
        write(slide, 9.9, y + 0.95, 2.65, 0.5, label, size=12, color=MUTED, align="center", name="m-lab-%d" % index)
        y += 1.84
    footer(slide, 8)


def close(prs):
    slide = new_slide(prs, dark=True)
    rect(slide, 0, 0, 0.12, H, CYAN)
    write(slide, 0.75, 0.4, 10, 0.3, "PAYTM VYAPAR AI", size=14, bold=True, color=CYAN, name="c-eye")
    lines = [
        ("01", "See the stockout."),
        ("02", "Fund the distributor."),
        ("03", "Sell it on Paytm."),
        ("04", "Collect on the way out."),
    ]
    y = 1.15
    for index, (num, line) in enumerate(lines):
        write(slide, 0.75, y, 1.1, 0.7, num, size=22, bold=True, color=CYAN, anchor="middle", name="c-n-%d" % index)
        write(slide, 2.0, y, 10, 0.7, line, size=36, bold=True, color=WHITE, anchor="middle", name="c-l-%d" % index)
        y += 1.05
    rect(slide, 0.75, 5.5, 4.2, 0.015, CYAN)
    write(slide, 0.75, 5.75, 10, 0.4, "Ramesh Kirana, Dadar. Seeded. Sugar on red.", size=18, color=WHITE, name="c-ready")
    write(slide, 0.75, 6.55, 7, 0.32, "Dhruv Gohil", size=15, bold=True, color=HAIR, name="c-who")
    write(slide, 7.2, 6.55, 5.4, 0.32, "Stage 1   ·   Mumbai", size=15, bold=True, color=HAIR, align="right", name="c-stage")


def grid(slide, cells, number):
    positions = [(0.55, 1.45), (6.78, 1.45), (0.55, 4.18), (6.78, 4.18)]
    cw, ch = 6.0, 2.55
    for (head, body), (x, y) in zip(cells, positions):
        rect(slide, x, y, cw, ch, CARD, LINE)
        rect(slide, x, y, 0.08, ch, CYAN)
        write(slide, x + 0.28, y + 0.2, cw - 0.5, 0.45, head, size=20, bold=True, color=NAVY, name="g-%d-%s" % (number, head[:12]))
        write(slide, x + 0.28, y + 0.75, cw - 0.5, 1.6, body, size=15, color=INK, leading=1.1, name="g-b-%d-%s" % (number, head[:12]))


def embed_noto(path):
    """Ship Noto Sans inside the deck so the rupee sign survives a machine without Calibri."""
    import zipfile
    from io import BytesIO

    faces = (
        ("regular", "NotoSans-Regular.ttf", 1),
        ("bold", "NotoSans-Bold.ttf", 2),
        ("italic", "NotoSans-Italic.ttf", 3),
    )
    for _, filename, _ in faces:
        if not (FONT_DIR / filename).is_file():
            print("font missing, deck kept in Noto Sans by name only:", filename)
            return

    with zipfile.ZipFile(path, "r") as zin:
        payload = {item.filename: zin.read(item.filename) for item in zin.infolist()}
        order = [item.filename for item in zin.infolist()]

    p_ns = "http://schemas.openxmlformats.org/presentationml/2006/main"
    r_ns = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    rel_ns = "http://schemas.openxmlformats.org/package/2006/relationships"
    ct_ns = "http://schemas.openxmlformats.org/package/2006/content-types"
    etree.register_namespace("p", p_ns)
    etree.register_namespace("r", r_ns)
    etree.register_namespace("a", "http://schemas.openxmlformats.org/drawingml/2006/main")

    pres = etree.fromstring(payload["ppt/presentation.xml"])
    pres.set("embedTrueTypeFonts", "1")
    pres.set("saveSubsetFonts", "0")
    size = pres.find("{%s}sldSz" % p_ns)
    if size is not None:
        size.set("cx", "12192000")
        size.set("cy", "6858000")
        size.set("type", "screen16x9")
    notes = pres.find("{%s}notesSz" % p_ns)

    rels = etree.fromstring(payload["ppt/_rels/presentation.xml.rels"])
    used = []
    for rel in rels:
        rid = rel.get("Id", "")
        if rid.startswith("rId") and rid[3:].isdigit():
            used.append(int(rid[3:]))
    nxt = max(used) + 1 if used else 20
    slots = {}
    for slot, filename, index in faces:
        rid = "rId%d" % nxt
        nxt += 1
        slots[slot] = rid
        node = etree.SubElement(rels, "{%s}Relationship" % rel_ns)
        node.set("Id", rid)
        node.set("Type", "http://schemas.openxmlformats.org/officeDocument/2006/relationships/font")
        node.set("Target", "fonts/font%d.fntdata" % index)
        payload["ppt/fonts/font%d.fntdata" % index] = (FONT_DIR / filename).read_bytes()
        if "ppt/fonts/font%d.fntdata" % index not in order:
            order.append("ppt/fonts/font%d.fntdata" % index)

    listing = etree.Element("{%s}embeddedFontLst" % p_ns)
    entry = etree.SubElement(listing, "{%s}embeddedFont" % p_ns)
    face = etree.SubElement(entry, "{%s}font" % p_ns)
    face.set("typeface", "Noto Sans")
    face.set("pitchFamily", "34")
    face.set("charset", "0")
    for slot in ("regular", "bold", "italic"):
        link = etree.SubElement(entry, "{%s}%s" % (p_ns, slot))
        link.set("{%s}id" % r_ns, slots[slot])
    if notes is not None:
        notes.addnext(listing)
    else:
        pres.append(listing)

    payload["ppt/presentation.xml"] = etree.tostring(pres, xml_declaration=True, encoding="UTF-8", standalone=True)
    payload["ppt/_rels/presentation.xml.rels"] = etree.tostring(rels, xml_declaration=True, encoding="UTF-8", standalone=True)

    ctypes = etree.fromstring(payload["[Content_Types].xml"])
    already = any(el.get("Extension") == "fntdata" for el in ctypes)
    if not already:
        default = etree.Element("{%s}Default" % ct_ns)
        default.set("Extension", "fntdata")
        default.set("ContentType", "application/x-fontdata")
        ctypes.insert(0, default)
        payload["[Content_Types].xml"] = etree.tostring(ctypes, xml_declaration=True, encoding="UTF-8", standalone=True)

    blob = BytesIO()
    with zipfile.ZipFile(blob, "w") as zout:
        for name in order:
            if name not in payload:
                continue
            mode = zipfile.ZIP_STORED if name.endswith(".fntdata") else zipfile.ZIP_DEFLATED
            zout.writestr(name, payload[name], compress_type=mode)
    path.write_bytes(blob.getvalue())


def words(text):
    return len([part for part in text.replace("—", " ").split() if part.strip()])


def shade(cell, hex_color):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)


def set_run_font(run, name, size, bold, color, italic=False):
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color
    rpr = run._element.rPr
    if rpr is None:
        rpr = run._element.get_or_add_rPr()
    rfonts = rpr.rFonts
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)


def add_text(paragraph, text, size, bold, color, italic=False):
    run = paragraph.add_run()
    run.text = text
    set_run_font(run, "Calibri", size, bold, color, italic)
    return run


def para(doc, text, size=13, bold=False, color=None, italic=False, space_before=0, space_after=8, align="left"):
    if color is None:
        color = DocxRGB(0x10, 0x2A, 0x43)
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(space_before)
    paragraph.paragraph_format.space_after = Pt(space_after)
    paragraph.paragraph_format.line_spacing = 1.12
    paragraph.alignment = {"left": WD_ALIGN_PARAGRAPH.LEFT, "center": WD_ALIGN_PARAGRAPH.CENTER}[align]
    add_text(paragraph, text, size, bold, color, italic)
    return paragraph


def callout(doc, text):
    table = doc.add_table(rows=1, cols=1)
    table.autofit = False
    cell = table.cell(0, 0)
    cell.width = Inches(6.77)
    shade(cell, "E5F6FC")
    cell.paragraphs[0].clear()
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.line_spacing = 1.1
    add_text(p, text, 12, False, DocxRGB(0x04, 0x26, 0x3A), italic=False)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def heading(doc, text):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(16)
    paragraph.paragraph_format.space_after = Pt(6)
    add_text(paragraph, text, 20, True, DocxRGB(0x04, 0x26, 0x3A))
    return paragraph


def build_pitch(total_words):
    doc = Document()
    section = doc.sections[0]
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.header_distance = Cm(0.4)
    section.footer_distance = Cm(0.4)

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(13)
    normal.font.color.rgb = DocxRGB(0x10, 0x2A, 0x43)

    cover = doc.add_table(rows=1, cols=1)
    cell = cover.cell(0, 0)
    shade(cell, "04263A")
    cell.paragraphs[0].clear()
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(0)
    add_text(p, "PAYTM BUILD FOR INDIA AI HACKATHON  ·  MUMBAI", 11, True, DocxRGB(0x00, 0xBA, 0xF2))
    p2 = cell.add_paragraph()
    p2.paragraph_format.space_before = Pt(6)
    p2.paragraph_format.space_after = Pt(0)
    add_text(p2, "Vyapar AI", 32, True, DocxRGB(0xFF, 0xFF, 0xFF))
    p3 = cell.add_paragraph()
    p3.paragraph_format.space_before = Pt(2)
    p3.paragraph_format.space_after = Pt(2)
    add_text(p3, "Spoken pitch  ·  Stage 1", 16, False, DocxRGB(0xD3, 0xE4, 0xEE))
    p4 = cell.add_paragraph()
    p4.paragraph_format.space_before = Pt(8)
    p4.paragraph_format.space_after = Pt(2)
    add_text(p4, "Dhruv Gohil", 12, True, DocxRGB(0xFF, 0xFF, 0xFF))

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(8)

    para(
        doc,
        "This is the voice. The deck is the picture. Read this against the nine slides. "
        "The full reading is about %d words, roughly three and a half minutes if you keep moving. "
        "A sixty-second version is after the script." % total_words,
        size=13,
        space_after=8,
    )

    heading(doc, "Before you walk in")
    para(doc, "Do not read the slides. The room can read. You tell the story of one shop, one evening, one basket.", size=13)
    para(doc, "On the business-model slide, leave 58.4% for the eye. Say the sweep, the Paytm lock, and the two-a-week cap.", size=13)
    para(doc, "If you open the phone, the home card is the shortest runway. In this seed that is turmeric, about 14 hours, then tea, then sugar at 18. All three are red. Tap Sugar before you narrate. The loan, the voucher, and the Soundbox line you rehearsed are the sugar ones.", size=13)
    para(doc, "Say the closing offer to open the app only if the API is up. Otherwise end on the four lines.", size=13)

    heading(doc, "The pitch")
    for beat in BEATS:
        para(doc, beat["label"].upper(), size=11, bold=True, color=DocxRGB(0x04, 0x66, 0x8F), space_before=12, space_after=3)
        para(doc, beat["say"], size=13, space_after=4)
        if beat["note"]:
            callout(doc, beat["note"])

    doc.add_page_break()
    heading(doc, "Sixty seconds")
    short = (
        "Ramesh Kirana in Dadar did one lakh twenty thousand rupees last month, and can still be out of sugar before dinner. "
        "Vyapar AI runs on the Soundbox and the phone he already has. The app times every item in hours and speaks the red ones in Hindi. "
        "A restock loan is the smallest of the purchase, the shelf, fifteen percent of sales, and fifteen thousand rupees, and it is escrowed to his distributor. "
        "WhatsApp then takes forty percent off that item, only in the Paytm app. A two-hundred-rupee basket becomes one hundred and sixty, and fifteen percent of the receipt pays the loan. "
        "PhonePe pays the full two hundred. The app, the ledger, and the tests are built. Paytm, WhatsApp, and the lender are sandbox adapters on real contracts. "
        "See the stockout. Fund the distributor. Sell it on Paytm. Collect on the way out."
    )
    para(doc, short, size=13)
    para(doc, "%d words. Read it once at a steady pace and it sits just over a minute." % words(short), size=12, italic=True, color=DocxRGB(0x3E, 0x55, 0x68))

    heading(doc, "Lines that stay accurate")
    truths = [
        "Paytm, WhatsApp, and the NBFC run through sandbox adapters. The forecast, the escrow ledger, the signature checks, the frequency cap, the settlement, and the Expo app are real. Do not say this is already in production Paytm.",
        "The settlement ledger retires principal. It does not compound the daily interest into the outstanding balance. 58.4% a year is the rate quoted on the offer. The app shows it as ₹24 a day on ₹15,000.",
        "The ₹24 on the demo receipt is a different number: 15% of the ₹160 Paytm payment. If you mention both, say they are the same figure and different jobs. If you are inside three minutes, mention only the receipt.",
        "Escrow in this demo goes to Dadar Super Stockist, the distributor on the loan. The ten Mumbai wholesalers are a price board. Tapping another shop does not redirect the escrow.",
        "The home screen opens on the shortest runway, not automatically on sugar. Sugar is red, at 18 hours, and it is the SKU the tests, the voucher, and the seeded Soundbox line use.",
        "There is no separate customer checkout screen. The ₹160 versus ₹200 rule lives in the payment API. The tests are test_paytm_deep_link_applies_sugar_discount and test_phonepe_pays_full_price.",
    ]
    for line in truths:
        para(doc, line, size=13)

    doc.add_page_break()
    heading(doc, "If they ask")

    qa = [
        (
            "Is this live on Paytm?",
            "Payments, WhatsApp, and the NBFC sit behind sandbox adapters. They speak the JSON in the OpenAPI files: inventory, WhatsApp, NBFC, and payments. The forecast, the escrow, the HMAC checks, the two-sends cap, the ledger, and the app are running and tested. Putting the live Paytm payment, the Soundbox channel, WhatsApp, and a lender’s disbursement on the other side of those contracts is an adapter change. I will not tell you it is already in production.",
        ),
        (
            "Why would he give up 15% of every receipt?",
            "Because 85% of a sale that happened is worth more than a sale he lost when the tin was empty. He never held the principal. The distributor did. Each receipt pays a piece of the sack that made the sale. The app shows the line: collected, loan, shop keeps. One loan at a time. A second SKU waits until this balance is zero.",
        ),
        (
            "Why is the rate 58.4%?",
            "That is the annual rate on the offer he accepts. On ₹15,000 the app shows ₹24 a day. That is the price of the money, and it is high because this is meant to last days and weeks, not a year. The 15% sweep is what keeps the tenor that short. The ₹24 on the demo bill is not that interest. It is 15% of ₹160, and it reduces principal. The ledger you can open does the sweep. It does not silently add the daily interest onto the balance.",
        ),
        (
            "What stops the coupon being shared or replayed?",
            "The link is an HMAC over the merchant, the amount, the voucher, the time, and a nonce. Redis stores that nonce once, for whatever life the link has left. The life is 120 seconds. Expired, replayed, rewritten, unknown, under ₹200, campaign over, or any source other than the Paytm consumer app: the payable amount stays the full bill, and the Soundbox says so. A replay does not count a second redemption. Each of those paths has a test.",
        ),
        (
            "What if the model is down?",
            "Gemini 2.0 Flash has four seconds to write one Hinglish sentence. No key, no answer, or an error, and the service uses a template: the item, the percent, the shop, the minimum basket, the voucher, and the line that it works only on the Paytm app. The model writes the words. It does not set the price, the cap, or who may pay.",
        ),
        (
            "What did the load test actually prove?",
            "Locust, headless, 200 users, ramp of 40, for 30 seconds. The mix is a light morning forecast and an evening of inventory reads, ₹160 repayments, and signed Paytm checkouts. You read the error rate and the latency percentiles it prints. That is a hackathon load pass on one machine. It is not a capacity certificate.",
        ),
        (
            "What do you want from Paytm after this round?",
            "A path from these adapters to Paytm payments, the Soundbox channel, WhatsApp, and an NBFC that will escrow a distributor against a named SKU. The wedge is a Soundbox that is already on the counter, because we do not ask the owner to adopt a new device. I am not going to staple a national shop-count onto that. One shop shows the loop. The loop is the pitch.",
        ),
    ]
    for question, answer in qa:
        para(doc, question, size=13, bold=True, space_before=10, space_after=2)
        para(doc, answer, size=13, space_after=4)

    doc.add_page_break()
    heading(doc, "Numbers, if you need one")
    para(doc, "All of these are in the seed, the services, or the flywheel tests. If a figure is not on this page, do not invent it on stage.", size=12, italic=True, color=DocxRGB(0x3E, 0x55, 0x68))

    rows_data = [
        ("Figure", "What it is", "Where it is true"),
        ("18 hours", "Sugar runway when the demo is seeded. Red is under 24 hours. Yellow is under 48.", "Forecast. Home sorts shortest runway first, so turmeric at 14 hours leads the phone."),
        ("₹1,20,000", "Ramesh’s sales over 30 days. Say “one lakh twenty thousand.”", "Merchant.recent_gmv_30d"),
        ("₹15,000", "His Paytm cap, and the loan in the story when that cap is the smallest limit.", "max_preapproved_limit. Credit takes the minimum of four."),
        ("15% of sales", "One of the four limits. 15% of ₹1.2 lakh is ₹18,000, so the ₹15,000 cap binds first.", "GMV_FRACTION in the credit service."),
        ("15% / 85%", "Of each settled receipt: loan, then shop. On the demo bill, ₹24 and ₹136.", "split_deduction_percentage. Settlement test on ₹160."),
        ("58.4% a year", "Rate quoted on the offer. ₹24.00 a day on ₹15,000. Not the ₹24 on the receipt.", "ANNUAL_RATE. Shown on the credit screen as rupees a day."),
        ("₹200 → ₹160", "Basket ₹200, sugar ₹100, 40% off the sugar only, Paytm app only.", "Payment validation. Discount ₹40."),
        ("PhonePe ₹200", "Any source other than the Paytm consumer app pays full price.", "test_phonepe_pays_full_price. Reason WRONG_SOURCE."),
        ("120 neighbours", "Opted-in customers on the broadcast. Two sends in 7 days. The third returns 429.", "Seed, and the frequency-cap test."),
        ("120 seconds", "Life of a signed link. One nonce, then Redis refuses a replay.", "link_ttl_seconds. Replay test."),
        ("10 wholesalers", "Mumbai price board, cheapest marked. Escrow still goes to Dadar Super Stockist.", "mobile vendors list. DISTRIBUTOR_ID on the loan."),
        ("200 users", "Locust, headless, ramp 40, 30 seconds. Forecasts, repayments, signed checkouts.", "README and locustfile."),
        ("Soundbox line", "“Paytm par chaalis rupaye discount ke saath, ek sau saath rupaye prapt hue.”", "Exact string when the discount is ₹40 and the payable is ₹160."),
    ]
    table = doc.add_table(rows=len(rows_data), cols=3)
    table.autofit = False
    table.allow_autofit = False
    widths = (Inches(1.35), Inches(2.7), Inches(2.72))
    for r_index, row_vals in enumerate(rows_data):
        for c_index, value in enumerate(row_vals):
            cell = table.rows[r_index].cells[c_index]
            cell.width = widths[c_index]
            cell.paragraphs[0].clear()
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.05
            if r_index == 0:
                shade(cell, "04263A")
                add_text(p, value, 10, True, DocxRGB(0xFF, 0xFF, 0xFF))
            else:
                if r_index % 2 == 0:
                    shade(cell, "F4F7FB")
                add_text(p, value, 10, c_index == 0, DocxRGB(0x10, 0x2A, 0x43))

    heading(doc, "If they say: show us")
    steps = [
        "API on port 8000, seeded after the last pytest run. Pytest wipes the demo data.",
        "Expo on the phone or simulator. The header should read Ramesh Kirana, Dadar, 400028, Soundbox live.",
        "Home leads with the shortest item. Open Sugar. Confirm it is red, about 18 hours.",
        "Credit. Let the four limits render. Accept. The status goes to disbursed, and the distributor on the offer is Dadar Super Stockist.",
        "Offer. Write the sugar line, then send. The bubble is Hinglish. The link is signed. The screen will say it went to 120 neighbours, and that one more send is allowed this week.",
        "For the two prices, stay honest. Walk the payment tests, or call the validate endpoint: Paytm consumer app returns ₹160 and the Hindi Soundbox line; PhonePe returns ₹200.",
    ]
    for index, step in enumerate(steps, start=1):
        para(doc, "%d.  %s" % (index, step), size=13, space_after=4)

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.LEFT
    add_text(footer, "Vyapar AI  ·  Spoken pitch  ·  Stage 1, Mumbai  ·  Dhruv Gohil", 10, False, DocxRGB(0x5C, 0x72, 0x84))

    doc.core_properties.title = "Paytm Vyapar AI — spoken pitch"
    doc.core_properties.author = "Dhruv Gohil"
    doc.core_properties.subject = "Stage 1 · Paytm Build for India AI Hackathon · Mumbai"
    doc.save(PITCH_PATH)
    return words(short)


def main():
    WARNINGS.clear()
    build_deck()
    spoken = sum(words(beat["say"]) for beat in BEATS)
    short_words = build_pitch(spoken)
    print("deck", DECK_PATH)
    print("pitch", PITCH_PATH)
    print("spoken_words", spoken)
    print("short_words", short_words)
    if WARNINGS:
        print("OVERFLOW")
        for warning in WARNINGS:
            print(" -", warning)
    else:
        print("no overflow warnings")


if __name__ == "__main__":
    main()
