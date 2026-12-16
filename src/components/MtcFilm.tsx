import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import './mtc-film.css';


export default function MtcFilm() {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const originalFilm = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = section.current, film = video.current;
    if (!el || !film) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onVisibility = (visible: boolean) => {
      if (visible && !reduced.matches && !document.hidden) void film.play().catch(() => {});
      else film.pause();
    };
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; onVisibility(visible); }, { threshold: .15 });
    observer.observe(el.querySelector('.mtc-film__stage') || el);
    const refresh = () => onVisibility(visible);
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    const context = gsap.context(() => {
      if (reduced.matches) return;
      const reveal = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        gsap.fromTo('.mtc-film__headline', {y:24}, {y:0,duration:1.05,ease:'power3.out'});
        reveal.disconnect();
      }, {threshold:.15});
      reveal.observe(el);
      return () => reveal.disconnect();
    }, el);
    return () => { observer.disconnect(); film.pause(); context.revert(); document.removeEventListener('visibilitychange', refresh); reduced.removeEventListener('change', refresh); };
  }, []);
  useEffect(() => {
    const film=originalFilm.current;if(!film)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible=false;
    const sync=()=>{
      if(!visible||reduced.matches||document.hidden){film.pause();return}
      film.muted=true;
      if(film.paused)void film.play().catch(()=>{});
    };
    film.addEventListener('canplay',sync);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:.1});
    observer.observe(film);sync();
    reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
    return()=>{film.removeEventListener("canplay",sync);observer.disconnect();film.pause();reduced.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)};
  },[]);
  return <section className="mtc-film" ref={section} aria-label="Pregunta al club">
    <div className="mtc-film__stage">
      <div className="mtc-film__headline">
        <h3 className="mtc-liquid-title" aria-label="Pregunta al club">
          <span className="mtc-title-fallback" aria-hidden="true">PREGUNTA AL CLUB</span>
          <svg className="mtc-title-art" viewBox="0 0 1200 150" role="presentation" aria-hidden="true">
            <defs>
              <linearGradient id="mtc-metal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f4e3bf"/><stop offset="30%" stopColor="#b99452"/><stop offset="50%" stopColor="#f9e3b2"/><stop offset="72%" stopColor="#b18b49"/><stop offset="100%" stopColor="#f0d9a2"/>
                <animate attributeName="x1" values="0%;-100%;0%" dur="7s" repeatCount="indefinite"/><animate attributeName="x2" values="100%;100%;100%" dur="7s" repeatCount="indefinite"/>
              </linearGradient>
              <clipPath id="mtc-title-clip"><text x="600" y="115" textAnchor="middle" textLength="1160" lengthAdjust="spacingAndGlyphs" fontFamily="Arial, Helvetica, sans-serif" fontSize="116" fontWeight="800">PREGUNTA AL CLUB</text></clipPath>
            </defs>
            <text x="600" y="115" textAnchor="middle" textLength="1160" lengthAdjust="spacingAndGlyphs" fontFamily="Arial, Helvetica, sans-serif" fontSize="116" fontWeight="800" fill="url(#mtc-metal)">PREGUNTA AL CLUB</text>
            <g clipPath="url(#mtc-title-clip)" className="mtc-title-texture"><foreignObject x="0" y="-130" width="1200" height="420"><video ref={video} src="/animacion-ia-esfera-2.mp4" muted loop playsInline preload="none" aria-hidden="true"/></foreignObject></g>
          </svg>
        </h3>
        <p className="mtc-film__subhead">Obtén contexto y actúa</p>
        <p className="mtc-film__description">Una inteligencia avanzada integrada dentro de MTC System, diseñada para convertir información dispersa en respuestas y acciones útiles sin complicar el trabajo del equipo.</p>
        <div className="mtc-film__actions"><a className="mtc-film__cta" href="/contacta/">Solicitar demo <span aria-hidden="true">↗</span></a><a className="mtc-film__secondary" href="#mtc-balon">Ver el vídeo <span aria-hidden="true">↓</span></a></div>
      </div>
    </div>
    <div id="mtc-balon" style={{scrollMarginTop:"90px"}} className="mtc-film__original" data-original-mtc-film>
      <video ref={originalFilm} width="1280" height="720" poster="/mtc-ball.webp" className="ambient-loop-video" src="/animacion-ia-esfera-2.mp4" autoPlay muted loop playsInline preload="metadata" aria-label="Animación original de la inteligencia artificial de MTC System"/>
      <div className="mtc-film__original-copy" aria-hidden="true">Potente por dentro<br/>Natural al utilizarla</div>
    </div>

  </section>;
}
