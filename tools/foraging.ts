import { SlidingPane } from '../src/sliding-pane';
import { SembleUser } from '../src/semble-user';
import { SembleCard } from '../src/semble-card';

SlidingPane.define();
SembleUser.define();

const pane = document.querySelector('sliding-pane')!;
// const a = () => {
//   const { frag } = html(`<article>
//     <h2>Hello World</h2>
//     <p>
//       <a href="#">Lorem ipsum dolor sit amet</a>, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna
//       aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure
//       dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident,
//       sunt in culpa qui officia deserunt mollit anim id est laborum.
//     </p>
//   </article>`);
//   return frag.firstElementChild!;
// };

// pane.appendChild(a());

document.addEventListener('click', (e) => {
  e.preventDefault();
  const path = e.composedPath().filter((el) => !(el instanceof DocumentFragment || el instanceof HTMLSlotElement)) as HTMLElement[];
  console.log(path);

  let newEl!: SembleCard;
  const a = path.find((el) => el instanceof HTMLAnchorElement);

  if (a?.getAttribute('href') === '#') {
    const sembleEl = a.firstElementChild;
    if (sembleEl instanceof SembleCard) {
      newEl = document.createElement('semble-card');
      newEl.url = sembleEl.url;
      newEl.metadata = sembleEl.metadata;
      newEl.stats = sembleEl.stats;
    }
  }

  console.log(newEl);
  const pane = path.find((el, i) => path[i + 1] instanceof SlidingPane);
  console.log(pane);
  if (pane) {
    let sibling = pane.nextElementSibling;
    while (sibling != null) {
      const nextSibling = sibling.nextElementSibling;
      sibling.remove();
      sibling = nextSibling;
    }
    pane.insertAdjacentElement('afterend', newEl);
    newEl.scrollIntoView({ inline: 'end', behavior: 'smooth' });
  }
});
