/* ===== إعدادات الموقع =====
   سيبها فاضية لو عايزة وضع العرض (بيانات تجريبية جاهزة).
   لما الـ n8n يبقى متاح على النت، حطي رابط الـ instance من غير سلاش في الآخر:
   apiBase: "https://your-name.app.n8n.cloud"
*/
window.TTD_CONFIG = {
  apiBase: "https://cytotropic-siobhan-woodsy.ngrok-free.dev",
  askPath: "/webhook/ttd-ask",
  dashboardPath: "/webhook/ttd-dashboard",
  brandAr: "كلّم بياناتك",
  brandEn: "Talk to Your Data",
  // مدة الانتظار بالثواني قبل ما نعتبر الطلب فشل
  askTimeout: 60,
  dashboardTimeout: 25
};
