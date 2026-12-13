const picker = document.querySelector('#teas fieldset');
const cups = picker.querySelector('.cups');
const teas = [...cups.querySelectorAll('input')];
const count = teas.length;
const [previous, next] = picker.querySelectorAll('button');

function centerTea() {
  const selected = teas.findIndex(tea => tea.checked);
  const half = Math.floor(count / 2);
  teas.forEach((tea, index) => {
    // Use the nearest position on the ring. Recycle distant cups offstage.
    const slot = (index - selected + count + half) % count - half;
    const label = tea.parentElement;
    const oldSlot = Number(label.style.getPropertyValue('--slot'));
    label.classList.toggle('wrap-around', Math.abs(slot - oldSlot) > half);
    label.style.setProperty('--slot', slot);
  });
}

function step(direction) {
  const current = teas.findIndex(tea => tea.checked);
  teas[(current + direction + count) % count].checked = true;
  centerTea();
}

picker.addEventListener('change', centerTea);
previous.onclick = () => step(-1);
next.onclick = () => step(1);

let start;
let swiped = false;
cups.addEventListener("click", event => {
  if (swiped && event.detail) event.preventDefault();
}, true);
cups.addEventListener('pointerdown', event => {
  swiped = false;
  if (event.isPrimary && event.button === 0) start = event.clientX;
});
cups.addEventListener('pointercancel', () => { start = undefined; });
cups.addEventListener('pointerup', event => {
  if (!event.isPrimary || start === undefined) return;
  const distance = event.clientX - start;
  start = undefined;
  if (Math.abs(distance) < 28) return;
  // Ignore the synthetic tap that follows a swipe.
  swiped = true;
  step(distance < 0 ? 1 : -1);
});

centerTea();
picker.classList.add('carousel');
previous.hidden = next.hidden = false;
