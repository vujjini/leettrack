// Debug Console for Testing Chrome Extension Modules
// Run these commands in Chrome DevTools Console

// Test 1: Check if extension is loaded
console.log('Extension ID:', chrome.runtime.id);

// Test 2: Test content script communication
async function testContentScript() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.url.includes('leetcode.com')) {
    console.log('Please navigate to a LeetCode problem page first');
    return;
  }
  
  try {
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractProblem' });
    console.log('Content script response:', response);
  } catch (error) {
    console.error('Content script error:', error);
  }
}

// Test 3: Test background service worker
async function testBackgroundService() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
    console.log('Background service response:', response);
  } catch (error) {
    console.error('Background service error:', error);
  }
}

// Test 4: Test API connections
async function testAPIConnections() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'testConnections' });
    console.log('API connection test:', response);
  } catch (error) {
    console.error('API connection error:', error);
  }
}

// Test 5: Test storage
async function testStorage() {
  // Test setting data
  await chrome.storage.sync.set({ testKey: 'testValue' });
  
  // Test getting data
  const result = await chrome.storage.sync.get(['testKey']);
  console.log('Storage test:', result);
  
  // Clean up
  await chrome.storage.sync.remove(['testKey']);
}

// Run all tests
async function runAllTests() {
  console.log('🧪 Starting Chrome Extension Tests...');
  
  console.log('\n1. Testing Background Service...');
  await testBackgroundService();
  
  console.log('\n2. Testing Storage...');
  await testStorage();
  
  console.log('\n3. Testing API Connections...');
  await testAPIConnections();
  
  console.log('\n4. Testing Content Script...');
  await testContentScript();
  
  console.log('\n✅ All tests completed!');
}

// Export functions for manual testing
window.extensionTests = {
  testContentScript,
  testBackgroundService,
  testAPIConnections,
  testStorage,
  runAllTests
};
