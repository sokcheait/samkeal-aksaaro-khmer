const PREFIX = '/react-tsx';

// '/react-tsx' when served under the showcase, '' on the React project's own domain
export const BASE: string = (() => {
    const p = window.location.pathname;
    return p === PREFIX || p.startsWith(PREFIX + '/') ? PREFIX : '';
})();

// '/sign-in' -> '/react-tsx/sign-in' (or '/sign-in' with no prefix)
export const withBase = (path: string): string =>
    BASE + (path.startsWith('/') ? path : '/' + path);

// '/react-tsx/sign-in' -> '/sign-in', '/react-tsx' or '/react-tsx/' -> '/'
export const stripBase = (pathname: string): string => {
    if (BASE && (pathname === BASE || pathname.startsWith(BASE + '/'))) {
        return pathname.slice(BASE.length) || '/';
    }
    return pathname || '/';
};