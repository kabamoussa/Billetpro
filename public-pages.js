(function(){
  'use strict';
  const $=selector=>document.querySelector(selector);
  const knownPaths=new Set(['/','/evenements','/recherche','/contact','/aide','/organisateurs','/conditions','/confidentialite','/mentions-legales']);
  const routePage=$('#routePage'),searchBand=$('#searchBand'),eventsSection=$('#evenements');
  if(!routePage||!searchBand||!eventsSection)return;
  const searchMarker=document.createComment('BilletPro search band original position');
  const eventsMarker=document.createComment('BilletPro events section original position');
  searchBand.parentNode.insertBefore(searchMarker,searchBand);
  eventsSection.parentNode.insertBefore(eventsMarker,eventsSection);
  const pathNow=()=>location.pathname.replace(/\/+$/,'')||'/';
  const pageShell=(kicker,title,lead,body)=>'<section class="bp-page-container"><div class="bp-page-kicker">'+kicker+'</div><h1>'+title+'</h1><p class="bp-page-lead">'+lead+'</p>'+body+'</section>';
  const setActive=path=>{
    document.querySelectorAll('.desktop-nav [data-bp-route],.bp-footer-links [data-bp-route]').forEach(link=>{
      const href=new URL(link.href,location.origin).pathname.replace(/\/+$/,'')||'/';
      const active=href===path||((path.startsWith('/evenements/')||path.startsWith('/reservation/'))&&href==='/evenements');
      if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    });
  };
  function restoreHome(){
    document.body.classList.remove('bp-page-route');
    routePage.hidden=true;routePage.innerHTML='';
    if(searchMarker.parentNode)searchMarker.parentNode.insertBefore(searchBand,searchMarker.nextSibling);
    if(eventsMarker.parentNode)eventsMarker.parentNode.insertBefore(eventsSection,eventsMarker.nextSibling);
    if(typeof window.__bpSyncMobileShell==='function')window.__bpSyncMobileShell();
  }
  function contactPage(){
    return pageShell('ASSISTANCE BILLETPRO','Parlons de votre projet.','Une question sur une réservation, un billet, un paiement ou votre espace organisateur ? Écrivez à notre équipe.',
    '<div class="bp-contact-grid"><form id="bpContactForm" class="bp-page-card bp-contact-form" novalidate>'+
    '<div class="field"><label for="bpContactName">Nom complet</label><input id="bpContactName" name="name" autocomplete="name" minlength="2" maxlength="100" required></div>'+
    '<div class="field"><label for="bpContactEmail">Adresse e-mail</label><input id="bpContactEmail" name="email" type="email" autocomplete="email" maxlength="254" required></div>'+
    '<div class="field"><label for="bpContactSubject">Sujet</label><select id="bpContactSubject" name="subject" required><option value="">Choisir un sujet</option><option>Réservation ou paiement</option><option>Billet ou QR code</option><option>Compte client</option><option>Espace organisateur</option><option>Autre demande</option></select></div>'+
    '<div class="field"><label for="bpContactMessage">Votre message</label><textarea id="bpContactMessage" name="message" minlength="20" maxlength="4000" required placeholder="Décrivez votre demande (20 caractères minimum)."></textarea></div>'+
    '<div class="bp-contact-trap" aria-hidden="true" style="position:absolute;left:-10000px"><label for="bpContactWebsite">Ne pas remplir ce champ</label><input id="bpContactWebsite" name="website" tabindex="-1" autocomplete="off"></div>'+
    '<div id="bpContactMessageStatus" class="bp-form-status" role="status" aria-live="polite"></div><button class="btn btn-gold btn-full" type="submit">Envoyer mon message →</button></form>'+
    '<aside class="bp-contact-aside"><h2>Nous sommes à votre écoute.</h2><p>Notre équipe vous accompagne pour vos questions liées aux événements, aux réservations et à vos billets.</p><a href="mailto:Billetprogn@gmail.com">Billetprogn@gmail.com</a><a href="https://wa.me/224625783333" target="_blank" rel="noopener noreferrer">WhatsApp : +224 625 78 33 33 ↗</a><a href="tel:+224625783333">Appeler le support ↗</a></aside></div>');
  }
  function helpPage(){
    return pageShell('CENTRE D’AIDE','Comment pouvons-nous vous aider ?','Retrouvez les réponses aux questions les plus fréquentes sur BilletPro.',
    '<div class="bp-faq-list"><details><summary>Comment acheter un billet ?</summary><p>Ouvrez un événement, choisissez une catégorie et une quantité de billets, puis connectez-vous pour créer votre commande. Le paiement s’effectue sur la page sécurisée du prestataire disponible.</p></details>'+
    '<details><summary>Quand mon billet est-il confirmé ?</summary><p>Le billet est confirmé après réception et validation du paiement par le serveur. Vous pouvez ensuite le retrouver dans « Mes billets » et présenter son QR code à l’entrée.</p></details>'+
    '<details><summary>Comment retrouver mes commandes ?</summary><p>Connectez-vous puis ouvrez « Mon compte » ou l’onglet « Mes billets » pour consulter vos commandes et vos billets confirmés.</p></details>'+
    '<details><summary>Que faire si le paiement échoue ?</summary><p>Vérifiez le statut de votre opération auprès du prestataire et contactez le support si le montant a été débité sans confirmation. Ne communiquez jamais votre mot de passe ni un code de validation.</p></details>'+
    '<details><summary>Le scanner fonctionne-t-il sans Internet ?</summary><p>Le scanner hors connexion peut effectuer une vérification locale provisoire avec un manifeste préalablement téléchargé. Les scans doivent ensuite être synchronisés avec le serveur ; un scan hors ligne n’est pas une confirmation définitive d’entrée.</p></details>'+
    '<details><summary>Comment devenir organisateur ?</summary><p>Créez un compte BilletPro puis contactez notre équipe pour demander l’activation de votre espace organisateur et la vérification de vos informations.</p></details></div>'+
    '<div class="bp-page-actions"><a class="btn btn-gold" href="/contact" data-bp-route>Contacter le support</a><a class="btn btn-outline" href="/evenements" data-bp-route>Voir les événements</a></div>');
  }
  function organizerPage(){
    return pageShell('POUR LES ORGANISATEURS','Donnez de la visibilité à vos événements.','Publiez vos événements, gérez vos catégories de billets et suivez vos ventes depuis votre espace organisateur.',
    '<div class="bp-page-card"><h2>Votre espace de gestion</h2><p class="bp-page-lead">Après activation de votre compte organisateur, vous pouvez gérer vos événements, suivre les commandes et consulter les statistiques disponibles.</p><ul><li>Publication et mise à jour des événements.</li><li>Gestion des tarifs et des stocks.</li><li>Suivi des ventes et des réservations.</li><li>Contrôle des billets QR et suivi des scans.</li></ul><div class="bp-page-actions"><button class="btn btn-gold" type="button" id="bpOrganizerRegister">Créer un compte</button><a class="btn btn-outline" href="/contact" data-bp-route>Demander l’activation</a></div></div>');
  }
  function legalPage(kind){
    let body='';
    if(kind==='conditions')body='<h2>Utilisation du service</h2><p>BilletPro permet de découvrir des événements, de passer des commandes et de retrouver des billets numériques. Les réservations restent soumises aux disponibilités et aux conditions publiées par l’organisateur.</p><h2>Paiements et confirmation</h2><p>Une commande n’est considérée comme payée qu’après confirmation du prestataire et validation par le serveur. Les utilisateurs doivent vérifier les informations de leur événement avant de payer.</p><h2>Billets et contrôle</h2><p>Chaque billet QR est associé à une commande et ne peut être validé qu’une seule fois. Les décisions de contrôle sont enregistrées par la plateforme.</p>';
    else if(kind==='confidentialite')body='<h2>Données de compte</h2><p>Les données de compte sont utilisées pour authentifier les clients, gérer les commandes, envoyer les codes de validation et fournir les billets.</p><h2>Paiement</h2><p>Les informations confidentielles de paiement sont traitées par les prestataires concernés. BilletPro ne demande jamais votre mot de passe bancaire ou votre code secret Mobile Money.</p><h2>Vos demandes</h2><p>Pour toute question relative à vos données ou à votre compte, contactez l’équipe BilletPro via la page Contact.</p>';
    else body='<h2>Éditeur du service</h2><p>BilletPro est une plateforme de billetterie numérique destinée aux événements en Guinée et en Afrique.</p><h2>Contact</h2><p>Adresse e-mail : Billetprogn@gmail.com<br>Support : +224 625 78 33 33<br>Adresse de contact : Conakry, Guinée.</p><p>Les informations juridiques définitives de l’entité éditrice doivent être complétées avant le lancement public.</p>';
    return pageShell('INFORMATIONS','Informations et transparence',kind==='conditions'?'Règles générales d’utilisation de BilletPro.':kind==='confidentialite'?'Comment BilletPro utilise les informations nécessaires au fonctionnement du service.':'Informations légales de BilletPro.','<div class="bp-page-card bp-legal-copy">'+body+'</div>');
  }
  function notFoundPage(){
    return '<section class="bp-page-container bp-not-found"><div class="bp-error-code">404</div><h1>Cette page est introuvable.</h1><p class="bp-page-lead">Le lien a peut-être changé ou la page n’existe plus. Vous pouvez revenir au catalogue BilletPro.</p><div class="bp-page-actions" style="justify-content:center"><a class="btn btn-gold" href="/" data-bp-route>Retour à l’accueil</a><a class="btn btn-outline" href="/contact" data-bp-route>Contacter le support</a></div></section>';
  }
  async function postPublicForm(url,payload){
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||data.success!==true)throw new Error(data.message||'La demande n’a pas abouti. Réessayez.');
    return data;
  }
  function bindContactForm(){
    const form=$('#bpContactForm');if(!form)return;
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!form.reportValidity())return;
      const button=form.querySelector('button[type="submit"]'),status=$('#bpContactMessageStatus');
      const payload=Object.fromEntries(new FormData(form).entries());
      button.disabled=true;button.textContent='Envoi en cours…';status.className='bp-form-status';status.textContent='Transmission sécurisée de votre message…';
      try{const data=await postPublicForm('/api/contact',payload);status.className='bp-form-status success';status.textContent=data.message||'Votre message a bien été envoyé.';form.reset();}
      catch(error){status.className='bp-form-status error';status.textContent=error.message||'Erreur réseau. Réessayez.';}
      finally{button.disabled=false;button.textContent='Envoyer mon message →';}
    });
  }
  function bindNewsletterForm(){
    const form=$('#bpNewsletterForm');if(!form||form.dataset.bound==='1')return;form.dataset.bound='1';
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!form.reportValidity())return;
      const button=form.querySelector('button[type="submit"]'),status=$('#bpNewsletterMessage');
      button.disabled=true;button.textContent='Inscription…';status.className='bp-form-status';status.textContent='Enregistrement de votre inscription…';
      try{const data=await postPublicForm('/api/newsletter',{email:$('#bpNewsletterEmail').value.trim()});status.className='bp-form-status success';status.textContent=data.message||'Inscription confirmée.';form.reset();}
      catch(error){status.className='bp-form-status error';status.textContent=error.message||'Erreur réseau. Réessayez.';}
      finally{button.disabled=false;button.textContent='S’inscrire';}
    });
  }
  function moveCatalogIntoRoute(){
    routePage.innerHTML='<div class="bp-route-search-head"><div class="bp-page-kicker">CATALOGUE BILLETPRO</div><h1>Les événements à découvrir.</h1><p class="bp-page-lead">Recherchez un événement par nom, artiste, lieu ou catégorie.</p></div><div class="bp-page-route-catalog" id="bpRouteCatalog"></div>';
    const host=$('#bpRouteCatalog');host.appendChild(searchBand);host.appendChild(eventsSection);
    searchBand.style.display='';eventsSection.classList.remove('bp-mobile-hidden');eventsSection.style.display='';
  }
  async function openEventRoute(id){
    routePage.innerHTML='<section class="bp-page-container"><div class="bp-page-kicker">BILLETPRO · RÉSERVATION</div><h1>Votre événement.</h1><p class="bp-page-lead">Chargement de la fiche et des tarifs…</p></section>';
    const deadline=Date.now()+20000;
    while(Date.now()<deadline){
      try{if(typeof window.__bpLoadEventById==='function'){await window.__bpLoadEventById(id);return;}}
      catch(error){const msg=routePage.querySelector('.bp-page-lead');if(msg)msg.textContent=error.message||'Impossible de charger cet événement.';return;}
      await new Promise(resolve=>setTimeout(resolve,150));
    }
    const msg=routePage.querySelector('.bp-page-lead');if(msg)msg.textContent='Le catalogue ne répond pas. Revenez aux événements et réessayez.';
  }
  function renderRoute(){
    const path=pathNow(),params=new URLSearchParams(location.search);setActive(path);
    if(path==='/'){restoreHome();return;}
    document.body.classList.add('bp-page-route');routePage.hidden=false;
    if(path==='/evenements'||path==='/recherche'){
      moveCatalogIntoRoute();
      const input=$('#searchInput'),category=$('#categoryFilter');
      if(input){input.value=params.get('q')||'';input.dispatchEvent(new Event('input',{bubbles:true}));}
      if(category){category.value=params.get('category')||'';category.dispatchEvent(new Event('change',{bubbles:true}));}
      return;
    }
    if(path.startsWith('/reservation/')||/^\/evenements\/[^/]+$/.test(path)){
      let eventId='';
      try{eventId=decodeURIComponent(path.split('/').pop()||'');}
      catch(_error){routePage.innerHTML=notFoundPage();return;}
      if(!eventId){routePage.innerHTML=notFoundPage();return;}
      openEventRoute(eventId);return;
    }
    if(path==='/contact')routePage.innerHTML=contactPage();
    else if(path==='/aide')routePage.innerHTML=helpPage();
    else if(path==='/organisateurs')routePage.innerHTML=organizerPage();
    else if(path==='/conditions')routePage.innerHTML=legalPage('conditions');
    else if(path==='/confidentialite')routePage.innerHTML=legalPage('confidentialite');
    else if(path==='/mentions-legales')routePage.innerHTML=legalPage('mentions');
    else routePage.innerHTML=notFoundPage();
    bindContactForm();
    const register=$('#bpOrganizerRegister');if(register)register.addEventListener('click',()=>window.openBilletProAuth?.('register'));
  }
  function navigate(url){
    const target=new URL(url,location.origin);history.pushState({},'',target.pathname+target.search+target.hash);renderRoute();window.scrollTo({top:0,behavior:'auto'});
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-bp-route]');if(!link)return;
    const target=new URL(link.href,location.origin);if(target.origin!==location.origin)return;
    event.preventDefault();navigate(target.href);
  });
  document.addEventListener('click',event=>{
    if(document.body.classList.contains('bp-page-route')){
      const tab=event.target.closest('#mobileBottomNav [data-mobile-tab]');
      if(tab){navigate('/');return;}
      const hashLink=event.target.closest('a[href^="#"]');
      if(hashLink){
        const id=decodeURIComponent(hashLink.getAttribute('href').slice(1));
        if(id&&document.getElementById(id)){
          event.preventDefault();navigate('/#'+encodeURIComponent(id));
          setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'auto',block:'start'}),0);
        }
      }
    }
  });
  document.addEventListener('submit',event=>{
    if(event.target&&event.target.id==='searchForm'){
      event.preventDefault();
      const query=$('#searchInput')?.value.trim()||'',category=$('#categoryFilter')?.value||'';
      navigate('/recherche?q='+encodeURIComponent(query)+(category?'&category='+encodeURIComponent(category):''));
    }
  });
  window.addEventListener('popstate',renderRoute);
  document.addEventListener('DOMContentLoaded',()=>{bindNewsletterForm();renderRoute();});
  if(document.readyState!=='loading'){bindNewsletterForm();renderRoute();}
})();