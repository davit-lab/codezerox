// Where the bank's payment page may open. Hacklingo runs in an iframe of the site page.
// On the live site that page is the top window, so it can go to the bank and come back.
// Inside an outer frame (the editor preview) nothing may be navigated to the bank, so a new tab is used.
type Win = { parent: unknown; top: unknown };
export function paymentTarget(win: Win): 'page' | 'tab' {
  let sameTop = false;
  try { sameTop = win.parent === win.top; } catch { sameTop = false; }
  return sameTop ? 'page' : 'tab';
}
export function openPayment(win: Window, url: string, tab: Window | null) {
  if (tab) { tab.location.href = url; return; }
  if (paymentTarget(win) === 'page') (win.parent as Window).location.href = url;
}
