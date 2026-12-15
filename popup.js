'use strict';

// MIME : texte UTF-8 et PNG, encodés en base64, lignes de 76 caractères.
function wrapBase64(value) {
  return value.match(/.{1,76}/g)?.join('\r\n') || '';
}
function utf8Base64(value) {
  return btoa(Array.from(new TextEncoder().encode(value), byte => String.fromCharCode(byte)).join(''));
}
function validRecipient(value) {
  return value.length <= 254 && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*$/.test(value);
}
function buildEml({ recipient, pngBase64, label, observation, source, date, boundary }) {
  if (!validRecipient(recipient)) throw new Error('Adresse de destinataire invalide.');
  const subject = '=?UTF-8?B?' + utf8Base64('Observatoire des interfaces') + '?=';
  const body = ['Bonjour,', '', 'Voici une observation documentée.', 'Page : ' + source,
    'Capture : ' + date, 'Étiquette : ' + label, 'Observation : ' + (observation || 'Non renseignée.'), '', 'PNG annoté en pièce jointe.'].join('\r\n');
  return [
    'To: ' + recipient, 'Subject: ' + subject, 'Date: ' + new Date(date).toUTCString().replace('GMT', '+0000'),
    'X-Unsent: 1', 'MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="' + boundary + '"', '',
    '--' + boundary, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    wrapBase64(utf8Base64(body)), '--' + boundary, 'Content-Type: image/png; name="observation.png"',
    'Content-Transfer-Encoding: base64', 'Content-Disposition: attachment; filename="observation.png"', '',
    wrapBase64(pngBase64), '--' + boundary + '--', ''
  ].join('\r\n');
}

if (typeof module !== 'undefined' && module.exports) module.exports = { buildEml, validRecipient, wrapBase64 };

if (typeof document !== 'undefined') init();
function init() {
  const $ = id => document.getElementById(id);
  const api = globalThis.browser || globalThis.chrome;
  const canvas = $('preview');
  const context = canvas.getContext('2d');
  // Pas de storage, de réseau, de script injecté ni de service worker.
  let capture = null, ellipse = null, drag = null, cached = null, busy = false;
  function status(message, error = false) {
    $('status').textContent = message;
    $('status').dataset.error = String(error);
  }
  function invalidate() { cached = null; }
  function drawEllipse(ctx, shape, width) {
    if (!shape) return;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(shape.x, shape.y, shape.rx, shape.ry, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(5, width / 160); ctx.stroke();
    ctx.strokeStyle = '#c51f31'; ctx.lineWidth = Math.max(3, width / 260); ctx.stroke();
    ctx.restore();
  }
  function draw() {
    if (!capture) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(capture.image, 0, 0);
    drawEllipse(context, ellipse, canvas.width);
  }
  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: Math.max(0, Math.min(canvas.width, (event.clientX - rect.left) * canvas.width / rect.width)),
      y: Math.max(0, Math.min(canvas.height, (event.clientY - rect.top) * canvas.height / rect.height)) };
  }
  canvas.addEventListener('pointerdown', event => {
    if (!capture || busy || !event.isPrimary || event.button !== 0 || drag) return;
    drag = { start: point(event), previous: ellipse, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  function trace(event) {
    const end = point(event), start = drag.start;
    ellipse = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2,
      rx: Math.abs(start.x - end.x) / 2, ry: Math.abs(start.y - end.y) / 2 };
    invalidate(); draw();
  }
  canvas.addEventListener('pointermove', event => { if (drag?.id === event.pointerId) trace(event); });
  canvas.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    trace(event);
    if (ellipse.rx < 2 || ellipse.ry < 2) ellipse = drag.previous;
    drag = null; invalidate(); draw();
  });
  function cancelDrag(event) {
    if (drag?.id !== event.pointerId) return;
    ellipse = drag.previous; drag = null; invalidate(); draw();
  }
  canvas.addEventListener('pointercancel', cancelDrag);
  canvas.addEventListener('lostpointercapture', cancelDrag);
  $('clear').addEventListener('click', () => { ellipse = null; drag = null; invalidate(); draw(); });
  $('atlas').addEventListener('change', invalidate);
  $('observation').addEventListener('input', invalidate);
  function setBusy(value) {
    busy = value;
    for (const id of ['capture', 'clear', 'atlas', 'observation', 'png', 'recipient', 'eml', 'contribute']) $(id).disabled = value;
  }
  $('capture').addEventListener('click', async () => {
    if (busy) return;
    setBusy(true); status('Capture en cours…');
    try {
      const [tab] = await api.tabs.query({ active: true, currentWindow: true });
      if (!tab?.url || !/^https?:\/\//i.test(tab.url)) throw new Error('Cette page ne convient pas. Ouvrez un onglet HTTP ou HTTPS accessible.');
      const data = await api.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
      const [after] = await api.tabs.query({ active: true, windowId: tab.windowId });
      if (after?.id !== tab.id || after?.url !== tab.url) throw new Error('L’onglet a changé pendant la capture. Recommencez.');
      const image = new Image(); image.src = data; await image.decode();
      // N'afficher que l'origine et le chemin, sans identifiants, requête ni fragment.
      const url = new URL(tab.url);
      capture = { image, source: url.origin + url.pathname, date: new Date().toISOString() };
      ellipse = null; drag = null; invalidate();
      $('atlas').value = ''; $('observation').value = '';
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      $('source').textContent = capture.source + ' · ' + new Date(capture.date).toLocaleString('fr-FR');
      $('editor').hidden = false; draw(); status('Capture prête. Annotez-la ou choisissez « Aucun piège observé ».');
    } catch (error) {
      status('Capture impossible : ' + (error.message || String(error)) + (capture ? ' La capture précédente est conservée.' : ''), true);
    } finally { setBusy(false); }
  });
  // Découpage par mots, puis par caractères pour les URL ou mots trop longs.
  function linesFor(ctx, text, maxWidth) {
    const result = [];
    for (const paragraph of text.split(/\r?\n/)) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? line + ' ' + word : word;
        if (ctx.measureText(candidate).width <= maxWidth) { line = candidate; continue; }
        if (line) { result.push(line); line = ''; }
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > maxWidth) { result.push(line); line = ''; }
          line += char;
        }
      }
      result.push(line);
    }
    return result;
  }
  function exportPNG() {
    if (!capture) throw new Error('Capturez d’abord une page.');
    if (!$('atlas').value) throw new Error('Choisissez une étiquette de l’Atlas.');
    if (drag) throw new Error('Terminez le tracé avant de télécharger.');
    if (cached) return cached;
    const output = document.createElement('canvas');
    const width = Math.max(480, capture.image.naturalWidth);
    const height = capture.image.naturalHeight;
    const font = Math.max(16, Math.round(width / 65));
    const padding = Math.max(14, Math.round(font * 0.9));
    const leading = Math.ceil(font * 1.4);
    const ctx = output.getContext('2d');
    const setFont = () => { ctx.font = font + 'px sans-serif'; ctx.textBaseline = 'top'; };
    setFont();
    const label = $('atlas').value, observation = $('observation').value.trim();
    const lines = ['Observatoire des interfaces', 'Page : ' + capture.source, 'Capture UTC : ' + capture.date,
      'Étiquette : ' + label, 'Observation : ' + (observation || 'Non renseignée.')]
      .flatMap(text => linesFor(ctx, text, width - 2 * padding));
    output.width = width; output.height = height + 2 * padding + lines.length * leading;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(capture.image, 0, 0); drawEllipse(ctx, ellipse, capture.image.naturalWidth);
    ctx.fillStyle = '#203b30'; ctx.fillRect(0, height, width, 3);
    setFont(); ctx.fillStyle = '#172d23';
    lines.forEach((line, i) => ctx.fillText(line, padding, height + padding + i * leading));
    const data = output.toDataURL('image/png');
    if (!data.startsWith('data:image/png;base64,')) throw new Error('Image trop grande pour être exportée.');
    cached = { base64: data.split(',')[1], label, observation, source: capture.source, date: capture.date };
    return cached;
  }
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = filename;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  $('contribute').addEventListener('click', async () => {
    if (busy) return;
    setBusy(true);
    let channel, timer;
    try {
      const draft = exportPNG();
      if (draft.base64.length > 12000000) throw Error('Capture trop grande (9 Mo maximum).');
      const id = crypto.randomUUID();
      channel = new BroadcastChannel(id);
      // The background tab must acknowledge the copy before the popup loses focus.
      const ready = new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(Error('Délai dépassé. Utilisez l’export PNG.')), 12000);
        channel.onmessage = ({ data }) => {
          if (data === 'ready') channel.postMessage(draft);
          if (data === 'received') resolve();
        };
      });
      const [tab] = await Promise.all([
        api.tabs.create({ active: false, url: api.runtime.getURL('draft.html#' + id) }),
        ready
      ]);
      await api.tabs.update(tab.id, { active: true });
    } catch (error) {
      status(error.message, true);
    } finally {
      clearTimeout(timer);
      channel?.close();
      setBusy(false);
    }
  });
  $('png').addEventListener('click', () => {
    try {
      const { base64 } = exportPNG();
      const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
      download(new Blob([bytes], { type: 'image/png' }), 'observation.png');
      status('Téléchargement du PNG demandé.');
    } catch (error) { status(error.message, true); }
  });
  $('eml').addEventListener('click', () => {
    try {
      const recipient = $('recipient').value.trim();
      if (!$('recipient').validity.valid || !validRecipient(recipient)) throw new Error('Saisissez une adresse électronique unique et valide.');
      const png = exportPNG();
      const eml = buildEml({ ...png, recipient, pngBase64: png.base64, boundary: 'obs_' + crypto.randomUUID() });
      download(new Blob([eml], { type: 'message/rfc822' }), 'observation.eml');
      status('Téléchargement du courriel demandé. Aucun envoi effectué.');
    } catch (error) { status(error.message, true); }
  });
}
