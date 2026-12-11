// A project page reached by its own URL.
import { initProjectPage } from './project-page';
import { slugOfPath } from './env';

const pageIn = document.getElementById('page-in');
if (pageIn) initProjectPage(pageIn);

// "Back to the gallery": when the visitor came from the home page of this site, going back restores it
// exactly where it was (corridor position included); otherwise the link opens the home page at the family.
document.querySelector<HTMLAnchorElement>('[data-close]')?.addEventListener('click', (e) => {
  const ref = document.referrer ? new URL(document.referrer) : null;
  if (ref && ref.origin === location.origin && !slugOfPath(ref.pathname) && history.length > 1) {
    e.preventDefault();
    history.back();
  }
});
