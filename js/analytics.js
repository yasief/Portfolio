/* Microsoft Clarity. Loaded only after the page is up, so it never blocks rendering. */
window.addEventListener('load', function () {
  (function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
  })(window, document, "clarity", "script", "wmbjbans6o");

  // Labels to filter by in the Clarity dashboard. All of them are anonymous:
  //   page   = portfolio | fun
  //   in_app = which app's built-in browser opened the page (instagram, facebook, ...) or "browser"
  //   from   = the ?from= label on the link that was tapped, e.g. /fun?from=bio
  try {
    var ua = navigator.userAgent || '';
    var app = /Instagram/i.test(ua) ? 'instagram'
      : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'facebook'
      : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? 'tiktok'
      : /LinkedInApp/i.test(ua) ? 'linkedin'
      : /Snapchat/i.test(ua) ? 'snapchat'
      : 'browser';
    window.clarity('set', 'page', /\/Instagram\//i.test(location.pathname) ? 'fun' : 'portfolio');
    window.clarity('set', 'in_app', app);
    var from = new URLSearchParams(location.search).get('from');
    if (from) window.clarity('set', 'from', from.slice(0, 40));
  } catch (e) { /* labels are optional */ }
});
