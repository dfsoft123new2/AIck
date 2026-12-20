function startSimulationPulse() {
  let worker = null;
  function stop() { worker?.terminate(); worker = null; }
  function sync() {
    if (!document.hidden) return stop();
    if (worker || typeof Worker === 'undefined') return;
    let url;
    try {
      // One outstanding pulse at most, even if the renderer is suspended.
      url = URL.createObjectURL(new Blob([`let pending=false;
        self.onmessage=()=>{pending=false};
        setInterval(()=>{if(!pending){pending=true;self.postMessage(1)}},100);`],{type:'text/javascript'}));
      const w = worker = new Worker(url);
      w.onerror = () => { if(worker===w) stop(); };
      w.onmessage = () => {
        if(worker!==w) return;
        try { if(document.hidden && simulationClock()-lastSimulationTime>=50) tick(); }
        finally { w.postMessage(0); }
      };
    } catch { stop(); }
    finally { if(url) URL.revokeObjectURL(url); }
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',sync);
  sync();
  setInterval(()=>{if(!document.hidden || !worker || simulationClock()-lastSimulationTime>=250) tick();},100);
}
