// Measure all answers at this column width without changing the open question.
const faq = document.querySelector('#privacy > div');
function sizeFAQ() {
  const measure = faq.cloneNode(true);
  measure.className = 'faq-measure';
  measure.style.minHeight = '';
  measure.inert = true;
  for (const row of measure.children) {
    row.removeAttribute('name');
    row.open = true;
  }
  faq.append(measure);
  const answers = [...measure.querySelectorAll('p')].map(p => p.getBoundingClientRect().height);
  const questions = measure.getBoundingClientRect().height - answers.reduce((a, b) => a + b, 0);
  measure.remove();
  faq.style.minHeight = Math.ceil(questions + Math.max(...answers)) + 'px';
}

new ResizeObserver(sizeFAQ).observe(faq.querySelector('summary'));
document.fonts.ready.then(sizeFAQ);
