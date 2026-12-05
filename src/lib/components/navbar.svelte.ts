/**
 * State the navbar shares with the page under it.
 *
 * `createShown` shows the Create button of the Home navbar while the Create buttons of the hero are
 * not fully in view (NAV-14). The Home hero sets it; the navbar only reads it and keeps the button's
 * place in the bar either way (NAV-13). It starts false: with JavaScript the button is hidden from
 * the first paint (`data-js` on `<html>`, set by theme.js) until the hero has looked.
 */
export const navbar = $state({ createShown: false });
