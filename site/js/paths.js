// Портативные ссылки для корня сайта и подпапки GitHub Pages.
export const staticPage = globalThis.document?.documentElement?.dataset.staticPage || '';
const root = new URL('../../', import.meta.url);
export function sitePath(path) {
  if (!path.startsWith('/')) return path;
  const target = path.replace(/^\/catalog(?=[?#]|$)/, '/catalog.html')
    .replace(/^\/exclusive\/demo(?=[?#]|$)/, '/exclusive.html');
  const url = new URL(target.slice(1) || 'index.html', root);
  return url.pathname + url.search + url.hash;
}
