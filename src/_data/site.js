export default {
  name: "تحلیل های مستند سئو",
  url: "https://shahramdocs.com",
  description: "تحلیل الگوریتم های گوگل بر پایه پتنت ها، اسناد دادگاه و مستندات رسمی. بدون کلیشه و بدون حدس.",
  author: {
    name: "شهرام رهبری",
    role: "مشاور سئو و تحلیلگر الگوریتم های گوگل بر پایه پتنت ها، اسناد دادگاه و مستندات رسمی.",
    url: "https://shahramseo.com",
    image: "/assets/img/shahram-rahbari.jpg",
    thumb: "/assets/img/shahram-rahbari-240.jpg",
    // right-sized avatar files; the browser picks one from the sizes attribute of each <img>
    srcset: "/assets/img/shahram-rahbari-64.webp 64w, /assets/img/shahram-rahbari-96.webp 96w, /assets/img/shahram-rahbari-160.webp 160w, /assets/img/shahram-rahbari-240.webp 240w, /assets/img/shahram-rahbari-352.webp 352w",
    sameAs: ["https://t.me/ShahramRahbari", "https://www.linkedin.com/in/shahramrahbari", "https://shahramseo.com"],
  },
  // numbers shown on the home page, about page and author box
  stats: [
    { value: "20", label: "سال سابقه", icon: "clock", tone: "sky" },
    { value: "3500", label: "دانشجو در 4 دوره", icon: "grad", tone: "indigo" },
    { value: "700", label: "جلسه مشاوره", icon: "users", tone: "violet" },
    { value: "45", label: "سایت ریکاوری شده", icon: "life", tone: "teal" },
    { value: "25", label: "منتورینگ", icon: "brief", tone: "rose" },
  ],
  social: {
    telegram: "tg://resolve?domain=ShahramRahbari",
    linkedin: "https://www.linkedin.com/in/shahramrahbari",
    site: "https://shahramseo.com",
  },
  nav: [
    { label: "خانه", url: "/" },
    { label: "مقاله ها", url: "/#articles" },
    { label: "درباره من", url: "/about" },
  ],
  // topic order and color (sidebar border color uses this)
  topics: [
    { id: "quality", label: "کیفیت و آپدیت هسته", tone: "sky", icon: "shield" },
    { id: "ranking", label: "رتبه، نوسان و افت", tone: "rose", icon: "trend" },
    { id: "ai-search", label: "جستجوی هوش مصنوعی", tone: "violet", icon: "spark" },
    { id: "content", label: "محتوا", tone: "teal", icon: "doc" },
    { id: "systems", label: "سیستم های داخلی گوگل", tone: "indigo", icon: "cpu" },
  ],
  // evidence badge types, in display order
  evidence: [
    { id: "doc", label: "مستند گوگل", note: "صفحه های رسمی Google Search Central و راهنماهای منتشر شده گوگل", icon: "doc" },
    { id: "pat", label: "پتنت", note: "اختراع های ثبت شده گوگل که روش یه سیستم رو شرح می دن", icon: "stamp" },
    { id: "court", label: "سند دادگاه", note: "شهادت ها، اسناد و حکم های پرونده ضدانحصار", icon: "scale" },
    { id: "leak", label: "لیک", note: "اسناد داخلی گوگل که لو رفتن", icon: "drop" },
    { id: "googler", label: "حرف گوگلرها", note: "حرف هایی که کارمندهای گوگل علنی زدن", icon: "users" },
    { id: "expert", label: "دیدگاه متخصص ها", note: "تحلیل ها و آزمایش های متخصص های سئو", icon: "award" },
    { id: "inf", label: "برداشت", note: "نتیجه ای که از کنار هم گذاشتن سندها گرفته شده", icon: "search" },
    { id: "field", label: "تجربه میدانی", note: "چیزی که تو پروژه ها دیده شده و سند مستقیم نداره", icon: "eye" },
  ],
};
