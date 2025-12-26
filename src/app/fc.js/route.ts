import { NextResponse } from 'next/server';

export async function GET() {
  const pixelScript = `
(function() {
  'use strict';

  // --- CONFIG ---
  const API_ENDPOINT = '/api/ingest';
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


  // --- TRACKING LOGIC ---
  function trackPageView() {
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

    if (eventName) {
      const payload = {};
      if(label) payload.label = label;
      sendEvent(eventName, payload);
    }

    if (stepSlug) {
      sendEvent('step_view', { stepSlug: stepSlug, label: label || target.innerText });
    }
  }

  // --- INITIALIZATION & EVENT LISTENERS ---
  function init() {
    if (!getFcKey()) {
      return;
    }
    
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
      // Reset scroll tracking for the new page
      trackedScrollDepths = {};
      trackPageView();
    };

    const originalReplaceState = history.replaceState;
    history.replaceState = function(...args) {
        originalReplaceState.apply(this, args);
        // Reset scroll tracking for the new page
        trackedScrollDepths = {};
        trackPageView();
    };

    window.addEventListener('popstate', () => {
        // Reset scroll tracking for the new page
        trackedScrollDepths = {};
        trackPageView();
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
