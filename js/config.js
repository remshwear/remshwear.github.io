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
  // شكل الكلمة المميّزة (*كلمة*) في العناوين، وشكل كود الخصم
  HIGHLIGHT: { hero: "<em>$1</em>", banner: "<span>$1</span>", code: "<b>$1</b>" },
  // النصوص الأصلية للموقع — لوحة التحكم ← محتوى الموقع بتبدأ منها
  CONTENT_DEFAULTS: {
  "announce": {
    "show": true,
    "ar": "",
    "en": ""
  },
  "hero": {
    "eyebrow": {
      "ar": "كوليكشن شتاء 2026",
      "en": "Winter 2026 collection"
    },
    "title": {
      "ar": "أناقتك الهادية\nتبدأ من *Remsh*",
      "en": "Your quiet elegance\nstarts with *Remsh*"
    },
    "subtitle": {
      "ar": "فساتين وعبايات وأطقم بتصميمات مريحة وخامات مختارة بعناية، معمولة عشان تحسّي بنفسك في كل لبسة.",
      "en": "Dresses, abayas and sets in comfortable designs and carefully chosen fabrics — made so you feel like yourself in every outfit."
    },
    "btn1": {
      "ar": "تسوّقي دلوقتي",
      "en": "Shop now",
      "link": "shop.html"
    },
    "btn2": {
      "ar": "شوفي الفساتين",
      "en": "See dresses",
      "link": "shop.html?cat=dresses"
    },
    "image": ""
  },
  "banner": {
    "show": true,
    "eyebrow": {
      "ar": "عرض لفترة محدودة",
      "en": "Limited-time offer"
    },
    "title": {
      "ar": "كوليكشن العبايات *الجديد* وصل",
      "en": "The *new abayas* are here"
    },
    "text": {
      "ar": "عبايات كريب وكيمونو بتطريز يدوي، استخدمي كود {code} وخدي خصم 10% على طلبك.",
      "en": "Crepe and kimono abayas with hand embroidery. Use code {code} for 10% off your order."
    },
    "code": "REMSH10",
    "btn": {
      "ar": "اكتشفي العبايات",
      "en": "Discover abayas",
      "link": "shop.html?cat=abayas"
    },
    "image": ""
  },
  "testimonials": {
    "show": true,
    "items": [
      {
        "text": {
          "ar": "الخامة تجنن والمقاس مظبوط جدًا، والتوصيل كان أسرع مما توقعت.",
          "en": "The fabric is amazing, the fit is perfect, and delivery was faster than I expected."
        },
        "name": {
          "ar": "اسم العميلة",
          "en": "Customer name"
        }
      },
      {
        "text": {
          "ar": "العباية شكلها أحلى من الصور، والتطريز شغل نضيف بجد.",
          "en": "The abaya looks even better than the photos, and the embroidery is really neat."
        },
        "name": {
          "ar": "اسم العميلة",
          "en": "Customer name"
        }
      },
      {
        "text": {
          "ar": "استبدلت المقاس بسهولة والتعامل كان محترم جدًا.",
          "en": "I exchanged the size easily and the service was very respectful."
        },
        "name": {
          "ar": "اسم العميلة",
          "en": "Customer name"
        }
      }
    ]
  },
  "contact": {
    "phone": "+20 100 000 0000",
    "whatsapp": "201000000000",
    "email": "hello@remshwear.com",
    "address": {
      "ar": "القاهرة، مصر",
      "en": "Cairo, Egypt"
    },
    "hours": {
      "ar": "مواعيد الرد: يوميًا من 11 الصبح لـ 11 بالليل",
      "en": "Response hours: daily from 11 AM to 11 PM"
    },
    "instagram": "",
    "facebook": "",
    "tiktok": ""
  }
},
};
