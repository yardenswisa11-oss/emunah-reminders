const WHATSAPP_NUMBER = "972539419361";
const WHATSAPP_MESSAGE = "היי, אשמח לראות את קולקציית מטפחות היומיום 💕";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

const DailyScarvesBanner = () => (
  <section
    dir="rtl"
    aria-label="מטפחות יומיומיות"
    className="relative mb-12 overflow-hidden rounded-3xl border-2 border-gold/60 bg-gradient-to-br from-rose-deep via-rose to-rose-deep px-6 py-10 md:px-12 md:py-14 text-center shadow-gold"
  >
    {/* soft glows */}
    <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-rose-light/25 blur-3xl" />
    <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />

    {/* inner frame + corner ornaments */}
    <div className="pointer-events-none absolute inset-3 rounded-2xl border border-gold/15" />
    <div className="pointer-events-none absolute top-5 right-5 h-4 w-4 border-t border-r border-gold/70" />
    <div className="pointer-events-none absolute top-5 left-5 h-4 w-4 border-t border-l border-gold/70" />
    <div className="pointer-events-none absolute bottom-5 right-5 h-4 w-4 border-b border-r border-gold/70" />
    <div className="pointer-events-none absolute bottom-5 left-5 h-4 w-4 border-b border-l border-gold/70" />

    <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-4">
      <span className="rounded-full bg-rose-deep/60 px-3 py-1 text-[10px] md:text-xs tracking-[0.15em] text-gold-bright font-shop font-semibold ring-1 ring-gold/40">
        קולקציית יומיום
      </span>
      <div className="h-px w-16 bg-gradient-to-r from-transparent via-gold to-transparent" />

      <h2 className="font-shop text-2xl md:text-4xl font-extrabold leading-tight text-warm-white drop-shadow-md">
        מחפשת מטפחות יומיומיות?
      </h2>

      <p className="font-shop-body text-base md:text-lg leading-relaxed text-rose-light">
        מטפחות יפות ונוחות לכל יום, במחירים של עד 70 ₪ בלבד! 💕
      </p>

      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-2.5 rounded-full bg-whatsapp px-7 py-3 md:px-9 md:py-3.5 text-sm md:text-base font-shop font-bold text-whatsapp-foreground shadow-lg shadow-whatsapp/30 ring-1 ring-gold/40 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:shadow-whatsapp/40"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
        לצפייה בדגמים בוואטסאפ
      </a>
    </div>
  </section>
);

export default DailyScarvesBanner;
