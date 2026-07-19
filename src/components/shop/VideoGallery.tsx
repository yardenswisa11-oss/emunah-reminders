import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import v1 from "@/assets/VID-20260604-WA0009.mp4.asset.json";
import v2 from "@/assets/VID-20260604-WA0010.mp4.asset.json";
import v3 from "@/assets/VID-20260604-WA0011.mp4.asset.json";
import v4 from "@/assets/VID-20260604-WA0014.mp4.asset.json";

const videos = [v1, v2, v3, v4].map((v) => v.url);

const LazyVideo = ({ src }: { src: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!ref.current || visible) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        });
      },
      { rootMargin: "200px" }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [visible]);

  const handlePlay = () => {
    setPlaying(true);
    requestAnimationFrame(() => videoRef.current?.play().catch(() => {}));
  };

  return (
    <div
      ref={ref}
      className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-gold/30 shadow-lg group"
    >
      {visible ? (
        <>
          <video
            ref={videoRef}
            src={src}
            preload="none"
            playsInline
            controls={playing}
            muted
            loop
            className="w-full h-full object-cover"
            onClick={() => !playing && handlePlay()}
          />
          {!playing && (
            <button
              onClick={handlePlay}
              aria-label="נגן וידאו"
              className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/20 transition"
            >
              <span className="flex items-center justify-center w-16 h-16 rounded-full bg-gradient-gold text-black shadow-gold-lg group-hover:scale-110 transition">
                <Play className="h-7 w-7 fill-current ml-1" />
              </span>
            </button>
          )}
        </>
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-black to-navy-deep" />
      )}
    </div>
  );
};

const VideoGallery = () => (
  <section dir="rtl" className="py-12 px-4 bg-black border-t border-gold/20">
    <div className="container max-w-6xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold text-[11px] tracking-[0.25em] mb-3">
          גלריית וידאו
        </div>
        <h2 className="font-shop text-3xl md:text-4xl text-gold mb-2">רואים את המטפחות בפעולה</h2>
        <p className="font-shop-body text-warm-white/70 text-sm">לחצי על סרטון כדי לנגן</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-5">
        {videos.map((src) => (
          <LazyVideo key={src} src={src} />
        ))}
      </div>
    </div>
  </section>
);

export default VideoGallery;
