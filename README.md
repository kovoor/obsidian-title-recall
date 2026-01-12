# Title Recall

An Obsidian plugin that displays the first heading or first line of content as the title in the file explorer and tabs.

## Features

- Shows the first H1 heading as the file title in the sidebar
- Falls back to first line of content if no heading exists
- Updates tab titles to match
- Optional: Show original filename in parentheses

## Installation

### From Obsidian Community Plugins

1. Open Obsidian Settings
2. Go to Community Plugins and disable Safe Mode
3. Click Browse and search for "Title Recall"
4. Install and enable the plugin

### Manual Installation

1. Download `main.js` and `manifest.json` from the latest release
2. Create a folder called `title-recall` in your vault's `.obsidian/plugins/` directory
3. Place the downloaded files in that folder
4. Reload Obsidian and enable the plugin in Settings → Community Plugins

## Settings

- **Show filename in parentheses**: When enabled, displays the original filename after the title. Example: `My Note Title (Untitled 1.md)`

## How It Works

Title Recall extracts titles in this priority order:

1. First H1 heading (`# Heading`)
2. Any heading (`## Heading`, `### Heading`, etc.)
3. First non-empty line of content
4. Falls back to the original filename

## Author

Jake Kovoor

## License

MIT
