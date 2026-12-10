(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const token = () => localStorage.getItem('bp_token') || '';
  const api = async (path, options = {}) => {
    const response = await fetch(path, { ...options, headers: { 'Content-Type':'application/json', Authorization:'Bearer '+token(), ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { const error = new Error(data.message || 'Erreur serveur'); error.status = response.status; throw error; }
    return data;
  };
  const dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Stockage local indisponible'));
    const request = indexedDB.open('billetpro-offline-scanner', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('manifests')) db.createObjectStore('manifests', { keyPath:'eventId' });
      if (!db.objectStoreNames.contains('scans')) db.createObjectStore('scans', { keyPath:'id', autoIncrement:true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const store = async (name, mode, method, value) => {
    const db = await dbPromise;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(name, mode);
      const request = value === undefined ? tx.objectStore(name)[method]() : tx.objectStore(name)[method](value);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  };
  const allScans = () => store('scans', 'readonly', 'getAll');
  const hashCode = async (code) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  };
  let mode = false;
  let controls;
  const status = (message, error = false) => {
    const node = $('#bpOfflineStatus');
    if (node) { node.textContent = message; node.style.color = error ? '#a04434' : '#526176'; }
  };
  const refreshCount = async () => {
    const scans = await allScans();
    const node = $('#bpOfflineCount');
    if (node) node.textContent = scans.length + ' scan(s) en attente';
  };
  const loadEvents = async () => {
    const select = $('#bpOfflineEvent');
    if (!select || !token()) return;
    try {
      let data;
      try { data = await api('/api/organizer/overview'); }
      catch (_) { data = await api('/api/admin/overview'); }
      const events = data.events || [];
      select.innerHTML = '<option value="">Choisissez un événement</option>' + events.map((event) => '<option value="' + escapeHtml(event.id) + '">' + escapeHtml(event.title) + '</option>').join('');
    } catch (error) { status('Impossible de charger les événements : ' + error.message, true); }
  };
  const downloadManifest = async () => {
    const eventId = $('#bpOfflineEvent').value;
    if (!eventId) return status('Choisissez un événement.', true);
    const button = $('#bpOfflineDownload');
    button.disabled = true;
    status('Téléchargement de la liste des billets valides…');
    try {
      const manifest = await api('/api/tickets/offline-manifest?eventId=' + encodeURIComponent(eventId));
      if (!Array.isArray(manifest.hashes)) throw new Error('Manifeste serveur invalide.');
      await store('manifests', 'readwrite', 'put', { eventId, title:manifest.event.title, generatedAt:manifest.generatedAt, hashes:manifest.hashes });
      status(manifest.hashes.length + ' billet(s) préparé(s) pour « ' + manifest.event.title + ' ». Téléchargement terminé.');
    } catch (error) { status('Téléchargement impossible : ' + error.message, true); }
    finally { button.disabled = false; }
  };
  const queueScan = async (code) => {
    const eventId = $('#bpOfflineEvent').value;
    if (!eventId) throw new Error('Sélectionnez un événement et téléchargez sa liste.');
    const manifest = await store('manifests', 'readonly', 'get', eventId);
    if (!manifest) throw new Error('Aucune liste téléchargée pour cet événement.');
    const digest = await hashCode(code);
    if (!manifest.hashes.includes(digest)) throw new Error('Billet absent de la liste téléchargée. Entrée refusée hors ligne.');
    const scans = await allScans();
    if (scans.some((scan) => scan.eventId === eventId && scan.hash === digest)) throw new Error('Billet déjà scanné sur cet appareil.');
    await store('scans', 'readwrite', 'add', { eventId, code, hash:digest, scannedAt:new Date().toISOString() });
    await refreshCount();
    return manifest.title;
  };
  const syncScans = async () => {
    const button = $('#bpOfflineSync');
    button.disabled = true;
    try {
      if (!navigator.onLine) throw new Error('Internet indisponible. Les scans restent enregistrés.');
      const pending = await allScans();
      if (!pending.length) return status('Aucun scan en attente.');
      let accepted = 0, rejected = 0;
      for (const scan of pending) {
        try {
          await api('/api/tickets/validate', { method:'POST', body:JSON.stringify({ code:scan.code }) });
          accepted++;
          await store('scans', 'readwrite', 'delete', scan.id);
        } catch (error) {
          if ([403,404,409].includes(error.status)) {
            rejected++;
            await store('scans', 'readwrite', 'delete', scan.id);
          } else throw error;
        }
      }
      await refreshCount();
      status('Synchronisation terminée : ' + accepted + ' entrée(s) confirmée(s), ' + rejected + ' refus. Vérifiez les refus avant toute entrée.');
    } catch (error) { status('Synchronisation incomplète : ' + error.message, true); }
    finally { button.disabled = false; }
  };
  const install = () => {
    const panel = $('#ticketScannerPanel');
    const form = $('#ticketScannerForm');
    if (!panel || !form || $('#bpOfflineTools')) return false;
    controls = document.createElement('section');
    controls.id = 'bpOfflineTools';
    controls.style.cssText = 'display:grid;gap:10px;margin:14px 0;padding:14px;border:1px solid #dce4ef;border-radius:12px;background:#f8fafc';
    controls.innerHTML = '<strong>Scanner hors connexion</strong><label for="bpOfflineEvent">Événement à préparer</label><select id="bpOfflineEvent" style="padding:11px;border:1px solid #cbd5e1;border-radius:8px;background:white"><option value="">Chargement des événements…</option></select><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-outline" id="bpOfflineDownload">Télécharger les billets valides</button><button type="button" class="btn btn-gold" id="bpOfflineToggle" aria-pressed="false">Activer le mode hors ligne</button></div><div id="bpOfflineStatus" role="status" aria-live="polite" class="form-message">Téléchargez la liste avant de passer hors connexion.</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="btn btn-outline" id="bpOfflineSync">Synchroniser les scans</button><span id="bpOfflineCount" class="admin-tag">0 scan en attente</span></div><small style="line-height:1.5;color:#647087">Un scan hors ligne est provisoire : il ne confirme pas l'entrée. La validation anti-doublon est faite par le serveur à la synchronisation. Chaque téléphone conserve sa propre file locale.</small>';
    panel.insertBefore(controls, form);
    $('#bpOfflineDownload').addEventListener('click', downloadManifest);
    $('#bpOfflineSync').addEventListener('click', syncScans);
    $('#bpOfflineToggle').addEventListener('click', () => {
      mode = !mode;
      $('#bpOfflineToggle').setAttribute('aria-pressed', String(mode));
      $('#bpOfflineToggle').textContent = mode ? 'Désactiver le mode hors ligne' : 'Activer le mode hors ligne';
      status(mode ? 'Mode hors ligne actif : les scans seront mis en attente.' : 'Mode en ligne actif.');
    });
    form.addEventListener('submit', async (event) => {
      if (!mode) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const input = $('#ticketScannerCode');
      const button = $('#ticketScannerSubmit');
      const code = input.value.trim();
      if (!code) return status('Scannez ou saisissez un code QR.', true);
      button.disabled = true;
      try {
        const title = await queueScan(code);
        status('QR reconnu pour « ' + title + ' ». Scan enregistré — À SYNCHRONISER, entrée non confirmée.');
        input.value = '';
      } catch (error) { status('REFUS HORS LIGNE : ' + error.message, true); }
      finally { button.disabled = false; }
    }, true);
    loadEvents();
    refreshCount().catch((error) => status(error.message, true));
    return true;
  };
  const observer = new MutationObserver(() => { if (install()) observer.disconnect(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { install(); observer.observe(document.body, { childList:true, subtree:true }); });
  else { install(); observer.observe(document.body, { childList:true, subtree:true }); }
  window.addEventListener('online', () => status('Connexion rétablie. Synchronisez les scans en attente.'));
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
})();