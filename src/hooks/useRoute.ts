import { useEffect, useState } from 'react';
import { ENDPOINTS } from '../endpoints';
import type { RouteId } from '../types';
import { stripBase, withBase } from '../lib/base';

const VALID = new Set<string>(['dashboard', ...ENDPOINTS.map((e) => e.id)]);

function parse(): RouteId {
  const p = stripBase(location.pathname).replace(/^\/+|\/+$/g, '');
  return (VALID.has(p) ? p : 'dashboard') as RouteId;
}

/** Go to a page without reloading. */
export function navigate(id: RouteId) {
  if (parse() === id) return;
  window.history.pushState(null, '', withBase('/' + id));
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function useRoute(): RouteId {
  const [route, setRoute] = useState<RouteId>(parse);
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('popstate', onChange);
    return () => window.removeEventListener('popstate', onChange);
  }, []);
  return route;
}