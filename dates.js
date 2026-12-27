// The dates look after themselves. Every event names its last day (data-until); the day after, it leaves the page, and the next one stands in the first section.
const today = new Date().toISOString().slice(0, 10);   // like 2027-02-04
for (const old of document.querySelectorAll('[data-until]')) if (old.dataset.until < today) old.remove();
for (const list of document.querySelectorAll('h3 + .dates')) if (!list.children.length) list.previousElementSibling.textContent = 'New dates come soon';
const next = document.querySelector('#festivals .dates li');
if (next) document.querySelector('#next a').innerHTML = next.innerHTML; else document.querySelector('#next').remove();
