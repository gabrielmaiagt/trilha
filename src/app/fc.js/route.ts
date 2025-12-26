import { NextResponse } from 'next/server';

export async function GET() {
  const pixelScript = `
(function() {
  'use strict';

  // --- CONFIG ---
  const API_ENDPOINT = '/api/ingest';
  const CONFIG_ENDPOINT = '/api/public/config';
  const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  const SCROLL_THROTTLE = 1000; // 1 second

  // --- STATE ---
  let fcKey = null;
  let sessionId = null;
  let lastActivity = Date.now();
  let trackedScrollDepths = {}; // { path: [25, 50] }

  // --- HELPERS ---
  function getFcKey() {
    if (fcKey) return fcKey;
    const scriptTag = document.currentScript || document.querySelector('script[data-fc-key]');
    if (scriptTag) {
      fcKey = scriptTag.getAttribute('data-fc-key');
    }
    return fcKey;
  }
  
  function getUtmParams() {
    const params = new URLSearchParams(window.location.search);
    const utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(key => {
      if (params.has(key)) {
        utm[key] = params.get(key);
      }
    });
    return utm;
  }

  function generateSessionId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  }

  function getSession() {
    let isNew = false;
    sessionId = localStorage.getItem('fc_sid');
    const sessionExpiry = localStorage.getItem('fc_sexp');

    if (!sessionId || !sessionExpiry || Date.now() > parseInt(sessionExpiry, 10)) {
      sessionId = generateSessionId();
      localStorage.setItem('fc_sid', sessionId);
      isNew = true;
    }
    
    localStorage.setItem('fc_sexp', (Date.now() + SESSION_TIMEOUT).toString());
    return { sessionId, isNewSession: isNew };
  }
  
  function sendEvent(type, payload = {}) {
    try {
      const key = getFcKey();
      if (!key) {
        // console.warn('FunnelControl: fc-key not found.');
        return;
      }
      
      const { sessionId, isNewSession } = getSession();

      const data = {
        key: key,
        type: type,
        tsClient: Date.now(),
        sessionId: sessionId,
        isNewSession: isNewSession && type === 'page_view', // Only flag on first page view of new session
        path: window.location.pathname,
        referrer: document.referrer,
        utm: getUtmParams(),
        payload: payload,
        userAgent: navigator.userAgent,
        screen: {
            width: window.screen.width,
            height: window.screen.height
        }
      };

      // Use sendBeacon if available for reliability on page exit
      if (navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        navigator.sendBeacon(API_ENDPOINT, blob);
      } else {
        // Fallback to fetch
        fetch(API_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          keepalive: true
        });
      }
    } catch (e) {
      // Fail silently
      // console.error('FunnelControl Error:', e);
    }
  }

  // --- REMOTE CONFIG LOGIC ---
  async function applyRemoteConfig() {
    const key = getFcKey();
    if (!key) return;

    try {
      const response = await fetch(\`\${CONFIG_ENDPOINT}?key=\${key}\`);
      if (!response.ok) return;
      const data = await response.json();
      const config = data.config || {};

      const apply = (attribute, value, type = 'text') => {
        if (!value) return;
        document.querySelectorAll(\`[data-fc-\${attribute}]\`).forEach(el => {
          if (type === 'href') el.href = value;
          else if (type === 'src') el.src = value;
          else el.textContent = value;
        });
      };
      
      // Main config
      apply('checkout-url', config.checkoutUrl, 'href');
      apply('media-p1-url', config.mediaP1Url, 'src');
      apply('media-p2-url', config.mediaP2Url, 'src');
      
      // Upsell
      if (config.upsell?.enabled) {
        apply('upsell-headline', config.upsell.headline);
        apply('upsell-subheadline', config.upsell.subheadline);
        apply('upsell-video-url', config.upsell.videoUrl, 'src');
        apply('upsell-checkout-url', config.upsell.checkoutUrl, 'href');
        apply('upsell-button-text', config.upsell.buttonText);
      }
      
      // Downsell
      if (config.downsell?.enabled) {
        apply('downsell-title', config.downsell.title);
        apply('downsell-body', config.downsell.body);
        apply('downsell-checkout-url', config.downsell.checkoutUrl, 'href');
        apply('downsell-button-text', config.downsell.buttonText);
      }

    } catch (e) {
      // console.error('FunnelControl: Failed to apply remote config.', e);
    }
  }


  // --- TRACKING LOGIC ---
  function trackPageView() {
    // Reset scroll tracking for the new page/view
    trackedScrollDepths = {};
    sendEvent('page_view');
  }

  function trackScrollDepth() {
    const path = window.location.pathname;
    if (!trackedScrollDepths[path]) {
      trackedScrollDepths[path] = [];
    }

    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollableHeight <= 0) return;

    const scrollPercentage = (window.scrollY / scrollableHeight) * 100;
    const buckets = [25, 50, 75, 90];

    for (const depth of buckets) {
      if (scrollPercentage >= depth && !trackedScrollDepths[path].includes(depth)) {
        trackedScrollDepths[path].push(depth);
        sendEvent('scroll_depth', { depth: depth });
      }
    }
  }

  function trackClicks(e) {
    const target = e.target.closest('[data-fc-event], [data-fc-step]');
    if (!target) return;

    const eventName = target.getAttribute('data-fc-event');
    const stepSlug = target.getAttribute('data-fc-step');
    const label = target.getAttribute('data-fc-label');
    const payload = {};
    if(label) payload.label = label;


    if (eventName) {
      sendEvent(eventName, payload);
    }

    if (stepSlug) {
      payload.stepSlug = stepSlug;
      if (!label && target.innerText) {
        payload.label = target.innerText;
      }
      sendEvent('step_view', payload);
    }
  }

  // --- INITIALIZATION & EVENT LISTENERS ---
  function init() {
    if (!getFcKey()) {
      return;
    }

    // Apply remote config as soon as possible
    applyRemoteConfig();
    
    // Test mode
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('fc_test')) {
        sendEvent('install_test');
    }

    // Initial page view
    trackPageView();

    // Clicks
    document.addEventListener('click', trackClicks, true);

    // Scroll
    let scrollTimeout;
    document.addEventListener('scroll', () => {
      if (scrollTimeout) {
        clearTimeout(scrollTimeout);
      }
      scrollTimeout = setTimeout(trackScrollDepth, SCROLL_THROTTLE);
    }, { passive: true });

    // SPA navigation
    const originalPushState = history.pushState;
    history.pushState = function(...args) {
      originalPushState.apply(this, args);
      trackPageView();
      applyRemoteConfig(); // Re-apply config on navigation
    };

    const originalReplaceState = history.replaceState;
    history.replaceState = function(...args) {
        originalReplaceState.apply(this, args);
        trackPageView();
        applyRemoteConfig(); // Re-apply config on navigation
    };

    window.addEventListener('popstate', () => {
        trackPageView();
        applyRemoteConfig(); // Re-apply config on navigation
    });

    // Expose global track function
    window.fc = {
        track: sendEvent
    };
  }
  
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
  `;
  return new NextResponse(pixelScript, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
    },
  });
}
