/** Plays whole runs by clicking the real interface. Needs `npm run dev -- --port 5199` and Playwright: node scripts/playthrough.cjs [runs] [seed] */
const { chromium } = require('playwright');
(async () => {
  const runs = Number(process.argv[2] ?? 3), base = Number(process.argv[3] ?? 1);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await p.goto('http://localhost:5199/');
  for (let i = 0; i < runs; i++) {
    const res = await p.evaluate(async ([seed, tough]) => {
      const ai = await import('/src/engine/ai.ts');
      const sleep = ms => new Promise(r => setTimeout(r, ms)), seen = {}, wide = new Set();
      const a = window.app; a.speed = 0; a.meta.tutorialDone = seed % 2 === 0; a.meta.muted = true;
      a.run = window.R.newRun(seed, a.meta); window.show();
      const click = q => { const e = document.querySelector(q); if (!e || e.disabled) throw new Error('cannot click ' + q + ' on ' + a.run.screen.s); e.click(); };
      for (let n = 0; n < 6000; n++) {
        const s = a.run.screen; seen[s.s] = (seen[s.s] ?? 0) + 1;
        for (const c of document.querySelectorAll('.card.big .body')) if (c.scrollHeight > c.parentElement.clientHeight - c.offsetTop - 14) wide.add(c.parentElement.querySelector('.cname').textContent);
        const sh = document.querySelector('.sheet'); if (sh && sh.scrollWidth > sh.clientWidth + 1) wide.add('wide sheet: ' + s.s);
        if (s.s === 'end') { const out = { won: s.won, seen, wide: [...wide], ending: document.querySelector('h2').textContent }; click('[data-a=finish]'); return out; }
        if (s.s === 'battle') {
          const g = a.run.battle;
          if (g.phase === 'mulligan') { click('[data-a="b.start"]'); }
          else if (g.phase === 'over') { const d = document.querySelector('[data-a="b.done"]'); if (d) d.click(); }
          else if (g.turn === 0 && !document.querySelector('.main').disabled) {
            if (tough) g.players[0].face = Math.max(g.players[0].face, 12); // survive, so late screens get tested
            const m = ai.choose(g, 0), before = JSON.stringify(g);
            if (m.t === 'play') { click(`[data-a="b.hand:${m.uid}"]`); click(m.target === undefined ? '[data-a="b.play"]' : `[data-a="b.unit:${m.target}"]`); }
            else if (m.t === 'attack') { m.units.forEach(u => click(`[data-a="b.unit:${u}"]`)); click('[data-a="b.main"]'); }
            else if (m.t === 'block') { for (const [x, y] of Object.entries(m.pairs)) { click(`[data-a="b.unit:${y}"]`); click(`[data-a="b.unit:${x}"]`); } click('[data-a="b.main"]'); }
            else click('[data-a="b.main"]');
            if (JSON.stringify(g) === before) throw new Error('click did nothing: ' + JSON.stringify(m) + ' in ' + g.phase);
          }
          await sleep(1); continue;
        }
        if (s.s === 'solemn') { for (let k = 0; k < 6; k++) click('[data-a=hush]'); click('[data-a=tomap]'); continue; }
        const all = [...document.querySelectorAll('.node.can,.sheet [data-a]:not(:disabled)')];
        const go = s.s === 'bracket' ? all.filter(e => /^(stop|match)/.test(e.dataset.a)) : all;
        if (!go.length) throw new Error('nothing to click on ' + s.s);
        go[Math.floor(((Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1 * go.length)].click();
        await sleep(0);
      }
      throw new Error('stuck on ' + a.run.screen.s);
    }, [base + i, i % 3 !== 2]).catch(e => ({ error: e.message.split('\n')[0] }));
    console.log(JSON.stringify(res));
  }
  console.log('page errors:', errors);
  await b.close();
  process.exit(errors.length ? 1 : 0);
})();
