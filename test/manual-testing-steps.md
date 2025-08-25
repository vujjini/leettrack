# Manual Testing Steps

## Phase 1: Basic Extension Loading

### Step 1: Load Extension
1. Open Chrome → `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked" → Select extension folder
4. Check for errors in red text

### Step 2: Inspect Extension
```javascript
// In Chrome DevTools Console (F12):
chrome.runtime.id  // Should return extension ID
```

## Phase 2: Content Script Testing

### Step 1: Test on LeetCode
1. Navigate to: `https://leetcode.com/problems/two-sum/`
2. Look for "Save to Notion" button near problem title
3. Open DevTools → Console tab
4. Check for any JavaScript errors

### Step 2: Test Data Extraction
```javascript
// In LeetCode page console:
chrome.runtime.sendMessage({action: 'extractProblem'}, (response) => {
  console.log('Extracted data:', response);
});
```

## Phase 3: Background Service Testing

### Step 1: Test Message Handling
```javascript
// In any Chrome tab console:
chrome.runtime.sendMessage({action: 'getSettings'}, (response) => {
  console.log('Settings:', response);
});
```

### Step 2: Test API Initialization
```javascript
// Test without API keys first
chrome.runtime.sendMessage({action: 'testConnections'}, (response) => {
  console.log('Connection status:', response);
});
```

## Phase 4: API Integration Testing

### Step 1: Test Gemini API
1. Get API key from: https://makersuite.google.com/app/apikey
2. Enter in extension popup
3. Click "Test Connection"

### Step 2: Test Notion API  
1. Create integration: https://www.notion.so/my-integrations
2. Enter token in extension popup
3. Click "Test Connection"

## Phase 5: End-to-End Testing

### Step 1: Complete Workflow
1. Go to LeetCode problem page
2. Write a simple solution
3. Click "Save to Notion" button
4. Check Notion for new page

### Step 2: Error Scenarios
- Test with invalid API keys
- Test on non-LeetCode pages
- Test with empty solution code
- Test network disconnection
