const copy = document.querySelector('#copy');
const label = copy.querySelector('span');
const citation = document.querySelector('code');
let clearLabel;
copy.hidden = false;
copy.addEventListener('click', async () => {
  clearTimeout(clearLabel);
  try {
    await navigator.clipboard.writeText(citation.textContent);
    label.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(citation);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    label.textContent = 'Selected for copying';
  }
  clearLabel = setTimeout(() => { label.textContent = 'Copy'; }, 2600);
});
