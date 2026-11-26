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
    sameAs: ["https://t.me/ShahramRahbari", "https://www.linkedin.com/in/shahramrahbari", "https://shahramseo.com"],
  },
  // numbers shown on the home page, about page and author box
  stats: [
    { value: "20+", label: "سال سابقه" },
    { value: "700+", label: "جلسه مشاوره" },
    { value: "45+", label: "سایت ریکاوری شده" },
    { value: "25+", label: "منتورینگ" },
    { value: "3500+", label: "دانشجو در 4 دوره" },
  ],
  social: {
    telegram: "https://t.me/ShahramRahbari",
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
    { id: "quality", label: "کیفیت و آپدیت هسته", c: "c1", icon: '<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/>' },
    { id: "ranking", label: "رتبه، نوسان و افت", c: "c2", icon: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>' },
    { id: "ai-search", label: "جستجوی هوش مصنوعی", c: "c3", icon: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>' },
    { id: "content", label: "محتوا", c: "c4", icon: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>' },
    { id: "systems", label: "سیستم های داخلی گوگل", c: "c5", icon: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>' },
  ],
  // evidence badge types, in display order
  evidence: [
    { id: "doc", label: "مستند گوگل" },
    { id: "pat", label: "پتنت" },
    { id: "court", label: "سند دادگاه" },
    { id: "leak", label: "لیک" },
    { id: "googler", label: "حرف گوگلرها" },
    { id: "expert", label: "دیدگاه متخصص ها" },
    { id: "inf", label: "برداشت" },
    { id: "field", label: "تجربه میدانی" },
  ],
};
