import { createSembleClient } from '@semble.so/api';
import browser from 'webextension-polyfill';

let sembleClient = createSembleClient({
  apiKey: '',
});

let myLinksCache = new Set<string>();
let followersLinksCache = new Set<string>();

async function fetchSembleFollowers(identifier: string) {
  const { status: followerStatus, body: followers } = await sembleClient.users.followingUsers({ query: { identifier, limit: 100 } });

  if (followerStatus !== 200) return [];

  const followerLinks = await Promise.all(
    followers.users.map(async (profile) => {
      const links = await fetchSembleLinks(profile.handle);
      return { profile, links };
    }),
  );

  return followerLinks;
}

async function fetchSembleLinks(identifier: string) {
  let thereAreMorePages = true;
  let page: number | undefined = undefined;
  const links = [];

  while (thereAreMorePages) {
    const {
      status,
      body: { cards, pagination },
    } = await sembleClient.cards.cardsByUser({
      query: {
        identifier,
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

  return links;
}

async function setup() {
  const { sembleLinks, sembleApiKey } = await browser.storage.local.get(['sembleLinks', 'sembleApiKey']);
  if (sembleApiKey) {
    sembleClient = createSembleClient({ apiKey: sembleApiKey as string });
  } else {
    console.log('no API key');
    return;
  }

  if (sembleLinks) {
    const lastUpdated = (sembleLinks as any).lastUpdated;
    const now = Date.now();

    // if the last fetch was less than 12 hours ago then don't fetch
    if (now - lastUpdated < 12 * 60 * 60 * 1000) {
      console.log('semble data cached');
      myLinksCache = new Set((sembleLinks as any).links);
      followersLinksCache = new Set((sembleLinks as any).followers.flatMap((follower: any) => follower.links));
      return;
    }
  }

  console.log('semble data loading');
  const { status: profileStatus, body: profile } = await sembleClient.users.myProfile();

  if (profileStatus !== 200) return;

  const [links, followers] = await Promise.all([fetchSembleLinks(profile.handle), fetchSembleFollowers(profile.handle)]);

  browser.storage.local.set({
    sembleLinks: {
      lastUpdated: Date.now(),
      links,
      followers,
    },
  });

  myLinksCache = new Set(links);
  followersLinksCache = new Set(followers.flatMap((follower) => follower.links));

  console.log('semble data loaded');

  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  setBadge(tab);
}

setup();

function setBadge(tab: browser.Tabs.Tab) {
  const tabId = tab.id;
  const url = new URL(tab.url || '');
  url.hash = '';

  const saved = myLinksCache.has(url.toString());
  const followersSaved = followersLinksCache.has(url.toString());

  browser.action.setBadgeText({ tabId, text: saved || followersSaved ? '✓' : '' });
  browser.action.setBadgeTextColor({ tabId, color: '#ffffff' });
  if (saved) {
    browser.action.setBadgeBackgroundColor({ tabId, color: '#ff6400' });
  } else if (followersSaved) {
    browser.action.setBadgeBackgroundColor({ tabId, color: '#16a34a' });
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

browser.storage.local.onChanged.addListener(({ sembleApiKey }) => {
  if (sembleApiKey !== undefined) {
    console.log('new semble api key', sembleApiKey);
    setup();
  }
});
