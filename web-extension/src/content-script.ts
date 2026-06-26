import browser from 'webextension-polyfill';

function injectStyles(src: string) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = browser.runtime.getURL(src);
  document.head.appendChild(link);
}

function injectScript(src: string) {
  const { promise, resolve } = Promise.withResolvers<void>();
  const s = document.createElement('script');
  s.src = browser.runtime.getURL(src);
  s.onload = () => {
    s.remove();
    resolve();
  };
  document.documentElement.append(s);
  return promise;
}

const sc = document.createElement('semble-count');
// sc.role = 'button';
// sc.onclick = () => {
//   document.documentElement.toggleAttribute('data-semble-zoom-out');
// };
document.documentElement.append(sc);

function updateSembleCount() {
  const links: HTMLAnchorElement[] = Array.from(document.body.querySelectorAll('a[href]:not([href^="#"])'));
  const sembleData = links.filter((link) => link.dataset.sembleLink);
  sc.textContent = `${sembleData.length} / ${links.length} saved`;

  // const semblePanel = document.querySelector('semble-panel');
  // if (semblePanel === null) return;

  // semblePanel.textContent = '';
  // semblePanel.append(
  //   ...links.map((l, i) => {
  //     const card = document.createElement('semble-card');
  //     card.setAttribute('url', l.href);
  //     return card;
  //   }),
  // );
}

const mo = new MutationObserver((entries) => {
  const links: HTMLAnchorElement[] = [];
  for (const entry of entries) {
    if (entry.type === 'childList') {
      entry.addedNodes.forEach((el) => {
        if (el instanceof HTMLAnchorElement) links.push(el);
        else if (el instanceof Element) {
          links.push(...el.querySelectorAll('a'));
        }
      });
    }
    // else if (entry.type === 'attributes') {}
  }
  // console.log('mutated links', links, entries);
  processLinks(links);
});

let savedSembleLinks = new Set<string>();
let followersLinksCache = new Set<string>();

function processLinks(links: HTMLAnchorElement[]) {
  for (const link of links) {
    const url = link.href;
    if (savedSembleLinks.has(url)) {
      // console.log('hit', url);
      link.setAttribute('data-semble-link', 'saved');
    } else if (followersLinksCache.has(url)) {
      link.setAttribute('data-semble-link', 'following');
    }
  }

  updateSembleCount();
}

function parseLinks() {
  const linkEls = Array.from(document.body.querySelectorAll('a'));
  processLinks(linkEls);
}

async function setup() {
  injectStyles('src/content-script.css');
  // await injectScript('src/injected.js');

  mo.disconnect();

  browser.storage.local.onChanged.addListener((changes) => {
    console.log(changes);

    if (changes.sembleData !== undefined) {
      const { links, followers } = (changes.sembleData.newValue as any) || {};
      savedSembleLinks = new Set(links as string[]);
      followersLinksCache = new Set(followers.flatMap((follower: any) => follower.links));
      parseLinks();
    }
  });

  const { sembleData } = await browser.storage.local.get('sembleData');

  if (sembleData == null) return;
  else {
    savedSembleLinks = new Set((sembleData as any).links as string[]);
    followersLinksCache = new Set((sembleData as any).followers.flatMap((follower: any) => follower.links));

    console.log('first load', savedSembleLinks);
    parseLinks();
  }

  mo.observe(document.body, {
    subtree: true,
    childList: true,
  });
}

setup();
