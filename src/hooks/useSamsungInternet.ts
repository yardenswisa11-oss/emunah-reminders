import { useEffect, useState } from "react";

/** Class set on <html> while Samsung Internet's forced night mode is repainting the page. */
export const SAMSUNG_INTERNET_CLASS = "samsung-internet";

/** Fired on window whenever the night-mode check finishes. */
export const SAMSUNG_NIGHT_EVENT = "samsung-night-change";

const STORAGE_KEY = "samsung-night";
// 1x1 white SVG: forced night mode recolours it when drawn to a canvas; by day it stays white.
const WHITE_PIXEL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMSIgaGVpZ2h0PSIxIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IndoaXRlIi8+PC9zdmc+";

/**
 * Runs in <head>. Samsung Internet by day gets the same colours as every other browser; the
 * night-safe palette applies only while forced night mode is detected. The last answer is
 * reused for the first paint, then corrected, and rechecked when the visitor returns to the tab.
 */
export const SAMSUNG_INTERNET_DETECT_SCRIPT = `(function(){if(!/SamsungBrowser/i.test(navigator.userAgent))return;var d=document.documentElement,c="${SAMSUNG_INTERNET_CLASS}",k="${STORAGE_KEY}";function set(on){d.classList.toggle(c,on);try{sessionStorage.setItem(k,on?"1":"0")}catch(e){}window.dispatchEvent(new Event("${SAMSUNG_NIGHT_EVENT}"))}try{if(sessionStorage.getItem(k)==="1")d.classList.add(c)}catch(e){}function check(){var i=new Image();i.onload=function(){try{var x=document.createElement("canvas");x.width=1;x.height=1;var g=x.getContext("2d");g.drawImage(i,0,0);var p=g.getImageData(0,0,1,1).data;set(p[0]<250||p[1]<250||p[2]<250)}catch(e){}};i.src="${WHITE_PIXEL}"}check();document.addEventListener("visibilitychange",function(){if(!document.hidden)check()})})();`;

/** True (after hydration) while Samsung Internet's forced night mode is active. */
export function useSamsungInternet(): boolean {
  const [samsung, setSamsung] = useState(false);
  useEffect(() => {
    const read = () =>
      setSamsung(document.documentElement.classList.contains(SAMSUNG_INTERNET_CLASS));
    read();
    window.addEventListener(SAMSUNG_NIGHT_EVENT, read);
    return () => window.removeEventListener(SAMSUNG_NIGHT_EVENT, read);
  }, []);
  return samsung;
}
