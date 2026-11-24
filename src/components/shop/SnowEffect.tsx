import { useEffect, useRef } from "react";

// Decorative snow stops before the shopping categories enter the viewport.
export const SnowEffect = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    let running = false;
    const resize = () => { w = c.width = window.innerWidth; h = c.height = window.innerHeight; };
    resize();
    const count = w < 768 ? 45 : 90;
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.6 + 0.8,
      s: Math.random() * 0.8 + 0.4, d: Math.random() * Math.PI * 2, gold: Math.random() < 0.25,
    }));
    const tick = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.5;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.gold ? "hsla(42,70%,65%,0.8)" : "hsla(0,0%,100%,0.75)";
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    const update = () => {
      const shopping = document.getElementById("categories");
      const reachedShopping = shopping ? shopping.getBoundingClientRect().top <= h : false;
      const shouldRun = !document.hidden && !reachedShopping;
      c.hidden = !shouldRun;
      if (shouldRun === running) return;
      running = shouldRun;
      if (running) tick();
      else {
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, w, h);
      }
    };
    const onResize = () => { resize(); update(); };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", update);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />;
};
export default SnowEffect;
