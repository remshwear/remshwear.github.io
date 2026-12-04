/* ===== بيانات المنتجات =====
   عدّل الأسعار والأسماء من هنا.
   لإضافة صورة حقيقية لمنتج: حط الصورة في فولدر images واكتب مسارها في image
   مثال: image: "images/dress-1.jpg"  — ولو فاضية هيظهر رسم بديل بألوان البراند. */
const PRODUCTS = [
  { id:1, name:"فستان سهرة ستان", cat:"dresses", shape:"dress", price:1850, old:2300, tag:"خصم", bg:"#0F5B4A",
    colors:["#0F5B4A","#1D2B27","#C9A66B"], sizes:["S","M","L","XL"], image:"",
    desc:"فستان سهرة من الستان الناعم بقصّة انسيابية وحزام عند الوسط، مناسب للمناسبات والسهرات." },
  { id:2, name:"عباية كريب مطرّزة", cat:"abayas", shape:"abaya", price:2200, tag:"جديد", bg:"#1D2B27",
    colors:["#1D2B27","#0F5B4A"], sizes:["M","L","XL"], image:"",
    desc:"عباية من الكريب الفاخر بتطريز يدوي على الأكمام، خامة خفيفة ومريحة طول اليوم." },
  { id:3, name:"بلوزة كتان واسعة", cat:"tops", shape:"blouse", price:650, bg:"#E8D9BC",
    colors:["#F3EAD8","#FFFFFF","#0F5B4A"], sizes:["S","M","L"], image:"",
    desc:"بلوزة من الكتان الطبيعي بأكمام واسعة، تنفع للشغل والخروجات." },
  { id:4, name:"طقم بليسيه صيفي", cat:"sets", shape:"set", price:1400, old:1650, tag:"خصم", bg:"#C9A66B",
    colors:["#C9A66B","#0F5B4A","#F3EAD8"], sizes:["S","M","L","XL"], image:"",
    desc:"طقم من قطعتين، بلوزة وجيبة بليسيه، خامة لا تتكرمش ومثالية للسفر." },
  { id:5, name:"فستان ميدي مشجّر", cat:"dresses", shape:"dress", price:1250, tag:"جديد", bg:"#7FA699",
    colors:["#7FA699","#F3EAD8"], sizes:["S","M","L"], image:"",
    desc:"فستان ميدي بطبعة ورد ناعمة وأكمام منفوخة، خفيف ومناسب للنهار." },
  { id:6, name:"طرحة شيفون", cat:"accessories", shape:"scarf", price:280, bg:"#F3EAD8",
    colors:["#F3EAD8","#0F5B4A","#FFD60A","#1D2B27"], sizes:["مقاس واحد"], image:"",
    desc:"طرحة شيفون بلمسة لامعة خفيفة، سهلة اللف وما بتتزحلقش." },
  { id:7, name:"عباية كيمونو مفتوحة", cat:"abayas", shape:"abaya", price:1750, bg:"#0A4337",
    colors:["#0A4337","#C9A66B"], sizes:["M","L","XL"], image:"",
    desc:"عباية كيمونو مفتوحة بحزام، تتلبس على أي طقم وتدّيه لمسة شيك." },
  { id:8, name:"بلوزة ستان بفيونكة", cat:"tops", shape:"blouse", price:720, old:850, tag:"خصم", bg:"#FFD60A",
    colors:["#FFD60A","#F3EAD8","#0F5B4A"], sizes:["S","M","L","XL"], image:"",
    desc:"بلوزة ستان بفيونكة عند الرقبة، ناعمة وأنيقة للمكتب والمناسبات." },
  { id:9, name:"طقم لينين واسع", cat:"sets", shape:"set", price:1550, bg:"#B9C9C2",
    colors:["#B9C9C2","#F3EAD8"], sizes:["S","M","L"], image:"",
    desc:"طقم لينين بقصّة واسعة مريحة، بنطلون وقميص، مناسب لأيام الصيف." },
];

const CATEGORIES = {
  all:"الكل", dresses:"فساتين", abayas:"عبايات", tops:"بلوزات", sets:"أطقم", accessories:"إكسسوارات"
};

const CURRENCY = "ج.م";
let FREE_SHIPPING_FROM = 1500;
let SHIPPING_FEE = 60;
const WHATSAPP_NUMBER = "201000000000"; // غيّر لرقم الواتساب الحقيقي

/* ===== الألوان ===== (اللون بيتخزن بالشكل "الاسم|#hex") */
const COLOR_PRESETS = [
  ["أسود","#111111"],["أبيض","#FFFFFF"],["أوف وايت","#F5F0E6"],["كريمي","#F3EAD8"],["بيج","#D9C3A0"],
  ["جملي","#C19A6B"],["كافيه","#A47551"],["بني","#6B4226"],["رمادي فاتح","#C8C8C8"],["رمادي","#808080"],
  ["رصاصي غامق","#4A4A4A"],["كحلي","#1F2A44"],["أزرق","#2F5DA8"],["لبني","#A7C7E7"],["تركواز","#14B8A6"],
  ["منت","#A8D5BA"],["زيتي","#5B6236"],["أخضر زمردي","#0F5B4A"],["نبيتي","#6D1A36"],["أحمر","#C0392B"],
  ["وردي","#F4A6B8"],["فوشيا","#D63384"],["موف","#9B7BB8"],["ليلكي","#C8A2C8"],["سيمون","#F7A58C"],
  ["برتقالي","#E67E22"],["أصفر","#F2C94C"],["مستردة","#D4A017"],["دهبي","#D4AF37"],["فضي","#C0C0C0"],
];
function colorHex(c) { const s = String(c || ""); return s.includes("|") ? s.split("|")[1] : s; }
function colorName(c) {
  const s = String(c || "");
  const p = COLOR_PRESETS.find(([, h]) => h.toLowerCase() === s.toLowerCase());
  const name = s.includes("|") ? s.split("|")[0] : (p ? p[0] : "");
  return window.I18N ? I18N.t(name) : name;
}
