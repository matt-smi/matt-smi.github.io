// Whether the drawings on the home page can be played with. They can until the
// button is used, whatever the system's reduced-motion setting, since they wait
// to be hovered over or pressed. The waveform drifts on its own, so it checks
// that setting itself. This doesn't touch CSS animations.
const KEY = "motion";
const listeners = new Set();

// Runs inline in <head>, before first paint, so the right icon shows at once.
export const motionScript = `try{var m=localStorage.getItem("${KEY}")}catch(e){}if(m==="off")document.documentElement.dataset.motion="off"`;

export const getMotion = () => document.documentElement.dataset.motion ?? "on";

function applyMotion(motion) {
  if (motion === "off") document.documentElement.dataset.motion = "off";
  else delete document.documentElement.dataset.motion;
  listeners.forEach((listener) => listener());
}

export function toggleMotion() {
  const next = getMotion() === "off" ? "on" : "off";
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage is blocked: the choice still applies until reload.
  }
  applyMotion(next);
}

export function subscribeMotion(listener) {
  const onStorage = (event) => {
    if (event.key === KEY || event.key === null) applyMotion(event.newValue);
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
