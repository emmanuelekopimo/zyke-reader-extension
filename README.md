# Zyke Reader - Chrome Extension

A lightweight reader extension for Zyke.social posts. Extracts post content and displays it in a beautiful, theme-matched floating widget.

## Features

✨ **Dark Theme UI** - Matches Zyke's design with cyan accent (#2bb4f1)
🎯 **Zyke Posts Only** - Automatically detects and works on Zyke post pages
📖 **Content Extraction** - Displays post title, author, and body text
🎵 **Audio Player UI** - Styled controls for text-to-speech (placeholder)
🖱️ **Draggable Widget** - Move the reader anywhere on the page
📱 **Responsive** - Adapts to mobile and desktop screens
⌨️ **Keyboard Accessible** - Tab navigation and close with Escape

## Project Structure

```
zyke_reader-extension/
├── manifest.json              # Chrome extension manifest (Manifest V3)
├── README.md                  # This file
├── src/
│   ├── content.js             # Content script - detects posts and injects widget
│   ├── widget.js              # Widget logic - UI interactions, dragging, audio controls
│   ├── extractors.js          # Page content extraction utilities
│   └── styles/
│       └── widget.css         # Widget styling (dark theme)
└── assets/
    └── icons/                 # Extension icons (16x48x128px)
```

## Installation & Testing

### 1. Load the Extension in Chrome

1. Open **Chrome** and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right)
3. Click **"Load unpacked"**
4. Select the `zyke_reader-extension` folder
5. The extension will appear in your extensions list

### 2. Test the Extension

1. Visit a Zyke post: [https://zyke.social/z/career/p/157/...](https://zyke.social/z/career/p/157/job-security-is-a-myth-company-loyalty-is-a-relic-the-only-real-safety-net-building-something-only-you-can-build)
2. The reader widget should appear in the **bottom-right corner**
3. You can:
   - **Read** the extracted post content
   - **Minimize** with the `-` button
   - **Close** with the `✕` button
   - **Drag** the widget by its header
   - Interact with audio player controls (UI only, no audio yet)

### 3. Debug

Open Chrome DevTools (F12 or Ctrl+Shift+I) on any Zyke post page:

- **Console tab**: Check for any error messages from the content script
- **Sources tab**: Set breakpoints in `widget.js` or `content.js`
- **Elements tab**: Inspect the `#zyke-reader-widget-container` element

## Features Breakdown

### Widget Header
- **Title**: "📖 Zyke Reader" (styled in cyan)
- **Controls**: Minimize and Close buttons
- **Draggable**: Click and drag the header to reposition

### Content Area
- **Post Title**: Extracted from page's `<h1>` element
- **Author**: Extracted from the post meta section
- **Post Body**: Main text content, scrollable if long

### Audio Player Section (UI Only - Placeholder)
Currently styled but non-functional. Planned features:

- **Play/Pause**: Will trigger text-to-speech in future update
- **Progress Bar**: Will show playback position
- **Speed Control**: Adjustable 0.5x – 2.0x (slider + display)
- **Volume Control**: Volume slider with icon
- **Time Display**: Current time indicator

## Zyke Theme Integration

The widget uses Zyke's color scheme:

```css
--zyke-accent-color: #2bb4f1         /* Cyan primary */
--zyke-upvote-color: rgb(0, 220, 60) /* Green */
--zyke-downvote-color: #ff6600       /* Orange */
--zyke-bg: #191a1c                   /* Very dark background */
--zyke-card-bg: #1a1a1a              /* Slightly lighter card bg */
--zyke-border: #3e5561               /* Border/separator color */
--zyke-text: #c2c5c7                 /* Light text */
--zyke-text-muted: #999              /* Muted text */
```

Icons from **Bootstrap Icons** library for consistency.

## Content Extraction

The extension extracts from Zyke's post structure:

| Element | Selector | Extracted As |
|---------|----------|--------------|
| Post Title | `h1` | `title` |
| Post Body | `.post_body` | `content` |
| Author | `a[rel="author"]` | `author` |
| URL | `window.location.href` | `url` |

*Note: Currently extracts text only. Images, comments, and metadata are not included.*

## Future Enhancements

- [ ] **Text-to-Speech**: Implement Web Speech API for audio generation
- [ ] **Backend Integration**: Save reading history, preferences
- [ ] **Multiple Pages**: Support for LinkedIn, Medium, Reddit, etc.
- [ ] **Themes**: Light mode, custom color schemes
- [ ] **Reading Stats**: Word count, estimated reading time
- [ ] **Annotations**: Highlight, bookmark, take notes
- [ ] **Export**: Save posts as PDF or text files
- [ ] **Firefox Support**: Extend to Firefox browser

## Known Limitations

- ⚠️ Audio player is **UI only** — no actual playback or TTS yet
- ⚠️ **Zyke posts only** — doesn't work on other social media sites
- ⚠️ **Text extraction only** — ignores images, embedded media, comments
- ⚠️ **Chrome only** — not yet compatible with Firefox, Edge, Safari

## Troubleshooting

### Widget doesn't appear
- ✓ Make sure you're on a Zyke post page (URL contains `zyke.social/z/`)
- ✓ Check Chrome DevTools console for errors
- ✓ Reload the page (Ctrl+R)
- ✓ Check that the extension is enabled in `chrome://extensions/`

### Widget appears but content is missing
- ✓ The page might not have loaded fully — wait a moment
- ✓ The post structure might have changed — check DevTools Elements tab
- ✓ Open DevTools console and run: `window.ZykeExtractors.isValidZykePost()`

### Styling looks broken
- ✓ Check that Bootstrap Icons CDN is loading (look for warning in console)
- ✓ Clear Chrome cache (Settings > Privacy > Clear browsing data)
- ✓ Reload the extension in `chrome://extensions/`

## Development Notes

### To modify the widget styling:
Edit `src/styles/widget.css`

### To change the widget HTML:
Edit the `WIDGET_HTML` constant in `src/widget.js`

### To add new extractors:
Add methods to `window.ZykeExtractors` in `src/extractors.js`

### To change content detection:
Edit the `isZykePost()` function in `src/content.js`

## License

MIT License - Feel free to modify and distribute.

## Support

For issues or questions, feel free to open an issue or submit a pull request.

---

**Status**: Alpha v0.1.0 — UI complete, TTS pending
