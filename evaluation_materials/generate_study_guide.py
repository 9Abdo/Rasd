from pathlib import Path
from xml.sax.saxutils import escape

import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Image,
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "RASD_Second_Evaluation_Study_Guide_AR.pdf"
REGULAR_FONT = ASSETS / "Tajawal-Regular.ttf"
BOLD_FONT = ASSETS / "Tajawal-Bold.ttf"

PURPLE = colors.HexColor("#5B2C91")
LAVENDER = colors.HexColor("#F2EAF8")
PALE = colors.HexColor("#FAF7FC")
INK = colors.HexColor("#292333")
MUTED = colors.HexColor("#706879")
LINE = colors.HexColor("#DDD2E8")
AMBER = colors.HexColor("#8B5A16")
GREEN = colors.HexColor("#28633B")


def rtl(value: str) -> str:
    return get_display(arabic_reshaper.reshape(value))


def para(value: str, style="body"):
    return Paragraph(rtl(escape(value)), STYLES[style])


def mixed(value: str, style="body"):
    return Paragraph(value, STYLES[style])


def bullet(value: str):
    return para("• " + value, "body")


def heading(value: str, level=1):
    return para(value, f"h{level}")


def section_title(value: str, number=None):
    label = f"{number}. {value}" if number else value
    table = Table([[para(label, "h1")]], colWidths=[178 * mm])
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), LAVENDER),
        ("BOX", (0, 0), (-1, -1), 0.6, LINE),
        ("LINEBEFORE", (0, 0), (0, -1), 4, PURPLE),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return [Spacer(1, 4 * mm), table, Spacer(1, 3 * mm)]


def cell(value, style="small"):
    return para(value, style)


def make_table(headers, rows, widths, font_size=8.5):
    data = [[cell(item, "table_header") for item in headers]]
    for row in rows:
        data.append([cell(str(item), "small") for item in row])
    table = Table(data, colWidths=widths, repeatRows=1, hAlign="RIGHT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PURPLE),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.45, LINE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    return table


def fit_image(filename, max_width, max_height):
    image = Image(str(ASSETS / filename))
    ratio = min(max_width / image.imageWidth, max_height / image.imageHeight)
    image.drawWidth = image.imageWidth * ratio
    image.drawHeight = image.imageHeight * ratio
    image.hAlign = "CENTER"
    return image


def footer(canvas, doc):
    canvas.saveState()
    width, height = A4
    canvas.setStrokeColor(LINE)
    canvas.line(16 * mm, 14 * mm, width - 16 * mm, 14 * mm)
    canvas.setFont("Tajawal", 8)
    canvas.setFillColor(MUTED)
    canvas.drawRightString(width - 17 * mm, 9 * mm, rtl("رَصْد | دليل مذاكرة التقييم الثاني"))
    canvas.setFont("Helvetica", 8)
    canvas.drawString(17 * mm, 9 * mm, str(doc.page))
    canvas.restoreState()


def register_styles():
    pdfmetrics.registerFont(TTFont("Tajawal", str(REGULAR_FONT)))
    pdfmetrics.registerFont(TTFont("Tajawal-Bold", str(BOLD_FONT)))
    base = getSampleStyleSheet()
    return {
        "body": ParagraphStyle(
            "ArabicBody", parent=base["BodyText"], fontName="Tajawal",
            fontSize=9.4, leading=15, textColor=INK, alignment=TA_RIGHT,
            spaceAfter=2.2 * mm,
        ),
        "small": ParagraphStyle(
            "ArabicSmall", parent=base["BodyText"], fontName="Tajawal",
            fontSize=7.6, leading=11, textColor=INK, alignment=TA_RIGHT,
        ),
        "table_header": ParagraphStyle(
            "ArabicTableHeader", parent=base["BodyText"], fontName="Tajawal-Bold",
            fontSize=8, leading=11, textColor=colors.white, alignment=TA_RIGHT,
        ),
        "h1": ParagraphStyle(
            "ArabicH1", parent=base["Heading1"], fontName="Tajawal-Bold",
            fontSize=15, leading=20, textColor=PURPLE, alignment=TA_RIGHT,
            spaceBefore=1 * mm, spaceAfter=1 * mm,
        ),
        "h2": ParagraphStyle(
            "ArabicH2", parent=base["Heading2"], fontName="Tajawal-Bold",
            fontSize=11, leading=16, textColor=PURPLE, alignment=TA_RIGHT,
            spaceBefore=2 * mm, spaceAfter=1 * mm,
        ),
        "cover": ParagraphStyle(
            "CoverTitle", parent=base["Title"], fontName="Tajawal-Bold",
            fontSize=27, leading=39, textColor=PURPLE, alignment=TA_RIGHT,
        ),
        "cover_sub": ParagraphStyle(
            "CoverSub", parent=base["BodyText"], fontName="Tajawal",
            fontSize=14, leading=23, textColor=INK, alignment=TA_RIGHT,
        ),
        "caption": ParagraphStyle(
            "Caption", parent=base["BodyText"], fontName="Tajawal",
            fontSize=8, leading=12, textColor=MUTED, alignment=TA_CENTER,
        ),
        "english": ParagraphStyle(
            "English", parent=base["BodyText"], fontName="Helvetica",
            fontSize=7.7, leading=10, textColor=INK, alignment=TA_LEFT,
            wordWrap="CJK",
        ),
        "callout": ParagraphStyle(
            "Callout", parent=base["BodyText"], fontName="Tajawal-Bold",
            fontSize=9, leading=14, textColor=AMBER, alignment=TA_RIGHT,
            backColor=colors.HexColor("#FFF5E5"),
            borderColor=colors.HexColor("#F2D9AE"), borderWidth=0.5,
            borderPadding=7, spaceBefore=2 * mm, spaceAfter=3 * mm,
        ),
    }


def work_entry(index, citation, relevance):
    return KeepTogether([
        mixed(escape(f"[{index}] {citation}"), "english"),
        Spacer(1, 1 * mm),
        para(relevance, "body"),
    ])


def build():
    global STYLES
    for path in (REGULAR_FONT, BOLD_FONT):
        if not path.is_file():
            raise FileNotFoundError(f"Required Tajawal font not found: {path}")
    for name in ("login.png", "upload.png", "results.png", "model.png"):
        if not (ASSETS / name).is_file():
            raise FileNotFoundError(f"Required screenshot not found: {name}")
    STYLES = register_styles()

    doc = SimpleDocTemplate(
        str(OUTPUT), pagesize=A4,
        rightMargin=16 * mm, leftMargin=16 * mm,
        topMargin=15 * mm, bottomMargin=20 * mm,
        title="رَصْد | دليل مذاكرة التقييم الثاني",
        author="فريق مشروع رَصْد",
        subject="واجهة المستخدم، تعلم الآلة، النتائج، ومراجعة الأدبيات",
    )
    story = []

    story += [
        Spacer(1, 30 * mm),
        para("رَصْد | RASD", "cover"),
        Spacer(1, 4 * mm),
        para("دليل مذاكرة المشروع والتقييم الثاني", "cover_sub"),
        Spacer(1, 8 * mm),
        para("واجهة المستخدم وتجربته · تعلم الآلة · النتائج · مراجعة الأدبيات", "body"),
        Spacer(1, 16 * mm),
        fit_image("results.png", 165 * mm, 74 * mm),
        Spacer(1, 14 * mm),
        para("حزمة شرح مبنية على ملفات المشروع والنتائج المحفوظة، مع مراجع علمية قابلة للتحقق.", "body"),
        Spacer(1, 12 * mm),
        para("أسماء الفريق: ____________________     الجامعة/المقرر: ____________________", "body"),
        para("المشرف: ____________________     التاريخ: ____________________", "body"),
        PageBreak(),
    ]

    story += section_title("كيف تستخدم هذا الدليل؟", 1)
    story += [
        para("هذا الدليل يساعد الفريق على فهم ما بُني فعليًا والاستعداد لشرحه. هو مادة مذاكرة ومسودة أساس أكاديمي، وليس بديلًا عن قراءة الأوراق العلمية أو مراجعة متطلبات المشرف.", "body"),
        heading("ملخص المشروع", 2),
        para("رَصْد تطبيق ويب لمساندة فرق الاحتفاظ بالعملاء. يرفع المستخدم ملف مشتركين، يتحقق النظام من الحقول، يمرر الخصائص إلى نموذج تعلم آلة، ثم يعرض درجة الخطر ومؤشرات تساعد الفريق على ترتيب المتابعة. التنبؤ ليس حكمًا مؤكدًا ولا يثبت سبب مغادرة أي عميل.", "body"),
        heading("المشكلة والهدف", 2),
        para("تحتوي ملفات العملاء على خصائص اشتراك وفوترة متعددة، ومراجعتها يدويًا لا تساعد على ترتيب الأولويات بسرعة. الهدف هو بناء مسار متكامل من إدخال البيانات إلى تقدير خطر التسرب وعرض نتائج قابلة للمراجعة البشرية.", "body"),
        heading("مَن المستخدم؟", 2),
        para("موظف أو مسؤول فريق خدمة العملاء/الاحتفاظ الذي يحتاج إلى مراجعة دفعة عملاء، فهم مؤشرات المخاطر، واختيار إجراء مناسب. النظام أداة دعم قرار وليس نظامًا يتخذ إجراءً تجاريًا مستقلًا.", "body"),
        heading("رحلة الاستخدام", 2),
        make_table(
            ["المرحلة", "ماذا يحدث؟"],
            [
                ["الدخول", "مصادقة المستخدم قبل فتح صفحات النظام."],
                ["الرفع والفحص", "قبول CSV/Excel والتحقق من الأعمدة والقيم وصفوف البيانات."],
                ["التحليل", "يمر Laravel بالملف إلى خدمة Python المحمية لتشغيل النموذج."],
                ["النتائج", "حفظ الملخص والصفوف وعرض المقاييس والمخاطر والعملاء."],
                ["المتابعة", "مرشحات، محاكاة العتبة، تصدير، أو حملة في وضع تجريبي افتراضي."],
            ],
            [35 * mm, 142 * mm],
        ),
        Spacer(1, 5 * mm),
        para("تنبيه: لا تصف الإرسال الحي كميزة مستخدمة في العرض إلا إذا تم إعداد مزود البريد/الرسائل والتحقق منه. الإعداد الافتراضي للحملات هو المحاكاة.", "callout"),
        PageBreak(),
    ]

    story += section_title("UI/UX: الشاشات والرحلة المرئية", 2)
    story.append(para("تدعم الواجهة العربية والإنجليزية. الصور التالية مأخوذة من شاشات المشروع؛ هي أمثلة واجهة وليست دليلًا على نشر النظام في بيئة إنتاج.", "body"))
    for filename, caption in [
        ("login.png", "شاشة تسجيل الدخول والوصول المحمي."),
        ("upload.png", "رفع ملف البيانات وبدء خطوات التحقق والتحليل."),
        ("results.png", "مثال لشاشة النتائج. الملف الظاهر تجريبي ويتعلق بعميل واحد؛ قيمة 100% ليست مقياس جودة النموذج."),
        ("model.png", "واجهة مقاييس النموذج المحفوظة."),
    ]:
        story += [
            fit_image(filename, 165 * mm, 58 * mm),
            para(caption, "caption"),
            Spacer(1, 2 * mm),
        ]
    story += [
        para("نقاط UX التي يمكن مناقشتها: وضوح حالة الرفع، رسائل التحقق والأخطاء، عرض مستوى الخطر مع تفسير حدوده، وإبقاء الإجراء النهائي بيد المستخدم. عند تقديم العرض، افصل بين جودة الواجهة وبين الدليل التجريبي على دقة النموذج.", "body"),
        PageBreak(),
    ]

    story += section_title("المعمارية وتدفق البيانات", 3)
    story += [
        para("النظام مقسّم إلى واجهة، API، وخدمة استدلال. هذا يفصل تجربة الاستخدام والمصادقة/الحفظ عن تشغيل مكتبات Python.", "body"),
        make_table(
            ["المكوّن", "المسؤولية"],
            [
                ["React + Vite", "العرض، النماذج، رفع الملف، النتائج، الرسوم، وإدارة تفاعل المستخدم."],
                ["Laravel API", "المصادقة، التحقق والتخزين، التحليلات، العملاء، الحملات، وإعدادات الحساب."],
                ["Python FastAPI", "التحقق المتخصص وتجهيز الخصائص وتشغيل النموذج وإرجاع النتيجة."],
                ["MySQL/MariaDB", "حفظ حسابات التطبيق وبيانات التحليلات والحملات."],
            ],
            [42 * mm, 135 * mm],
        ),
        Spacer(1, 5 * mm),
        make_table(
            ["تدفق الطلب", "الوصف"],
            [
                ["1. المستخدم → React", "اختيار الملف أو الصفحة والإجراء المطلوب."],
                ["2. React → Laravel", "طلب محمي بالتوكن؛ Laravel يتحقق من المستخدم والمدخلات."],
                ["3. Laravel → AI service", "إرسال الملف إلى FastAPI عبر رمز خدمة داخلي."],
                ["4. FastAPI → model", "فحص الأعمدة، تجهيز الخصائص، ثم predict_proba."],
                ["5. النتيجة → Laravel → React", "إرجاع النتيجة، حفظها عند الحاجة، ثم عرضها للمستخدم."],
            ],
            [42 * mm, 135 * mm],
        ),
        Spacer(1, 5 * mm),
        para("نقطة أمنية: أسرار البيئة ورمز الخدمة لا توضع في التقرير أو الحزمة العامة. صورة التشغيل المحلي لا تعني أن النظام مستضاف على الإنترنت.", "callout"),
        PageBreak(),
    ]

    story += section_title("البيانات والخصائص", 4)
    story += [
        make_table(
            ["عنصر", "القيمة المسجلة"],
            [
                ["ملف التدريب", "data/telco_original.csv"],
                ["الحجم", "7,043 صفًا × 21 عمودًا"],
                ["Churn=No", "5,174 سجلًا"],
                ["Churn=Yes", "1,869 سجلًا، نحو 26.5%"],
                ["خصائص التدريب", "18 خاصية أصلية"],
                ["بعد الترميز", "40 عمودًا رقميًا"],
                ["ملف التجربة", "sample_upload.csv، 200 سجل دون عمود Churn"],
            ],
            [42 * mm, 135 * mm],
        ),
        heading("الخصائص الثماني عشرة", 2),
        para("الجنس؛ SeniorCitizen؛ Partner؛ Dependents؛ tenure؛ PhoneService؛ MultipleLines؛ InternetService؛ OnlineSecurity؛ OnlineBackup؛ DeviceProtection؛ TechSupport؛ StreamingTV؛ StreamingMovies؛ Contract؛ PaperlessBilling؛ PaymentMethod؛ MonthlyCharges.", "body"),
        heading("ما الذي لا يدخل للنموذج؟", 2),
        para("customerID معرّف وليس خاصية تدريب، وTotalCharges مستبعدة من قائمة التدريب. Churn هو الهدف الذي يستخدمه التدريب، ولا يلزم أن يكون موجودًا في ملف التنبؤ.", "body"),
        heading("تجهيز البيانات", 2),
        bullet("أربعة أعمدة ثنائية تحوّل باستخدام LabelEncoder."),
        bullet("الأعمدة الفئوية الأخرى تتحول باستخدام get_dummies، وتُعاد محاذاة الأعمدة مع ما تعلمه التدريب."),
        bullet("SeniorCitizen وtenure وMonthlyCharges خصائص رقمية."),
        bullet("يتحقق النظام من الأعمدة والقيم، ويستبعد الصفوف ذات أخطاء البيانات الأساسية، بينما تحذيرات الهاتف/البريد لا تمنع التحليل."),
        para("مصدر البيانات الأصلي ورابطه وترخيصه غير موثقين داخل المستودع. لذلك لا تنسب الملف إلى IBM أو Kaggle أو جهة أخرى قبل الحصول على سجل المصدر الأصلي.", "callout"),
        PageBreak(),
    ]

    story += section_title("منهجية تعلم الآلة", 5)
    story += [
        heading("تعريف المهمة", 2),
        para("تصنيف ثنائي يتنبأ بعمود Churn (Yes/No) من خصائص العميل والاشتراك. في التدريب توجد تسميات حقيقية؛ في التشغيل تكون غير موجودة لأن المطلوب تقديرها.", "body"),
        heading("خطوات التدريب الفعلية في ai/train.py", 2),
        bullet("تقسيم عشوائي 80% تدريب و20% اختبار، random_state=42، دون stratify."),
        bullet("ترميز الهدف باستخدام LabelEncoder."),
        bullet("ترميز الخصائص داخل NotebookPreprocessor."),
        bullet("SMOTE داخل imbalanced-learn Pipeline، أي يطبق عند fit على بيانات التدريب لا على الاختبار."),
        bullet("XGBClassifier: n_estimators=100، learning_rate=0.1، max_depth=5، random_state=42، eval_metric=logloss."),
        bullet("حفظ pipeline ومقاييس الاختبار ومتوسط الخصائص في ai/model/model.joblib."),
        heading("كيف يعمل XGBoost باختصار؟", 2),
        para("يبني النموذج أشجار قرار متتابعة. تضيف كل شجرة تصحيحًا للأخطاء المتبقية في التنبؤات السابقة، مع تنظيم لتقليل التعقيد. خرج predict_proba تقدير احتمالي يستخدمه التطبيق لإنشاء درجة خطر.", "body"),
        heading("من الاحتمال إلى واجهة مفهومة", 2),
        para("التطبيق يعرض مستوى منخفض تحت 30%، متوسط من 30% إلى أقل من 50%، ومرتفع عند 50% فأكثر. التنبؤ الثنائي الافتراضي لـXGBoost يستخدم عتبة 0.5؛ لذلك قد يظهر العميل في فئة خطر متوسط مع أن prediction يساوي will_stay. مستوى الخطر المعروض ليس هو نفسه قرار التصنيف.", "body"),
        heading("حدود التفسير", 2),
        para("الأسباب النصية تُشتق من أهمية الخصائص وانحراف القيمة عن متوسط التدريب ثم تُطابق مع تسميات تفسيرية. هذا ليس SHAP، ولا يثبت أن الخاصية سببت مغادرة العميل. يجب تقديمه كمؤشر إرشادي فقط.", "body"),
        para("تنبيه منهجي: SMOTE يطبق بعد ترميز one-hot داخل Pipeline. من المناسب مناقشة أن الاستيفاء على الأعمدة الفئوية المرمزة قد ينتج تمثيلات تركيبية غير طبيعية، ومقارنة ذلك مستقبلًا بـSMOTENC أو بدائل أخرى.", "callout"),
        PageBreak(),
    ]

    story += section_title("النتائج الفعلية للنموذج", 6)
    story += [
        para("الأرقام التالية أعيد قراءتها من ai/model/model.joblib في الحزمة وقت إعداد هذا الدليل.", "body"),
        make_table(
            ["المقياس", "النتيجة", "التفسير"],
            [
                ["Train accuracy", "82.91%", "الدقة على بيانات التدريب بعد الملاءمة."],
                ["Test accuracy", "80.55%", "صحة التصنيف الإجمالية في مجموعة الاختبار."],
                ["Precision", "63.8%", "من توقعات المغادرة، كم منها كان مغادرة فعلية."],
                ["Recall", "61.4%", "من حالات المغادرة الفعلية، كم اكتشفها النموذج."],
                ["F1", "62.6%", "متوسط توافقي بين Precision وRecall."],
                ["ROC-AUC", "0.854", "قدرة التمييز عبر عتبات مختلفة؛ لا تعني Accuracy=85.4%."],
            ],
            [35 * mm, 29 * mm, 113 * mm],
        ),
        heading("مصفوفة الالتباس", 2),
        make_table(
            ["الحقيقة \\ التوقع", "No (بقاء)", "Yes (مغادرة)"],
            [
                ["No (بقاء)", "906 — TN", "130 — FP"],
                ["Yes (مغادرة)", "144 — FN", "229 — TP"],
            ],
            [72 * mm, 52 * mm, 53 * mm],
        ),
        Spacer(1, 4 * mm),
        para("اختبار النموذج يحوي 1,409 سجلًا (5,634 تدريبًا). بناءً على ترتيب الفئات No ثم Yes، اكتشف النموذج 229 من أصل 373 مغادرة فعلية، وفوّت 144 حالة. كما صنّف 130 عميلًا باقين كتوقع مغادرة.", "body"),
        heading("قراءة النتائج وحدودها", 2),
        bullet("لا تكتفِ بـAccuracy بسبب عدم توازن الهدف؛ اعرض Precision وRecall ومصفوفة الالتباس."),
        bullet("التقييم split واحد عشوائي من مجموعة البيانات نفسها؛ لا توجد في سكربت التدريب الحالي تجربة اختبار خارجي أو cross-validation."),
        bullet("صورة التحليل التجريبي في الواجهة ليست نتيجة تقييم النموذج، ولا يجوز تعميم نسبة عميل واحد على كل العملاء."),
        bullet("لا توجد مقارنة محفوظة بين XGBoost وخوارزميات بديلة؛ لا تدّع أنه الأفضل دون تنفيذ مقارنة عادلة."),
        PageBreak(),
    ]

    story += section_title("مراجعة الأدبيات: الأعمال ذات الصلة 1–4", 7)
    story += [
        para("تظهر الأعمال التالية خطوطًا متكاملة في أدبيات التسرب: إدارة المشكلة، نماذج التصنيف، معالجة عدم توازن الفئات، وتفسير القيمة التجارية للتنبؤ.", "body"),
        work_entry(1, "Hadden et al. (2007), Computer assisted customer churn management: State-of-the-art and future trends.", "مراجعة لحقل إدارة التسرب ومكونات أنظمة الدعم. تفيد في تأطير المشكلة بوصفها دورة إدارة عميل، لا مجرد تدريب مصنف. DOI موثق في قائمة المراجع."),
        work_entry(2, "Coussement & Van den Poel (2008), Churn prediction in subscription services: An application of support vector machines while comparing two parameter-selection techniques.", "يدرس تطبيق SVM في خدمات الاشتراك واختيار إعداداته. يرتبط بالمشروع كخط أساس سابق يوضح أن اختيار الإعداد وطريقة التقييم جزء من المنهج."),
        work_entry(3, "Burez & Van den Poel (2009), Handling class imbalance in customer churn prediction.", "يركز مباشرة على عدم توازن فئة التسرب وكيف يؤثر اختيار طريقة المعالجة على التنبؤ. علاقته بالمشروع واضحة لأن التدريب يتضمن SMOTE؛ ينبغي مقارنة أثره بدل افتراض أنه يحسن كل مقياس."),
        work_entry(4, "Tsai & Lu (2009), Customer churn prediction by hybrid neural networks.", "يقدم اتجاه الشبكات العصبية الهجينة لتوقع التسرب. يستخدم هنا للمقارنة المنهجية مع عائلة الأشجار المعززة، لا لإسناد نتيجة رقمية غير موجودة في ملفاتنا."),
        para("ملاحظة: الملخصات هنا تلخص موضوع العمل وعلاقته بالمشروع؛ يجب الرجوع إلى المقالة نفسها قبل نسبة نتيجة تجريبية محددة إليها.", "callout"),
        PageBreak(),
    ]

    story += section_title("مراجعة الأدبيات: الأعمال ذات الصلة 5–8", 8)
    story += [
        work_entry(5, "Huang, Kechadi, & Buckley (2012), Customer churn prediction in telecommunications.", "عمل متخصص في توقع تسرب الاتصالات، وهو أقرب سياق تطبيقي لمشروع رَصْد. يساعد في تأطير نمذجة بيانات الاشتراك وسمات القطاع."),
        work_entry(6, "Verbeke et al. (2012), New insights into churn prediction in the telecommunication sector: A profit driven data mining approach.", "يجعل الربحية/القيمة التجارية محور تقييم نماذج التسرب. هذا يذكرنا أن رفع الدقة وحده لا يساوي قيمة تشغيلية؛ مشروع رَصْد يقدم فرزًا أوليًا ولا يحسب ربحًا محققًا."),
        work_entry(7, "Keramati et al. (2014), Improved churn prediction in telecommunication industry using data mining techniques.", "يقارن/يوظف تقنيات تنقيب بيانات في سياق الاتصالات. صلته هي منهجية اختيار الخصائص والنموذج، لكن لا يمكن نقل أرقامه إلى بيانات مشروعنا."),
        work_entry(8, "Kim, Jun, & Lee (2014), Improved churn prediction in telecommunication industry by analyzing a large network.", "يبرز إدخال معلومات الشبكة/العلاقات إلى سياق توقع التسرب. على النقيض، خصائص رَصْد الحالية تركز على خصائص الاشتراك والفوترة ولا تحتوي شبكة تواصل بين العملاء."),
        para("المقارنة لا تعني أن كل الأوراق تستخدم مجموعة البيانات أو تعريف التسرب نفسه. اختلاف القطاع والحقبة والخصائص وخطة الاختبار يمنع مقارنة الأرقام مباشرة.", "callout"),
        PageBreak(),
    ]

    story += section_title("مراجعة الأدبيات: الأعمال ذات الصلة 9–12", 9)
    story += [
        work_entry(9, "Vafeiadis et al. (2015), A comparison of machine learning techniques for customer churn prediction.", "دراسة مقارنة بين تقنيات تعلم آلي لتوقع التسرب. تمثل مثالًا على نوع التجربة التي ينقص مشروعنا توثيقها: مقارنة خوارزميات على تقسيم ثابت ومقاييس متعددة."),
        work_entry(10, "Amin et al. (2016), Comparing Oversampling Techniques to Handle the Class Imbalance Problem: A Customer Churn Prediction Case Study.", "يركز مباشرة على مقارنة طرق oversampling في دراسة حالة للتسرب. يبرر إدراج SMOTE ضمن مراجعة المنهج، ويقترح تجربة بدائل وقياس أثرها."),
        work_entry(11, "Ahmad, Jafar, & Aljoumaa (2019), Customer churn prediction in telecom using machine learning in big data platform.", "يربط توقع التسرب بمنصة بيانات كبيرة. يفيد في مناقشة النشر وقابلية التشغيل، بينما يفصل مشروع رَصْد خدمة الاستدلال عن واجهة الويب."),
        work_entry(12, "Chen & Guestrin (2016), XGBoost: A Scalable Tree Boosting System.", "المرجع التقني الأصلي لنظام XGBoost. يسند وصف الخوارزمية بوصفها boosting للأشجار، لكنه ليس دراسة خاصة ببيانات مشروعنا ولا يثبت أداء النموذج الحالي."),
        heading("الخلاصة والفجوة العملية", 2),
        para("الأدبيات تدرس المصنفات، عدم التوازن، تقييم الربح، وخصائص الاتصالات. مساهمة رَصْد المعقولة هي وصل نموذج تصنيف بواجهة وسير عمل للتحقق والعرض والمراجعة؛ لا نملك دليلًا في التجارب الحالية على تفوق خوارزمي أو قيمة مالية محققة. يلزم وصف مراجعة الأدبيات كمسح موجّه لا مراجعة منهجية إذا لم تُوثق قواعد البحث ومعايير الاختيار.", "body"),
        PageBreak(),
    ]

    story += section_title("Contributions والقيود والعمل القادم", 10)
    story += [
        heading("مساهمات المشروع القابلة للدفاع", 2),
        bullet("تطبيق متكامل يفصل واجهة React وLaravel API وخدمة استدلال Python."),
        bullet("مسار رفع وفحص وتحليل وحفظ وعرض بدل تشغيل نموذج منفرد فقط."),
        bullet("إظهار ملخصات العملاء ومستويات المخاطر ووسائل التواصل والمرشحات."),
        bullet("ربط التنبؤ بأدوات متابعة بشرية مثل اقتراح عرض ومحاكاة حملة/عتبة."),
        bullet("دعم واجهة عربية/إنجليزية وإدارة حساب ومعلومات أساسية للحملات."),
        para("لا تقدّم SMOTE أو XGBoost كاختراع جديد، ولا تصف النظام كمنشور تجاري أو مثبت على بيانات شركة فعلية.", "callout"),
        heading("قيود يجب قولها بصراحة", 2),
        bullet("مصدر البيانات الأصلي وترخيصه غير موثقين في المشروع."),
        bullet("نتائج النموذج من تقسيم واحد غير stratified، ولا يوجد اختبار زمني أو مجموعة خارجية."),
        bullet("لا توجد مقارنة تجريبية بين خوارزميات ولا ضبط شامل للعتبة."),
        bullet("SMOTE بعد one-hot قد ينتج قيماً فئوية تركيبية؛ يستحق مقارنة مع SMOTENC أو بدائل."),
        bullet("الأسباب المعروضة تقريبية وليست تفسيرًا سببيًا ولا SHAP."),
        bullet("النتيجة التنبؤية لا تقيس أثر حملة استبقاء أو تحسن الإيرادات."),
        heading("عمل مستقبلي مقترح", 2),
        bullet("توثيق منشأ البيانات والترخيص، ثم اختبار على بيانات مستقلة ومناسبة للسوق المستهدف."),
        bullet("إضافة stratified cross-validation أو اختبار زمني وتقديم فواصل ثقة."),
        bullet("مقارنة XGBoost بخطوط أساس مثل Logistic Regression وRandom Forest وCatBoost/LightGBM على بروتوكول موحد."),
        bullet("مقارنة SMOTE وclass weights وSMOTENC، ومعايرة الاحتمالات واختيار العتبة حسب تكلفة FP/FN."),
        bullet("قياس أثر الحملة فعليًا بتجربة مضبوطة، لا بمجرد دقة التنبؤ."),
        PageBreak(),
    ]

    story += section_title("أسئلة متوقعة في المناقشة", 11)
    questions = [
        ("ما الذي يتنبأ به النموذج؟", "احتمال/تصنيف Churn بناءً على خصائص اشتراك العميل؛ لا يضمن أن العميل سيغادر."),
        ("لماذا XGBoost؟", "هو المصنف المنفذ في النموذج الحالي، ويدعم التعلم من علاقات غير خطية باستخدام أشجار معززة. لم نثبت أنه الأفضل لأن مقارنة الخوارزميات غير موجودة."),
        ("لماذا SMOTE؟", "لتخفيف عدم توازن الهدف داخل بيانات التدريب فقط. يجب تقييمه بالمقارنة وخصوصًا أن البيانات بعد one-hot فئوية."),
        ("هل Accuracy 80.55% تعني أن النموذج اكتشف 80.55% من حالات المغادرة؟", "لا. هذه صحة التصنيف الإجمالية. Recall للفئة الإيجابية 61.4%، وPrecision 63.8%."),
        ("لماذا ROC-AUC=0.854 لا يساوي دقة 85.4%؟", "AUC يلخص قدرة ترتيب/تمييز الحالات عبر عتبات مختلفة؛ هو ليس Accuracy عند عتبة واحدة."),
        ("هل السبب الظاهر يعني أن هذه الخاصية سببت التسرب؟", "لا. هو مؤشر مبسط مشتق من أهمية الخاصية وانحرافها عن متوسط التدريب، وليس تحليل سببية."),
        ("ما مساهمة المشروع؟", "تكامل تطبيق ومسار بيانات ونموذج ومخرجات لمساندة العمل؛ لا ندّعي ابتكار خوارزمية التنبؤ."),
        ("هل جُرّب على شركة حقيقية؟", "الملفات تثبت تقييمًا على holdout من مجموعة التدريب. لا يوجد ما يثبت تقييمًا خارجيًا على شركة أو سوق إنتاج."),
        ("هل نعرف المصدر الأصلي للبيانات؟", "المستودع يحوي CSV لكنه لا يوثق رابط التنزيل أو الترخيص، لذا يجب استكمال التوثيق قبل التسليم الأكاديمي النهائي."),
    ]
    for question, answer in questions:
        story += [heading(question, 2), para(answer, "body")]
    story += [
        heading("قائمة تحقق قبل العرض", 2),
        bullet("تشغيل التطبيق وتجربة الدخول والرفع والنتائج من البداية إلى النهاية."),
        bullet("إحضار صورة/تسجيل للواجهة بعد إزالة أي بيانات شخصية أو أسرار."),
        bullet("التمييز بين metrics النموذج وملخص ملف التحليل التجريبي."),
        bullet("إكمال اسم الفريق والجامعة والمشرف ومصدر البيانات وترخيصها."),
        bullet("التأكد من أن كل مرجع اقتُبس داخل النص وأن بياناته الببليوغرافية صحيحة."),
        PageBreak(),
    ]

    story += section_title("المراجع", 12)
    references = [
        "[1] J. Hadden, A. Tiwari, R. Roy, and D. Ruta, “Computer assisted customer churn management: State-of-the-art and future trends,” Computers & Operations Research, vol. 34, no. 10, pp. 2902–2917, 2007. DOI: 10.1016/j.cor.2005.11.007.",
        "[2] K. Coussement and D. Van den Poel, “Churn prediction in subscription services: An application of support vector machines while comparing two parameter-selection techniques,” Expert Systems with Applications, vol. 34, no. 1, pp. 313–327, 2008. DOI: 10.1016/j.eswa.2006.09.038.",
        "[3] J. Burez and D. Van den Poel, “Handling class imbalance in customer churn prediction,” Expert Systems with Applications, vol. 36, no. 3, pp. 4626–4636, 2009. DOI: 10.1016/j.eswa.2008.05.027.",
        "[4] C.-F. Tsai and Y.-H. Lu, “Customer churn prediction by hybrid neural networks,” Expert Systems with Applications, vol. 36, no. 10, pp. 12547–12553, 2009. DOI: 10.1016/j.eswa.2009.05.032.",
        "[5] B. Huang, M. T. Kechadi, and B. Buckley, “Customer churn prediction in telecommunications,” Expert Systems with Applications, vol. 39, no. 1, pp. 1414–1425, 2012. DOI: 10.1016/j.eswa.2011.08.024.",
        "[6] W. Verbeke, K. Dejaeger, D. Martens, J. Hur, and B. Baesens, “New insights into churn prediction in the telecommunication sector: A profit driven data mining approach,” European Journal of Operational Research, vol. 218, no. 1, pp. 211–229, 2012. DOI: 10.1016/j.ejor.2011.09.031.",
        "[7] A. Keramati et al., “Improved churn prediction in telecommunication industry using data mining techniques,” Applied Soft Computing, vol. 24, pp. 994–1012, 2014. DOI: 10.1016/j.asoc.2014.08.041.",
        "[8] K. Kim, C.-H. Jun, and J. Lee, “Improved churn prediction in telecommunication industry by analyzing a large network,” Expert Systems with Applications, vol. 41, no. 15, pp. 6575–6584, 2014. DOI: 10.1016/j.eswa.2014.05.014.",
        "[9] T. Vafeiadis, K. I. Diamantaras, G. Sarigiannidis, and K. Ch. Chatzisavvas, “A comparison of machine learning techniques for customer churn prediction,” Simulation Modelling Practice and Theory, vol. 55, pp. 1–9, 2015. DOI: 10.1016/j.simpat.2015.03.003.",
        "[10] A. Amin et al., “Comparing Oversampling Techniques to Handle the Class Imbalance Problem: A Customer Churn Prediction Case Study,” IEEE Access, vol. 4, pp. 7940–7957, 2016. DOI: 10.1109/ACCESS.2016.2619719.",
        "[11] A. Ahmad, A. Jafar, and K. Aljoumaa, “Customer churn prediction in telecom using machine learning in big data platform,” Journal of Big Data, vol. 6, Art. 28, 2019. DOI: 10.1186/s40537-019-0191-6.",
        "[12] T. Chen and C. Guestrin, “XGBoost: A Scalable Tree Boosting System,” in Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, pp. 785–794, 2016. DOI: 10.1145/2939672.2939785.",
    ]
    for reference in references:
        story.append(mixed(escape(reference), "english"))
        story.append(Spacer(1, 2 * mm))
    story += [
        Spacer(1, 5 * mm),
        para("تمت مطابقة بيانات المراجع مع سجلات Crossref/OpenAlex بحسب DOI والعنوان والدورية والمجلد/الصفحات المتاحة. راجع صفحة الناشر والملخص قبل كتابة تفاصيل النتائج التجريبية لكل ورقة.", "callout"),
    ]

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return OUTPUT


if __name__ == "__main__":
    print(build())
