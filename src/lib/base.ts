// '' in dev, '/react-tsx' in the build
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** '/sign-in' -> '/react-tsx/sign-in'    '/' -> '/react-tsx' (dev: '/') */
export const withBase = (p: string) => (p === '/' ? BASE || '/' : BASE + p);

/** '/react-tsx/sign-in' -> '/sign-in'    '/react-tsx' -> '/' */
export const stripBase = (p: string) =>
    BASE && (p === BASE || p.startsWith(BASE + '/')) ? p.slice(BASE.length) || '/' : p;