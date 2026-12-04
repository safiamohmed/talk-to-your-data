الموقع + الداشبورد — كلّم بياناتك
====================================

جوه الزيب:
  site/index.html                 الصفحة
  site/assets/css/styles.css      التصميم
  site/assets/js/app.js           الشات والداشبورد
  site/assets/js/config.js        ← هنا بتحطي رابط الـ n8n
  site/assets/js/data-demo.js     لقطة بيانات للعرض (لو الـ API مش متاح)
  site/assets/img/logo.svg        اللوجو
  site/n8n/5-web-api.json         workflow جديد: Web API للويب سايت

الموقع بيشتغل على طول من غير أي إعداد، ببيانات تجريبية. لما توصّلي الـ n8n
بيبقى حقيقي من غير ما تغيري أي حاجة في الكود.

=====================================================
الخطوة 1: نشغّل الـ API في n8n
=====================================================
1. n8n > Import from File > اختاري site/n8n/5-web-api.json
2. افتحي النود Dashboard Query واختاري credential: TTD Postgres Read-Only
3. افتحي النود Run SQL Workflow واختاري workflow: 2 - SQL & Guard
4. اضغطي Save، وبعدين فعّلي الـ workflow (Active).
5. جربي في المتصفح:
   https://<رابط-الـ-n8n>/webhook/ttd-dashboard?period=all
   لو رجع JSON فيه "kpis" يبقى تمام.

ملحوظة: الـ CORS مفتوح (*) عشان الموقع يقدر ينده على n8n من دومين تاني.

=====================================================
الخطوة 2: نرفع الموقع على GitHub Pages
=====================================================
من cmd جوه فولدر الريبو talk-to-your-data:

  mkdir docs
  xcopy /E /I /Y "<مسار فولدر site اللي فكيته>" docs
  git add docs
  git commit -m "Add website and dashboard"
  git push

بعدها على GitHub:
  Settings > Pages > Source: Deploy from a branch
  Branch: master , Folder: /docs > Save
  استني دقيقة، والرابط هيبقى:
  https://safiamohmed.github.io/talk-to-your-data/

=====================================================
الخطوة 3: توصيل الموقع بالـ n8n
=====================================================
افتحي docs/assets/js/config.js وغيّري سطر واحد:

  apiBase: "https://<رابط-الـ-n8n-بتاعك>"

من غير سلاش في الآخر. وبعدين:

  git add docs/assets/js/config.js
  git commit -m "Connect site to n8n API"
  git push

استني دقيقة والموقع هيعرض بياناتك الحقيقية، والشات هيجاوب من الـ workflows.

=====================================================
أسئلة متوقعة
=====================================================
- الموقع فاضي أو "بيانات تجريبية"؟ معناها إن الـ config.js لسه فاضي، أو الـ n8n
  مش Active، أو الـ webhook URL غلط. افتحي Console في المتصفح وشوفي الخطأ.
- الأسئلة بطيئة؟ كل سؤال بيعمل استدعاء Gemini، فممكن ياخد 5 ل 15 ثانية.
- عايزة دومين خاص؟ ممكن بعدين من Settings > Pages > Custom domain.
- الأمان: الشات بيمشي على نفس الحارس (Guard) والـ readonly role، فمفيش كتابة
  ولا قراءة بيانات عملاء. بس الـ endpoint عام، فلو الموقع انتشر قوي محتاج
  rate limit من n8n.
