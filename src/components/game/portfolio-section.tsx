"use client";
// بخش نمونه‌کارها — بازی‌ها و پروژه‌های ساخته‌شده در گیت‌هاب
const PROJECTS = [
  {
    emoji: "🎯",
    name: "اسم‌فامیل آنلاین",
    desc: "همین بازی! دورهمی چندنفره با اتاق آنلاین و امتیازدهی.",
    tag: "Next.js • PeerJS",
    url: "https://github.com/amirali931493/esm-famili",
    featured: true,
  },
  {
    emoji: "🌙",
    name: "شب یلدا",
    desc: "اپ کامل شب یلدا؛ فال حافظ، هندوانه و دورهمی یلدایی.",
    tag: "HTML",
    url: "https://github.com/amirali931493/shab-yalda",
    featured: false,
  },
  {
    emoji: "💥",
    name: "BombSquad مادها",
    desc: "ماد و افکت‌های بازی BombSquad؛ فروشگاه، XP و چیت پرواز.",
    tag: "Python",
    url: "https://github.com/amirali931493/Bomb-sq",
    featured: false,
  },
  {
    emoji: "✨",
    name: "افکت‌ها",
    desc: "مجموعه افکت‌های بصری و تجربه‌های تعاملی وب.",
    tag: "HTML • JS",
    url: "https://github.com/amirali931493/Effects-sungs-",
    featured: false,
  },
];

export function PortfolioSection() {
  return (
    <section id="projects" aria-labelledby="projects-title" className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="projects-title" className="flex items-center gap-2 text-lg font-extrabold">
          <span aria-hidden="true">🧩</span> نمونه‌کارهای ما
        </h2>
        <a
          href="https://github.com/amirali931493?tab=repositories"
          target="_blank"
          rel="noopener noreferrer"
          className="ef-muted text-xs font-bold transition hover:text-white"
        >
          همه در گیت‌هاب ↗
        </a>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {PROJECTS.map((p) => (
          <a
            key={p.name}
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`ef-card group flex flex-col gap-2 p-4 transition hover:-translate-y-0.5 hover:border-[#8b5cf6]/60 ${
              p.featured ? "ring-1 ring-[#8b5cf6]/40" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl" aria-hidden="true">
                {p.emoji}
              </span>
              <span className="ef-chip text-[10px] text-[#c4b5fd]">{p.tag}</span>
            </div>
            <div className="flex items-center gap-2">
              <b className="text-sm">{p.name}</b>
              {p.featured && (
                <span className="rounded-full bg-[#8b5cf6]/25 px-2 py-0.5 text-[10px] font-bold text-[#c4b5fd]">
                  در حال اجرا
                </span>
              )}
            </div>
            <p className="ef-muted text-xs leading-5">{p.desc}</p>
            <span className="mt-auto text-[11px] font-bold text-[#8b5cf6] transition group-hover:text-[#a78bfa]">
              مشاهده در گیت‌هاب ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
