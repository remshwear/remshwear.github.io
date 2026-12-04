/* ===== إعدادات الربط =====
   بعد ما تعمل مشروع Supabase، حط هنا الـ Project URL والـ anon public key
   (من Supabase → Project Settings → API). لو سبتهم فاضيين الموقع بيشتغل بالمنتجات
   اللي في data.js والطلب بيروح على واتساب. */
const CONFIG = {
  SUPABASE_URL: "https://qilzomomdwmbbqsjrhba.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFpbHpvbW9tZHdtYmJxc2pyaGJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyODkzNzEsImV4cCI6MjExMTg2NTM3MX0.bsw3SoAJ8f4gfS4wsrqpoIeYNmMhpI0WdOmwV2OI1fk",
  BRAND: "remsh",
  BRAND_NAME: "Remsh Wear",
  ORDER_PREFIX: "RW",
  // شكل الرسم البديل لكل قسم (لما المنتج مالوش صورة)
  SHAPE_BY_CATEGORY: { dresses: "dress", abayas: "abaya", tops: "blouse", sets: "set", accessories: "scarf" },
  PLACEHOLDER_COLORS: ["#0F5B4A", "#1D2B27", "#E8D9BC", "#C9A66B", "#7FA699", "#F3EAD8", "#0A4337", "#FFD60A", "#B9C9C2"],
};
