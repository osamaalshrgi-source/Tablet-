# تطبيق بصمتي (Basmati) — مشروع Flutter كامل (Clean Architecture)

تطبيق شخصي عربي بالكامل (RTL) يعمل **بدون إنترنت** لتتبع الحضور والانصراف، حساب أيام العمل (فترة واحدة / فترتان)، وتسجيل الاستدعاءات في أيام الإجازة، مع تصدير تقارير **PDF** عربي و **CSV** ونسخ احتياطي **JSON**.

## الطريقة الأولى: بناء APK تلقائياً عبر GitHub (بدون تثبيت Flutter)
1. أنشئ مستودعاً جديداً على GitHub وارفع داخله جميع ملفات هذا المجلد.
2. افتح تبويب **Actions** داخل المستودع واختر **Build Basmati APK**.
3. اضغط **Run workflow** — خلال دقائق ستجد ملف **`app-release.apk`** جاهزاً للتحميل والتثبيت مباشرة من قسم **Artifacts**.

## الطريقة الثانية: التشغيل والبناء محلياً على جهازك
تأكد من تثبيت **Flutter 3.24+** و **Android SDK**، ثم نفّذ الأوامر التالية داخل هذا المجلد:

```bash
# 1. توليد ملفات منصتي Android و iOS (مع الحفاظ على lib/ و pubspec.yaml)
flutter create --org com.basmati.app --project-name basmati --platforms android,ios .

# 2. استعادة صلاحيات الإشعارات والمنبّهات الدقيقة لملف AndroidManifest.xml
cp android_manifest_template.xml android/app/src/main/AndroidManifest.xml

# 3. تحميل خطوط Cairo و Tajawal داخل assets/fonts/
mkdir -p assets/fonts
# ضع ملفات Cairo-Regular.ttf و Cairo-Bold.ttf و Tajawal-Regular.ttf داخل assets/fonts/

# 4. تحميل المكتبات وتشغيل الاختبارات
flutter pub get
flutter test

# 5. بناء ملف APK النهائي
flutter build apk --release
```

سيكون ملف الـ APK الجاهز في المسار:
`build/app/outputs/flutter-apk/app-release.apk`
