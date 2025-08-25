// Gemini AI Integration
class GeminiAPI {
  constructor() {
    this.apiKey = null;
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
  }

  async initialize() {
    const result = await chrome.storage.sync.get(['geminiApiKey']);
    console.log('Gemini initialize - storage result:', result);
    this.apiKey = result.geminiApiKey;
    console.log('Gemini initialize - API key exists:', !!this.apiKey);
    return !!this.apiKey;
  }

  async setApiKey(apiKey) {
    console.log('Gemini setApiKey called with:', apiKey ? 'API key provided' : 'No API key');
    this.apiKey = apiKey;
    await chrome.storage.sync.set({ geminiApiKey: apiKey });
    console.log('Gemini API key saved to storage');
  }

  async testConnection() {
    console.log('Testing Gemini connection, API key exists:', !!this.apiKey);
    if (!this.apiKey) {
      throw new Error('API key not configured');
    }
    try {
      const testUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;
      const response = await fetch(testUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'Hello, this is a test.' }] }]
        })
      });
      console.log('Gemini API response status:', response.status);
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Gemini API error response:', errorData);
        throw new Error(errorData.error?.message || `HTTP ${response.status}: API connection failed`);
      }
      console.log('Gemini API test successful');
      return true;
    } catch (error) {
      console.error('Gemini connection test error:', error);
      throw new Error(`Connection test failed: ${error.message}`);
    }
  }

  async analyzeSolution(problemData) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const prompt = `Please analyze this LeetCode solution and provide a detailed analysis in JSON format.

Problem: ${problemData.title || 'Unknown Problem'}
Solution Code:
${problemData.solutionCode || 'No code provided'}

Please respond with ONLY a valid JSON object containing:
{
  "summary": "Brief summary of the solution approach and algorithm used",
  "timeComplexity": "Big O time complexity (e.g., O(n), O(log n), etc.)",
  "spaceComplexity": "Big O space complexity (e.g., O(1), O(n), etc.)",
  "keyInsights": ["insight 1", "insight 2", "insight 3"]
}`;
    
    console.log('Sending analysis request to Gemini...');
    console.log('Problem data:', { title: problemData.title, hasCode: !!problemData.solutionCode });
    
    try {
      const analysisUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`;
      const response = await fetch(analysisUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { 
            temperature: 0.3,
            maxOutputTokens: 1024,
            topP: 0.8,
            topK: 40
          }
        })
      });

      console.log('Gemini API response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Gemini API error details:', errorData);
        throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      console.log('Gemini API raw response:', data);
      
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      console.log('Extracted text from Gemini:', text);
      
      if (!text) {
        console.error('No text received from Gemini API');
        throw new Error('No analysis text received from Gemini');
      }
      
      try {
        // Try to extract JSON from the response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const analysisResult = JSON.parse(jsonMatch[0]);
          console.log('Successfully parsed analysis:', analysisResult);
          return analysisResult;
        } else {
          console.error('No JSON found in Gemini response:', text);
          // Create analysis from plain text if no JSON
          return {
            summary: text.substring(0, 200) + '...',
            timeComplexity: 'Analysis unavailable',
            spaceComplexity: 'Analysis unavailable', 
            keyInsights: ['See summary for details']
          };
        }
      } catch (parseError) {
        console.error('Failed to parse Gemini JSON response:', parseError, 'Text:', text);
        return {
          summary: text.substring(0, 200) + '...',
          timeComplexity: 'Parse error',
          spaceComplexity: 'Parse error',
          keyInsights: ['Failed to parse analysis']
        };
      }
    } catch (error) {
      console.error('Gemini analysis error:', error);
      throw error;
    }
  }
}

// Notion API Integration
class NotionAPI {
  constructor() {
    this.apiKey = null;
    this.baseUrl = 'https://api.notion.com/v1';
    this.version = '2022-06-28';
    this.databaseId = null;
  }

  async initialize() {
    const result = await chrome.storage.sync.get(['notionApiKey', 'notionDatabaseId']);
    this.apiKey = result.notionApiKey;
    this.databaseId = result.notionDatabaseId;
    return !!this.apiKey;
  }

  async setCredentials(apiKey, databaseId = null) {
    this.apiKey = apiKey;
    this.databaseId = databaseId;
    await chrome.storage.sync.set({ 
      notionApiKey: apiKey,
      notionDatabaseId: databaseId 
    });
  }

  async testConnection() {
    if (!this.apiKey) {
      throw new Error('API key not configured');
    }

    try {
      const response = await fetch(`${this.baseUrl}/users/me`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Notion-Version': this.version
        }
      });

      if (!response.ok) {
        throw new Error('API connection failed');
      }
      return true;
    } catch (error) {
      throw new Error(`Connection test failed: ${error.message}`);
    }
  }

  async findOrCreateDatabase() {
    try {
      console.log('Searching for existing LeetCode databases...');
      
      // Search for existing LeetCode databases
      const searchResults = await this.makeRequest('/search', 'POST', {
        query: 'LeetCode',
        filter: {
          value: 'database',
          property: 'object'
        }
      });

      console.log('Search results:', searchResults);

      // Look for a suitable database
      if (searchResults.results && searchResults.results.length > 0) {
        for (const result of searchResults.results) {
          console.log('Checking database:', result.title);
          if (result.title && result.title.some(t => 
            t.plain_text.toLowerCase().includes('leetcode') ||
            t.plain_text.toLowerCase().includes('coding') ||
            t.plain_text.toLowerCase().includes('problems') ||
            t.plain_text.toLowerCase().includes('solution')
          )) {
            console.log('Found suitable database:', result.id);
            this.databaseId = result.id;
            await chrome.storage.sync.set({ notionDatabaseId: this.databaseId });
            return result;
          }
        }
      }

      console.log('No suitable database found');
      return null;
    } catch (error) {
      console.error('Error finding database:', error);
      throw error;
    }
  }

  async makeRequest(endpoint, method = 'GET', body = null) {
    if (!this.apiKey) {
      throw new Error('Notion API key not configured');
    }

    const headers = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Notion-Version': this.version,
      'Content-Type': 'application/json'
    };

    const config = {
      method,
      headers
    };

    if (body) {
      config.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, config);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Notion API error: ${errorData.message || response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Notion API request failed:', error);
      throw error;
    }
  }

  async checkForDuplicate(problemTitle, problemNumber) {
    return null; // Simplified for now
  }

  async createLeetCodePage(problemData, analysis) {
    if (!this.databaseId) {
      console.log('No database ID configured, attempting to find or create database...');
      try {
        await this.findOrCreateDatabase();
      } catch (error) {
        console.error('Failed to find/create database:', error);
        throw new Error('No database configured. Please set up a Notion database first or enter a database ID in the extension settings.');
      }
    }

    if (!this.databaseId) {
      throw new Error('No database configured. Please set up a Notion database first or enter a database ID in the extension settings.');
    }

    // Ensure required properties exist in the database
    await this.ensureRequiredProperties();

    const pageData = {
      parent: { database_id: this.databaseId },
      properties: {
        'Name': {
          title: [{ text: { content: problemData.title || 'Untitled Problem' } }]
        }
      },
      children: []
    };

    // Add optional properties - try both select and rich_text formats for compatibility
    if (problemData.problemNumber) {
      pageData.properties['Problem #'] = { 
        rich_text: [{ text: { content: problemData.problemNumber.toString() } }]
      };
    }
    
    if (problemData.difficulty) {
      // Try select first, fallback to rich_text if database expects that
      pageData.properties['Difficulty'] = { 
        rich_text: [{ text: { content: problemData.difficulty } }]
      };
    }
    
    if (problemData.language) {
      pageData.properties['Language'] = { 
        rich_text: [{ text: { content: problemData.language } }]
      };
    }
    
    if (problemData.tags && problemData.tags.length > 0) {
      pageData.properties['Tags'] = {
        rich_text: [{ text: { content: problemData.tags.join(', ') } }]
      };
    }
    
    if (problemData.url) {
      pageData.properties['LeetCode URL'] = { url: problemData.url };
    }
    
    pageData.properties['Date Solved'] = { date: { start: new Date().toISOString().split('T')[0] } };
    
    if (problemData.status) {
      pageData.properties['Status'] = { 
        rich_text: [{ text: { content: problemData.status } }]
      };
    }

    // Add AI analysis properties if available
    if (analysis) {
      if (analysis.summary) {
        pageData.properties['AI Summary'] = {
          rich_text: [{ text: { content: analysis.summary } }]
        };
      }
      
      if (analysis.timeComplexity) {
        pageData.properties['Time Complexity'] = {
          rich_text: [{ text: { content: analysis.timeComplexity } }]
        };
      }
      
      if (analysis.spaceComplexity) {
        pageData.properties['Space Complexity'] = {
          rich_text: [{ text: { content: analysis.spaceComplexity } }]
        };
      }
    }

    // Add content blocks
    if (problemData.solutionCode) {
      pageData.children.push({
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ type: 'text', text: { content: 'Solution Code' } }]
        }
      });
      
      pageData.children.push({
        object: 'block',
        type: 'code',
        code: {
          language: this.getCodeLanguage(problemData.language),
          rich_text: [{ type: 'text', text: { content: problemData.solutionCode } }]
        }
      });
    }

    // Add AI analysis content blocks
    if (analysis) {
      if (analysis.summary) {
        pageData.children.push({
          object: 'block',
          type: 'heading_2',
          heading_2: {
            rich_text: [{ type: 'text', text: { content: 'AI Analysis Summary' } }]
          }
        });
        
        pageData.children.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [{ type: 'text', text: { content: analysis.summary } }]
          }
        });
      }
      
      if (analysis.keyInsights && analysis.keyInsights.length > 0) {
        pageData.children.push({
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: 'Key Insights' } }]
          }
        });
        
        analysis.keyInsights.forEach(insight => {
          pageData.children.push({
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: {
              rich_text: [{ type: 'text', text: { content: insight } }]
            }
          });
        });
      }
      
      if (analysis.timeComplexity || analysis.spaceComplexity) {
        pageData.children.push({
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{ type: 'text', text: { content: 'Complexity Analysis' } }]
          }
        });
        
        if (analysis.timeComplexity) {
          pageData.children.push({
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [
                { type: 'text', text: { content: 'Time Complexity: ' }, annotations: { bold: true } },
                { type: 'text', text: { content: analysis.timeComplexity } }
              ]
            }
          });
        }
        
        if (analysis.spaceComplexity) {
          pageData.children.push({
            object: 'block',
            type: 'paragraph',
            paragraph: {
              rich_text: [
                { type: 'text', text: { content: 'Space Complexity: ' }, annotations: { bold: true } },
                { type: 'text', text: { content: analysis.spaceComplexity } }
              ]
            }
          });
        }
      }
    }

    try {
      const response = await fetch(`${this.baseUrl}/pages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Notion-Version': this.version,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(pageData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Notion API error: ${errorData.message}`);
      }

      return await response.json();
    } catch (error) {
      throw error;
    }
  }

  async ensureRequiredProperties() {
    if (!this.databaseId) return;
    
    try {
      // Get current database schema
      const response = await fetch(`${this.baseUrl}/databases/${this.databaseId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Notion-Version': this.version
        }
      });
      
      if (!response.ok) return; // Skip if we can't read the database
      
      const database = await response.json();
      const existingProperties = Object.keys(database.properties);
      
      console.log('Existing database properties:', existingProperties);
      
      // Define required properties
      const requiredProperties = {
        'Problem #': { number: {} },
        'Difficulty': { 
          select: { 
            options: [
              { name: 'Easy', color: 'green' },
              { name: 'Medium', color: 'yellow' },
              { name: 'Hard', color: 'red' }
            ]
          }
        },
        'Language': { 
          select: { 
            options: [
              { name: 'Python', color: 'blue' },
              { name: 'JavaScript', color: 'yellow' },
              { name: 'Java', color: 'orange' },
              { name: 'C++', color: 'purple' },
              { name: 'C', color: 'gray' },
              { name: 'Go', color: 'blue' },
              { name: 'Rust', color: 'brown' }
            ]
          }
        },
        'Status': { 
          select: { 
            options: [
              { name: 'Accepted', color: 'green' },
              { name: 'Wrong Answer', color: 'red' },
              { name: 'Time Limit Exceeded', color: 'orange' },
              { name: 'Runtime Error', color: 'red' }
            ]
          }
        },
        'Tags': { multi_select: {} },
        'LeetCode URL': { url: {} },
        'Date Solved': { date: {} },
        'AI Summary': { rich_text: {} },
        'Time Complexity': { rich_text: {} },
        'Space Complexity': { rich_text: {} }
      };
      
      // Find missing properties
      const missingProperties = {};
      for (const [propName, propConfig] of Object.entries(requiredProperties)) {
        if (!existingProperties.includes(propName)) {
          missingProperties[propName] = propConfig;
        }
      }
      
      // Add missing properties if any
      if (Object.keys(missingProperties).length > 0) {
        console.log('Adding missing properties:', Object.keys(missingProperties));
        
        const updateResponse = await fetch(`${this.baseUrl}/databases/${this.databaseId}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Notion-Version': this.version,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            properties: missingProperties
          })
        });
        
        if (updateResponse.ok) {
          console.log('Successfully added missing properties to database');
        } else {
          console.log('Failed to add properties, but continuing anyway');
        }
      }
    } catch (error) {
      console.log('Could not ensure properties, but continuing:', error.message);
    }
  }

  getCodeLanguage(language) {
    if (!language) return 'plain text';
    
    const languageMap = {
      'python': 'python',
      'javascript': 'javascript',
      'java': 'java',
      'c++': 'c++',
      'c': 'c',
      'go': 'go',
      'rust': 'rust',
      'typescript': 'typescript',
      'swift': 'swift',
      'kotlin': 'kotlin',
      'scala': 'scala',
      'ruby': 'ruby',
      'php': 'php'
    };
    
    return languageMap[language.toLowerCase()] || 'plain text';
  }
}

// Background Service Worker for LeetCode to Notion Extension
class BackgroundService {
  constructor() {
    this.geminiAPI = null;
    this.notionAPI = null;
    this.init();
  }

  init() {
    this.geminiAPI = new GeminiAPI();
    this.notionAPI = new NotionAPI();

    // Set up message listeners
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      console.log('Background: Received message:', request.action, 'from:', sender.tab?.url);
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });

    // Handle extension installation
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === 'install') {
        this.handleInstall();
      }
    });
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'processProblem':
          const result = await this.processProblem(request.data);
          sendResponse({ success: true, data: result });
          break;

        case 'testConnections':
          const connectionStatus = await this.testConnections();
          sendResponse({ success: true, data: connectionStatus });
          break;

        case 'saveSettings':
          await this.saveSettings(request.settings);
          sendResponse({ success: true });
          break;

        case 'getSettings':
          const settings = await this.getSettings();
          sendResponse({ success: true, data: settings });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background service error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async processProblem(problemData) {
    try {
      // Initialize APIs
      await this.geminiAPI.initialize();
      await this.notionAPI.initialize();

      // Check for duplicates
      const existingPage = await this.notionAPI.checkForDuplicate(
        problemData.title, 
        problemData.number
      );

      if (existingPage) {
        throw new Error('This problem already exists in your Notion database');
      }

      // Get AI analysis
      let analysis = null;
      try {
        analysis = await this.geminiAPI.analyzeSolution(problemData);
      } catch (error) {
        console.warn('AI analysis failed, proceeding without it:', error);
        analysis = {
          summary: 'AI analysis unavailable',
          keyInsights: [],
          timeComplexity: 'Not analyzed',
          spaceComplexity: 'Not analyzed',
          concepts: []
        };
      }

      // Create Notion page
      const notionPage = await this.notionAPI.createLeetCodePage(problemData, analysis);

      // Log success
      console.log('Successfully processed problem:', problemData.title);

      return {
        notionPageUrl: notionPage.url,
        analysis: analysis
      };

    } catch (error) {
      console.error('Error processing problem:', error);
      throw error;
    }
  }

  async testConnections() {
    console.log('Background: testConnections called');
    const status = {
      gemini: { connected: false, error: null },
      notion: { connected: false, error: null }
    };

    // Test Gemini connection
    try {
      console.log('Background: Initializing Gemini API...');
      await this.geminiAPI.initialize();
      console.log('Background: Testing Gemini connection...');
      await this.geminiAPI.testConnection();
      status.gemini.connected = true;
      console.log('Background: Gemini connection successful');
    } catch (error) {
      console.error('Background: Gemini connection failed:', error);
      status.gemini.error = error.message;
    }

    // Test Notion connection
    try {
      await this.notionAPI.initialize();
      await this.notionAPI.testConnection();
      status.notion.connected = true;
    } catch (error) {
      status.notion.error = error.message;
    }

    return status;
  }

  async saveSettings(settings) {
    console.log('Background: saveSettings called with:', settings);
    const toSave = {};

    if (settings.geminiApiKey) {
      console.log('Background: Saving Gemini API key...');
      await this.geminiAPI.setApiKey(settings.geminiApiKey);
    }

    if (settings.notionApiKey) {
      console.log('Background: Saving Notion credentials...');
      await this.notionAPI.setCredentials(
        settings.notionApiKey, 
        settings.notionDatabaseId
      );
    }

    if (settings.preferences) {
      toSave.preferences = settings.preferences;
    }

    if (Object.keys(toSave).length > 0) {
      await chrome.storage.sync.set(toSave);
    }
    
    console.log('Background: Settings saved successfully');
  }

  async getSettings() {
    const result = await chrome.storage.sync.get([
      'geminiApiKey',
      'notionApiKey', 
      'notionDatabaseId',
      'preferences'
    ]);

    return {
      hasGeminiKey: !!result.geminiApiKey,
      hasNotionKey: !!result.notionApiKey,
      notionDatabaseId: result.notionDatabaseId,
      preferences: result.preferences || {
        autoSave: false,
        includeTags: true,
        includeDescription: true
      }
    };
  }

  async handleInstall() {
    // Set default preferences
    const defaultPreferences = {
      autoSave: false,
      includeTags: true,
      includeDescription: true,
      summaryStyle: 'detailed'
    };

    await chrome.storage.sync.set({
      preferences: defaultPreferences
    });

    // Open welcome page
    chrome.tabs.create({
      url: chrome.runtime.getURL('popup/welcome.html')
    });
  }

  // Utility method to handle CORS issues
  async makeExternalRequest(url, options) {
    try {
      const response = await fetch(url, options);
      return response;
    } catch (error) {
      console.error('External request failed:', error);
      throw error;
    }
  }
}

// Initialize the background service
new BackgroundService();
