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

// Menu mobile
const navBar = document.querySelector('.nav');
const burger = document.querySelector('.burger');
const closeMenu = () => { navBar.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Ouvrir le menu'); };
burger.addEventListener('click', () => {
  const open = navBar.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
});
navBar.querySelectorAll('nav a').forEach(a => a.addEventListener('click', closeMenu));

// Statut « ouvert / fermé » calculé à partir des horaires
const HOURS = { 2: [[720, 840], [1170, 1290]], 3: [[720, 840], [1170, 1290]], 4: [[720, 840], [1170, 1290]], 5: [[720, 840], [1170, 1290]], 6: [[1170, 1320]] };
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const fmt = m => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
function updateStatus() {
  const el = document.getElementById('status');
  const text = el.querySelector('span:last-child');
  const now = new Date();
  const day = now.getDay();
  const min = now.getHours() * 60 + now.getMinutes();
  const open = (HOURS[day] || []).find(([a, b]) => min >= a && min < b);
  el.classList.toggle('open', !!open);
  if (open) { text.textContent = `Ouvert maintenant · jusqu’à ${fmt(open[1])}`; return; }
  for (let i = 0; i < 8; i++) {
    const d = (day + i) % 7;
    const next = (HOURS[d] || []).find(([a]) => i > 0 || a > min);
    if (next) {
      const when = i === 0 ? 'aujourd’hui' : i === 1 ? 'demain' : DAYS[d];
      text.textContent = `Fermé · ouvre ${when} à ${fmt(next[0])}`;
      return;
    }
  }
}
updateStatus();
setInterval(updateStatus, 60000);

// Filtre végétarien
document.getElementById('veg').addEventListener('change', e => {
  document.getElementById('carte').classList.toggle('veg-only', e.target.checked);
});

// Réservation : les heures proposées suivent les jours d'ouverture
const SLOTS = {
  2: ['12:00', '12:30', '13:00', '19:30', '20:00', '20:30', '21:00'],
  3: ['12:00', '12:30', '13:00', '19:30', '20:00', '20:30', '21:00'],
  4: ['12:00', '12:30', '13:00', '19:30', '20:00', '20:30', '21:00'],
  5: ['12:00', '12:30', '13:00', '19:30', '20:00', '20:30', '21:00'],
  6: ['19:30', '20:00', '20:30', '21:00']
};
const dateIn = form.elements.date;
const hourSel = form.elements.heure;
const hint = document.getElementById('date-hint');
function updateHours() {
  hourSel.innerHTML = '<option value="">Choisir</option>';
  dateIn.setCustomValidity('');
  if (!dateIn.value) { hint.textContent = 'Choisissez d’abord une date.'; return; }
  const day = new Date(dateIn.value + 'T12:00').getDay();
  const list = SLOTS[day];
  if (!list) {
    dateIn.setCustomValidity('Fermé ce jour-là');
    hint.textContent = 'Fermé ce jour-là : nous sommes fermés le dimanche et le lundi.';
    return;
  }
  hint.textContent = day === 6 ? 'Le samedi, service du soir uniquement.' : '';
  list.forEach(t => hourSel.add(new Option(t, t)));
}
dateIn.addEventListener('change', updateHours);
form.addEventListener('reset', () => setTimeout(updateHours));
updateHours();
