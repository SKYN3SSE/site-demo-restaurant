// Onglets de la carte
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.panel');

function showTab(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', on);
  });
  panels.forEach(p => {
    const on = p.id === tab.getAttribute('aria-controls');
    p.classList.toggle('active', on);
    p.hidden = !on;
  });
}
tabs.forEach(tab => tab.addEventListener('click', () => showTab(tab)));

// Formulaire (démo, envoi par Web3Forms)
const form = document.getElementById('resa');
const msg = document.getElementById('msg');
form.elements.date.min = new Date().toISOString().split('T')[0];
form.addEventListener('submit', async e => {
  e.preventDefault();
  let ok = true;
  [...form.elements].forEach(el => {
    if (el.name && el.type !== 'hidden' && el.type !== 'checkbox') {
      const bad = !el.checkValidity();
      el.classList.toggle('error', bad);
      if (bad) ok = false;
    }
  });
  msg.classList.toggle('error', !ok);
  if (!ok) { msg.textContent = 'Merci de compléter les champs en rouge.'; return; }
  const nom = form.elements.nom.value;
  const done = text => { msg.textContent = text; form.reset(); form.elements.personnes.value = 2; };
  if (form.elements.access_key.value === 'VOTRE_CLE_ICI') {
    done(`Merci ${nom}, votre demande est bien reçue. (Démo : envoi non activé.)`);
    return;
  }
  const btn = form.querySelector('button');
  btn.disabled = true;
  msg.textContent = 'Envoi en cours…';
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await res.json();
    if (!data.success) throw new Error();
    done(`Merci ${nom}, votre demande est bien envoyée. Nous vous répondons par e-mail.`);
  } catch (err) {
    msg.classList.add('error');
    msg.textContent = 'L’envoi a échoué. Réessayez dans quelques instants.';
  }
  btn.disabled = false;
});

// Galerie : les photos apparaissent une à une pendant le défilement
document.documentElement.classList.add('js');
const figures = document.querySelectorAll('.gallery figure');

figures.forEach((fig, i) => {
  fig.style.setProperty('--d', (i % 3) * 0.15 + 's');
  const img = fig.querySelector('img');
  const missing = () => fig.classList.add('no-img');
  img.addEventListener('error', missing);
  if (img.complete && img.naturalWidth === 0 && img.currentSrc) missing();
});

const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });
figures.forEach(fig => io.observe(fig));
