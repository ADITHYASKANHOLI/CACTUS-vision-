"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Rotate3D, MoveHorizontal } from "lucide-react";
import { useLab } from "./LabProvider";

const chapters = [
  ["Vision in", "your palm.", "A pocket-sized camera from CACTUS VISION, designed to process images right on the device.", "Display"],
  ["Behind", "the smile.", "A central lens, a light and a microphone sit inside the protective shell.", "Camera"],
  ["A closer", "look.", "Ribbed grips wrap around the corners. Two soft feet flank the USB-C port.", "Base"],
];

export function HandheldAd() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const drag = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const { scrollToSection, reducedMotion } = useLab();

  useEffect(() => {
    const wrap = root.current!, panel = stage.current!, viewer = frame.current!;
    let last = -1;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const top = parseFloat(getComputedStyle(panel).top) || 0;
      const distance = wrap.offsetHeight - panel.offsetHeight;
      const p = Math.min(2, Math.max(0, (top - wrap.getBoundingClientRect().top) * 2 / Math.max(distance,1)));
      if (p === last) return;
      last = p;
      const chapter = Math.round(p);
      setIndex(chapter);
      panel.style.setProperty("--turn", String(p));
      const fade = reducedMotion ? 0 : Math.pow(Math.abs(p - chapter)*2, 3);
      panel.style.setProperty("--fade", String(fade));
      panel.style.setProperty("--shift", (p-chapter)*-32+"px");
      viewer.contentWindow?.postMessage({ type:"turn", value:reducedMotion ? chapter : p },location.origin);
    };
    const update = () => { if (!raf) raf = requestAnimationFrame(paint); };
    const onReady = (e: MessageEvent) => {
      if(e.source!==viewer.contentWindow || e.origin!==location.origin || e.data?.type!=="viewer-ready")return;
      setInteractive(e.data.live);
      last=-1;
      update();
    };
    window.addEventListener("message",onReady);
    viewer.contentWindow?.postMessage({type:"ping"},location.origin);
    window.addEventListener("scroll",update,{passive:true});
    const observer=new ResizeObserver(update);
    observer.observe(panel);
    observer.observe(wrap);
    update();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll",update);
      window.removeEventListener("message",onReady);
    };
  }, [reducedMotion]);

  function rotate(delta:number) {
    frame.current?.contentWindow?.postMessage({type:"drag",value:delta},location.origin);
  }
  const go = (n:number) => scrollToSection(["home","camera","base","eye"][n]);
  const [first, second, text] = chapters[index];
  return (
    <div className="cv-track" id="home" ref={root}>
      <div id="handheld" className="cv-stop" />
      <div id="camera" className="cv-stop" />
      <div id="base" className="cv-stop" />
      <div className="cv-pin" ref={stage}>
        <div className="cv-grid">
          <div className="cv-copy">
            <div className="cv-tag"><i/> Handheld concept</div>
            <div className="cv-words">
              <h1>{first}<br/><em>{second}</em></h1>
              <p>{text}</p>
            </div>
            <div className="cv-actions">
              <button onClick={()=>go(index+1)}>{index===2?"Meet the eye":"Explore device"} <ArrowDown size={18}/></button>
              <button onClick={()=>scrollToSection("models")}>Our models <ArrowUpRight size={17}/></button>
            </div>
          </div>
          <div className="cv-visual">
            <div className="cv-orbit" aria-hidden="true"><i/><i/><i/></div>
            <img className="cv-still" alt="" src={"/handheld/"+["front","back","base"][index]+".webp"} hidden={interactive}/>
            <iframe ref={frame} title="Handheld model" src="/handheld/index.html#embed" tabIndex={-1} aria-hidden="true" style={{opacity:interactive?1:0}} />
            <div className="cv-touch" role="group" aria-label={'Handheld '+chapters[index][3]+'. Drag or use left and right arrows to rotate.'}
              tabIndex={interactive?0:-1}
              onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientX}}
              onPointerMove={e=>{if(drag.current!==null){rotate((e.clientX-drag.current)*.012);drag.current=e.clientX}}}
              onLostPointerCapture={()=>{drag.current=null}}
              onKeyDown={e=>{if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();rotate(e.key==="ArrowRight"?.32:-.32)}}}/>
            <a className="cv-inspect" href="/handheld/index.html"><Rotate3D size={17}/> 3D viewer <ArrowUpRight size={14}/></a>
          </div>
        </div>
        <div className="cv-rail">
          <button className="cv-down" onClick={()=>go(index+1)}><ArrowDown size={16}/> Scroll to explore</button>
          <div className="cv-chapters" aria-label="Handheld angles">
            {chapters.map((item,n)=><button key={item[3]} aria-pressed={index===n} onClick={()=>{if(n===index) frame.current?.contentWindow?.postMessage({type:"turn",value:n},location.origin);go(n)}}><span>0{n+1}</span>{item[3]}</button>)}
          </div>
          <span className="cv-drag">{interactive&&<><MoveHorizontal size={18}/> Drag to rotate</>}</span>
        </div>
      </div>
    </div>
  );
}
