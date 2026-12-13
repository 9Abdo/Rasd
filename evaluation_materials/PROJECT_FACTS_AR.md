# بطاقة حقائق رَصْد للمذاكرة والتسليم الأكاديمي

هذه البطاقة مستخرجة من ملفات المشروع الفعلية، وليست ادعاءً بأن المشروع اختُبر على شركة اتصالات حقيقية.

## وصف المشروع

رَصْد تطبيق ويب لمساندة فريق الاحتفاظ بالعملاء. يستقبل ملف عملاء، يتحقق من بنيته وقيمه، يمرر الخصائص إلى نموذج مدرّب لتقدير احتمال التسرب، ثم يعرض درجة الخطر وملخصًا للعملاء والنتائج، مع أدوات استبقاء وحملات محفوظة.

## المعمارية والواجهة

- الواجهة: React/TypeScript مع Vite وTailwind CSS، وتدعم العربية والإنجليزية عبر i18next/react-i18next. تستخدم React Router DOM للتنقل، TanStack React Query لطلبات البيانات، Recharts للرسوم، Radix UI لبعض الحوارات والقوائم، وLucide React للأيقونات.
- طلبات الواجهة تستخدم `fetch` المدمجة في المتصفح عبر `frontend/src/api/client.ts`.
- الخلفية: PHP 8.2+ وLaravel 12 API للمصادقة والتحقق والتخزين والتحليلات والحملات وإعدادات الحساب والبريد.
- خدمة التنبؤ: FastAPI/Python منفصلة، وتشغّل عبر Uvicorn، محمية برمز داخلي، وتقرأ نموذج `ai/model/model.joblib`.
- التخزين: Laravel يقرأ محرك قاعدة البيانات من `DB_CONNECTION`. ملف `.env.example` يختار MySQL، وإعداد Laravel يدعم MySQL وMariaDB؛ محرك التشغيل الفعلي يتبع إعداد البيئة.
- رحلة المستخدم: تسجيل الدخول ← رفع CSV/XLSX ← التحقق من الأعمدة والقيم ← التحليل ← النتائج وقائمة العملاء ← محاكاة العتبة أو إعداد حملة.
- مسارات الواجهة الفعلية تشمل الدخول، الرفع، التحقق، النتائج، محاكاة العتبة، إنشاء الحملة، سجل التحليلات والحملات، صفحة النموذج، والإعدادات.
- يبدأ رفع الملف بطلب `/api/validate` ثم `/api/analyze`. الحد الأقصى في Laravel هو 15 MB. المسار المتفق عليه والمدعوم بوضوح هو CSV وXLSX؛ لا تعد بدعم TXT أو XLS قبل اختبار المسار كاملًا لأن تحقق Laravel وقراءة Python لا تتطابق في كل الامتدادات.
- يتطلب ملف الرفع `customerID` وخصائص النموذج؛ `customerID` معرّف مطلوب للحفظ لكنه ليس خاصية تدريب. حقلا الهاتف والبريد اختياريان للاتصال، وليسَا من مدخلات النموذج. نقص الأعمدة يوقف التحليل، والأخطاء المانعة تستبعد الصف المتأثر، بينما أخطاء الهاتف والبريد تحذيرات.
- واجهات فعلية متوفرة ضمن مجلد `assets`: دخول، رفع، نتائج، ومقاييس النموذج. لقطة النتائج تخص ملفًا تجريبيًا من عميل واحد، وظهور 100% فيها ليس تقييمًا عامًا للنموذج.
- لا يوجد ملف Figma موثق ضمن المواد المتاحة؛ لقطات التطبيق الفعلية هي المتوفر.
- الوضع الافتراضي للحملات `dryrun` ولا يرسل رسائل. الإرسال الفعلي يتطلب تفعيل `live` وإعداد SMTP للبريد أو بيانات Twilio للرسائل، إضافة إلى الموافقة المطلوبة. لا يوجد ما يثبت إعداد مزوّد حقيقي أو اختبار الإرسال في الحزمة.

## البيانات والخصائص

- الملف: `data/telco_original.csv`، حجمه 7,043 صفًا و21 عمودًا.
- التوزيع الهدف: `Churn=No`: 5,174، و`Churn=Yes`: 1,869 (حوالي 26.5% للفئة الإيجابية).
- خصائص النموذج الأصلية: 18؛ أربع فئوية ثنائية ترمّز بـLabelEncoder، وفئات أخرى بـone-hot/get_dummies، وتنتج 40 عمودًا رقميًا بعد التدريب.
- الخصائص: gender، SeniorCitizen، Partner، Dependents، tenure، PhoneService، MultipleLines، InternetService، OnlineSecurity، OnlineBackup، DeviceProtection، TechSupport، StreamingTV، StreamingMovies، Contract، PaperlessBilling، PaymentMethod، MonthlyCharges.
- `customerID` و`TotalCharges` مستبعدان من التدريب. `Churn` هدف التدريب، وليس عمودًا مطلوبًا في ملف التنبؤ.
- `sample_upload.csv` عينة تشغيل من 200 سجل بلا عمود الهدف؛ بيانات الاتصال التجريبية فيها مولّدة.
- المستودع لا يوثّق رابط التنزيل الأصلي أو ترخيص ملف البيانات. لا تنسب الملف إلى مصدر بعينه قبل الحصول على التوثيق الأصلي.

## المنهجية التي ينفذها الكود

1. فصل `Churn` كهدف، وعدم إدخال `customerID` و`TotalCharges` ضمن خصائص التدريب.
2. تقسيم عشوائي 80/20 ببذرة `random_state=42`، دون `stratify` في الكود.
3. ترميز الهدف وتعلّم تجهيز الخصائص من بيانات التدريب؛ يحول `NotebookPreprocessor` بعض الفئات إلى أرقام ويثبت أعمدة one-hot التي تعلمها من التدريب.
4. استخدام SMOTE داخل imbalanced-learn Pipeline على بيانات التدريب فقط.
5. تدريب `XGBClassifier` بإعدادات: 100 شجرة، `learning_rate=0.1`، `max_depth=5`، و`random_state=42`.
6. حفظ pipeline والمقاييس ومتوسط الخصائص في `ai/model/model.joblib`.
7. تستخدم خدمة التنبؤ `predict_proba`، ثم تعرض خطرًا منخفضًا (<30%) أو متوسطًا (30% إلى أقل من 50%) أو مرتفعًا (≥50%). هذا التقسيم للعرض؛ مصنف XGBoost الافتراضي يصنف الفئة عند عتبة 0.5.
8. الأسباب النصية في صفحة العميل مؤشرات تقريبية مشتقة من أهمية الخصائص وانحراف القيم عن متوسط التدريب؛ لا تثبت سببًا حقيقيًا أو علاقة سببية.

## التقنيات المباشرة

- الواجهة: React، React Router DOM، TanStack React Query، i18next/react-i18next، Recharts، Radix UI Dialog/Popover، Lucide React، Tailwind CSS، TypeScript، Vite.
- الخادم: PHP 8.2+، Laravel 12، قواعد البيانات من خلال إعداد Laravel، وHTTP client الخاص بإطار Laravel. تكامل Twilio يستخدم HTTP مباشرة، ولا توجد حزمة Twilio مستقلة في Composer.
- Python: `fastapi==0.165.0`, `imbalanced-learn==0.14.2`, `joblib==1.6.0`, `numpy==2.5.5`, `openpyxl==3.1.5`, `pandas==3.1.1`, `python-multipart==0.0.34`, `scikit-learn==1.6.1`, `uvicorn==0.54.0`, `xgboost==3.4.1`.
- أدوات الاختبار والبناء في الواجهة: Vitest وPlaywright، مع TypeScript وVite. اعتبر هذه أدوات تطوير واختبار وليست جزءًا من التنبؤ.

## النتائج المحفوظة حاليًا

| المقياس | القيمة |
|---|---:|
| Train accuracy | 82.91% |
| Test accuracy | 80.55% |
| Precision | 63.8% |
| Recall | 61.4% |
| F1 | 62.6% |
| ROC-AUC | 0.854 |
| Training rows | 5,634 |
| Test rows | 1,409 |

مصفوفة الالتباس بترتيب الصفوف الحقيقية No ثم Yes والأعمدة المتوقعة No ثم Yes:

|  | توقع No | توقع Yes |
|---|---:|---:|
| فعلي No | TN=906 | FP=130 |
| فعلي Yes | FN=144 | TP=229 |

Accuracy لا تكفي وحدها لتقييم الفئة الأقل؛ اعرض Precision وRecall وF1 ومصفوفة الالتباس. هذه نتيجة split واحد على الملف نفسه، وليست تقييمًا خارجيًا أو ضمانًا لأداء مستقبلي.

## مساهمات قابلة للدفاع عنها

1. تنفيذ تطبيق متكامل يجمع واجهة عربية/إنجليزية وخلفية API وخدمة استدلال منفصلة.
2. وصل دورة رفع البيانات والتحقق منها والتحليل إلى مخرجات يمكن للفريق استخدامها.
3. حفظ التحليلات وقوائم العملاء وعرض مستويات الخطر والملخصات.
4. إضافة أدوات لدعم المتابعة، مثل مرشحات العملاء ومحاكاة العتبة واقتراحات عروض الاستبقاء وإدارة الحملة.
5. تقديم دليل تشغيلي/مرئي يشرح كيفية الانتقال من التنبؤ إلى إجراء بشري.

لا تدّع أن XGBoost أو SMOTE ابتكار لهذا المشروع. لا توجد مقارنة تجريبية محفوظة بين خوارزميات مختلفة، ولا cross-validation أو اختبار خارجي في سكربت التدريب الحالي؛ اذكر ذلك ضمن القيود والعمل المستقبلي.

## Related works موثقة ببليوغرافيًا

تحققت بيانات DOI والعنوان والدورية/الصفحات أدناه باستخدام Crossref وOpenAlex. يجب قراءة الملخص أو النص المتاح لكل عمل قبل كتابة ادعاء تفصيلي عن نتائجه. لا تنسب لأي ورقة رقم أداء غير متحقق.

1. Hadden, J., Tiwari, A., Roy, R., & Ruta, D. (2007). *Computer assisted customer churn management: State-of-the-art and future trends*. Computers & Operations Research, 34(10), 2902–2917. https://doi.org/10.1016/j.cor.2005.11.007
2. Coussement, K., & Van den Poel, D. (2008). *Churn prediction in subscription services: An application of support vector machines while comparing two parameter-selection techniques*. Expert Systems with Applications, 34(1), 313–327. https://doi.org/10.1016/j.eswa.2006.09.038
3. Burez, J., & Van den Poel, D. (2009). *Handling class imbalance in customer churn prediction*. Expert Systems with Applications, 36(3), 4626–4636. https://doi.org/10.1016/j.eswa.2008.05.027
4. Tsai, C.-F., & Lu, Y.-H. (2009). *Customer churn prediction by hybrid neural networks*. Expert Systems with Applications, 36(10), 12547–12553. https://doi.org/10.1016/j.eswa.2009.05.032
5. Huang, B., Kechadi, M. T., & Buckley, B. (2012). *Customer churn prediction in telecommunications*. Expert Systems with Applications, 39(1), 1414–1425. https://doi.org/10.1016/j.eswa.2011.08.024
6. Verbeke, W., Dejaeger, K., Martens, D., Hur, J., & Baesens, B. (2012). *New insights into churn prediction in the telecommunication sector: A profit driven data mining approach*. European Journal of Operational Research, 218(1), 211–229. https://doi.org/10.1016/j.ejor.2011.09.031
7. Keramati et al. (2014). *Improved churn prediction in telecommunication industry using data mining techniques*. Applied Soft Computing, 24, 994–1012. https://doi.org/10.1016/j.asoc.2014.08.041
8. Kim, K., Jun, C.-H., & Lee, J. (2014). *Improved churn prediction in telecommunication industry by analyzing a large network*. Expert Systems with Applications, 41(15), 6575–6584. https://doi.org/10.1016/j.eswa.2014.05.014
9. Vafeiadis, T., Diamantaras, K. I., Sarigiannidis, G., & Chatzisavvas, K. Ch. (2015). *A comparison of machine learning techniques for customer churn prediction*. Simulation Modelling Practice and Theory, 55, 1–9. https://doi.org/10.1016/j.simpat.2015.03.003
10. Amin et al. (2016). *Comparing Oversampling Techniques to Handle the Class Imbalance Problem: A Customer Churn Prediction Case Study*. IEEE Access, 4, 7940–7957. https://doi.org/10.1109/ACCESS.2016.2619719
11. Ahmad, A., Jafar, A., & Aljoumaa, K. (2019). *Customer churn prediction in telecom using machine learning in big data platform*. Journal of Big Data, 6, Article 28. https://doi.org/10.1186/s40537-019-0191-6
12. Chen, T., & Guestrin, C. (2016). *XGBoost: A Scalable Tree Boosting System*. Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining, 785–794. https://doi.org/10.1145/2939672.2939785

## مصادر التحقق

- Metadata DOI في Crossref: `https://api.crossref.org/works/{DOI}`
- سجل الأعمال في OpenAlex: `https://api.openalex.org/works/https://doi.org/{DOI}`
- ملفات التنفيذ: `ai/train.py`, `ai/core/schema.py`, `ai/core/notebook_preprocessor.py`, `ai/core/ml.py`, `ai_service/app.py`.
