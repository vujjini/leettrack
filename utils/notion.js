// Notion API Integration for LeetCode Extension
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

  async testConnection() {
    try {
      await this.makeRequest('/users/me');
      return true;
    } catch (error) {
      throw new Error(`Connection test failed: ${error.message}`);
    }
  }

  async findOrCreateDatabase() {
    try {
      // If we have a database ID, verify it exists
      if (this.databaseId) {
        try {
          const database = await this.makeRequest(`/databases/${this.databaseId}`);
          return database;
        } catch (error) {
          console.warn('Configured database not found, will search for existing ones');
          this.databaseId = null;
        }
      }

      // Search for existing LeetCode databases
      const searchResults = await this.makeRequest('/search', 'POST', {
        query: 'LeetCode Solutions',
        filter: {
          value: 'database',
          property: 'object'
        }
      });

      // Look for a suitable database
      for (const result of searchResults.results) {
        if (result.title && result.title.some(t => 
          t.plain_text.toLowerCase().includes('leetcode') ||
          t.plain_text.toLowerCase().includes('coding') ||
          t.plain_text.toLowerCase().includes('problems')
        )) {
          this.databaseId = result.id;
          await chrome.storage.sync.set({ notionDatabaseId: this.databaseId });
          return result;
        }
      }

      // If no suitable database found, we'll need to create one
      // For now, return null and let the user create one manually
      return null;
    } catch (error) {
      console.error('Error finding database:', error);
      throw error;
    }
  }

  async createLeetCodePage(problemData, analysis) {
    if (!this.databaseId) {
      throw new Error('No database configured. Please set up a Notion database first.');
    }

    const pageData = {
      parent: {
        database_id: this.databaseId
      },
      properties: this.buildPageProperties(problemData),
      children: this.buildPageContent(problemData, analysis)
    };

    try {
      const page = await this.makeRequest('/pages', 'POST', pageData);
      return page;
    } catch (error) {
      console.error('Failed to create Notion page:', error);
      throw error;
    }
  }

  buildPageProperties(problemData) {
    const properties = {};

    // Title property (required)
    properties['Name'] = {
      title: [{
        text: {
          content: problemData.title || 'Untitled Problem'
        }
      }]
    };

    // Problem number
    if (problemData.number) {
      properties['Problem #'] = {
        number: problemData.number
      };
    }

    // Difficulty
    if (problemData.difficulty) {
      properties['Difficulty'] = {
        select: {
          name: problemData.difficulty
        }
      };
    }

    // Language
    if (problemData.language) {
      properties['Language'] = {
        select: {
          name: problemData.language
        }
      };
    }

    // Status
    if (problemData.status) {
      properties['Status'] = {
        select: {
          name: problemData.status
        }
      };
    }

    // Tags
    if (problemData.tags && problemData.tags.length > 0) {
      properties['Tags'] = {
        multi_select: problemData.tags.map(tag => ({ name: tag }))
      };
    }

    // URL
    if (problemData.url) {
      properties['LeetCode URL'] = {
        url: problemData.url
      };
    }

    // Date solved
    properties['Date Solved'] = {
      date: {
        start: new Date().toISOString().split('T')[0]
      }
    };

    return properties;
  }

  buildPageContent(problemData, analysis) {
    const blocks = [];

    // Problem description
    if (problemData.description) {
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{
            type: 'text',
            text: { content: 'Problem Description' }
          }]
        }
      });

      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{
            type: 'text',
            text: { content: problemData.description.substring(0, 2000) }
          }]
        }
      });
    }

    // Solution code
    if (problemData.solution) {
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{
            type: 'text',
            text: { content: 'Solution' }
          }]
        }
      });

      blocks.push({
        object: 'block',
        type: 'code',
        code: {
          language: this.getNotionLanguage(problemData.language),
          rich_text: [{
            type: 'text',
            text: { content: problemData.solution }
          }]
        }
      });
    }

    // AI Analysis
    if (analysis) {
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{
            type: 'text',
            text: { content: 'AI Analysis' }
          }]
        }
      });

      // Summary
      if (analysis.summary) {
        blocks.push({
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{
              type: 'text',
              text: { content: 'Summary' }
            }]
          }
        });

        blocks.push({
          object: 'block',
          type: 'paragraph',
          paragraph: {
            rich_text: [{
              type: 'text',
              text: { content: analysis.summary }
            }]
          }
        });
      }

      // Complexity
      if (analysis.timeComplexity || analysis.spaceComplexity) {
        blocks.push({
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{
              type: 'text',
              text: { content: 'Complexity Analysis' }
            }]
          }
        });

        if (analysis.timeComplexity) {
          blocks.push({
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: {
              rich_text: [{
                type: 'text',
                text: { content: `Time: ${analysis.timeComplexity}` }
              }]
            }
          });
        }

        if (analysis.spaceComplexity) {
          blocks.push({
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: {
              rich_text: [{
                type: 'text',
                text: { content: `Space: ${analysis.spaceComplexity}` }
              }]
            }
          });
        }
      }

      // Key insights
      if (analysis.keyInsights && analysis.keyInsights.length > 0) {
        blocks.push({
          object: 'block',
          type: 'heading_3',
          heading_3: {
            rich_text: [{
              type: 'text',
              text: { content: 'Key Insights' }
            }]
          }
        });

        analysis.keyInsights.forEach(insight => {
          blocks.push({
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: {
              rich_text: [{
                type: 'text',
                text: { content: insight }
              }]
            }
          });
        });
      }
    }

    // Personal notes section
    blocks.push({
      object: 'block',
      type: 'heading_2',
      heading_2: {
        rich_text: [{
          type: 'text',
          text: { content: 'Personal Notes' }
        }]
      }
    });

    blocks.push({
      object: 'block',
      type: 'paragraph',
      paragraph: {
        rich_text: [{
          type: 'text',
          text: { content: 'Add your personal notes and reflections here...' }
        }]
      }
    });

    return blocks;
  }

  getNotionLanguage(language) {
    const languageMap = {
      'JavaScript': 'javascript',
      'Python': 'python',
      'Python3': 'python',
      'Java': 'java',
      'C++': 'cpp',
      'C': 'c',
      'C#': 'csharp',
      'Go': 'go',
      'Rust': 'rust',
      'TypeScript': 'typescript',
      'Swift': 'swift',
      'Kotlin': 'kotlin',
      'Ruby': 'ruby',
      'PHP': 'php',
      'Scala': 'scala'
    };

    return languageMap[language] || 'plain text';
  }

  async checkForDuplicate(problemTitle, problemNumber) {
    if (!this.databaseId) {
      return null;
    }

    try {
      const query = {
        database_id: this.databaseId,
        filter: {
          or: [
            {
              property: 'Name',
              title: {
                contains: problemTitle
              }
            }
          ]
        }
      };

      if (problemNumber) {
        query.filter.or.push({
          property: 'Problem #',
          number: {
            equals: problemNumber
          }
        });
      }

      const results = await this.makeRequest('/databases/' + this.databaseId + '/query', 'POST', query);
      return results.results.length > 0 ? results.results[0] : null;
    } catch (error) {
      console.error('Error checking for duplicates:', error);
      return null;
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = NotionAPI;
} else {
  window.NotionAPI = NotionAPI;
}
