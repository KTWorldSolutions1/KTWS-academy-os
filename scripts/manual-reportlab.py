"""Offline renderer of the same canonical manual sections; Chromium remains default."""
import json, re, sys
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Image

data=json.load(sys.stdin)
styles=getSampleStyleSheet()
navy=colors.HexColor('#112943')
teal=colors.HexColor('#005C83')
styles.add(ParagraphStyle(name='ManualBody',fontName='Helvetica',fontSize=10.6,leading=15,textColor=navy,spaceAfter=8))
styles.add(ParagraphStyle(name='ManualHeading',fontName='Helvetica-Bold',fontSize=15,leading=19,textColor=navy,spaceBefore=9,spaceAfter=8,keepWithNext=True))
styles.add(ParagraphStyle(name='ManualCover',fontName='Helvetica-Bold',fontSize=34,leading=39,textColor=navy,spaceAfter=18))
styles.add(ParagraphStyle(name='ManualLabel',fontName='Helvetica-Bold',fontSize=9,leading=13,textColor=teal,spaceAfter=14))
story=[]
def fmt(text):
    # Preserve link labels and destinations; escape all other source text.
    parts=re.split(r'(\[[^\]]+\]\(https://[^)]+\))',text)
    for i,p in enumerate(parts):
        m=re.fullmatch(r'\[([^\]]+)\]\((https://[^)]+)\)',p)
        parts[i]=f'<link href="{escape(m[2],{chr(34):"&quot;"})}" color="#005C83">{escape(m[1])}</link>' if m else escape(p)
    return ''.join(parts).replace('\n','<br/>')
def para(text,style='ManualBody'):
    story.append(Paragraph(fmt(text),styles[style]))
def label(text):
    para('LONE STAR TRUCK DRIVING ACADEMY  /  '+text,'ManualLabel')
def block(rows):
    for s in rows:
        if not s: continue
        if s.startswith('#'): para(s.lstrip('# ').strip(),'ManualHeading')
        elif s.startswith('- '): para('• '+s[2:])
        else: para(s)
def page():
    story.append(PageBreak())
label('GREENSBORO  /  DECEMBER 2026')
para('Academy OS\nMaster User Manual','ManualCover')
para('Staff and student field guide · December 30, 2026')
para('Start with a task','ManualHeading')
para('Sign in to Academy OS. Open Live User Guide and search by action. Filter by department or task type. Select a procedure and choose Walk me through it or Open.')
para('Press Alt+J to ask Academy One for instructions. A reply does not confirm a saved record. Reopen the destination to verify the result.')
para('These links require the corresponding role. Verify your campus. Some operations require approval or provider setup. The image uses a fictional test session.')
img=Image(data['sample']); ratio=min(410/img.imageWidth,185/img.imageHeight);img.drawWidth=img.imageWidth*ratio;img.drawHeight=img.imageHeight*ratio;story.append(img)
para('Quick starts and staff procedures are on the following pages.')
for rows in data['manuals']:
    page();label('QUICK START');block(rows)
page();label('STAFF PROCEDURES');para('Find a destination','ManualHeading')
# The exact page IDs remain in the canonical source, and this index uses the live URLs.
for p in sorted(data['pages'],key=lambda x:x['title'].lower()):
    link=next((s.split(' · ')[0] for s in p['rows'] if s.startswith('[')),p['title'])
    para(link)
for p in data['pages']:
    page();label('PROCEDURE  /  '+p['taskType'].upper());block(p['rows'])
page();label('REFERENCE');block(data['detail'])
def footer(canvas,doc):
    canvas.setStrokeColor(teal);canvas.line(48,39,564,39)
    canvas.setFillColor(navy);canvas.setFont('Helvetica',9)
    canvas.drawCentredString(306,25,'ACADEMY OS  •  '+str(doc.page))
doc=SimpleDocTemplate(sys.argv[1],pagesize=letter,leftMargin=50,rightMargin=50,topMargin=46,bottomMargin=55,title='Academy OS • Master User Manual',author='Lone Star Truck Driving Academy')
doc.build(story,onFirstPage=footer,onLaterPages=footer)
