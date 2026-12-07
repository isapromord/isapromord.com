// Google Tag Manager + Analytics. Solo en páginas públicas: nunca en el panel, propuestas, contratos ni recibos.
// Los eventos no llevan el enlace de WhatsApp, porque puede incluir datos que escribió el visitante.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }

if (location.hostname === 'isapromord.com') {
  const adsOff = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { ...adsOff, analytics_storage: 'granted' });
  // Europa exige permiso previo para las cookies de medición
  gtag('consent', 'default', {
    ...adsOff,
    analytics_storage: 'denied',
    region: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
      'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH'],
  });
  gtag('js', new Date());

  // Se carga al final para no frenar la página
  const load = () => {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-N3BWHZ44';
    document.head.append(script);
  };
  if (document.readyState === 'complete') load();
  else addEventListener('load', load);

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const name = link.hostname === 'wa.me' ? 'whatsapp_click'
      : link.protocol === 'tel:' ? 'phone_click'
      : link.protocol === 'mailto:' ? 'email_click' : null;
    if (name) gtag('event', name, { link_location: link.closest('[data-purpose]')?.dataset.purpose || 'page' });
  }, true);

  document.addEventListener('submit', (event) => {
    if (event.target.id === 'auditQuickForm') gtag('event', 'generate_lead', { form_name: 'diagnostico' });
    if (event.target.id === 'auditEngineForm') gtag('event', 'audit_scan');
  }, true);
}
