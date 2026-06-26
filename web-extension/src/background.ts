import { createSembleClient } from '@semble.so/api';
import browser from 'webextension-polyfill';

interface SembleData {
  lastUpdated: number;
  links: string[];
  followers: Awaited<ReturnType<typeof fetchSembleFollowers>>;
}

let sembleClient = createSembleClient({
  apiKey: '',
});

let myLinksCache = new Set<string>();
let followersLinksCache = new Set<string>();
let sembleSavedData: SembleData | null = null;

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
  const { sembleData, sembleApiKey } = await browser.storage.local.get(['sembleData', 'sembleApiKey']);
  if (sembleApiKey) {
    sembleClient = createSembleClient({ apiKey: sembleApiKey as string });
  } else {
    console.log('no API key');
    return;
  }

  if (sembleData) {
    const lastUpdated = (sembleData as any).lastUpdated;
    const now = Date.now();

    // if the last fetch was less than 12 hours ago then don't fetch
    if (now - lastUpdated < 12 * 60 * 60 * 1000) {
      console.log('semble data cached');
      sembleSavedData = sembleData as any;
      myLinksCache = new Set((sembleData as any).links);
      followersLinksCache = new Set((sembleData as any).followers.flatMap((follower: any) => follower.links));
      return;
    }
  }

  console.log('semble data loading');
  const { status: profileStatus, body: profile } = await sembleClient.users.myProfile();

  if (profileStatus !== 200) return;

  const [links, followers] = await Promise.all([fetchSembleLinks(profile.handle), fetchSembleFollowers(profile.handle)]);

  sembleSavedData = {
    lastUpdated: Date.now(),
    links,
    followers,
  };

  browser.storage.local.set({
    sembleData: sembleSavedData,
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
  console.log('set badge', tab.url);
  const tabId = tab.id;
  if (!tab.url) {
    browser.action.setBadgeText({ tabId, text: '' });
    return;
  }

  const url = new URL(tab.url);
  url.hash = '';

  const saved = myLinksCache.has(url.toString());
  const followersSaved = followersLinksCache.has(url.toString());

  browser.action.setBadgeText({ tabId, text: saved || followersSaved ? '✓' : '' });
  if (saved) {
    browser.action.setBadgeBackgroundColor({ tabId, color: '#ff6400' });
  } else if (followersSaved) {
    browser.action.setBadgeBackgroundColor({ tabId, color: '#16a34a' });
  }
  console.log(browser.action.setBadgeTextColor);
  browser.action.setBadgeTextColor?.({ tabId, color: '#ffffff' });
}

async function addLinkToStorage(link: string) {
  console.log(sembleSavedData);
  if (sembleSavedData === null) return;

  myLinksCache.add(link);
  sembleSavedData.links.push(link);

  console.log('resaving links');
  browser.storage.local.set({
    sembleData: { ...sembleSavedData },
  });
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

async function checkContextMenuSupport(testContext: browser.Menus.ContextType): Promise<boolean> {
  try {
    const id = `tmp-${testContext}`;
    browser.contextMenus.create({
      id,
      title: id,
      contexts: [testContext],
    });
    await browser.contextMenus.remove(id);
    return true;
  } catch {
    console.info(`Context menus with context = ${testContext} is not supported in this browser`);
    return false;
  }
}

async function setupContextMenu() {
  await browser.contextMenus.removeAll();

  browser.contextMenus.create({ id: 'semble-save-link', title: 'Save link to Semble', contexts: ['link'] });
  browser.contextMenus.create({ id: 'semble-open-link', title: 'Open link in Semble', contexts: ['link'] });
  browser.contextMenus.create({ id: 'semble-save-page', title: 'Save page to Semble', contexts: ['page'] });
  browser.contextMenus.create({ id: 'semble-open-page', title: 'Open page in Semble', contexts: ['page'] });

  // Firefox only
  const supportsTabs = await checkContextMenuSupport('tab');
  if (supportsTabs) {
    browser.contextMenus.create({ id: 'semble-save-tab', title: 'Save tab to Semble', contexts: ['tab'] });
    browser.contextMenus.create({ id: 'semble-open-tab', title: 'Open tab in Semble', contexts: ['tab'] });
  }

  console.log('register contextclick');
  browser.contextMenus.onClicked.addListener((info, tab) => {
    console.log('menu click', info);
    switch (info.menuItemId) {
      case 'semble-save-tab': {
        const url = info.pageUrl;
        if (url === undefined || myLinksCache.has(url)) return;

        sembleClient.cards.addUrlToLibrary({ body: { url } });
        addLinkToStorage(url);
        if (tab) setBadge(tab);
        break;
      }
      case 'semble-save-page': {
        const url = info.pageUrl;
        console.log('save page', url, myLinksCache.has(url || ''));
        if (url === undefined || myLinksCache.has(url)) return;

        sembleClient.cards.addUrlToLibrary({ body: { url } });
        addLinkToStorage(url);
        if (tab) setBadge(tab);
        break;
      }
      case 'semble-save-link': {
        const url = info.linkUrl;
        if (url === undefined || myLinksCache.has(url)) return;

        console.log('saving link', url);
        sembleClient.cards.addUrlToLibrary({ body: { url } });
        addLinkToStorage(url);
        break;
      }
      case 'semble-open-link':
      case 'semble-open-page':
      case 'semble-open-tab': {
        const url = info.linkUrl || info.pageUrl;
        if (url === undefined) return;
        browser.tabs.create({ url: `https://semble.so/url?id=${url}` });
        break;
      }
    }
  });
}

browser.runtime.onInstalled.addListener(() => setupContextMenu());
