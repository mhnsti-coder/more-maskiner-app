import React, { useEffect, useState } from 'react';

function readViewport() {
  const visual = window.visualViewport;
  const root = document.documentElement;
  return {
    mode: window.matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'standalone' : 'browser',
    scrollY: Math.round(window.scrollY),
    innerHeight: window.innerHeight,
    clientHeight: root.clientHeight,
    documentHeight: root.scrollHeight,
    visualHeight: visual ? Math.round(visual.height) : 'n/a',
    visualWidth: visual ? Math.round(visual.width) : 'n/a',
    visualScale: visual ? Number(visual.scale.toFixed(3)) : 'n/a',
    visualOffsetTop: visual ? Math.round(visual.offsetTop) : 'n/a',
    visualPageTop: visual ? Math.round(visual.pageTop) : 'n/a'
  };
}

export default function ViewportDiagnostics() {
  const enabled = new URLSearchParams(window.location.search).get('bkdiag') === '1';
  const [values, setValues] = useState(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!enabled || closed) return;
    const update = () => setValues(readViewport());
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('pageshow', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update, { passive: true });
    window.visualViewport?.addEventListener('scroll', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('pageshow', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
      window.visualViewport?.removeEventListener('scroll', update);
    };
  }, [enabled, closed]);

  if (!enabled || closed) return null;
  return <aside style={{position:'fixed',zIndex:9999,left:6,right:6,bottom:6,maxHeight:'42vh',overflow:'auto',padding:10,border:'1px solid #d93434',borderRadius:8,background:'#111f',color:'#fff',font:'11px/1.45 ui-monospace,monospace',whiteSpace:'pre-wrap',pointerEvents:'auto'}}>
    <button onClick={()=>setClosed(true)} style={{float:'right',background:'#333',color:'#fff',border:0,borderRadius:4,padding:'4px 8px'}}>Stäng</button>
    <b>Byggkalk · iOS viewportdiagnostik</b>
    <div>{values ? Object.entries(values).map(([key,value])=><div key={key}>{key}: {value}</div>) : 'Mäter…'}</div>
  </aside>;
}
