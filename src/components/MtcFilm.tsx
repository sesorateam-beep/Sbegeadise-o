import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import './mtc-film.css';
import SplashCursor from './SplashCursor.jsx';

export default function MtcFilm() {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [splash, setSplash] = useState(false);
  useEffect(() => {
    const mq=window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const sync=()=>setSplash(mq.matches);sync();mq.addEventListener('change',sync);return()=>mq.removeEventListener('change',sync);
  },[]);
  useEffect(() => {
    const el = section.current, film = video.current;
    if (!el || !film) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onVisibility = (visible: boolean) => {
      if (visible && !reduced.matches && !document.hidden) void film.play().catch(() => {});
      else film.pause();
    };
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; onVisibility(visible); }, { threshold: .35 });
    observer.observe(el);
    const refresh = () => onVisibility(visible);
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    const context = gsap.context(() => {
      if (reduced.matches) return;
      const reveal = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        gsap.fromTo('.mtc-film__headline', {y:24}, {y:0,duration:1.05,ease:'power3.out'});
        gsap.fromTo('.mtc-film__screen', {y:24}, {y:0,duration:1.25,ease:'power3.out'});
        reveal.disconnect();
      }, {threshold:.15});
      reveal.observe(el);
      return () => reveal.disconnect();
    }, el);
    return () => { observer.disconnect(); film.pause(); context.revert(); document.removeEventListener('visibilitychange', refresh); reduced.removeEventListener('change', refresh); };
  }, []);
  return <section className="mtc-film" ref={section} aria-label="La inteligencia de MTC System">
    <div className="mtc-film__stage">
      {splash && <SplashCursor contained={true} colors={['#9b783e','#d4ad61','#f1d9a1']} rainbow={false} colorSpeed={.65} intensity={.6} size={.74} force={.7} swirl={3.5} trail={1.25} momentum={.9} glow={.12} shading={.75} quality="medium" clickSplash={false} intro={false} theme="dark" zIndex={1} className="mtc-fluid"/>}
      <div className="mtc-film__headline">
        <h3 className="mtc-liquid-title" aria-label="Pregunta al club">
          <span className="mtc-title-fallback" aria-hidden="true">PREGUNTA AL CLUB</span>
          <svg className="mtc-title-art" viewBox="0 0 1200 150" role="presentation" aria-hidden="true">
            <defs>
              <linearGradient id="mtc-metal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#f4e3bf"/><stop offset="37%" stopColor="#76684e"/><stop offset="57%" stopColor="#e9c778"/><stop offset="100%" stopColor="#b6a58b"/></linearGradient>
              <clipPath id="mtc-title-clip"><text x="600" y="115" textAnchor="middle" textLength="1160" lengthAdjust="spacingAndGlyphs" fontFamily="Arial, Helvetica, sans-serif" fontSize="116" fontWeight="800">PREGUNTA AL CLUB</text></clipPath>
            </defs>
            <text x="600" y="115" textAnchor="middle" textLength="1160" lengthAdjust="spacingAndGlyphs" fontFamily="Arial, Helvetica, sans-serif" fontSize="116" fontWeight="800" fill="url(#mtc-metal)" opacity=".72">PREGUNTA AL CLUB</text>
            <g clipPath="url(#mtc-title-clip)"><foreignObject x="0" y="-130" width="1200" height="420"><video ref={video} src="/animacion-ia-esfera-2.mp4" muted loop playsInline preload="none" aria-hidden="true"/></foreignObject></g>
            <text x="600" y="115" textAnchor="middle" textLength="1160" lengthAdjust="spacingAndGlyphs" fontFamily="Arial, Helvetica, sans-serif" fontSize="116" fontWeight="800" fill="none" stroke="#bb9a60" strokeWidth="1.1">PREGUNTA AL CLUB</text>
          </svg>
        </h3>
        <p className="mtc-film__subhead">OBTÉN CONTEXTO Y ACTÚA</p>
        <p className="mtc-film__description">Una inteligencia avanzada integrada dentro de MTC System, diseñada para convertir información dispersa en respuestas y acciones útiles sin complicar el trabajo del equipo.</p>
      </div>
    </div>
    <figure className="mtc-film__screen"><img src="/mtc-crm-onboarding-04.png" alt="Imagen de la interfaz de MTC System con su asistente" loading="lazy" decoding="async" /><figcaption>Imagen de producto publicada en la web original de MTC System.</figcaption></figure>
  </section>;
}
