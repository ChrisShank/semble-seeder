import browser from 'webextension-polyfill';

const styles = new CSSStyleSheet();

styles.replaceSync(`
  @layer semble {
    a[data-semble-saved="exact"] {
      &, & * {
        color: #ff6400 !important;
        text-decoration-color: #ff6400 !important;
      }
    }

    a[data-semble-saved="follower"] {
      &, & * {
        color: #16a34a !important;
        text-decoration-color: #16a34a !important;
      }
    }
      
    semble-count {
      border-radius: 2rem;
      padding: 5px 7px;
      background-color: #ff6400;
      display: flex;
      gap: 5px;
      align-items: center;
      position: fixed;
      top: 10px;
      right: 10px;
      color: white;
      font-family: monospace;
      font-size: 0.6rem;
      vertical-align: middle;
      box-shadow: rgba(0, 0, 0, 0.24) 0px 3px 8px;
      cursor: pointer;
      z-index: calc(Infinity);
    }

    semble-count, semble-header, semble-panel, semble-footer {
      font-family: Hanken Grotesk, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji !important;
    }

    /*semble-header, semble-panel, semble-footer, body-shadow {
      opacity: 0;
      display: block;
      transition: opacity 0.25s ease-out;
      overflow: hidden;
    }

    html {
      box-sizing: border-box !important;
      display: grid !important;
      grid-template-areas: 
          "header header header panel"
          ". . . panel"
          ". body . panel"
          ". . . panel"
          "footer footer footer panel";
      grid-template-rows: 0fr 0fr 1fr 0fr 0fr;
      grid-template-columns: 0fr 1fr 0fr 0fr;
      transition: all 0.4s ease-out !important;
      width: 100% !important;
      height: 100% !important;
      gap: 0px;
      overflow: hidden !important;
      margin: 0 !important;
    }

    body {
      position: relative !important;
      grid-area: body;
      overflow: scroll !important;
    }

    semble-header {
      grid-area: header;

      semble-connections {
        height: 100%;
        width: 100%;
      }
    }

    semble-panel {
      grid-area: panel;
      display: flex;
      flex-direction: column;
      gap: 24px;
      overflow-y: scroll;

      semble-card {
        width: 100%;

      &::part(description) {
        display: none;
        }
      }
    }
      
    semble-footer {
      grid-area: footer;
      
      semble-connections {
        height: 100%;
        width: 100%;

        &::part(connection) {
          flex-direction: column-reverse;
        }
      }
    }
    
    html[data-semble-zoom-out] {      
      grid-template-rows: 2fr 0.1fr 4.8fr 0.1fr 2fr;
      grid-template-columns: 0.1fr 2.8fr 0.1fr 1fr;
      gap: 16px;
      transition-duration: 0.8s;
      padding: 16px !important;

      semble-header, semble-panel, semble-footer, body-shadow {
        opacity: 1;
      }

      body {        
        border-radius: 7px !important;
      }

      body-shadow {
        position: relative;
        grid-area: body;
        overflow: hidden;
        border-radius: 7px !important;
        pointer-events: none;
        box-shadow: 
          inset 0 2px 4px rgb(0 0 0 / 0.15), 
          inset 0 -2px 8px rgb(0 0 0 / 0.15);
        z-index: 1;
      }
    }*/
  }
`);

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
  const sembleLinks = links.filter((link) => link.matches('[data-semble-saved="exact"]'));
  sc.textContent = `${sembleLinks.length} / ${links.length} saved`;

  const semblePanel = document.querySelector('semble-panel');
  if (semblePanel === null) return;

  semblePanel.textContent = '';
  semblePanel.append(
    ...links.map((l, i) => {
      const card = document.createElement('semble-card');
      card.setAttribute('url', l.href);
      return card;
    }),
  );
}

document.adoptedStyleSheets.push(styles);

const mo = new MutationObserver((entries) => {
  const links: HTMLAnchorElement[] = [];
  for (const entry of entries) {
    if (entry.type === 'childList') {
      entry.addedNodes.forEach((el) => {
        if (el instanceof HTMLAnchorElement) links.push(el);
        else {
          links.push(...(el as Element).querySelectorAll('a'));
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
      link.setAttribute('data-semble-saved', 'exact');
    } else if (followersLinksCache.has(url)) {
      link.setAttribute('data-semble-saved', 'follower');
    }
  }

  updateSembleCount();
}

function parseLinks() {
  const linkEls = Array.from(document.body.querySelectorAll('a'));
  processLinks(linkEls);
}

async function setup() {
  // await injectScript('src/injected.js');

  mo.disconnect();

  browser.storage.local.onChanged.addListener((changes) => {
    console.log(changes);

    if (changes.sembleLinks !== undefined) {
      savedSembleLinks = new Set((sembleLinks as any).links as string[]);
      followersLinksCache = new Set((sembleLinks as any).followers.flatMap((follower: any) => follower.links));
      console.log('change', savedSembleLinks);
      parseLinks();
    }
  });

  const { sembleLinks } = await browser.storage.local.get('sembleLinks');

  if (sembleLinks == null) return;
  else {
    savedSembleLinks = new Set((sembleLinks as any).links as string[]);
    followersLinksCache = new Set((sembleLinks as any).followers.flatMap((follower: any) => follower.links));

    console.log('first load', savedSembleLinks);

    parseLinks();
  }

  // mo.observe(document.body, {
  //   subtree: true,
  //   childList: true,
  // });
}

setup();
