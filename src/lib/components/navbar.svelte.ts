/**
 * State the navbar shares with the page under it.
 *
 * `createHidden` hides the Create button of the Home navbar while the Create button of the hero is
 * fully in view (NAV-14). The Home hero sets it; the navbar only reads it and keeps the button's
 * place in the bar either way (NAV-13).
 */
export const navbar = $state({ createHidden: false });
