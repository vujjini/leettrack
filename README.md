# LeetCode to Notion Chrome Extension

Automatically summarize and save your LeetCode solutions to Notion with AI-powered insights using Google's Gemini AI.

## Features

- **One-Click Save**: Add a "Save to Notion" button directly on LeetCode problem pages
- **AI-Powered Analysis**: Get detailed solution summaries, complexity analysis, and key insights
- **Smart Integration**: Automatically extracts problem details, your solution code, and metadata
- **Duplicate Detection**: Prevents saving the same problem multiple times
- **Customizable**: Configure what information to include and how to organize it

## Setup Instructions

### 1. Get API Keys

#### Gemini AI API Key
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Create a new API key
4. Copy the key for later use

#### Notion Integration Token
1. Go to [Notion Integrations](https://www.notion.so/my-integrations)
2. Click "New integration"
3. Give it a name (e.g., "LeetCode Solutions")
4. Select your workspace
5. Copy the "Internal Integration Token"

### 2. Set Up Notion Database (Optional)

The extension can auto-detect or create a database, but you can also create one manually:

1. Create a new database in Notion
2. Add these properties:
   - **Name** (Title)
   - **Problem #** (Number)
   - **Difficulty** (Select: Easy, Medium, Hard)
   - **Language** (Select)
   - **Status** (Select)
   - **Tags** (Multi-select)
   - **LeetCode URL** (URL)
   - **Date Solved** (Date)

3. Share the database with your integration:
   - Click "Share" on your database
   - Add your integration and give it edit permissions

### 3. Install the Extension

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (top right toggle)
4. Click "Load unpacked" and select the extension folder
5. The extension icon should appear in your toolbar

### 4. Configure the Extension

1. Click the extension icon in your toolbar
2. Enter your Gemini API key
3. Enter your Notion integration token
4. (Optional) Enter your Notion database ID
5. Click "Save Configuration"
6. Test the connection to ensure everything works

## Usage

### Basic Usage
1. Navigate to any LeetCode problem page
2. Write and test your solution
3. Click the "Save to Notion" button that appears on the page
4. The extension will automatically:
   - Extract problem details and your solution
   - Generate AI analysis using Gemini
   - Create a formatted page in your Notion database

### Advanced Features
- **Auto-save**: Enable automatic saving when you successfully submit a solution
- **Customization**: Choose what information to include (tags, description, etc.)
- **Batch Processing**: Save multiple solutions at once

## Generated Notion Page Structure

Each saved problem creates a structured Notion page with:

- **Problem Description**: Full problem statement
- **Solution Code**: Your implemented solution with syntax highlighting
- **AI Analysis**:
  - Solution summary and approach
  - Time and space complexity analysis
  - Key programming concepts used
  - Alternative approaches and optimizations
- **Personal Notes**: Space for your own reflections and learnings

## Troubleshooting

### Common Issues

**"API key not configured"**
- Ensure you've entered valid API keys in the extension settings
- Check that your Gemini API key has the necessary permissions

**"Failed to save to Notion"**
- Verify your Notion integration token is correct
- Make sure the integration has access to your workspace
- Check that the database exists and is shared with the integration

**"Problem already exists"**
- The extension detected a duplicate problem in your database
- You can manually save it anyway by updating the existing entry

**Extension button not appearing**
- Refresh the LeetCode page
- Ensure you're on a problem page (not the problems list)
- Check that the extension is enabled in Chrome

### Debug Mode
1. Open Chrome DevTools (F12)
2. Check the Console tab for error messages
3. Look for network errors in the Network tab

## Privacy & Security

- API keys are stored locally in Chrome's secure storage
- No data is sent to third-party servers except Gemini and Notion APIs
- Your code and solutions remain private between you, Google AI, and Notion

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

If you encounter issues or have feature requests:
1. Check the troubleshooting section above
2. Search existing GitHub issues
3. Create a new issue with detailed information

## Changelog

### v1.0.0
- Initial release
- Basic LeetCode problem extraction
- Gemini AI integration for solution analysis
- Notion API integration
- Chrome extension popup interface
- Duplicate detection
- Customizable preferences
