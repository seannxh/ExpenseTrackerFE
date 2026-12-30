/** True only for `npm run build:demo`: sample data in the browser, no backend. */
export const isDemo = import.meta.env.MODE === 'demo';
/** The demo filling the whole tab, as the demo login opens it. In the front page's frame it's only a preview. */
export const isDemoTab = isDemo && window.self === window.top;
