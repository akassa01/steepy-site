(() => {
  const player = document.querySelector('.player');
  const button = player.querySelector('button');
  const slider = player.querySelector('input');
  const counter = player.querySelector('.counter');
  const bars = [...player.querySelectorAll('.wave path')];
  const duration = Number(slider.max);
  const quote = document.querySelector('#note blockquote');

  // Approximate a speaking rhythm, including a breath between sentences.
  let weight = 0;
  const words = quote.textContent.split(' ').map(text => {
    const span = document.createElement('span');
    span.textContent = text;
    weight += 3 + text.length + (text.endsWith('.') ? 6 : 0);
    return { span, end: weight };
  });
  quote.replaceChildren(...words.flatMap(({ span }, i) => i ? [' ', span] : [span]));

  let position = 0;
  let frame = null;
  let start;
  let lastBar = -1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let revealed = 0;
  let manual = false;

  // Keep the line breaks fixed and never take a word away once it appears.
  function reveal(ratio) {
    if (ratio <= 0) return;
    while (revealed < words.length) {
      if (revealed && words[revealed - 1].end > ratio * weight) break;
      words[revealed++].span.classList.remove('unread');
    }
  }
  if (reduced.matches) revealed = words.length;
  else words.forEach(({ span }) => span.classList.add('unread'));

  let currentWord;

  function draw(seconds) {
    position = Math.min(seconds, duration);
    const ratio = position / duration;
    reveal(ratio);
    const index = Math.floor(ratio * bars.length);
    if (index !== lastBar || index === 0) {
      bars.forEach((bar, i) => {
        bar.classList.toggle('played', i < index);
        bar.classList.toggle('head', i === index && position > 0);
      });
      lastBar = index;
    }
    const word = position > 0 && words.find(item => item.end > ratio * weight);
    if (word !== currentWord) {
      if (currentWord) currentWord.span.classList.remove('spoken');
      if (word) word.span.classList.add('spoken');
      currentWord = word;
    }
    slider.value = position;
    const remaining = Math.ceil(duration - position);
    counter.textContent = '0:' + String(remaining).padStart(2, '0');
  }

  function controls() {
    const playing = frame !== null;
    const ended = position === duration;
    player.classList.toggle('playing', playing);
    player.classList.toggle('ended', ended);
    const action = playing ? 'Pause' : ended ? 'Replay' : 'Play';
    button.setAttribute('aria-label', action + ' silent night note');
    button.title = action + ' silent night note';
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    controls();
  }

  function tick(now) {
    draw(Math.max(0, now - start) / 1000);
    if (position === duration) pause();
    else frame = requestAnimationFrame(tick);
  }

  button.addEventListener('click', () => {
    manual = true;
    if (frame !== null) return pause();
    if (position === duration) draw(0);
    start = performance.now() - position * 1000;
    frame = requestAnimationFrame(tick);
    controls();
  });

  slider.addEventListener('input', () => {
    manual = true;
    draw(slider.valueAsNumber);
    start = performance.now() - position * 1000;
    if (position === duration) pause();
    else controls();
  });

  controls();
  player.hidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  const story = document.querySelector('.story');
  const scene = story.querySelector('.scene');
  const lamp = scene.querySelector('.lamplight');
  const dusk = scene.querySelector('.twilight');
  const mist = scene.querySelector('.mist');
  const dawn = scene.querySelector('.daybreak');
  const rays = scene.querySelector('.sunlight');

  function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function paintScene() {
    const rect = story.getBoundingClientRect();
    const height = window.innerHeight;
    // The focal point moves from the lamp to the valley and then the desk.
    const focus = (height * .5 - rect.top) / rect.height;
    const sunrise = ease((focus - .36) / .21);
    const morning = ease((focus - .59) / .28);

    // Let the landscape lag behind the words, then settle by the desk.
    const drift = ease(-rect.top / (rect.height * .44)) * (1 - ease((focus - .60) / .32));
    scene.style.transform = `translateY(${drift * Math.min(height * .065, rect.height * .021)}px)`;
    lamp.style.opacity = 1 - ease((focus - .17) / .14);
    dusk.style.opacity = ease((focus - .17) / .16) * (1 - sunrise);
    mist.style.opacity = Math.sin(Math.PI * sunrise);
    mist.style.transform = `translate3d(${(sunrise - .5) * 22}%, ${-sunrise * 12}%, 0)`;
    dawn.style.opacity = ease((focus - .40) / .12) * (1 - ease((focus - .54) / .13));
    rays.style.opacity = Math.sin(Math.PI * morning);
    rays.style.transform = `translate3d(${(morning - .5) * 16}%, 0, 0)`;
  }

  let pending = false;
  function syncScroll() {
    pending = false;
    if (reduced.matches) return;
    paintScene();
    if (revealed === words.length || frame !== null) return;

    const top = quote.getBoundingClientRect().top;
    const from = Math.min(innerHeight * .82, top + scrollY);
    const travel = Math.max(1, from - innerHeight * .26);
    const progress = Math.min(1, (from - top) / travel);
    if (progress <= 0) return;
    if (manual) {
      reveal(progress);
    } else if (progress * duration > position) {
      draw(progress * duration);
      if (revealed === words.length) draw(0);
    }
  }

  function queueScroll() {
    if (!pending && !reduced.matches) {
      pending = true;
      requestAnimationFrame(syncScroll);
    }
  }

  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      scene.style.removeProperty('transform');
      reveal(1);
      if (!manual) draw(0);
      scene.querySelectorAll('div').forEach(layer => layer.removeAttribute('style'));
    } else queueScroll();
  });
  document.fonts.ready.then(queueScroll);
  const morning = document.querySelector('#morning');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === player && !entry.isIntersecting) pause();
      if (entry.target === morning && entry.intersectionRatio >= 0.5) {
        morning.classList.add('arrived');
        observer.unobserve(morning);
      }
    }
  }, { threshold: [0, 0.5] });
  observer.observe(player);
  observer.observe(morning);
})();
