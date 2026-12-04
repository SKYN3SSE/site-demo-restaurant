document.documentElement.classList.add('js');
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

// Navigation : menu mobile, fond au défilement, lien actif
const navBar = $('.nav');
const burger = $('.burger');
const closeMenu = () => { navBar.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Ouvrir le menu'); };
burger.addEventListener('click', () => {
  const open = navBar.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
});
$$('nav a', navBar).forEach(a => a.addEventListener('click', closeMenu));
const onScroll = () => navBar.classList.toggle('scrolled', scrollY > 30);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

const links = $$('nav a', navBar);
const spy = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['carte', 'galerie', 'histoire', 'reserver', 'infos'].forEach(id => spy.observe(document.getElementById(id)));

// Carte : onglets avec soulignement glissant
const tabs = $$('.tab');
const panels = $$('.panel');
const ink = $('.ink');
const moveInk = t => { ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft}px)`; };
tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(t => { const on = t === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
  panels.forEach(p => { const on = p.id === tab.getAttribute('aria-controls'); p.classList.toggle('active', on); p.hidden = !on; });
  moveInk(tab);
}));
panels.forEach(p => $$('.item', p).forEach((it, i) => it.style.setProperty('--n', i)));
moveInk($('.tab.active'));
addEventListener('load', () => moveInk($('.tab.active')));
addEventListener('resize', () => moveInk($('.tab.active')));
$('#veg').addEventListener('change', e => $('#carte').classList.toggle('veg-only', e.target.checked));

// Statut « ouvert / fermé » et jour du jour dans les horaires
const HOURS = { 2: [[720, 840], [1170, 1290]], 3: [[720, 840], [1170, 1290]], 4: [[720, 840], [1170, 1290]], 5: [[720, 840], [1170, 1290]], 6: [[1170, 1320]] };
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const fmt = m => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
function updateStatus() {
  const el = $('#status');
  const text = el.querySelector('span:last-child');
  const now = new Date();
  const day = now.getDay();
  const min = now.getHours() * 60 + now.getMinutes();
  const open = (HOURS[day] || []).find(([a, b]) => min >= a && min < b);
  el.classList.toggle('open', !!open);
  $$('.hours li').forEach(li => li.classList.toggle('today', +li.dataset.day === day));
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

// Apparitions au défilement (blocs et galerie)
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.15 });
$$('.reveal').forEach(el => io.observe(el));
$$('.gallery figure').forEach((fig, i) => {
  fig.style.setProperty('--d', (i % 3) * 0.15 + 's');
  const img = $('img', fig);
  const missing = () => fig.classList.add('no-img');
  img.addEventListener('error', missing);
  if (img.complete && img.naturalWidth === 0 && img.currentSrc) missing();
  io.observe(fig);
});

// Chiffres qui défilent
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const countIO = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  countIO.unobserve(e.target);
  const el = e.target, to = +el.dataset.to, t0 = performance.now(), dur = reduce ? 0 : 1400;
  const step = now => {
    const p = dur ? Math.min((now - t0) / dur, 1) : 1;
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}), { threshold: 0.6 });
$$('.count').forEach(c => { c.textContent = '0'; countIO.observe(c); });

// Bouton « Réserver » flottant sur téléphone
const cta = $('.float-cta');
let inHero = true, inRes = false;
const updateCta = () => cta.classList.toggle('show', !inHero && !inRes);
new IntersectionObserver(([e]) => { inHero = e.isIntersecting; updateCta(); }).observe($('#accueil'));
new IntersectionObserver(([e]) => { inRes = e.isIntersecting; updateCta(); }).observe($('#reserver'));

// Réservation : heures selon les jours d'ouverture, envoi facultatif par Web3Forms
const form = $('#resa');
const msg = $('#msg');
const dateIn = form.elements.date;
const hourSel = form.elements.heure;
const hint = $('#date-hint');
const MIDI_SOIR = ['12:00', '12:30', '13:00', '19:30', '20:00', '20:30', '21:00'];
const SLOTS = { 2: MIDI_SOIR, 3: MIDI_SOIR, 4: MIDI_SOIR, 5: MIDI_SOIR, 6: ['19:30', '20:00', '20:30', '21:00'] };
dateIn.min = new Date().toISOString().split('T')[0];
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
  const btn = $('button[type="submit"]', form);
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
