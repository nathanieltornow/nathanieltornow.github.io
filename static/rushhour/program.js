(() => {
  const player = document.querySelector('#program');
  const get = (selector) => player.querySelector(selector);
  const board = get('.model svg');

  // Logical rounds follow arxiv/figures/isa-example.pdf. A cell number encodes
  // 10 × row + column. Each array keeps the same 20 data patches in slot order.
  // The top row starts in slot order so d and e slide with their neighbours.
  const layouts = [
    [0, 1, 2, 3, 4, 10, 11, 12, 13, 14, 20, 21, 22, 23, 24, 30, 31, 32, 33, 34],
    [0, 2, 3, 4, 5, 20, 21, 22, 14, 15, 30, 31, 32, 24, 25, 40, 41, 42, 43, 45],
    [0, 2, 3, 4, 5, 20, 21, 23, 24, 25, 30, 31, 33, 34, 35, 40, 41, 43, 44, 45],
  ];
  const labels = { 0: 'b', 1: 'd', 3: 'e', 7: 'a', 16: 'f', 19: 'c' };
  const phases = [
    [
      0,
      'H(a) · Move patches',
      'The Hadamard rotates the boundaries of a at no time cost. The patches slide together to open a corridor.',
    ],
    [
      1,
      'CX(b, c)',
      'The first CNOT joins b to c along the highlighted path. Two successive parity measurements take one round each.',
    ],
    [
      3,
      'CX(d, c) + magic',
      'While d and c use the corridor, a free tile cultivates the magic state M for the next gate. Both operations take two rounds.',
    ],
    [5, 'T(a)', 'A joint ZZ measurement connects a to M through the corridor and consumes the magic state.'],
    [
      6,
      'Y readout + Bell + move',
      'Measuring the spent magic patch in the Y basis takes half a round. After one round the new corridor and Bell pair are ready.',
    ],
    [
      7,
      'CX(e, f)',
      'The two halves of the Bell pair B connect to e and f at once. This CNOT takes one round and ends the original program.',
    ],
    [
      8,
      'Prepare |Y⟩',
      'For the extra S gate, a tile freed by the last CNOT prepares a fresh |Y⟩ state. Preparation takes half a logical round.',
    ],
    [
      8.5,
      'S(a)',
      'A joint ZZ measurement consumes |Y⟩ on the tile beside a. The S gate takes one round after preparation.',
    ],
  ];
  const end = 9.5;
  const paths = [
    [],
    [[0, 10, 11, 12, 13, 23, 33, 34, 44, 45]],
    [[2, 12, 13, 23, 33, 34, 44, 45]],
    [[22, 23, 13, 12, 11]],
    [],
    [
      [4, 14, 13],
      [41, 42, 32, 22, 12],
    ],
    [],
    [[23, 22]],
  ];
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
  const mix = (a, b, t) => a + (b - a) * t;
  const coord = (id) => [(id % 10) * 60 + 30, Math.floor(id / 10) * 60 + 30];
  const phaseAt = (t) => phases.findLastIndex(([start]) => t >= start);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const slider = get('input');
  const play = get('.toggle');
  const jumpList = get('.jump');
  let time = 0,
    playing = false,
    started = false,
    frame,
    last,
    active = -1;

  function add(tag, attrs = {}, parent = board, text = '') {
    const node = document.createElementNS(board.namespaceURI, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function place(node, x, y) {
    node.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  }
  const rect = { x: -28, y: -28, width: 56, height: 56, rx: 3 };
  const cells = new Map();
  const base = add('g', { id: 'corridor' });
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 6; x++) {
      const id = y * 10 + x;
      const tile = add('rect', { ...rect, fill: '#416f97' }, base);
      place(tile, ...coord(id));
      cells.set(id, tile);
    }
  const layer = add('g', { id: 'patches' });
  const patches = layouts[0].map((id, i) => {
    const g = add('g', {}, layer);
    const face = add('rect', rect, g);
    if (labels[i]) add('text', { y: 7, 'font-size': 21 }, g, labels[i]);
    const arrow = add(
      'path',
      { d: 'M-8 0H8M2-6 8 0 2 6', fill: 'none', stroke: '#4a6074', 'stroke-width': 2.4 },
      g,
    );
    return { g, face, arrow };
  });
  const orientation = add(
    'path',
    { d: 'M-13-20H13M-13 20H13', stroke: '#964017', 'stroke-width': 3 },
    patches[7].g,
  );
  const lanes = add('g', { id: 'measurements', fill: 'none' });
  const overlay = add('g', { id: 'resources' });
  const link = add('path', { d: 'M150 90H210', stroke: '#ffc146', 'stroke-width': 5 }, overlay);
  const tokens = [
    [11, 'M', '#9736ce', 'white'],
    [11, 'MY', '#137f79', 'white'],
    [12, 'B', '#ffcb56', '#5e3100'],
    [13, 'B', '#ffcb56', '#5e3100'],
    [22, 'Y', '#008b81', 'white'],
  ].map(([cell, label, color, ink]) => {
    const g = add('g', {}, overlay);
    place(g, ...coord(cell));
    add('circle', { r: 17, fill: color, stroke: 'white', 'stroke-width': 1.5 }, g);
    const symbol = add('text', { y: 6, fill: ink, 'font-size': 17 }, g, label[0]);
    if (label === 'MY') add('tspan', { dy: 3, 'font-size': 11 }, symbol, 'Y');
    const ring = add(
      'circle',
      { r: 22, fill: 'none', stroke: 'white', 'stroke-width': 3, transform: 'rotate(-90)', pathLength: 1 },
      g,
    );
    return (progress, opacity = 1) => {
      g.setAttribute('opacity', opacity);
      ring.setAttribute('stroke-dasharray', clamp(progress) + ' 1');
    };
  });

  function drawRoutes(s, second) {
    lanes.replaceChildren();
    for (const route of paths[s] || []) {
      const points = route.map(coord);
      const line = (pts, stroke, width, attrs = {}) =>
        add('polyline', { points: pts.join(' '), stroke, 'stroke-width': width, ...attrs }, lanes);
      const direct = s === 1 || s === 2;
      const split = route.indexOf(13);
      for (const i of direct ? [0, points.length - 1] : [0]) {
        const neighbor = points[i ? i - 1 : 1];
        points[i] = points[i].map((v, axis) => mix(v, neighbor[axis], 0.4));
      }
      if (direct) line(points, '#9794fb', 4);
      const part = direct ? (second ? points.slice(split) : points.slice(0, split + 1)) : points;
      line(part, s === 5 ? '#ffcd58' : s === 3 ? '#ebaaff' : '#72f6e1', 6);
      line(part, 'white', 2.8, { 'stroke-dasharray': '7 18', class: 'flow' });
      if (direct) {
        const badge = add('g', {}, lanes);
        place(badge, ...points[split]);
        add('circle', { r: 18, fill: '#143a58', stroke: '#99f9f1', 'stroke-width': 2 }, badge);
        add('text', { fill: 'white', y: 5, 'font-size': 15 }, badge, second ? 'XX' : 'ZZ');
      }
    }
  }
  let previousRoute;
  function render() {
    const s = phaseAt(time);
    const elapsed = time - phases[s][0];
    const p = elapsed / ((phases[s + 1]?.[0] ?? end) - phases[s][0]);
    const sliding = s === 0 || s === 4;
    const layout = s === 0 ? 0 : s <= 4 ? 1 : 2;
    const shift = sliding ? ease((p - (s === 0 ? 0.19 : 0.06)) / 0.78) : 0;
    const next = layouts[layout + Number(sliding)];
    const phase = time === end ? -1 : s;
    const used = new Set(paths[phase]?.flat());
    const second = (s === 1 || s === 2) && elapsed >= 1;
    const key = phase + ':' + second;
    if (previousRoute !== key) {
      drawRoutes(phase, second);
      board.setAttribute(
        'aria-label',
        time === end ? 'Program complete' : 'Top-down lattice. ' + phases[s][2],
      );
      for (const [id, tile] of cells) {
        const stationary = layouts[layout].includes(id) && next.includes(id);
        tile.setAttribute('fill', stationary ? 'transparent' : used.has(id) ? '#244e71' : '#426e94');
      }
      previousRoute = key;
    }
    for (const line of lanes.querySelectorAll('.flow')) line.setAttribute('stroke-dashoffset', -time * 85);
    layouts[layout].forEach((id, i) => {
      const [x0, y0] = coord(id),
        [x1, y1] = coord(next[i]);
      const { g, face, arrow } = patches[i];
      place(g, mix(x0, x1, shift), mix(y0, y1, shift));
      const hot = used.has(id) || ((s === 0 || s === 6) && labels[i] === 'a');
      g.setAttribute('fill', hot ? '#5c2405' : '#182430');
      face.setAttribute('fill', hot ? '#f1a75e' : '#eef1f3');
      face.setAttribute('stroke', hot ? '#bf6829' : '#a2afb9');
      const moving = id !== next[i] && !labels[i];
      arrow.setAttribute('opacity', moving ? 1 - ease((shift - 0.76) * 5) : 0);
      if (moving)
        arrow.setAttribute('transform', 'rotate(' + (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI + ')');
    });
    orientation.setAttribute('transform', 'rotate(' + (s === 0 ? 90 * ease(p / 0.18) : 90) + ')');
    const fade = 1 - ease((p - 0.83) * 6);
    tokens[0](s === 2 ? p : 1, s === 2 ? 1 : s === 3 ? fade : 0);
    tokens[1](p * 2, s === 4 ? 1 - ease((p - 0.41) * 12) : 0);
    const bell = s === 4 ? 1 : s === 5 ? fade : 0;
    link.setAttribute('opacity', bell);
    for (const i of [2, 3]) tokens[i](s === 4 ? p : 1, bell);
    tokens[4](s === 6 ? p : 1, s === 6 ? 1 : s === 7 ? fade : 0);
  }

  const buttons = phases.map(([start, title], i) => {
    const button = document.createElement('button');
    const label = document.createElement('span');
    const range = document.createElement('small');
    label.textContent = title;
    range.textContent = start + '–' + (phases[i + 1]?.[0] ?? end);
    button.append(label, range);
    jumpList.add(new Option(range.textContent + '   ·   ' + title, i));
    button.addEventListener('click', () => jump(i));
    get(i < 6 ? '.original' : '.extension').append(button);
    return button;
  });

  jumpList.add(new Option('9.5   ·   Complete', phases.length));
  function update(t) {
    time = Math.max(0, Math.min(end, t));
    const i = phaseAt(time);
    const round = (Math.floor(time * 100) / 100).toFixed(2);
    slider.value = time;

    slider.setAttribute('aria-valuetext', 'Round ' + round + ' · ' + phases[i][1]);
    get('.round').textContent = 'Round ' + round;
    const id = time === end ? phases.length : i;
    if (active !== id) {
      buttons.forEach((b, j) => {
        if (j === id) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
      const caption = get('figcaption');
      const heading = document.createElement('strong');
      heading.textContent = (time === end ? 'Complete' : phases[i][1]) + '. ';
      caption.replaceChildren(
        heading,
        time === end
          ? 'The paper’s program ran for eight logical rounds. Preparing |Y⟩ and applying the extra S gate took another 1½ rounds.'
          : phases[i][2],
      );
      get('.prev').disabled = id === 0;
      get('.next').disabled = time === end;
      jumpList.selectedIndex = id;
      active = id;
    }
    render();
  }

  function tick(now) {
    const delta = last === undefined ? 0 : Math.min(100, now - last);
    last = now;
    update(time + (delta * Number(get('.controls select').value)) / 2800);
    if (time === end) setPlaying(false);
    else frame = requestAnimationFrame(tick);
  }

  function setPlaying(value) {
    playing = value;
    cancelAnimationFrame(frame);
    last = undefined;
    const action = playing ? 'Pause' : time === end ? 'Replay' : 'Play';
    play.setAttribute('aria-label', action);
    play.title = action;
    play.querySelector('path').setAttribute('d', playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l14 9-14 9Z');
    if (playing) frame = requestAnimationFrame(tick);
  }

  function seek(t) {
    started = true;
    update(t);
    setPlaying(false);
  }

  function jump(i) {
    const phase = phases[i];
    if (!phase) return seek(end);
    // Pause partway through the instruction so a selected resource is visible.
    const duration = (phases[i + 1]?.[0] ?? end) - phase[0];
    seek(phase[0] + duration * (i === 4 ? 0.36 : 0.58));
  }

  get('.prev').addEventListener('click', () => jump(active - 1));
  get('.next').addEventListener('click', () => jump(active + 1));
  play.addEventListener('click', () => {
    if (time === end) update(0);
    started = true;
    setPlaying(!playing);
  });
  slider.addEventListener('input', () => seek(Number(slider.value)));

  jumpList.addEventListener('change', () => jump(jumpList.selectedIndex));
  player.hidden = false;
  update(0);
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!started && entry.intersectionRatio >= 0.55 && !reduced.matches) {
        started = true;
        update(0);
        setPlaying(true);
      } else if (!entry.isIntersecting && playing) setPlaying(false);
    },
    { threshold: [0, 0.55] },
  );
  observer.observe(player);
  reduced.addEventListener('change', () => {
    if (reduced.matches) setPlaying(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) setPlaying(false);
  });
})();
