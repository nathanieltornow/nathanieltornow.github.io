(() => {
  // The slot offsets follow positions() in src/compile/geometry.rs.
  const layouts = [
    { a: [1, 1, 1, 3, 3, 3], b: [0, 0, 2, 2, 5, 5] },
    { a: [1, 1, 1, 1, 3, 3], b: [2, 2, 3, 3, 4, 4] },
  ];
  const project = ([r, c]) => [190 + 26 * (c - r), 22 + 15 * (r + c)];
  const slot = (i, j, { a, b }) => [i + Number(i > b[j]), j + Number(j > a[i])];
  const patches = Array.from({ length: 36 }, (_, n) => {
    const i = Math.floor(n / 6), j = n % 6;
    const [from, to] = layouts.map(layout => slot(i, j, layout));
    return { from, to, operand: n === 12 || n === 29 };
  });
  const cells = Array.from({ length: 49 }, (_, n) => [Math.floor(n / 7), n % 7]);
  const path = [[2,0],[3,0],[3,1],[3,2],[4,2],[4,3],[4,4],[5,4],[5,5],[5,6],[4,6]];
  const palette = {
    data: ['#fcfcff','#e1e3f6','#b7bde4','#929bcd','#d5d9ef'],
    free: ['#8680ff','#5752e6','#4a40cf','#3229a6','#5850de'],
    gate: ['#ffb45c','#ff793f','#f66727','#c6451b','#ef642d'],
  };

  function tile(id, [light, dark, left, right, edge]) {
    return `<linearGradient id="${id}-top" x2=".8" y2="1">
        <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      <g id="${id}">
        <path fill="${left}" d="M-24 0v9q0 1.5 2 2.7l19 11q3 1.7 6 0l19-11q2-1.2 2-2.7V0Z"/>
        <path fill="${right}" d="M0 10v13.55q1.5 0 3-.85l19-11q2-1.2 2-2.7V0Z"/>
        <path fill="url(#${id}-top)" stroke="${edge}" stroke-width=".85"
          d="M-22-2q-4 2 0 4l19 11q3 1.7 6 0L22 2q4-2 0-4L3-13q-3-1.7-6 0Z"/>
        <path fill="none" stroke="#fff" stroke-opacity=".68" stroke-width="1.25" d="M-22.5 1  -3 12.2q3 1.6 6 0L22.5 1"/>
      </g>`;
  }

  function draw(stage) {
    const prefix = 'stage-' + stage + '-';
    const defs = Object.entries(palette).map(([key, colors]) => tile(prefix + key, colors)).join('');
    const positions = new Map(patches.map(p => [String(stage ? p.to : p.from), p]));
    const before = new Set(patches.map(p => String(p.from)));
    const pieces = cells.map(cell => {
      const [x, y] = project(cell);
      const patch = positions.get(String(cell));
      const kind = !patch ? 'free' : patch.operand ? 'gate' : 'data';
      const [ox, oy] = patch ? project(patch.from) : [x, y];
      const moving = stage === 1 && (ox !== x || oy !== y);
      const changed = stage === 1 && !patch && before.has(String(cell));
      const closing = stage === 1 && moving && !before.has(String(cell));
      const shift = moving ? `class="mover" data-x="${ox-x}" data-y="${oy-y}"` : '';
      return `<g transform="translate(${x} ${y})">
        ${closing ? `<use href="#${prefix}free" class="closing" opacity="0"/>` : ''}
        <g ${shift}><use href="#${prefix + kind}" class="${kind}${changed ? ' opening' : ''}"/>
        ${moving ? `<path class="slide" transform="rotate(${Math.atan2(y-oy,x-ox)*180/Math.PI})" d="M-8 0H8M2-5 8 0 2 5"/>` : ''}
        </g></g>`;
    }).join('');
    const route = path.map(project);
    const [cx, cy] = route[0], [tx, ty] = route.at(-1);
    return `
      <defs>${defs}
        <filter id="${prefix}blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7"/>
        </filter>
      </defs>
      <path filter="url(#${prefix}blur)" fill="#363286" opacity=".22" d="M190 27 370 132 190 237 10 132Z"/>
      <path fill="#bec3e4" d="M190 18 370 122 190 226 10 122Z"/>
      ${pieces}
      ${stage === 2 ? `<g class="route">
        <polyline points="${route.join(' ')}" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round" pathLength="1"/>
        <circle cx="${cx}" cy="${cy}" r="6" fill="white"/>
        <g transform="translate(${tx} ${ty})" stroke="white" stroke-width="3">
          <circle r="9" fill="#ff893f"/><path d="M-9 0H9M0-9V9"/>
        </g>
      </g>` : ''}
    `;
  }

  // Regenerate the print and no-script figure with node website/lattice.js > website/corridor.svg.
  if (typeof document === 'undefined') {
    const diagrams = [0, 1, 2].map(n => `<g transform="translate(${490 * n} 3)">${draw(n)}</g>`);
    console.log(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="180mm" height="33mm" viewBox="0 0 1360 250">
      <style>.slide{stroke:#2e306c;fill:none;stroke-width:2.75;stroke-linecap:round;stroke-linejoin:round}</style>
      ${diagrams.join('').replaceAll('use href=', 'use xlink:href=')}
      <path d="M408 122h54m-10-9 10 9-10 9 M898 122h54m-10-9 10 9-10 9" stroke="#878b9f" stroke-width="2.5" fill="none"/>
    </svg>`.replaceAll(/ +\n/g, '\n'));
    return;
  }

  const boards = [...document.querySelectorAll('.board')];
  boards.forEach((board, index) => {
    board.innerHTML = `<svg viewBox="0 0 380 244" aria-hidden="true">${draw(index)}</svg>`;
  });
  const figure = document.querySelector('.walkthrough');
  const replay = document.querySelector('#replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 680px)');
  const stages = [...figure.querySelectorAll('.stage')];
  const steps = [...figure.querySelectorAll('.step')];
  steps.forEach((step, index) => {
    step.addEventListener('click', () => { stop(); select(index); });
  });

  function select(index) {
    stages.forEach((stage, n) => {
      stage.classList.toggle('selected', n === index);
      steps[n].disabled = !narrow.matches;
      if (narrow.matches) steps[n].setAttribute('aria-pressed', n === index);
      else steps[n].removeAttribute('aria-pressed');
    });
  }

  let timers = [];
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    figure.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  }

  function play() {
    stop();
    select(0);
    const mobile = narrow.matches;
    const start = mobile ? 950 : 280;
    if (mobile) timers.push(setTimeout(() => select(1), start));
    const duration = 1350;
    for (const patch of boards[1].querySelectorAll('.mover')) {
      const { x, y } = patch.dataset;
      patch.animate([
        { transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0,0)' }
      ], { duration, delay: start, fill: 'backwards', easing: 'cubic-bezier(.58,0,.24,1)' });
    }
    const slideTiming = { duration, delay: start, fill: 'backwards' };
    for (const tile of boards[1].querySelectorAll('.closing')) {
      tile.animate([{ opacity: 1 }, { opacity: 0, offset: .63 }, { opacity: 0 }], slideTiming);
    }
    for (const tile of boards[1].querySelectorAll('.opening')) {
      tile.animate([{ opacity: 0 }, { opacity: 0, offset: .36 }, { opacity: 1 }], slideTiming);
    }
    if (mobile) timers.push(setTimeout(() => select(2), start + duration + 550));
    boards[2].querySelector('polyline').animate([
      { strokeDasharray: '0 1' }, { strokeDasharray: '1 1' }
    ], { duration: 1250, delay: start + duration + (mobile ? 650 : 0), fill: 'backwards' });
  }

  function reset() {
    stop();
    select(0);
    replay.hidden = reduced.matches;
  }
  narrow.addEventListener('change', reset);
  reduced.addEventListener('change', reset);
  replay.addEventListener('click', play);
  reset();
  figure.querySelector('.stages').hidden = false;
})();
