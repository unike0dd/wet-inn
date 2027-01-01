'use strict';

// Only public business destinations belong in this static site.
const studio = {email:'', whatsapp:'', facebook:'', x:'', instagram:''};
const $ = selector => document.querySelector(selector);
const gallery = $('#gallery');
const track = $('.track');
const slides = [...track.children];
const previews = $('.previews');
const buttons = [...previews.children];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;
let target = null;
let settle;
let drag;

document.fonts?.load('1em bootstrap-icons').then(fonts => {
  if (fonts.length) document.body.classList.add('icons');
}).catch(() => { /* Keep the text controls. */ });

function reveal(index) {
  const img = slides[index].querySelector('img');
  if (!img.dataset.src) return;
  const source = img.dataset.src;
  delete img.dataset.src;
  const small = buttons[index].querySelector('img').src;
  img.style.background = 'url("' + small + '") var(--focus) center / cover';
  img.onerror = () => {
    img.onerror = null;
    img.src = small;
    img.dataset.src = source;
  };
  img.loading = 'eager';
  img.src = source;
}
function display(index) {
  reveal(index);
  active = index;
  buttons.forEach((button, i) => {
    button.setAttribute('aria-pressed', i === index);
    slides[i].setAttribute('aria-hidden', i !== index);
  });
  // Only move the thumbnail strip, so the form and page keep their scroll position.
  const selected = buttons[index];
  const left = selected.offsetLeft;
  const right = left + selected.offsetWidth;
  if (left < previews.scrollLeft || right > previews.scrollLeft + previews.clientWidth) {
    previews.scrollTo({
      left: left + (selected.offsetWidth - previews.clientWidth) / 2,
      behavior: motion.matches ? 'instant' : 'smooth'
    });
  }
  $('#counter').textContent = String(index + 1).padStart(2,'0') + ' / ' + String(slides.length).padStart(2,'0');
  $('#moment').textContent = buttons[index].getAttribute('aria-label');
}
function go(index, instant = false) {
  const i = (index + slides.length) % slides.length;
  reveal(i);
  const jump = instant || motion.matches || Math.abs(active - i) > 1;
  target = i;
  track.scrollTo({left: i * track.clientWidth, behavior:jump ? 'instant' : 'smooth'});
  if (jump || active === i) {
    display(i);
    target = null;
  }
}
function step(n) { go((target ?? active) + n); }
track.addEventListener('scroll', () => {
  const relative = track.scrollLeft / track.clientWidth;
  const i = Math.min(slides.length-1, Math.max(0, Math.round(relative)));
  if (relative > i && i < slides.length-1) reveal(i+1);
  if (relative < i && i > 0) reveal(i-1);
  if (i !== active) display(i);
  clearTimeout(settle);
  settle = setTimeout(() => { target = null; }, 160);
}, {passive:true});
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
buttons.forEach((btn, i) => btn.onclick = () => go(i));
gallery.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'Home') go(0);
  else if (event.key === 'End') go(slides.length - 1);
  else step(event.key === 'ArrowLeft' ? -1 : 1);
});
$('#explore').onclick = event => {
  event.preventDefault();
  buttons[active].focus({preventScroll:true});
  gallery.scrollIntoView();
};
track.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  drag = {x:e.clientX, left:track.scrollLeft, index:active};
  track.classList.add('dragging');
  track.setPointerCapture(e.pointerId);
});
track.addEventListener('pointermove', e => {
  if (drag) track.scrollLeft = drag.left + drag.x - e.clientX;
});
track.addEventListener('lostpointercapture', e => {
  if (!drag) return;
  const distance = drag.x - e.clientX;
  const i = drag.index + (Math.abs(distance) > 45 ? Math.sign(distance) : 0);
  drag = null;
  track.classList.remove('dragging');
  go(i);
});
function route() {
  const aliases = { dinner: 'toast', ceremony: 'vows', veil: 'sampaguita', dance: 'lanterns' };
  const name = location.hash.slice(1);
  const i = buttons.findIndex(btn => btn.dataset.name === (aliases[name] || name));
  if (i >= 0) {
    go(i, true);
    gallery.scrollIntoView({behavior:'instant'});
  }
}
window.addEventListener('hashchange', route);
window.addEventListener('resize', () => go(active, true));
route();

const base = location.origin + location.pathname;
const encoded = encodeURIComponent(base);
function link(id, href, label) {
  const a = $('#'+id);
  a.href = href;
  a.title = label;
  a.setAttribute('aria-label',label);
}
link('whatsapp',studio.whatsapp ? 'https://wa.me/'+studio.whatsapp : 'https://wa.me/?text='+encoded,
  studio.whatsapp ? 'Message us on WhatsApp' : 'Share on WhatsApp');
link('facebook',studio.facebook || 'https://www.facebook.com/sharer/sharer.php?u='+encoded,
  studio.facebook ? 'Visit Facebook' : 'Share on Facebook');
link('x',studio.x || 'https://twitter.com/intent/tweet?url='+encoded,studio.x ? 'Visit X' : 'Share on X');
link('instagram',studio.instagram || 'https://www.instagram.com/',studio.instagram ? 'Visit Instagram' : 'Copy link and open Instagram');
if (!studio.instagram) $('#instagram').onclick = () => {
  const status = $('#social-status');
  status.textContent = 'Share this link on Instagram — ' + base;
  navigator.clipboard?.writeText(base).then(() => {
    status.textContent = 'Link copied for Instagram. Paste it into a message or story.';
  }).catch(() => {});
};

const form = $('#inquiry');
const fields = form.elements;
const dialog = $('dialog');
const request = $('dialog textarea');
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time';
$('#zone').textContent = 'Your time zone · ' + zone.replaceAll('_',' ');
function setDates() {
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  fields.date.min = fields.wedding.min = today;
  fields.date.max = fields.wedding.value || '';
  fields.time.setCustomValidity('');
  if (fields.date.value && fields.time.value && new Date(fields.date.value+'T'+fields.time.value) <= now) {
    fields.time.setCustomValidity('Choose a future time for your call.');
  }
}
setDates();
form.addEventListener('input',setDates);
const send = $('form button');
send.disabled = false;
if (studio.email || studio.whatsapp) {
  $('#note').textContent = 'Review your request, then send it by ' + (studio.email ? 'email.' : 'WhatsApp.') + ' We’ll confirm a time with you.';
} else {
  send.textContent = 'Prepare call request';
}
form.onsubmit = event => {
  event.preventDefault();
  setDates();
  if (!form.reportValidity()) return;
  const info = Object.fromEntries(new FormData(form));
  request.value = [
    'Hello, I’d like to plan a wedding discovery call.',
    'Name: '+info.name.trim(), 'Email: '+info.email.trim(),
    'Wedding date: '+(info.wedding || 'Undecided'),
    'Preferred call: '+info.date+' at '+info.time+' ('+zone+')',
    info.message.trim()
  ].join('\n');
  $('#feedback').textContent = '';
  if (studio.email || studio.whatsapp) {
    $('#instructions').textContent = 'Review these details and send them in your app. Your appointment is pending until the studio confirms.';
    $('#share').textContent = studio.email ? 'Open email' : 'Open WhatsApp';
  } else if (!navigator.share) {
    $('#share').hidden = true;
    $('#instructions').textContent = 'Copy this request into a message to your planner. Nothing has been sent yet.';
  }
  dialog.showModal();
};
$('#close').onclick = () => dialog.close();
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(request.value);
    $('#feedback').textContent = 'Copied. Paste your request into a message to your planner.';
  } catch {
    request.select();
    $('#feedback').textContent = 'Select Copy on your device to copy the highlighted text.';
  }
};
$('#share').onclick = async () => {
  const body = encodeURIComponent(request.value);
  if (studio.email) location.href = 'mailto:'+studio.email+'?subject=Wedding%20discovery%20call&body='+body;
  else if (studio.whatsapp) window.open('https://wa.me/'+studio.whatsapp+'?text='+body,'_blank','noopener,noreferrer');
  else {
    try { await navigator.share({title:'Wedding discovery call',text:request.value}); }
    catch (error) {
      if (error.name !== 'AbortError') $('#feedback').textContent = 'Sharing is unavailable. Please copy your request instead.';
    }
  }
};
