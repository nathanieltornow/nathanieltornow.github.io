(() => {
  const purple = '#574cdc',
    teal = '#0a8984',
    ink = '#55596d',
    orange = '#d36a2d';
  function draw(root, width) {
    const name = root.dataset.plot;
    const data = results[name];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const height = name === 'fixed' ? 196 : 224;
    svg.setAttribute('viewBox', [0, 0, width, height].join(' '));
    svg.setAttribute('aria-hidden', 'true');
    const add = (tag, attrs, text = '') => {
      const el = document.createElementNS(svg.namespaceURI, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      el.textContent = text;
      svg.append(el);
      return el;
    };
    const label = (x, y, text, anchor = 'middle', fill = ink, weight = 475) =>
      add('text', { x, y, fill, 'font-weight': weight, 'text-anchor': anchor }, text);
    const line = (x1, y1, x2, y2, stroke = '#e3e5ef', dash = 'none') =>
      add('line', { x1, y1, x2, y2, stroke, 'stroke-dasharray': dash });
    const bar = (x, y, w, h, fill) => add('rect', { x, y, width: w, height: h, fill, rx: 4 });
    const dot = (cx, cy, fill, r = 4.5) =>
      add('circle', { cx, cy, r, fill, stroke: 'white', 'stroke-width': 1.5 });
    const curve = (d, stroke) =>
      add('path', {
        d,
        fill: 'none',
        stroke,
        'stroke-width': 2.8,
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      });
    root.replaceChildren(svg);
    root.setAttribute(
      'aria-description',
      {
        coverage: 'All circuits fit at 1.81 times the minimum with RushHour and 2.07 times with LSQCA.',
        speed: results.speed
          .map(([x, y]) => x + ' times the minimum, ' + y.toFixed(1) + ' times faster')
          .join('. '),
        fixed:
          results.fixed.map((y) => Math.round(y) + '%').join(', ') +
          ' for under 1.5, 1.5 to 3, 3 to 5, and at least 5 tiles per qubit.',
        overhead: 'Schedule length falls from 4.93 to 1.05 times the dependency limit.',
        magic: 'Concurrent preparations increase from 1.5 to 8.4.',
      }[name] || 'Use arrow keys to inspect the schedules.',
    );

    root.setAttribute('role', 'img');
    if (name === 'fixed') {
      const w = width - 126;
      label(1, 16, 'Tiles / qubit', 'start');
      label(width - 1, 16, 'Still compile', 'end');
      const labels = ['< 1.5', '1.5 – 3', '3 – 5', '≥ 5'];
      data.forEach((v, i) => {
        const y = 45 + i * 40;
        label(1, y + 5, labels[i], 'start', ink, 550);
        bar(71, y - 9, w, 18, '#eeeff8');
        bar(71, y - 9, (w * v) / 100, 18, purple);
        label(width - 1, y + 5, Math.round(v) + '%', 'end', purple, 680);
      });
      return;
    }
    const left = 45,
      right = width - 21,
      bottom = 167,
      top = 22;
    const center = (left + right) / 2;
    const axis = (t) => label(center, 218, t, 'middle', ink, 550);
    function vertical(max, ticks, suffix = '', min = 0) {
      const y = (v) => bottom - ((v - min) / (max - min)) * (bottom - top);
      ticks.forEach((v) => {
        line(left, y(v), right, y(v));
        label(left - 9, y(v) + 4, v + suffix, 'end');
      });
      return y;
    }
    if (name === 'coverage') {
      const y = vertical(100, [0, 25, 50, 75, 100], '%');
      const x = (v) => left + ((v - 1) / 1.25) * (right - left);
      for (const value of [1, 1.25, 1.5, 1.75, 2, 2.25]) label(x(value), bottom + 21, value + '×');
      for (const [design, tint] of [
        ['LSQCA', orange],
        ['RushHour', purple],
      ]) {
        const points = data[design];
        const d = 'M' + left + ' ' + bottom + points.map(([v, p]) => 'H' + x(v) + 'V' + y(p)).join('');
        curve(d, tint);
        const limit = points.at(-1)[0];
        dot(x(limit), top, tint, 5);
        label(x(limit), top - 10, limit.toFixed(2) + '×', 'middle', tint, 675);
      }
      axis('Chip size / physical minimum');
    } else if (name === 'speed') {
      const y = vertical(8, [0, 2, 4, 6, 8], '×');
      const step = (right - left) / 4;
      for (const [i, [k, value]] of data.entries()) {
        const x = left + (i + 0.5) * step,
          w = Math.min(46, step * 0.57);
        bar(x - w / 2, y(value), w, bottom - y(value), purple);
        label(x, y(value) - 9, value.toFixed(1) + '×', 'middle', purple, 670);
        label(x, bottom + 21, k + '×');
      }
      axis('Chip size / physical minimum');
    } else if (name === 'overhead' || name === 'magic') {
      const slow = name === 'overhead';
      const tint = slow ? purple : teal;
      const y = slow ? vertical(5, [1, 2, 3, 4, 5], '×', 1) : vertical(10, [0, 2, 4, 6, 8, 10]);
      const x = (v) => left + ((v - 1) / 7.6) * (right - left);
      for (const value of [1, 2, 3, 4, 5, 6, 7, 8]) label(x(value), bottom + 21, value);
      if (slow) line(left, bottom, right, bottom, purple, '4 4');
      const path = data.map(([a, b]) => [x(a), y(b)]);
      const d = 'M' + path.join(' L');
      add('path', { d: d + 'V' + bottom + 'H' + path[0][0] + 'Z', fill: tint, opacity: 0.07 });
      curve(d, tint);
      path.forEach(([a, b], i) => {
        dot(a, b, tint, 5);
        if (i === 0 || i === path.length - 1)
          label(
            a + (i === 0 ? 8 : 0),
            b + (i === 0 && !slow ? 16 : -11),
            data[i][1].toFixed(slow ? 2 : 1) + (slow ? '×' : ''),
            i === 0 ? 'start' : 'end',
            tint,
            675,
          );
      });
      axis('Tiles per logical qubit');
    } else {
      const qft = name === 'qft_n24';
      const y = qft ? vertical(300, [0, 75, 150, 225, 300]) : vertical(2000, [0, 500, 1000, 1500, 2000]);
      const x = (v) => left + (v / (qft ? 50000 : 660000)) * (right - left);
      for (const v of qft ? [0, 10, 20, 30, 40, 50] : [0, 150, 300, 450, 600])
        label(x(v * 1000), bottom + 21, v ? v + 'k' : '0');
      const path = data.map(([p, t]) => [x(p), y(t)]);
      curve('M' + path.join(' L'), purple);
      path.forEach(([a, b]) => dot(a, b, purple, 3.8));
      axis('Physical qubits');
      const guide = line(0, 0, 0, bottom, purple, '3 4');
      const current = dot(0, 0, purple, 6);
      const note = document.createElement('output');
      root.append(note);
      root.setAttribute('role', 'slider');
      root.tabIndex = 0;
      root.setAttribute('aria-valuemin', 0);
      root.setAttribute('aria-valuemax', data.length - 1);
      const select = (i) => {
        const [a, b] = path[i],
          [count, ms] = data[i];
        current.setAttribute('cx', a);
        current.setAttribute('cy', b);
        guide.setAttribute('x1', a);
        guide.setAttribute('x2', a);
        guide.setAttribute('y1', b + 6);
        root.dataset.selected = i;
        note.textContent = count.toLocaleString('en-US') + ' qubits  ·  ' + ms.toFixed(2) + ' ms';
        root.setAttribute('aria-valuenow', i);
        root.setAttribute('aria-valuetext', note.textContent);
      };
      select(Number(root.dataset.selected ?? data.findIndex(([p]) => p === (qft ? 19249 : 164737))));
      root.onkeydown = (e) => {
        const i = Number(root.dataset.selected);
        const index = {
          ArrowLeft: i - 1,
          ArrowRight: i + 1,
          ArrowDown: i - 1,
          ArrowUp: i + 1,
          Home: 0,
          End: path.length - 1,
        }[e.key];
        if (index === undefined) return;
        e.preventDefault();
        select(Math.max(0, Math.min(index, path.length - 1)));
      };
      const inspect = (e) => {
        const { left, top } = svg.getBoundingClientRect();
        const dist = ([a, b]) => Math.hypot(e.clientX - left - a, e.clientY - top - b);
        select(path.reduce((i, pt, j) => (dist(pt) < dist(path[i]) ? j : i), 0));
      };
      svg.onpointermove = inspect;
      svg.onpointerdown = inspect;
    }
  }
  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const width = Math.floor(entry.contentRect.width);
      if (width > 0 && width !== Number(entry.target.dataset.width)) {
        entry.target.dataset.width = width;
        draw(entry.target, width);
      }
    }
  });
  document.querySelectorAll('[data-plot]').forEach((el) => observer.observe(el));
})();
