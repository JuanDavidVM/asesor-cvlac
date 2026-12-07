// Minimal local preview shim for .dc.html files (testing only).
class DCLogic { constructor(props){ this.props = props || {}; this.state = {}; } setState(s){ Object.assign(this.state, s); window.__dcRender && window.__dcRender(); } forceUpdate(){ window.__dcRender && window.__dcRender(); } }
window.DCLogic = DCLogic;
document.addEventListener('DOMContentLoaded', () => {
  const x = document.querySelector('x-dc');
  const helmet = x.querySelector('helmet');
  if (helmet) { document.head.insertAdjacentHTML('beforeend', helmet.innerHTML); helmet.remove(); }
  const tpl = x.innerHTML;
  const code = document.querySelector('script[data-dc-script]').textContent;
  const Component = new Function('DCLogic', code + '\nreturn Component;')(DCLogic);
  const inst = new Component({});
  const get = (o, p) => p.trim().split('.').reduce((a, k) => a == null ? a : a[k], o);
  let fns = [];
  const fill = (s, scope) => s.replace(/(\w+)="\{\{\s*([\w.$]+)\s*\}\}"/g, (m, attr, p) => {
      const v = get(scope, p);
      if (typeof v === 'function') { fns.push(v); return 'data-ev-' + attr.toLowerCase() + '="' + (fns.length - 1) + '"'; }
      return attr + '="' + String(v ?? '').replace(/"/g, '&quot;') + '"';
    }).replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (m, p) => { const v = get(scope, p); return v == null ? '' : String(v); });
  const loops = (s, scope) => {
    let out = '', i = 0;
    while (true) {
      const a = s.indexOf('<sc-for', i); if (a < 0) { out += s.slice(i); break; }
      out += s.slice(i, a);
      const headEnd = s.indexOf('>', a); const head = s.slice(a, headEnd + 1);
      let depth = 1, j = headEnd + 1;
      while (depth > 0) { const o = s.indexOf('<sc-for', j), c = s.indexOf('</sc-for>', j); if (o >= 0 && o < c) { depth++; j = o + 7; } else { depth--; j = c + 9; } }
      const inner = s.slice(headEnd + 1, j - 9);
      const m = head.match(/list="\{\{\s*([\w.$]+)\s*\}\}"\s+as="(\w+)"/);
      const list = get(scope, m[1]) || [];
      out += list.map((it, k) => { const sc = Object.assign({}, scope, { [m[2]]: it, $index: k }); return fill(loops(inner, sc), sc); }).join('');
      i = j;
    }
    return out;
  };
  const ifs = (s, scope) => {
    let out = '', i = 0;
    while (true) {
      const a = s.indexOf('<sc-if', i); if (a < 0) { out += s.slice(i); break; }
      out += s.slice(i, a);
      const he = s.indexOf('>', a); const head = s.slice(a, he + 1);
      let depth = 1, j = he + 1;
      while (depth > 0) { const o = s.indexOf('<sc-if', j), c = s.indexOf('</sc-if>', j); if (o >= 0 && o < c) { depth++; j = o + 6; } else { depth--; j = c + 8; } }
      const inner = s.slice(he + 1, j - 8);
      const m = head.match(/value="\{\{\s*([\w.$]+)\s*\}\}"/);
      if (get(scope, m[1])) out += ifs(inner, scope);
      i = j;
    }
    return out;
  };
  const render = () => {
    fns = [];
    const vals = inst.renderVals();
    x.innerHTML = fill(loops(ifs(tpl, vals), vals), vals);
    x.querySelectorAll('*').forEach(el => { for (const a of [...el.attributes]) { if (a.name.startsWith('data-ev-on')) { const ev = a.name.slice(10); const map = { mousemove:'mousemove', click:'click', change:'change' }; el.addEventListener(map[ev] || ev, fns[+a.value]); } } });
  };
  window.__dcRender = render;
  render();
  inst.componentDidMount && inst.componentDidMount();
});
