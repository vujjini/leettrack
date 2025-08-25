// LeetCode to Notion Extension Popup Script
class PopupController {
  constructor() {
    this.isSetup = false;
    this.settings = {};
    this.init();
  }

  async init() {
    // Load settings and initialize UI
    await this.loadSettings();
    this.setupEventListeners();
    this.updateUI();
    this.checkConnectionStatus();
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      if (response.success) {
        this.settings = response.data;
        this.isSetup = this.settings.hasGeminiKey && this.settings.hasNotionKey;
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  setupEventListeners() {
    // Settings form
    document.getElementById('saveSettings').addEventListener('click', () => this.saveSettings());
    document.getElementById('testConnection').addEventListener('click', () => this.testConnections());

    // Main interface
    document.getElementById('extractCurrent').addEventListener('click', () => this.extractCurrentProblem());

    // Preferences
    document.getElementById('autoSave').addEventListener('change', (e) => this.updatePreference('autoSave', e.target.checked));
    document.getElementById('includeTags').addEventListener('change', (e) => this.updatePreference('includeTags', e.target.checked));
    document.getElementById('includeDescription').addEventListener('change', (e) => this.updatePreference('includeDescription', e.target.checked));

    // Footer buttons
    document.getElementById('settingsBtn').addEventListener('click', () => this.showSettings());
    document.getElementById('helpBtn').addEventListener('click', () => this.showHelp());

    // Password visibility toggles
    document.querySelectorAll('.toggle-visibility').forEach(btn => {
      btn.addEventListener('click', (e) => this.togglePasswordVisibility(e.target.closest('button')));
    });

    // Auto-save form data
    ['geminiKey', 'notionKey', 'databaseId'].forEach(id => {
      const input = document.getElementById(id);
      input.addEventListener('input', () => this.saveFormData());
    });

    // Load saved form data
    this.loadFormData();
  }

  updateUI() {
    const setupSection = document.getElementById('setupSection');
    const mainInterface = document.getElementById('mainInterface');
    const statusText = document.getElementById('statusText');
    const statusDot = document.querySelector('.status-dot');

    if (this.isSetup) {
      setupSection.style.display = 'none';
      mainInterface.style.display = 'block';
      statusText.textContent = 'Connected';
      statusDot.className = 'status-dot connected';
      
      // Update preferences
      if (this.settings.preferences) {
        document.getElementById('autoSave').checked = this.settings.preferences.autoSave || false;
        document.getElementById('includeTags').checked = this.settings.preferences.includeTags !== false;
        document.getElementById('includeDescription').checked = this.settings.preferences.includeDescription !== false;
      }
    } else {
      setupSection.style.display = 'block';
      mainInterface.style.display = 'none';
      statusText.textContent = 'Setup Required';
      statusDot.className = 'status-dot error';
    }
  }

  async saveSettings() {
    const geminiKey = document.getElementById('geminiKey').value.trim();
    const notionKey = document.getElementById('notionKey').value.trim();
    const databaseId = document.getElementById('databaseId').value.trim();

    if (!geminiKey || !notionKey) {
      this.showNotification('Please enter both API keys', 'error');
      return;
    }

    this.showLoading('Saving configuration...');

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'saveSettings',
        settings: {
          geminiApiKey: geminiKey,
          notionApiKey: notionKey,
          notionDatabaseId: databaseId || null
        }
      });

      if (response.success) {
        await this.loadSettings();
        this.updateUI();
        this.showNotification('Configuration saved successfully!', 'success');
        this.clearFormData();
      } else {
        this.showNotification('Failed to save configuration', 'error');
      }
    } catch (error) {
      this.showNotification('Error saving configuration: ' + error.message, 'error');
    } finally {
      this.hideLoading();
    }
  }

  async testConnections() {
    this.showLoading('Testing connections...');

    try {
      const response = await chrome.runtime.sendMessage({ action: 'testConnections' });
      
      if (response.success) {
        const status = response.data;
        let message = 'Connection Test Results:\n';
        
        if (status.gemini.connected) {
          message += '✓ Gemini AI: Connected\n';
        } else {
          message += '✗ Gemini AI: ' + status.gemini.error + '\n';
        }
        
        if (status.notion.connected) {
          message += '✓ Notion: Connected';
        } else {
          message += '✗ Notion: ' + status.notion.error;
        }

        const isSuccess = status.gemini.connected && status.notion.connected;
        this.showNotification(message, isSuccess ? 'success' : 'error');
      } else {
        this.showNotification('Connection test failed', 'error');
      }
    } catch (error) {
      this.showNotification('Error testing connections: ' + error.message, 'error');
    } finally {
      this.hideLoading();
    }
  }

  async extractCurrentProblem() {
    this.showLoading('Extracting problem data...');

    try {
      // Get current active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab.url.includes('leetcode.com/problems/')) {
        this.showNotification('Please navigate to a LeetCode problem page', 'error');
        return;
      }

      // Send message to content script
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractProblem' });
      
      if (response.success) {
        // Process the problem data
        const processResponse = await chrome.runtime.sendMessage({
          action: 'processProblem',
          data: response.data
        });

        if (processResponse.success) {
          this.showNotification('Problem saved to Notion successfully!', 'success');
          this.addToRecentActivity(response.data.title);
        } else {
          this.showNotification('Failed to save to Notion: ' + processResponse.error, 'error');
        }
      } else {
        this.showNotification('Failed to extract problem data: ' + response.error, 'error');
      }
    } catch (error) {
      this.showNotification('Error: ' + error.message, 'error');
    } finally {
      this.hideLoading();
    }
  }

  async updatePreference(key, value) {
    try {
      const preferences = this.settings.preferences || {};
      preferences[key] = value;

      await chrome.runtime.sendMessage({
        action: 'saveSettings',
        settings: { preferences }
      });

      this.settings.preferences = preferences;
    } catch (error) {
      console.error('Failed to update preference:', error);
    }
  }

  async checkConnectionStatus() {
    if (!this.isSetup) return;

    try {
      const response = await chrome.runtime.sendMessage({ action: 'testConnections' });
      const statusDot = document.querySelector('.status-dot');
      const statusText = document.getElementById('statusText');

      if (response.success) {
        const status = response.data;
        const allConnected = status.gemini.connected && status.notion.connected;
        
        if (allConnected) {
          statusDot.className = 'status-dot connected';
          statusText.textContent = 'Connected';
        } else {
          statusDot.className = 'status-dot error';
          statusText.textContent = 'Connection Issues';
        }
      }
    } catch (error) {
      console.error('Status check failed:', error);
    }
  }

  showSettings() {
    const setupSection = document.getElementById('setupSection');
    const mainInterface = document.getElementById('mainInterface');
    
    setupSection.style.display = 'block';
    mainInterface.style.display = 'none';
  }

  showHelp() {
    chrome.tabs.create({
      url: 'https://github.com/your-repo/leetcode-notion-extension#readme'
    });
  }

  togglePasswordVisibility(button) {
    const targetId = button.dataset.target;
    const input = document.getElementById(targetId);
    
    if (input.type === 'password') {
      input.type = 'text';
      button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M13.359 11.238C15.06 9.72 16 8 16 8s-3-5.5-8-5.5a7.028 7.028 0 0 0-2.79.588l.77.771A5.944 5.944 0 0 1 8 3.5c2.12 0 3.879 1.168 5.168 2.457A13.134 13.134 0 0 1 14.828 8c-.058.087-.122.183-.195.288-.335.48-.83 1.12-1.465 1.755-.165.165-.337.328-.517.486l.708.709z"/>
          <path d="M11.297 9.176a3.5 3.5 0 0 0-4.474-4.474l.823.823a2.5 2.5 0 0 1 2.829 2.829l.822.822zm-2.943 1.299.822.822a3.5 3.5 0 0 1-4.474-4.474l.823.823a2.5 2.5 0 0 0 2.829 2.829z"/>
          <path d="M3.35 5.47c-.18.16-.353.322-.518.487A13.134 13.134 0 0 0 1.172 8l.195.288c.335.48.83 1.12 1.465 1.755C4.121 11.332 5.881 12.5 8 12.5c.716 0 1.39-.133 2.02-.36l.77.772A7.029 7.029 0 0 1 8 13.5C3 13.5 0 8 0 8s.939-1.721 2.641-3.238l.708.708zm10.296 8.884-12-12 .708-.708 12 12-.708.708z"/>
        </svg>
      `;
    } else {
      input.type = 'password';
      button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 2C4.5 2 1.5 4.5 0 8c1.5 3.5 4.5 6 8 6s6.5-2.5 8-6c-1.5-3.5-4.5-6-8-6zM8 12c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
        </svg>
      `;
    }
  }

  saveFormData() {
    const formData = {
      geminiKey: document.getElementById('geminiKey').value,
      notionKey: document.getElementById('notionKey').value,
      databaseId: document.getElementById('databaseId').value
    };
    localStorage.setItem('leetcode-notion-form', JSON.stringify(formData));
  }

  loadFormData() {
    const saved = localStorage.getItem('leetcode-notion-form');
    if (saved) {
      const formData = JSON.parse(saved);
      document.getElementById('geminiKey').value = formData.geminiKey || '';
      document.getElementById('notionKey').value = formData.notionKey || '';
      document.getElementById('databaseId').value = formData.databaseId || '';
    }
  }

  clearFormData() {
    localStorage.removeItem('leetcode-notion-form');
    document.getElementById('geminiKey').value = '';
    document.getElementById('notionKey').value = '';
    document.getElementById('databaseId').value = '';
  }

  addToRecentActivity(problemTitle) {
    const recentList = document.getElementById('recentList');
    const activityItem = document.createElement('div');
    activityItem.className = 'activity-item';
    activityItem.innerHTML = `
      <div class="activity-text">${problemTitle}</div>
      <div class="activity-time">${new Date().toLocaleTimeString()}</div>
    `;
    
    // Remove "No recent activity" message
    const noActivity = recentList.querySelector('.activity-text');
    if (noActivity && noActivity.textContent === 'No recent activity') {
      recentList.innerHTML = '';
    }
    
    recentList.insertBefore(activityItem, recentList.firstChild);
    
    // Keep only last 5 items
    while (recentList.children.length > 5) {
      recentList.removeChild(recentList.lastChild);
    }
  }

  showLoading(message) {
    const loadingSection = document.getElementById('loadingSection');
    const loadingText = document.getElementById('loadingText');
    const setupSection = document.getElementById('setupSection');
    const mainInterface = document.getElementById('mainInterface');
    
    loadingText.textContent = message;
    loadingSection.style.display = 'flex';
    setupSection.style.display = 'none';
    mainInterface.style.display = 'none';
  }

  hideLoading() {
    const loadingSection = document.getElementById('loadingSection');
    loadingSection.style.display = 'none';
    this.updateUI();
  }

  showNotification(message, type = 'info') {
    // Remove existing notifications
    document.querySelectorAll('.notification').forEach(n => n.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 5000);
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
