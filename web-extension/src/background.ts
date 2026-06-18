import { createSembleClient } from '@semble.so/api';
import browser from 'webextension-polyfill';

const sembleClient = createSembleClient({
  apiKey: 'sk_cudlUtOcGSuNnmPs7xnN1Ta8PFdcaa3g',
});

let linksCache = new Set<string>();

async function fetchSembleCards() {
  const { sembleLinks } = await browser.storage.local.get('sembleLinks');

  if (sembleLinks) {
    const lastUpdated = (sembleLinks as any).lastUpdated;
    const now = Date.now();

    // if the last fetch was less than 12 hours ago then dont fetch
    if (now - lastUpdated < 12 * 60 * 60 * 1000) {
      linksCache = new Set((sembleLinks as any).links);
      return;
    }
  }

  let thereAreMorePages = true;
  let page: number | undefined = undefined;
  const links = [];

  while (thereAreMorePages) {
    const {
      status,
      body: { cards, pagination },
    } = await sembleClient.cards.myUrlCards({
      query: {
        limit: 100,
        page,
      },
    });

    if (status === 200) {
      for (const card of cards) {
        links.push(card.url);
      }
      if (pagination.hasMore) {
        page = pagination.currentPage + 1;
        console.log('has more', page);
      } else {
        thereAreMorePages = false;
      }
    } else {
      console.log(status);
      thereAreMorePages = false;
    }
  }

  browser.storage.local.set({
    sembleLinks: {
      lastUpdated: Date.now(),
      links,
    },
  });

  linksCache = new Set(links);

  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  setBadge(tab);
}

fetchSembleCards();

function setBadge(tab: browser.Tabs.Tab) {
  const tabId = tab.id;
  const url = new URL(tab.url || '');
  url.hash = '';
  console.log(tab.url, url.toString(), linksCache);
  const saved = linksCache.has(url.toString());
  console.log(saved);
  browser.action.setBadgeText({ tabId, text: saved ? '✓' : '' });
  if (saved) {
    browser.action.setBadgeBackgroundColor({ tabId, color: '#16a34a' });
    browser.action.setBadgeTextColor({ tabId, color: '#ffffff' });
  }
}

browser.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await browser.tabs.get(tabId);
  setBadge(tab);
});

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // The URL or page load changed — the saved state may differ.
  if (changeInfo.url) setBadge(tab);
});
