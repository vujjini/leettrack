// Gemini AI Integration for LeetCode Solution Analysis
class GeminiAPI {
  constructor() {
    this.apiKey = null;
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
  }

  async initialize() {
    const result = await chrome.storage.sync.get(['geminiApiKey']);
    this.apiKey = result.geminiApiKey;
    return !!this.apiKey;
  }

  async setApiKey(apiKey) {
    this.apiKey = apiKey;
    await chrome.storage.sync.set({ geminiApiKey: apiKey });
  }

  async analyzeSolution(problemData) {
    if (!this.apiKey) {
      throw new Error('Gemini API key not configured');
    }

    const prompt = this.buildAnalysisPrompt(problemData);
    
    try {
      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Gemini API error: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!generatedText) {
        throw new Error('No response generated from Gemini');
      }

      return this.parseAnalysisResponse(generatedText);
    } catch (error) {
      console.error('Gemini API error:', error);
      throw error;
    }
  }

  buildAnalysisPrompt(problemData) {
    return `
Analyze this LeetCode solution and provide a structured summary:

**Problem:** ${problemData.title || 'Unknown'}
**Difficulty:** ${problemData.difficulty || 'Unknown'}
**Language:** ${problemData.language || 'Unknown'}

**Problem Description:**
${problemData.description || 'No description available'}

**Solution Code:**
\`\`\`${problemData.language?.toLowerCase() || 'text'}
${problemData.solution || 'No solution code available'}
\`\`\`

Please provide a comprehensive analysis in the following JSON format:

{
  "summary": "A concise 2-3 sentence summary of the solution approach",
  "keyInsights": [
    "Key insight 1",
    "Key insight 2",
    "Key insight 3"
  ],
  "timeComplexity": "O(n) - with brief explanation",
  "spaceComplexity": "O(1) - with brief explanation",
  "concepts": [
    "Data structure or algorithm concept 1",
    "Data structure or algorithm concept 2"
  ],
  "alternativeApproaches": [
    "Brief description of alternative approach 1",
    "Brief description of alternative approach 2"
  ],
  "strengths": [
    "What's good about this solution"
  ],
  "improvements": [
    "Potential improvements or optimizations"
  ]
}

Focus on:
1. Clear explanation of the algorithm/approach
2. Time and space complexity analysis
3. Key programming concepts used
4. Alternative solutions or optimizations
5. Learning points for interview preparation

Respond only with valid JSON.`;
  }

  parseAnalysisResponse(response) {
    try {
      // Clean up the response to extract JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const analysis = JSON.parse(jsonMatch[0]);
      
      // Validate required fields
      const requiredFields = ['summary', 'keyInsights', 'timeComplexity', 'spaceComplexity', 'concepts'];
      for (const field of requiredFields) {
        if (!analysis[field]) {
          analysis[field] = field === 'summary' ? 'Analysis not available' : [];
        }
      }

      return analysis;
    } catch (error) {
      console.error('Failed to parse Gemini response:', error);
      
      // Return a fallback analysis
      return {
        summary: 'AI analysis temporarily unavailable. Please check your API configuration.',
        keyInsights: ['Manual review recommended'],
        timeComplexity: 'To be analyzed',
        spaceComplexity: 'To be analyzed',
        concepts: ['Review required'],
        alternativeApproaches: [],
        strengths: [],
        improvements: []
      };
    }
  }

  async testConnection() {
    if (!this.apiKey) {
      throw new Error('API key not configured');
    }

    try {
      const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: 'Hello, this is a test. Please respond with "Connection successful".'
            }]
          }]
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'API connection failed');
      }

      return true;
    } catch (error) {
      throw new Error(`Connection test failed: ${error.message}`);
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GeminiAPI;
} else {
  window.GeminiAPI = GeminiAPI;
}
