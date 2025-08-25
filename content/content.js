// LeetCode to Notion Content Script
console.log('Content script loaded on:', window.location.href);

class LeetCodeNotionIntegration {
  constructor() {
    this.isProcessing = false;
    console.log('LeetCodeNotionIntegration initialized');
    this.init();
  }

  init() {
    // Wait for page to load completely
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupExtension());
    } else {
      this.setupExtension();
    }
  }

  setupExtension() {
    console.log('Setting up extension...');
    
    // Check if we're on a LeetCode problem page
    if (!this.isLeetCodeProblemPage()) {
      console.log('Not on a LeetCode problem page');
      return;
    }

    console.log('On LeetCode problem page, adding button...');
    
    // Add summarize button to the page
    this.addSummarizeButton();
    
    // Listen for messages from popup/background
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'extractProblem') {
        this.extractProblemData().then(data => {
          sendResponse({ success: true, data });
        }).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true; // Keep message channel open for async response
      }
    });
  }

  addSummarizeButton() {
    console.log('Adding summarize button...');
    
    // Check if button already exists
    if (document.getElementById('leetcode-notion-btn')) {
      console.log('Button already exists');
      return;
    }
    
    // Try multiple strategies to find a good location
    let targetElement = null;
    
    // Strategy 1: Look for modern LeetCode selectors
    const selectors = [
      '[data-track-load="description_content"]',
      '.elfjS',
      '.css-1jqueqk',
      'div[data-cy="question-title"]',
      'h1',
      '.question-title',
      '.css-v3d350',
      '.question-content',
      '.content__u3I1',
      '.question__eK7p'
    ];
    
    for (const selector of selectors) {
      targetElement = document.querySelector(selector);
      if (targetElement) {
        console.log('Found target element with selector:', selector, targetElement);
        break;
      }
    }
    
    // Strategy 2: If no specific element found, use body as fallback
    if (!targetElement) {
      console.log('No specific target found, using body');
      targetElement = document.body;
    }

    const button = document.createElement('button');
    button.id = 'leetcode-notion-btn';
    button.className = 'leetcode-notion-summarize-btn';
    
    // Add inline styles to ensure visibility
    button.style.cssText = `
      background: #007acc;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin: 10px 0;
      z-index: 9999;
      position: relative;
    `;
    
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <path d="M2 3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3zm1 0v10h10V3H3z"/>
        <path d="M5 5h6v1H5V5zm0 2h6v1H5V7zm0 2h4v1H5V9z"/>
      </svg>
      Save to Notion
    `;
    
    button.addEventListener('click', () => this.handleSummarizeClick());
    console.log('Button created:', button);
    
    // Insert button near the title
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'leetcode-notion-container';
    buttonContainer.appendChild(button);
    console.log('Button container created:', buttonContainer);
    
    // Insert button with fixed positioning for visibility
    buttonContainer.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      background: rgba(255, 255, 255, 0.95);
      padding: 10px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    `;
    
    document.body.appendChild(buttonContainer);
    console.log('Button added with fixed positioning');
    
    // Verify button is in DOM
    setTimeout(() => {
      const insertedButton = document.getElementById('leetcode-notion-btn');
      console.log('Button verification - found in DOM:', !!insertedButton);
      if (insertedButton) {
        console.log('Button position:', insertedButton.getBoundingClientRect());
      }
    }, 100);
  }

  async handleSummarizeClick() {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    const button = document.getElementById('leetcode-notion-btn');
    const originalText = button.innerHTML;
    
    button.innerHTML = `
      <div class="spinner"></div>
      Processing...
    `;
    button.disabled = true;

    try {
      const problemData = await this.extractProblemData();
      console.log('Content script: Extracted problem data:', problemData);
      
      // Send to background script for processing
      console.log('Content script: Sending message to background...');
      chrome.runtime.sendMessage({
        action: 'processProblem',
        data: problemData
      }, (response) => {
        console.log('Content script: Received response:', response);
        if (chrome.runtime.lastError) {
          console.error('Chrome runtime error:', chrome.runtime.lastError);
          if (chrome.runtime.lastError.message.includes('Extension context invalidated')) {
            this.showError('Extension was reloaded. Please refresh this page and try again.');
          } else {
            this.showError('Extension communication error: ' + chrome.runtime.lastError.message);
          }
          button.innerHTML = originalText;
          button.disabled = false;
          this.isProcessing = false;
          return;
        }
        
        if (response && response.success) {
          button.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
            </svg>
            Saved!
          `;
          setTimeout(() => {
            button.innerHTML = originalText;
            button.disabled = false;
            this.isProcessing = false;
          }, 2000);
        } else {
          this.showError(response?.error || 'Failed to save to Notion');
          button.innerHTML = originalText;
          button.disabled = false;
          this.isProcessing = false;
        }
      });
    } catch (error) {
      this.showError(error.message);
      button.innerHTML = originalText;
      button.disabled = false;
      this.isProcessing = false;
    }
  }

  async extractProblemData() {
    const data = {
      url: window.location.href,
      timestamp: new Date().toISOString()
    };

    // Extract problem title and number with modern selectors
    const titleSelectors = [
      '[data-cy="question-title"]',
      'h1[class*="title"]',
      '.css-v3d350',
      'h1',
      '[class*="question-title"]',
      '.elfjS h1',
      '.css-1jqueqk h1',
      '[class*="text-title-large"]',
      '[class*="mr-2"]',
      'div[class*="flex"] h1',
      'div[class*="text-"] h1'
    ];
    
    let titleElement = null;
    for (const selector of titleSelectors) {
      titleElement = document.querySelector(selector);
      if (titleElement) {
        console.log('Found title element with selector:', selector, titleElement);
        break;
      }
    }
    
    if (titleElement) {
      const titleText = titleElement.textContent.trim();
      console.log('Raw title text:', titleText);
      const match = titleText.match(/^(\d+)\.\s*(.+)$/);
      if (match) {
        data.problemNumber = parseInt(match[1]);
        data.title = match[2];
      } else {
        data.title = titleText;
      }
      console.log('Extracted title:', data.title, 'Number:', data.problemNumber);
    } else {
      console.log('No title element found, trying URL extraction...');
      // Fallback: extract from URL
      const urlMatch = window.location.pathname.match(/\/problems\/([^\/]+)/);
      if (urlMatch) {
        data.title = urlMatch[1].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        console.log('Extracted title from URL:', data.title);
      } else {
        data.title = 'Unknown Problem';
        console.log('Could not extract title, using fallback');
      }
    }

    // Extract difficulty with modern selectors
    const difficultySelectors = [
      '[diff]',
      '.css-10o4wqw',
      '[data-cy="question-difficulty"]',
      '[class*="difficulty"]',
      '.text-difficulty-easy',
      '.text-difficulty-medium', 
      '.text-difficulty-hard'
    ];
    
    let difficultyElement = null;
    for (const selector of difficultySelectors) {
      difficultyElement = document.querySelector(selector);
      if (difficultyElement) break;
    }
    
    if (difficultyElement) {
      data.difficulty = difficultyElement.textContent.trim();
      console.log('Extracted difficulty:', data.difficulty);
    }

    // Extract tags with modern selectors
    const tagSelectors = [
      '[data-cy="topic-tag"]',
      '.css-1hky5w4',
      '[class*="topic-tag"]',
      '.tag',
      '[class*="badge"]'
    ];
    
    let tagElements = [];
    for (const selector of tagSelectors) {
      tagElements = document.querySelectorAll(selector);
      if (tagElements.length > 0) break;
    }
    
    if (tagElements.length > 0) {
      data.tags = Array.from(tagElements).map(tag => tag.textContent.trim());
      console.log('Extracted tags:', data.tags);
    }

    // Enhanced solution code extraction
    console.log('Attempting to extract solution code...');
    
    // Strategy 1: Monaco Editor (modern LeetCode)
    const monacoEditor = document.querySelector('.monaco-editor');
    if (monacoEditor) {
      console.log('Found Monaco editor');
      const textArea = monacoEditor.querySelector('textarea');
      if (textArea && textArea.value) {
        data.solutionCode = textArea.value;
        console.log('Extracted code from Monaco textarea:', data.solutionCode.substring(0, 100) + '...');
      } else {
        // Try to get from view lines
        const viewLines = monacoEditor.querySelectorAll('.view-line');
        if (viewLines.length > 0) {
          data.solutionCode = Array.from(viewLines)
            .map(line => line.textContent)
            .join('\n');
          console.log('Extracted code from Monaco view lines:', data.solutionCode.substring(0, 100) + '...');
        }
      }
    }
    
    // Strategy 2: CodeMirror (older LeetCode)
    if (!data.solutionCode) {
      const codeMirrorLines = document.querySelectorAll('.CodeMirror-code .CodeMirror-line');
      if (codeMirrorLines.length > 0) {
        data.solutionCode = Array.from(codeMirrorLines)
          .map(line => line.textContent)
          .join('\n');
        console.log('Extracted code from CodeMirror:', data.solutionCode.substring(0, 100) + '...');
      }
    }
    
    // Strategy 3: Direct textarea selectors
    if (!data.solutionCode) {
      const textAreaSelectors = [
        'textarea[data-cy="code-area"]',
        '#editor textarea',
        '.monaco-editor textarea',
        'textarea[class*="editor"]',
        'textarea[class*="code"]'
      ];
      
      for (const selector of textAreaSelectors) {
        const textarea = document.querySelector(selector);
        if (textarea && textarea.value) {
          data.solutionCode = textarea.value;
          console.log('Extracted code from textarea:', selector, data.solutionCode.substring(0, 100) + '...');
          break;
        }
      }
    }
    
    // Strategy 4: Try to find any code content
    if (!data.solutionCode) {
      const codeSelectors = [
        '.view-lines .view-line',
        '.monaco-editor .view-line',
        '[class*="code"] .view-line',
        '.editor-scrollable .view-line'
      ];
      
      for (const selector of codeSelectors) {
        const codeLines = document.querySelectorAll(selector);
        if (codeLines.length > 0) {
          data.solutionCode = Array.from(codeLines)
            .map(line => line.textContent)
            .join('\n');
          console.log('Extracted code from view lines:', selector, data.solutionCode.substring(0, 100) + '...');
          break;
        }
      }
    }
    
    if (!data.solutionCode) {
      console.log('No solution code found - user may need to write/paste code first');
      data.solutionCode = '// No code found - please make sure you have written your solution';
    }

    // Extract programming language
    const langSelector = document.querySelector('[data-cy="lang-select"]') ||
                        document.querySelector('.css-1et4s6c') ||
                        document.querySelector('#lang-select');
    
    if (langSelector) {
      data.language = langSelector.textContent.trim() || 
                     langSelector.value ||
                     'Unknown';
    }

    // Check if solution was submitted successfully
    const successElement = document.querySelector('.success') ||
                          document.querySelector('[data-e2e-locator="console-result"]');
    
    if (successElement && successElement.textContent.includes('Accepted')) {
      data.status = 'Accepted';
    }

    return data;
  }

  showError(message) {
    const notification = document.createElement('div');
    notification.className = 'leetcode-notion-error';
    notification.textContent = `Error: ${message}`;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }

  isLeetCodeProblemPage() {
    const url = window.location.href;
    console.log('Checking if LeetCode problem page:', url);
    const isLeetCode = url.includes('leetcode.com/problems/');
    console.log('Is LeetCode problem page:', isLeetCode);
    return isLeetCode;
  }
}

// Initialize the integration when the script loads
console.log('Initializing LeetCode Notion Integration...');
new LeetCodeNotionIntegration();
