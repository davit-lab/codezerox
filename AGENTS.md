- Codelingo (src/codelingo) is a separate Vite entry (codelingo-app.html) shown in an iframe at /codelingo — its global CSS must stay isolated from the main site; it shares the same auth client/session.
- Codelingo Pro access comes only from codelingo_subscriptions (written by flitt-payment-callback); price is read server-side from pricing_config key codelingo_pro.

- Payments: flitt-payment prices every item from server tables (books, courses, pricing_config…) and fulfils only via signed flitt-payment-callback; clients never insert purchases/subscriptions for paid items. Why: client prices and unsigned callbacks allowed free unlocks.

- Reader completion uses highest_page_read and completed_at, never last_page; preserve resume position separately because navigation is not evidence of reading.
- Reader progress writes use the owner-scoped save_book_reading_progress RPC for atomic sequential advancement; retain existing RLS and never infer legacy completion.
- Reader practice reuses the lazy playground editor and authenticated run-code function; web examples run in an allow-scripts-only sandbox and drafts are device-local per account and book.

- Hacklingo (src/hacklingo) is an isolated Vite iframe entry (hacklingo-app.html) at /hacklingo; its adapter uses the existing React Router in the iframe, and its own Tailwind v3 config preserves imported styles without changing the main site. Why: the uploaded academy uses a different router and CSS version.
- Hacklingo simulation progress belongs only to hacklingo_progress, owner-scoped through the shared auth client; virtual rewards never grant money or subscriptions. Why: keep learning state separate from paid access and site credits.
- Hacklingo Pro access comes only from hacklingo_subscriptions (written by flitt-payment-callback or the admin RPC); price is read server-side from pricing_config key hacklingo_pro; the free limit lives in src/hacklingo/lib/access.ts and every detail route is checked by AccessGuard. Why: one rule for lists and direct links.
- Each Tailwind stylesheet explicitly selects its own config with @config, including the main site, to prevent isolated academy configs from changing main-site utilities during compilation.
- Hacklingo practice sites added after the first five are data only: a `site` form spec in src/hacklingo/data/web-rooms-more.ts drawn by GenericTarget, answered by src/hacklingo/lib/webLabEngineMore.ts; every investigation preset is replayed by the tests. Why: new labs and cases need no new page code.
- Hacklingo opens the bank payment page through src/hacklingo/lib/payment.ts: the site page navigates when Hacklingo's parent is the top window, otherwise a new tab opens. Why: inside the editor preview nothing can be navigated to the bank, so payments never started.
