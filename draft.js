'use strict';
const origin = 'https://darkpattern.placedelinfo.org';
const state = document.querySelector('#state');
const button = document.querySelector('#open');
const save = document.querySelector('#save');
const image = document.querySelector('#image');
const channel = new BroadcastChannel(location.hash.slice(1));
let draft, target, nonce, timer;
document.querySelector('#cancel').onclick = () => window.close();
const expiry = setTimeout(() => {
  channel.close();
  state.textContent = 'Brouillon expiré. Recommencez depuis l’extension.';
}, 12000);
channel.onmessage = ({ data }) => {
  clearTimeout(expiry);
  const bytes = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0));
  const file = new File([bytes], 'observation.png', { type: 'image/png' });
  draft = { file, label: data.label, observation: data.observation, date: data.date, source: data.source };
  save.href = image.src = URL.createObjectURL(file);
  save.hidden = image.hidden = button.disabled = false;
  state.textContent = 'Brouillon local. Aucun envoi effectué.';
  channel.postMessage('received');
  channel.close();
};
channel.postMessage('ready');
button.onclick = () => {
  nonce = crypto.randomUUID();
  target = window.open(origin + '/contribuer#extension=' + nonce, '_blank');
  button.disabled = true;
  state.textContent = 'Ouverture du formulaire…';
  timer = setTimeout(() => {
    target = null;
    button.disabled = false;
    state.textContent = 'Si le formulaire reste vide, téléchargez le PNG et importez-le manuellement.';
  }, 15000);
};
window.addEventListener('message', event => {
  if (!target || event.source !== target || event.origin !== origin || event.data?.nonce !== nonce) return;
  if (event.data.type === 'odi-ready') {
    target.postMessage({ type: 'odi-draft', nonce, draft }, origin);
  } else if (event.data.type === 'odi-loaded') {
    clearTimeout(timer);
    target = null;
    state.textContent = 'Brouillon copié dans le formulaire. Aucun envoi effectué.';
    button.disabled = false;
  }
});
