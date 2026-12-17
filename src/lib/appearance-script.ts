/* Puts the student's saved look ("مظهري") on <html> before the first paint.
   The same rules as applyLook in src/components/Appearance.tsx: keep the two in step. */
import { SITE_LOOK } from "@/lib/look";

/* A student with no saved look gets the platform's own look (SITE_LOOK). */
export const APPEARANCE_SCRIPT = `try{var a=Object.assign(${JSON.stringify(SITE_LOOK)},JSON.parse(localStorage.getItem("appearance")||"{}")),h=document.documentElement,d=h.dataset;
if(a.accent&&a.accent!=="default")d.accent=a.accent;if(a.surface&&a.surface!=="default")d.surface=a.surface;
if(a.radius&&a.radius!=="default")d.radius=a.radius;if(a.font&&a.font!=="plex")d.font=a.font;
if(a.bg&&a.bg!=="plain")d.bg=a.bg;if(a.glass)d.glass="on";if(a.glow)d.glow="on";
var f={readex:"Readex+Pro:wght@400;500;600;700",tajawal:"Tajawal:wght@400;500;700",cairo:"Cairo:wght@400;500;600;700",almarai:"Almarai:wght@400;700",kufi:"Noto+Kufi+Arabic:wght@400;500;600;700",rubik:"Rubik:wght@400;500;600;700"}[a.font];
if(f){var l=document.createElement("link");l.id="font-"+a.font;l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family="+f+"&display=swap";document.head.appendChild(l)}
if(a.scale)h.style.setProperty("--text-scale",String(a.scale))}catch(e){}`;
