# Chrome Extension Testing Guide

## Initial Setup

1. **Load Extension in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `leetcode-notion-extension` folder
   - Extension should appear with a puzzle piece icon

2. **Check for Load Errors**
   - Look for red error messages in the extensions page
   - Click "Details" on your extension to see any errors
   - Check the "Inspect views" section for debugging

## Testing Checklist

### ✅ Extension Loading
- [ ] Extension loads without errors
- [ ] Icon appears in Chrome toolbar
- [ ] Popup opens when clicking icon
- [ ] No console errors in extension details

### ✅ Content Script Testing
- [ ] Navigate to any LeetCode problem page
- [ ] "Save to Notion" button appears on page
- [ ] Button styling looks correct
- [ ] Button responds to clicks

### ✅ API Integration Testing
- [ ] Gemini API key validation works
- [ ] Notion API key validation works
- [ ] Connection test passes for both APIs
- [ ] Error messages display for invalid keys

### ✅ Core Functionality
- [ ] Problem data extraction works
- [ ] AI analysis generates successfully
- [ ] Notion page creation works
- [ ] Duplicate detection functions
- [ ] Settings save and load properly

### ✅ Error Handling
- [ ] Invalid API keys show proper errors
- [ ] Network failures are handled gracefully
- [ ] Missing permissions are detected
- [ ] User-friendly error messages display
