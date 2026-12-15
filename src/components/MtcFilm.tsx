import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import './mtc-film.css';

export default function MtcFilm() {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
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
      <video ref={video} src="/animacion-ia-esfera-2.mp4" muted loop playsInline preload="none" aria-hidden="true" />
      <div className="mtc-film__headline"><h3>Potente por dentro<br/><em>Natural al utilizarla</em></h3><p>Tecnología al servicio de las personas que gestionan el club.</p></div>
    </div>
    <figure className="mtc-film__screen"><img src="/mtc-crm-onboarding-04.png" alt="Imagen de la interfaz de MTC System con su asistente" loading="lazy" decoding="async" /><figcaption>Imagen de producto publicada en la web original de MTC System.</figcaption></figure>
  </section>;
}
