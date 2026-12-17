// Open an extension page in a normal browser window. A bare chrome.tabs.create fails with "No current window"
// when the only open window is an installed app (e.g. the Google Meet app) or no window is focused.
export async function openPage(path) {
  const url = chrome.runtime.getURL(path);
  try {
    const win = await chrome.windows.getLastFocused({ windowTypes: ['normal'] });
    await chrome.tabs.create({ url, windowId: win.id });
    await chrome.windows.update(win.id, { focused: true });
  } catch {
    await chrome.windows.create({ url, type: 'normal', focused: true }); // no normal window open
  }
}

export const openHistory = id => openPage('src/history/history.html' + (id ? '#' + id : ''));
