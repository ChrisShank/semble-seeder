import browser from 'webextension-polyfill';

const form = document.querySelector('form')!;
const apiKeyInput = form.querySelector('input[name="apiKey"]') as HTMLInputElement;

async function restoreOptions() {
  const { sembleApiKey } = await browser.storage.local.get('sembleApiKey');
  if (typeof sembleApiKey === 'string' && !!sembleApiKey) {
    apiKeyInput.value = sembleApiKey;
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  console.log('save api key');
  browser.storage.local.set({
    sembleApiKey: apiKeyInput.value,
  });
});

restoreOptions();
