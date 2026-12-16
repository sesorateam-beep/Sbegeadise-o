import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import SplashCursor from './SplashCursor.jsx';

export default function SectionInk(){
  const [targets,setTargets]=useState([]);
  useEffect(()=>{
    const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    const nodes=[...document.querySelectorAll('.ai-editorial,footer')];
    const visible=new Set();
    const sync=()=>setTargets(motion.matches?[...visible]:[]);
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target);
      sync();
    },{rootMargin:'160px'});
    nodes.forEach(node=>observer.observe(node));
    motion.addEventListener('change',sync);
    return ()=>{observer.disconnect();motion.removeEventListener('change',sync)};
  },[]);
  return targets.map(node=>createPortal(<SplashCursor contained={true} colors={['#9b783e','#d4ad61','#f1d9a1']} rainbow={false} colorSpeed={.65} intensity={.6} size={.74} force={.7} swirl={3.5} trail={1.25} momentum={.9} glow={.12} shading={.75} quality="medium" clickSplash={false} intro={false} theme="dark" zIndex={4} className="sb-fluid"/>,node,node.tagName));
}