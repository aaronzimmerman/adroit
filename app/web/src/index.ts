// What another app imports to host the explorer (adroit/react). The styles are separate files:
// `adroit/styles.css` is the layout, and `adroit/theme.css` the default colours and type, which a
// host replaces by setting the same variables on `.adroit`.
export { LedgerExplorer } from './App.jsx';
export { fetchClient, LedgerRefusal, type LedgerClient } from './client.js';
