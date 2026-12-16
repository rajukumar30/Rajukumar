from pathlib import Path
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
import fitz

root = Path(__file__).resolve().parent
fontroot = Path('/usr/share/fonts/truetype/liberation')
for name, suffix in [('ResumeSans','Regular'), ('ResumeSans-Bold','Bold'), ('ResumeSans-Italic','Italic'), ('ResumeSans-BoldItalic','BoldItalic')]:
    pdfmetrics.registerFont(TTFont(name, str(fontroot / f'LiberationSans-{suffix}.ttf')))
pdfmetrics.registerFontFamily('ResumeSans', normal='ResumeSans', bold='ResumeSans-Bold', italic='ResumeSans-Italic', boldItalic='ResumeSans-BoldItalic')
body = ParagraphStyle('body', fontName='ResumeSans', fontSize=10, leading=12.0, textColor=colors.HexColor('#161616'), spaceAfter=2)
name = ParagraphStyle('name', parent=body, fontName='ResumeSans-Bold', fontSize=24, leading=27, alignment=TA_CENTER, spaceAfter=3)
role = ParagraphStyle('role', parent=body, fontSize=13, leading=15, alignment=TA_CENTER, spaceAfter=5)
links = ParagraphStyle('links', parent=body, fontSize=10, leading=12, alignment=TA_CENTER, spaceAfter=2)
heading = ParagraphStyle('heading', parent=body, fontName='ResumeSans-Bold', fontSize=12, leading=14, spaceBefore=7, spaceAfter=2)
bullet = ParagraphStyle('bullet', parent=body, leftIndent=9, firstLineIndent=0, bulletIndent=0, spaceAfter=2)
entry = ParagraphStyle('entry', parent=body, fontName='ResumeSans-Bold', spaceAfter=0)
date = ParagraphStyle('date', parent=body, alignment=TA_RIGHT, fontSize=9.6, spaceAfter=0)
location = ParagraphStyle('location', parent=body, fontName='ResumeSans-Italic', fontSize=9.4, leading=11, spaceAfter=2)
story = []
def p(s, style=body): story.append(Paragraph(s, style))
def section(s):
    p(s, heading)
    story.append(HRFlowable(width='100%', thickness=.55, color=colors.HexColor('#555555'), spaceAfter=3))
def line(title, right):
    t=Table([[Paragraph(title, entry), Paragraph(right, date)]], colWidths=[383, 142])
    t.setStyle(TableStyle([('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),0),('TOPPADDING',(0,0),(-1,-1),0),('BOTTOMPADDING',(0,0),(-1,-1),1),('VALIGN',(0,0),(-1,-1),'TOP')]))
    story.append(t)
def b(s): story.append(Paragraph(s, bullet, bulletText='•'))
def link(url,label): return f'<link href="{url}" color="#161616">{label}</link>'

p('Raju Kumar', name)
p('Software Engineer', role)
p(link('mailto:byraju.dev@gmail.com','byraju.dev@gmail.com')+' &nbsp; | &nbsp; '+link('https://www.byraju.in','www.byraju.in'), links)
p(link('https://www.linkedin.com/in/the-raju-kumar','linkedin.com/in/the-raju-kumar')+' &nbsp; | &nbsp; '+link('https://github.com/rajukumar30','github.com/rajukumar30'), links)

section('Professional Summary')
p('Software Engineer specializing in backend development, with professional experience building and maintaining enterprise applications since July 2025. Skilled in Java, Spring Boot, REST APIs, microservices, performance optimization and application modernization, with hands-on experience in Kafka, Redis, Kubernetes and CI/CD. Builds end-to-end software products through personal and academic projects.')

section('Technical Skills')
for title, value in [
    ('Languages', 'Java (11/17/21), SQL'),
    ('Backend', 'Spring Boot, Spring MVC, Spring Data JPA, Hibernate, Spring Cloud, REST APIs, Microservices'),
    ('Databases &amp; Messaging', 'PostgreSQL, MySQL, Redis, Apache Kafka'),
    ('Security', 'Spring Security, JWT, Authentication, Authorization, Input Validation'),
    ('DevOps &amp; Tools', 'Docker, Kubernetes, Jenkins, CI/CD, Git, GitHub, Maven, Swagger/OpenAPI'),
    ('Testing &amp; Monitoring', 'JUnit, Mockito, Unit and Integration Testing, Dynatrace'),
    ('Core Concepts', 'OOP, Data Structures, Algorithms, Concurrency, Multithreading, SQL Optimization'),
    ('Project Experience', 'React, Next.js, TypeScript, Firebase, Flask, WebSockets'),
]: p(f'<b>{title}:</b> {value}')

section('Professional Experience')
line('Digit Insurance | Software Engineer','Jul 2025 - Present')
p('Bengaluru, India', location)
b('Develop and maintain enterprise backend services, REST APIs and business logic using Java, Spring Boot, Hibernate/JPA and SQL.')
b('Optimized a reporting workflow from approximately <b>10 hours to 1 second</b> through Java multithreading, SQL query optimization and performance analysis.')
b('Contributed to the Java 11 to Java 21 migration, resolving dependency and compatibility issues and validating application behavior.')
b('Implement business workflows, integrate relational databases and apply Spring Security, JWT and input validation.')
b('Work with Kafka, Redis, Docker, Kubernetes and Jenkins in backend development, CI/CD and deployment workflows.')
b('Write unit and integration tests with JUnit and Mockito; investigate production issues, perform root cause analysis and participate in code reviews.')
story.append(Spacer(1,2))
line('Meghalaya Police | Cyber Crime Wing Intern','May 2024 - Jul 2024')
p('Shillong, India', location)
b('Assisted with technical investigations, security documentation and Python-based automation.')

section('Projects')
line('TrackWise - Event-Driven Microservices Platform','Team Project')
b('Made major backend contributions to a Java 17, Spring Boot and Spring Cloud platform with five microservices and 30+ REST APIs; worked with Kafka, MySQL, JWT, Docker and Swagger/OpenAPI.')
line(link('https://orvilo.byraju.in','Orvilo')+' - Restaurant Management SaaS','Personal Project')
b('Building a multi-tenant platform with Spring Boot, PostgreSQL and Next.js, supporting QR ordering, role-based operations, JWT authentication and real-time order updates via WebSockets.')
line('InFace - Face Recognition Attendance System','Academic Project')
b('Built a Next.js, TypeScript, Firebase and Flask application with role-based access, face recognition and geolocation-based attendance validation.')

section('Education')
line('National Institute of Technology, Mizoram','2021 - 2025')
p('B.Tech in Computer Science and Engineering')

path = root / 'Raju_Kumar_Resume.pdf'
doc = SimpleDocTemplate(str(path), pagesize=A4, rightMargin=29, leftMargin=29, topMargin=25, bottomMargin=25, title='Raju Kumar | Software Engineer', author='Raju Kumar', subject='Software Engineer Resume', keywords='Java, Spring Boot, Microservices, REST APIs, Kafka, Redis, Kubernetes, Docker, Jenkins, SQL, PostgreSQL, MySQL, Spring Security, JUnit, Mockito, CI/CD, concurrency, performance optimization')
doc.build(story)
with fitz.open(path) as pdf:
    assert len(pdf)==1, f'Expected one page, got {len(pdf)}'
    page = pdf[0]
    assert all(term in page.get_text() for term in ['Raju Kumar','10 hours to 1 second','TrackWise','Orvilo','InFace','Education'])
    assert len(page.get_links())==5
    page.get_pixmap(matrix=fitz.Matrix(2.3,2.3), alpha=False).save(str(root / 'resume-preview.png'))
    print(f'1 page, {len(page.get_links())} clickable links. {path.stat().st_size} bytes.')
