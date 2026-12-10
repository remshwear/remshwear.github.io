/* ===== اللغة: عربي / English =====
   الملف ده واحد في الموقعين. بيترجم النصوص وهي بتظهر، ويقلب اتجاه الصفحة.
   لإضافة ترجمة: ضيف السطر في EN بالشكل "النص العربي": "English text" */
(function () {
  let lang = "ar";
  try { lang = localStorage.getItem("site_lang") === "en" ? "en" : "ar"; } catch {}
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "en" ? "ltr" : "rtl";
  if (lang === "en") html.classList.add("i18n-pending");

  const EN = {
    // ---- إضافات 2026-12-09
    "توصيل خلال 7 أيام عمل": "Delivery in 7 business days", "خلال 7 أيام عمل لكل المحافظات": "7 business days to all governorates",
    "كاش عند الاستلام + عربون بانستاباي": "Cash on delivery + InstaPay deposit", "الاستبدال والاسترجاع:": "Exchanges & returns:", "التفاصيل": "Details",
    "عربون بانستاباي لتأكيد الطلب، والباقي كاش للمندوب": "InstaPay deposit to confirm, the rest in cash to the courier",
    "عربون انستاباي": "InstaPay deposit", "ابعتي الأوردر على واتساب": "Send your order on WhatsApp", "ابعت الأوردر على واتساب": "Send your order on WhatsApp",
    "هنكلّمك قريب نأكد الأوردر، وبعدها بيتشحن مع بوسطة ويوصلك خلال 7 أيام عمل.": "We'll contact you soon to confirm. Then it ships with Bosta and arrives within 7 business days.",
    "الجيزة، مصر": "Giza, Egypt", "قنوات التواصل هتتضاف هنا قريب.": "Contact channels coming soon.",
    "واتساب": "WhatsApp", "فيسبوك": "Facebook", "إنستجرام": "Instagram", "تيك توك": "TikTok",
    "تيشيرتات قطن ناعمة بقصّات واسعة مريحة، تلبسيها كل يوم.": "Soft cotton tees in relaxed cuts, for every day.",
    "تيشيرتات قطن تقيل بقصّات حديثة تنفع لكل يوم.": "Heavyweight cotton tees in modern cuts, for every day.",
    "الشحن والاستبدال والمقاسات": "Shipping, returns & sizes", "/ السياسات": "/ Policies",
    // ---- header / footer / general
    "الرئيسية": "Home", "المتجر": "Shop", "السلة": "Cart", "بحث": "Search", "مفضلة": "Favorite",
    "تواصلي معانا": "Contact us", "تواصل معانا": "Contact us", "تواصل": "Contact",
    "تسوّقي": "Shop", "الأقسام": "Categories", "مساعدة": "Help",
    "دليل المقاسات": "Size guide", "الشحن والتوصيل": "Shipping & delivery", "الاستبدال والاسترجاع": "Exchanges & returns",
    "القاهرة، مصر": "Cairo, Egypt", "شحن مجاني للطلبات فوق": "Free shipping on orders over", "لكل محافظات مصر": "to all of Egypt",
    "براند مصري لِبس الستات، تصميمات هادية وخامات مريحة لكل يوم ولكل مناسبة.": "An Egyptian womenswear brand — calm designs and comfortable fabrics for every day and every occasion.",
    "براند مصري للبس الرجالي، قصّات مظبوطة وخامات تقيلة، لبس يعكس ثقتك.": "An Egyptian menswear brand — sharp cuts and heavyweight fabrics that reflect your confidence.",
    "جاري التحميل…": "Loading…", "ج.م": "EGP", "مجاني": "Free", "جديد": "New", "خصم": "Sale", "الكل": "All",
    // ---- titles
    "Remsh Wear | لِبس ستات بذوق": "Remsh Wear | Elegant womenswear", "Vintoro Store | لبس رجالي بثقة": "Vintoro Store | Menswear with confidence",
    "المتجر | Remsh Wear": "Shop | Remsh Wear", "المتجر | Vintoro Store": "Shop | Vintoro Store",
    "منتج | Remsh Wear": "Product | Remsh Wear", "منتج | Vintoro Store": "Product | Vintoro Store",
    "السلة | Remsh Wear": "Cart | Remsh Wear", "السلة | Vintoro Store": "Cart | Vintoro Store",
    "إتمام الطلب | Remsh Wear": "Checkout | Remsh Wear", "إتمام الطلب | Vintoro Store": "Checkout | Vintoro Store",
    "تم الطلب | Remsh Wear": "Order placed | Remsh Wear", "تم الطلب | Vintoro Store": "Order placed | Vintoro Store",
    "تواصلي معانا | Remsh Wear": "Contact | Remsh Wear", "تواصل معانا | Vintoro Store": "Contact | Vintoro Store",
    "/ المتجر": "/ Shop", "/ السلة": "/ Cart", "/ إتمام الطلب": "/ Checkout", "/ تواصلي معانا": "/ Contact", "/ تواصل معانا": "/ Contact",
    // ---- home (Remsh)
    "كوليكشن شتاء 2026": "Winter 2026 collection", "أناقتك الهادية": "Your quiet elegance", "تبدأ من": "starts with",
    "فساتين وعبايات وأطقم بتصميمات مريحة وخامات مختارة بعناية، معمولة عشان تحسّي بنفسك في كل لبسة.": "Dresses, abayas and sets in comfortable designs and carefully chosen fabrics — made so you feel like yourself in every outfit.",
    "تسوّقي دلوقتي": "Shop now", "شوفي الفساتين": "See dresses",
    "شحن لكل مصر": "Shipping across Egypt", "توصيل خلال 2–5 أيام": "Delivery in 2–5 days",
    "الدفع عند الاستلام": "Cash on delivery", "عاينّي قبل ما تدفعي": "Check it before you pay", "عاين وبعدين ادفع": "Check it, then pay",
    "استبدال سهل": "Easy exchange", "خلال 14 يوم": "Within 14 days",
    "خامات مضمونة": "Quality fabrics", "جودة بنختارها بنفسنا": "Quality we pick ourselves",
    "جودة مضمونة": "Guaranteed quality", "خامات بنختارها بنفسنا": "Fabrics we pick ourselves",
    "تسوّقي حسب القسم": "Shop by category", "لاقي اللي يناسب يومك": "Find what fits your day", "كل الأقسام": "All categories",
    "الأكثر مبيعًا": "Best sellers", "القطع اللي البنات بيحبوها أكتر": "The pieces our customers love most", "شوفي الكل": "View all",
    "عرض لفترة محدودة": "Limited-time offer", "كوليكشن العبايات": "The", "الجديد": "new abayas", "وصل": "are here",
    "عبايات كريب وكيمونو بتطريز يدوي، استخدمي كود": "Crepe and kimono abayas with hand embroidery. Use code",
    "وخدي خصم 10% على طلبك.": "for 10% off your order.", "اكتشفي العبايات": "Discover abayas",
    "آراء عميلاتنا": "Customer reviews", "كلامهم أحلى من كلامنا": "Their words say it best",
    "\"الخامة تجنن والمقاس مظبوط جدًا، والتوصيل كان أسرع مما توقعت.\"": "\"The fabric is amazing, the fit is perfect, and delivery was faster than I expected.\"",
    "\"العباية شكلها أحلى من الصور، والتطريز شغل نضيف بجد.\"": "\"The abaya looks even better than the photos, and the embroidery is really neat.\"",
    "\"استبدلت المقاس بسهولة والتعامل كان محترم جدًا.\"": "\"I exchanged the size easily and the service was very respectful.\"",
    "— اسم العميلة": "— Customer name", "— اسم العميل": "— Customer name",
    "خليكي أول من يعرف": "Be the first to know", "اشتركي وهيوصلك الكوليكشن الجديد والعروض الحصرية قبل أي حد.": "Subscribe to get new collections and exclusive offers before anyone else.",
    "إيميلك هنا": "Your email", "اشتركي": "Subscribe", "اشتركتي بنجاح، استني عروضنا!": "You're subscribed — stay tuned for our offers!",
    "قطع": "items",
    // ---- home (Vintoro)
    "البس": "Dress with", "بثقة": "confidence", "وامشي بقوة": "and walk with strength",
    "قمصان وجواكت وبناطيل بقصّات مظبوطة وخامات تقيلة، معمولة لراجل عارف هو عايز إيه.": "Shirts, jackets and trousers with sharp cuts and heavyweight fabrics — made for a man who knows what he wants.",
    "تسوّق دلوقتي": "Shop now", "كوليكشن الجواكت": "Jackets collection", "عميل": "customers", "يوم استبدال": "day exchange", "خامات مختارة": "selected fabrics",
    "وصل جديد:": "New in:", "جواكت جلد": "leather jackets", "خصومات لحد": "Discounts up to",
    "اختار ستايلك": "Pick your style", "كل الأقسام ←": "All categories →", "قطع لازم تبقى عندك": "Pieces you need to own", "شوف الكل ←": "View all →",
    "قوة": "Strength", "ثقة": "Confidence", "أناقة": "Elegance", "حضور": "Presence",
    "كوليكشن الجواكت الجديد وصل": "The new jackets collection has arrived",
    "جواكت جلد وبليزرات صوف بقصّات حديثة. استخدم كود": "Leather jackets and wool blazers in modern cuts. Use code",
    "وخد خصم 10% على طلبك.": "for 10% off your order.", "اكتشف الجواكت": "Discover jackets",
    "آراء العملاء": "Reviews", "كلام عملائنا": "What our customers say",
    "\"القميص خامته تقيلة والقصّة مظبوطة جدًا، أحسن من براندات أغلى بكتير.\"": "\"The shirt is heavyweight and the cut is spot on — better than far pricier brands.\"",
    "\"الجاكيت الجلد وصل في يومين والتغليف محترم، وشكله على الطبيعة أحلى من الصور.\"": "\"The leather jacket arrived in two days, nicely packaged, and looks better in person.\"",
    "\"استبدلت المقاس من غير أي تعقيد، وخدمة العملاء ردّت بسرعة.\"": "\"I exchanged the size with no hassle, and customer service replied quickly.\"",
    "خليك أول واحد يعرف": "Be the first to know", "اشترك وهيوصلك الكوليكشن الجديد والعروض الحصرية قبل أي حد.": "Subscribe to get new collections and exclusive offers before anyone else.",
    "اشترك": "Subscribe", "تم الاشتراك، هيوصلك كل جديد": "You're subscribed — we'll keep you posted",
    // ---- categories (default names)
    "فساتين": "Dresses", "عبايات": "Abayas", "بلوزات": "Tops", "أطقم": "Sets", "إكسسوارات": "Accessories",
    "قمصان": "Shirts", "تيشيرتات": "T-shirts", "بناطيل": "Trousers", "جواكت": "Jackets",
    // ---- shop
    "اكتبي اسم المنتج…": "Search products…", "اكتب اسم المنتج…": "Search products…", "القسم": "Category", "السعر": "Price",
    "الترتيب الافتراضي": "Default order", "السعر: من الأقل": "Price: low to high", "السعر: من الأعلى": "Price: high to low", "العروض بس": "On sale only",
    "مفيش منتجات بالمواصفات دي، جرّبي تغيّري الفلاتر.": "No products match these filters — try changing them.",
    "مفيش منتجات بالمواصفات دي، جرّب تغيّر الفلاتر.": "No products match these filters — try changing them.",
    "أضيفي للسلة": "Add to cart", "أضف للسلة": "Add to cart", "اتضاف للسلة": "Added to cart",
    "اتضاف للمفضلة": "Added to favorites", "اتشال من المفضلة": "Removed from favorites",
    // ---- product
    "المقاس": "Size", "اللون": "Color", "الكمية": "Quantity", "اشتري دلوقتي": "Buy now",
    "الشحن:": "Shipping:", "2–5 أيام عمل لكل المحافظات": "2–5 business days to all governorates",
    "الدفع:": "Payment:", "كاش عند الاستلام أو تحويل": "Cash on delivery or transfer",
    "الاستبدال:": "Exchange:", "خلال 14 يوم من الاستلام": "within 14 days of delivery",
    "ممكن يعجبك كمان": "You may also like", "المقاس ده نفذ": "This size is sold out", "المنتج ده نفذ": "This product is sold out",
    "مقاس واحد": "One size",
    // ---- cart
    "سلة المشتريات": "Shopping cart", "ملخص الطلب": "Order summary", "المجموع": "Subtotal", "الخصم": "Discount", "الشحن": "Shipping",
    "الإجمالي": "Total", "كود الخصم": "Discount code", "تطبيق": "Apply", "حذف": "Remove",
    "إتمام الطلب على واتساب": "Order via WhatsApp", "كمّل الطلب": "Continue to checkout", "حسب المحافظة": "Based on governorate",
    "السلة فاضية": "Your cart is empty",
    "لسه ما اخترتيش حاجة، اتفرّجي على أحدث الموديلات.": "You haven't picked anything yet — check out our latest styles.",
    "لسه ما اخترتش حاجة، اتفرّج على أحدث الموديلات.": "You haven't picked anything yet — check out our latest styles.",
    "ابدأي التسوّق": "Start shopping", "ابدأ التسوّق": "Start shopping", "رجوع للمتجر": "Back to shop",
    "كود الخصم مش صحيح": "Invalid discount code", "الكود ده مش صحيح": "Invalid code",
    // ---- checkout
    "إتمام الطلب": "Checkout", "بيانات التوصيل": "Delivery details", "الاسم بالكامل *": "Full name *", "رقم الموبايل *": "Mobile number *",
    "رقم تاني (اختياري)": "Second number (optional)", "الإيميل (اختياري)": "Email (optional)", "المحافظة *": "Governorate *",
    "المنطقة / المدينة *": "Area / city *", "مثلاً: مدينة نصر": "e.g. Nasr City", "العنوان بالتفصيل *": "Full address *",
    "الشارع، رقم العمارة، الدور، الشقة، علامة مميزة": "Street, building no., floor, apartment, landmark",
    "ملاحظات للطلب (اختياري)": "Order notes (optional)", "مثلاً: كلّميني قبل التوصيل": "e.g. call me before delivery", "مثلاً: كلّمني قبل التوصيل": "e.g. call me before delivery",
    "طريقة الدفع": "Payment method", "اختار المحافظة": "Select governorate", "تأكيد الطلب": "Place order",
    "ادفع كاش لمندوب الشحن لما الأوردر يوصلك": "Pay the courier in cash when your order arrives",
    "الدفع أونلاين": "Pay online", "فيزا / ماستركارد / محافظ إلكترونية": "Visa / Mastercard / mobile wallets",
    "جاري تأكيد الطلب…": "Placing your order…", "جاري تحويلك لصفحة الدفع…": "Redirecting you to payment…",
    "رقم الموبايل مش صحيح، اكتبه كده: 01xxxxxxxxx": "Invalid mobile number — use this format: 01xxxxxxxxx",
    "اكتب الاسم بالكامل": "Please enter your full name", "اكتب العنوان بالتفصيل": "Please enter your full address",
    "اكتب المنطقة أو المدينة": "Please enter your area or city", "فيه منتج في السلة مبقاش متاح، شيله وكمّل": "An item in your cart is no longer available — remove it and continue",
    "فيه مقاس مبقاش متاح، راجع السلة": "A size is no longer available — please review your cart",
    "طريقة الدفع دي مش متاحة دلوقتي": "This payment method isn't available right now", "حصلت مشكلة، جرّب تاني بعد شوية": "Something went wrong — please try again shortly",
    // ---- success
    "طلبك وصلنا يا جميلة!": "We've got your order!", "طلبك وصلنا!": "We've got your order!",
    "هنكلّمك قريب نأكد الأوردر، وبعدها بيتشحن مع بوسطة ويوصلك خلال 2–5 أيام عمل.": "We'll call you soon to confirm. Then it ships with Bosta and arrives within 2–5 business days.",
    "رقم الأوردر": "Order number", "الدفع": "Payment", "كمّلي تسوّق": "Continue shopping", "كمّل تسوّق": "Continue shopping",
    "الدفع كاش عند الاستلام": "Cash on delivery", "تم الدفع أونلاين بنجاح ✓": "Paid online successfully ✓",
    "الدفع ما تمّش": "Payment not completed", "الدفع ما اكتملش، والأوردر اتلغى. تقدر تطلب تاني أو تختار الدفع عند الاستلام.": "The payment wasn't completed and the order was cancelled. You can order again or choose cash on delivery.",
    "جاري تأكيد الدفع… حدّث الصفحة بعد دقيقة": "Confirming payment… refresh the page in a minute",
    // ---- contact
    "إحنا هنا عشانك": "We're here for you", "إحنا موجودين عشانك": "We're here for you", "تليفون / واتساب": "Phone / WhatsApp", "إيميل": "Email", "العنوان": "Address",
    "مواعيد الرد: يوميًا من 11 الصبح لـ 11 بالليل": "Response hours: daily from 11 AM to 11 PM",
    "الاسم": "Name", "رقم التليفون": "Phone number", "الإيميل": "Email", "الموضوع": "Subject", "رسالتك": "Your message",
    "استفسار عن منتج": "Product question", "متابعة طلب": "Order follow-up", "استبدال أو استرجاع": "Exchange or return", "حاجة تانية": "Something else",
    "ابعتي الرسالة": "Send message", "ابعت الرسالة": "Send message",
    "رسالتك وصلت، هنرد عليكي في أقرب وقت": "Message received — we'll get back to you soon", "رسالتك وصلت، هنرد عليك في أقرب وقت": "Message received — we'll get back to you soon",
    "القائمة": "Menu", "نفذ": "Sold out",
    // ---- governorates
    "القاهرة": "Cairo", "الجيزة": "Giza", "الإسكندرية": "Alexandria", "القليوبية": "Qalyubia", "البحيرة": "Beheira",
    "الدقهلية": "Dakahlia", "الشرقية": "Sharqia", "الغربية": "Gharbia", "المنوفية": "Monufia", "كفر الشيخ": "Kafr El Sheikh",
    "دمياط": "Damietta", "بورسعيد": "Port Said", "الإسماعيلية": "Ismailia", "السويس": "Suez", "الفيوم": "Faiyum",
    "بني سويف": "Beni Suef", "المنيا": "Minya", "أسيوط": "Asyut", "سوهاج": "Sohag", "قنا": "Qena", "الأقصر": "Luxor",
    "أسوان": "Aswan", "البحر الأحمر": "Red Sea", "الوادي الجديد": "New Valley", "مطروح": "Matrouh",
    "شمال سيناء": "North Sinai", "جنوب سيناء": "South Sinai",
    // ---- colors
    "أسود": "Black", "أبيض": "White", "أوف وايت": "Off-white", "كريمي": "Cream", "بيج": "Beige", "جملي": "Camel", "كافيه": "Coffee", "بني": "Brown",
    "رمادي فاتح": "Light grey", "رمادي": "Grey", "رصاصي غامق": "Charcoal", "كحلي": "Navy", "أزرق": "Blue", "لبني": "Baby blue", "تركواز": "Turquoise",
    "منت": "Mint", "زيتي": "Olive", "أخضر زمردي": "Emerald", "نبيتي": "Burgundy", "أحمر": "Red", "وردي": "Pink", "فوشيا": "Fuchsia", "موف": "Mauve",
    "ليلكي": "Lilac", "سيمون": "Salmon", "برتقالي": "Orange", "أصفر": "Yellow", "مستردة": "Mustard", "دهبي": "Gold", "فضي": "Silver",
  };

  // نصوص فيها أرقام أو أسماء متغيّرة
  Object.assign(EN, {
    "دليل المقاسات": "Size guide", "📏 دليل المقاسات": "📏 Size guide", "جدول المقاسات": "Size chart", "المقاس المناسب": "Find my size",
    "الطول": "Height", "الوزن": "Weight", "سم": "cm", "كجم": "kg", "اللبس يبقى:": "Preferred fit:", "ضيّق": "Snug", "مظبوط": "True to size", "واسع": "Relaxed",
    "اعرف مقاسي": "Find my size", "مقاسك المقترح": "Your recommended size", "اختيار المقاس ده": "Select this size",
    "المقاس ده مش متاح في المنتج ده دلوقتي": "This size isn't available for this product right now",
    "محتاجين الطول بالسنتي والوزن بالكيلو": "Enter your height in cm and weight in kg", "المقاسات بالسنتيمتر": "Measurements in cm", "قفل": "Close",
    "شوف المنتج": "View product", "حسابي": "My account", "خصم النقاط": "Points discount", "خروج": "Log out", "رصيد نقاطك": "Your points balance",
    "أهلاً": "Welcome", "طلباتك": "Your orders", "حركة النقاط": "Points activity", "لسه مفيش طلبات": "No orders yet", "لسه مفيش حركة": "No activity yet",
    "نقط أوردر": "Order points", "استخدام نقط": "Points redeemed", "رجوع نقط": "Points refunded", "خصم نقط مرتجع": "Points reversed", "تعديل من المتجر": "Store adjustment",
    "متأكد": "Confirmed", "بيتجهّز": "Preparing", "اتشحن": "Shipped", "اتسلّم": "Delivered", "مرتجع": "Returned", "ملغي": "Cancelled",
    "الطلب والحساب مفتوح": "Order while logged in", "ابعتلي كود الدخول": "Send me a login code", "جاري الإرسال…": "Sending…",
    "الكود اللي وصلك": "The code you received", "دخول": "Log in", "تغيير الإيميل أو إرسال الكود تاني": "Change email or resend the code",
    "من غير باسورد: كود جديد بيوصل على الإيميل مع كل دخول.": "No password needed: a new code is emailed every time you log in.",
    "الإرسال هيبقى متاح تاني بعد دقيقة": "You can resend in a minute",
    "مقدرناش نبعت الكود دلوقتي، المحاولة تاني بعد شوية": "We couldn't send the code right now, please try again shortly",
    "الكود غلط أو خلص وقته، محتاج كود جديد": "The code is wrong or expired, please request a new one",
    "برنامج النقاط هيبدأ قريب": "The points program is coming soon", "الحسابات مش متاحة دلوقتي": "Accounts aren't available right now",
    "جاري التحميل…": "Loading…", "رصيد النقاط مش كفاية": "Not enough points", "عدد النقاط أقل من الحد الأدنى": "Points are below the minimum",
    "استخدام نقاطي": "Use my points", "🔥 آخر قطعة من المقاس ده": "🔥 Last piece in this size", "/ حسابي": "/ My account",
  });
  const PATTERNS = [
    [/^فاضل (.+) على خصم (\d+)%$/, "$1 more to get $2% off"],
    [/^🎉 اتفعّل خصم (\d+)% على طلبك$/, "🎉 $1% off applied to your order"],
    [/^✓ خصم (\d+)% متفعّل دلوقتي$/, "✓ $1% off is active now"],
    [/^خصم الطلب \((\d+)%\)$/, "Order discount ($1%)"],
    [/^الخصم \(كود (\d+)%\)$/, "Discount (code $1%)"],
    [/^🔥 فاضل (\d+) قطع بس من المقاس ده$/, "🔥 Only $1 left in this size"],
    [/^نقطة هدية مع القطعة دي \(= (.+)\)$/, "bonus points with this item (= $1)"],
    [/^🎁 ([\d,]+) نقطة هدية مع الطلب ده$/, "🎁 $1 bonus points with this order"],
    [/^🎁 ([\d,]+) نقطة هدية مع الطلب ده، بتتضاف لما يوصل$/, "🎁 $1 bonus points with this order, added on delivery"],
    [/^🎁 ([\d,]+) نقطة هدية مع الطلب ده · الدخول بالإيميل$/, "🎁 Earn $1 points with this order · Log in with email"],
    [/^🎁 ([\d,]+) نقطة هدية هتتضاف لحسابك لما الأوردر يوصل$/, "🎁 $1 bonus points will be added to your account on delivery"],
    [/^الرصيد ([\d,]+) نقطة \(= (.+?)\)(?: · هيتخصم ([\d,]+) نقطة)?$/, (m, a, b, c) => `Balance ${a} points (= ${tr(b)})${c ? ` · ${c} points will be used` : ""}`],
    [/^رصيدك ([\d,]+) نقطة · النقط بتتخصم من ([\d,]+) نقطة$/, "Your balance: $1 points · points can be used from $2"],
    [/^الدخول بالإيميل بيجمعلك نقط مع كل طلب: كل 1 ج = ([\d.]+) نقطة، وكل 100 نقطة = (.+) خصم على الطلب الجاي\.$/, "Log in with your email to earn points on every order: 1 EGP = $1 points, and every 100 points = $2 off your next order."],
    [/^بعتنا إيميل على (.+) فيه كود الدخول أو لينك تدوس عليه \(ممكن يكون في فولدر الـ Spam\)$/, (m, a) => `We emailed ${a} a login code or link (check your Spam folder too)`],
    [/^= (.+) خصم$/, "= $1 off"],
    [/^قصدك (.+)؟ صلّحناه، دوس تاني للإرسال$/, "Did you mean $1? We fixed it, press again to send"],
    [/^\+ ([\d,]+) نقطة في الطريق، هتتضاف لما الأوردر يوصلك$/, "+ $1 points on the way, added when your order is delivered"],
    [/^كل 1 ج = ([\d.]+) نقطة لما الأوردر يوصل$/, "1 EGP = $1 points when the order is delivered"],
    [/^النقط بتتخصم في صفحة الدفع \(من ([\d,]+) نقطة\)$/, "Use points at checkout (from $1 points)"],
    [/^(أوردر|إلغاء أوردر|مرتجع أوردر) #(\d+) · (.+)$/, (m, a, n, d) => `${{"أوردر": "Order", "إلغاء أوردر": "Cancelled order", "مرتجع أوردر": "Returned order"}[a]} #${n} · ${d}`],

    [/^(\d+) قطع$/, "$1 items"],
    [/^(\d+) منتج$/, "$1 products"],
    [/^لحد (.+)$/, "Up to $1"],
    [/^(.+) اتضاف للسلة$/, "$1 added to cart"],
    [/^المقاس: (.+) · اللون:$/, "Size: $1 · Color:"],
    [/^فاضلك (.+) وتاخدي شحن مجاني$/, "Add $1 more for free shipping"],
    [/^فاضلك (.+) وتاخد شحن مجاني$/, "Add $1 more for free shipping"],
    [/^فاضل (.+) على الشحن المجاني$/, "$1 more for free shipping"],
    [/^كود الخصم اتفعّل: (\d+)%$/, "Discount code applied: $1%"],
    [/^للأسف الكمية المطلوبة من (.+) مش متاحة دلوقتي\.$/, "Sorry, the requested quantity of $1 isn't available right now."],
    [/^شحن مجاني للطلبات فوق (.+) · الدفع عند الاستلام$/, "Free shipping on orders over $1 · Cash on delivery"],
    [/^© (\d+) (.+)\. كل الحقوق محفوظة\.$/, "© $1 $2. All rights reserved."],
    [/^: (.+)$/, ": $1"],
    [/^\((.+?)(?: · (.+))?\) × (\d+)$/, (m, a, b, n) => `(${tr(a)}${b ? " · " + tr(b) : ""}) × ${n}`],
  ];

  const AR = /[؀-ۿ]/;
  function tr(s) {
    if (lang !== "en" || !s || !AR.test(s)) return s;
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    const core = s.trim().replace(/\s+/g, " ");
    let out = EN[core];
    if (out === undefined) {
      for (const [re, rep] of PATTERNS) {
        if (re.test(core)) {
          out = typeof rep === "function" ? core.replace(re, rep)
            : core.replace(re, (...g) => rep.replace(/\$(\d)/g, (_, i) => tr(g[+i] || "")));
          break;
        }
      }
    }
    if (out === undefined) out = core;
    out = out.replace(/ ج\.م/g, " EGP");
    return lead + out + trail;
  }

  const ATTRS = ["placeholder", "title", "aria-label", "alt"];
  function translateNode(root) {
    if (lang !== "en" || !root) return;
    if (root.nodeType === 3) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
    if (root.nodeType !== 1 || root.tagName === "SCRIPT" || root.tagName === "STYLE") return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    let n; while ((n = walker.nextNode())) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    const els = root.querySelectorAll ? [root, ...root.querySelectorAll("[placeholder],[title],[aria-label],[alt]")] : [];
    for (const el of els) for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && AR.test(v)) el.setAttribute(a, tr(v)); }
  }

  if (lang === "en") {
    new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === "characterData") { const v = tr(m.target.nodeValue); if (v !== m.target.nodeValue) m.target.nodeValue = v; }
        else m.addedNodes.forEach(translateNode);
      }
    }).observe(html, { childList: true, subtree: true, characterData: true });
    document.addEventListener("DOMContentLoaded", () => {
      translateNode(document.body); document.title = tr(document.title);
      setTimeout(() => html.classList.remove("i18n-pending"), 60);
    });
    setTimeout(() => html.classList.remove("i18n-pending"), 1500); // أمان
  }

  window.I18N = {
    lang, t: tr,
    set(l) { try { localStorage.setItem("site_lang", l); } catch {} location.reload(); },
    toggle() { this.set(lang === "en" ? "ar" : "en"); },
  };
})();
