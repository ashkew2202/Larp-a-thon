// One activity at a time, shown in #overlay. Each runner is
// (root: HTMLElement, ctx) => Promise<{gain:number}>.
export function createOverlay(root, runners) {
  let current = null; // { resolve }

  function finish(result) {
    if (!current) return;
    const c = current;
    current = null;
    root.hidden = true;
    root.innerHTML = '';
    c.resolve(result);
  }

  return {
    isOpen: () => !!current,
    open(name, ctx) {
      if (current) return null;
      const runner = runners[name];
      return new Promise((resolve) => {
        current = { resolve };
        root.hidden = false;
        root.innerHTML = '';
        let run;
        try { run = Promise.resolve(runner(root, ctx)); } catch (e) { run = Promise.reject(e); }
        run.then((r) => finish({ gain: Math.max(0, Math.round(r?.gain ?? 0)) }), () => finish({ gain: 0 }));
      });
    },
    close() { finish({ gain: 0 }); },
  };
}

// Small DOM helpers shared by activities.
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

// A countdown bar; resolves after ms unless cancelled. Returns { done, cancel, el }.
export function timerBar(ms) {
  const bar = h('div'); const el = h('div', { class: 'timer' }, bar);
  const t0 = performance.now(); let raf; let cancelled = false;
  const done = new Promise((res) => {
    const step = () => {
      if (cancelled) return;
      const f = Math.max(0, 1 - (performance.now() - t0) / ms);
      bar.style.width = `${f * 100}%`;
      if (f <= 0) res(); else raf = requestAnimationFrame(step);
    };
    step();
  });
  return { el, done, cancel: () => { cancelled = true; cancelAnimationFrame(raf); } };
}
