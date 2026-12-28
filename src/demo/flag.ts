/** True only for `npm run build:demo`: sample data in the browser, no backend. */
export const isDemo = import.meta.env.MODE === 'demo';
