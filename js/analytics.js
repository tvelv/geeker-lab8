(() => {
  if (location.hostname !== 'geeker-lab8.vercel.app') return;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;

  window.va ??= (...args) => { (window.vaq ??= []).push(args); };
  window.va('beforeSend', event => {
    const page = new URL(event.url, location.href);
    return { ...event, url: page.origin + page.pathname };
  });

  function startAnalytics() {
    const script = document.createElement('script');
    script.src = '/_vercel/insights/script.js';
    script.defer = true;
    document.head.append(script);
  }

  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(startAnalytics, { timeout: 1500 });
    } else {
      window.setTimeout(startAnalytics, 0);
    }
  }, { once: true });
})();
