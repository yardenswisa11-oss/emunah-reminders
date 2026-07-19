import { useEffect, useRef, useState } from "react";
import v1 from "@/assets/VID-20260604-WA0009.mp4.asset.json";
import v2 from "@/assets/VID-20260604-WA0010.mp4.asset.json";
import v3 from "@/assets/VID-20260604-WA0011.mp4.asset.json";
import v4 from "@/assets/VID-20260604-WA0014.mp4.asset.json";

const videos = [v1, v2, v3, v4].map((v) => v.url);

const LazyVideo = ({ src }: { src: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          setVisible(e.isIntersecting);
          const v = videoRef.current;
          if (!v) return;
          if (e.isIntersecting) {
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.25 }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="relative aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-gold/30 shadow-lg"
    >
      <video
        ref={videoRef}
        src={visible ? src : undefined}
        preload="metadata"
        playsInline
        muted
        loop
        autoPlay
        className="w-full h-full object-cover"
      />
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
        <p className="font-shop-body text-warm-white/70 text-sm">הסרטונים מתנגנים אוטומטית ללא קול</p>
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
