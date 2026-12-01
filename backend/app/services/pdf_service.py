from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.schemas import ReceiptOut


NAVY = colors.HexColor("#0F1F3D")
EMERALD = colors.HexColor("#0D7A5F")
EMERALD_BG = colors.HexColor("#ECFDF5")
SLATE = colors.HexColor("#475569")
BORDER = colors.HexColor("#E2E8F0")
WARM_BG = colors.HexColor("#FAF9F6")


def _fmt_dt(dt) -> str:
    return dt.strftime("%d %b %Y, %I:%M %p UTC")


def generate_receipt_pdf(receipt: ReceiptOut) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"VaaniProof Receipt {receipt.agreement_code}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "VPTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=20,
        textColor=NAVY,
        spaceAfter=2,
    )
    subtitle_style = ParagraphStyle(
        "VPSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=SLATE,
        spaceAfter=10,
    )
    section_heading = ParagraphStyle(
        "VPSection",
        parent=styles["Heading3"],
        fontName="Helvetica-Bold",
        fontSize=10.5,
        textColor=NAVY,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "VPBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=14.5,
        textColor=colors.HexColor("#1E293B"),
    )
    disclaimer_style = ParagraphStyle(
        "VPDisclaimer",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=SLATE,
    )

    elements = []

    # Header band
    header_table = Table(
        [
            [
                Paragraph("<b>VaaniProof</b><br/><font size='9' color='#CBD5E1'>Every Promise Deserves Proof.</font>",
                          ParagraphStyle("HLeft", fontName="Helvetica-Bold", fontSize=16, textColor=colors.white, leading=18)),
                Paragraph(
                    f"<b>DIGITAL AGREEMENT RECEIPT</b><br/><font size='9' color='#A7F3D0'>ID: {receipt.agreement_code} · Version {receipt.version_number}</font>",
                    ParagraphStyle("HRight", fontName="Helvetica-Bold", fontSize=10.5, textColor=colors.white, alignment=2, leading=15),
                ),
            ]
        ],
        colWidths=[87 * mm, 87 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), NAVY),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 12),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
            ]
        )
    )
    elements.append(header_table)
    elements.append(Spacer(1, 8))

    # Verified badge row
    status_table = Table(
        [
            [
                Paragraph(
                    f"<b>STATUS: {receipt.verification_status_label.upper()}</b>",
                    ParagraphStyle("Badge", fontName="Helvetica-Bold", fontSize=9.5, textColor=EMERALD),
                ),
                Paragraph(
                    f"Language: {receipt.language.upper()} · Issued: {_fmt_dt(receipt.provider_confirmed_at)}",
                    ParagraphStyle("Issued", fontName="Helvetica", fontSize=8.5, textColor=SLATE, alignment=2),
                ),
            ]
        ],
        colWidths=[105 * mm, 69 * mm],
    )
    status_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), EMERALD_BG),
                ("BOX", (0, 0), (-1, -1), 0.75, EMERALD),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    elements.append(status_table)
    elements.append(Spacer(1, 10))

    # Service summary
    elements.append(Paragraph(receipt.service_title, title_style))
    elements.append(Paragraph(f"Agreed Record Reference: {receipt.agreement_code} (Version {receipt.version_number})", subtitle_style))

    key_terms = Table(
        [
            [
                Paragraph("<font size='8' color='#64748B'>AGREED AMOUNT</font><br/><b><font size='13' color='#0F1F3D'>INR {:,.2f}</font></b>".format(receipt.amount_inr), body_style),
                Paragraph(f"<font size='8' color='#64748B'>COMPLETION DEADLINE</font><br/><b><font size='12' color='#0F1F3D'>{receipt.deadline_text}</font></b>", body_style),
                Paragraph(f"<font size='8' color='#64748B'>AGREEMENT VERSION</font><br/><b><font size='12' color='#0F1F3D'>v{receipt.version_number}</font></b>", body_style),
            ]
        ],
        colWidths=[58 * mm, 68 * mm, 48 * mm],
    )
    key_terms.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), WARM_BG),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("TOPPADDING", (0, 0), (-1, -1), 9),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    elements.append(key_terms)

    elements.append(Paragraph("Agreement Description", section_heading))
    elements.append(Paragraph(receipt.description, body_style))

    elements.append(Paragraph("Responsibilities & Scope Notes", section_heading))
    elements.append(Paragraph(receipt.responsibilities, body_style))

    elements.append(Paragraph("Independent Two-Party Confirmations", section_heading))
    parties_table = Table(
        [
            ["Role", "Participant Name", "Account Email", "Confirmed Timestamp"],
            [
                "Customer",
                receipt.customer_name,
                receipt.customer_email,
                _fmt_dt(receipt.customer_confirmed_at),
            ],
            [
                "Service Provider",
                receipt.provider_name,
                receipt.provider_email,
                _fmt_dt(receipt.provider_confirmed_at),
            ],
        ],
        colWidths=[30 * mm, 42 * mm, 54 * mm, 48 * mm],
    )
    parties_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("BACKGROUND", (0, 1), (-1, -1), colors.white),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    elements.append(parties_table)
    elements.append(Spacer(1, 16))

    disclaimer_box = Table(
        [[Paragraph(f"<b>Important Notice:</b> {receipt.legal_disclaimer}", disclaimer_style)]],
        colWidths=[174 * mm],
    )
    disclaimer_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    elements.append(disclaimer_box)

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
