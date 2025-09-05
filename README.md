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


