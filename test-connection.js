// Quick test script to check if background service worker is responding
// Run this in the browser console on any page

console.log('Testing extension connection...');

chrome.runtime.sendMessage({
  action: 'testConnections'
}, (response) => {
  if (chrome.runtime.lastError) {
    console.error('Connection failed:', chrome.runtime.lastError.message);
  } else {
    console.log('Connection successful:', response);
  }
});
