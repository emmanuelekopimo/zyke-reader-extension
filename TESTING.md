# Quick Start - Testing the Extension

## Step 1: Load the Extension in Chrome

1. Open Chrome browser
2. Navigate to: **chrome://extensions/**
3. Enable **Developer mode** (toggle switch in top-right corner)
4. Click **"Load unpacked"** button
5. Select the `zyke_reader-extension` folder
6. The extension will load - you should see it in your extensions list

## Step 2: Test on a Zyke Post

1. Visit a Zyke career post:
   - **[Test URL: https://zyke.social/z/career/p/157/job-security-is-a-myth-company-loyalty-is-a-relic-the-only-real-safety-net-building-something-only-you-can-build](https://zyke.social/z/career/p/157/job-security-is-a-myth-company-loyalty-is-a-relic-the-only-real-safety-net-building-something-only-you-can-build)**

2. **Look for the reader widget in the bottom-right corner** of the page
   - Should have a cyan header bar with "📖 Zyke Reader" title
   - Dark background matching Zyke's theme

## Step 3: Test Widget Features

### ✓ Content Display
- Post title should appear
- Post author should appear
- Post body text should be readable and scrollable

### ✓ Widget Controls
- **Minimize** (`-` button): Collapse widget to header only
- **Close** (`✕` button): Hide the widget
- **Drag header**: Click and drag the header to move widget around

### ✓ Audio Player UI (Placeholder)
- Play/Pause button (no audio will play yet)
- Progress bar and time display
- Speed slider (0.5x – 2.0x)
- Volume slider (0–100%)

## Step 4: Debug Issues

If the widget doesn't appear:

1. **Open Chrome DevTools** (F12 or Ctrl+Shift+I)
2. Go to **Console** tab and look for errors
3. Check that the page contains `.post_full` element
4. Run this command in console:
   ```javascript
   document.querySelector('.post_full')
   ```
   Should return the post element, not null

### Common Console Commands

```javascript
// Check if post was detected
window.ZykeExtractors.isValidZykePost()

// Get extracted post content
window.ZykeExtractors.extractZykePost()

// Get word count
window.ZykeExtractors.getWordCount("sample text here")

// Calculate reading time
window.ZykeExtractors.calculateReadingTime("sample text here")
```

## Step 5: Reload After Changes

If you modify any files:

1. Go back to `chrome://extensions/`
2. Find "Zyke Reader" extension
3. Click the **Reload** button (circular arrow icon)
4. Revisit the test URL to see changes

## Expected Visual

```
┌─────────────────────────────────┐
│ 📖 Zyke Reader          − ✕     │ ← Header (Cyan #2bb4f1)
├─────────────────────────────────┤
│ Job security is a myth...       │
│ by ifiokambrose                 │ ← Post Meta
│                                 │
│ The New Safety Net: Why...      │ ← Post Body (Scrollable)
│                                 │
│ The script has flipped...       │
│                                 │
├─────────────────────────────────┤
│ Text-to-Speech Audio (Coming)   │
│ ▶ ▬▬▬▬▬▬▬▬▬ 0:00               │ ← Play/Progress
│ Speed: ════════ 1.0x            │ ← Speed Control
│ 🔊 ════════════════               │ ← Volume Control
└─────────────────────────────────┘
```

## Troubleshooting Checklist

- [ ] Chrome is up to date
- [ ] Developer mode is enabled in chrome://extensions/
- [ ] Extension shows no errors in chrome://extensions/ page
- [ ] You're on a Zyke post (URL contains `zyke.social/z/`)
- [ ] Console shows no JavaScript errors (F12 > Console tab)
- [ ] Widget is visible in bottom-right corner
- [ ] Dragging and minimizing work

## Next Steps

- ✨ Implement actual text-to-speech (Web Speech API)
- 🎨 Add light mode theme
- 📱 Test on mobile
- 🔗 Add more content extractors for other page types
- 💾 Implement save/history features

---

**Need Help?**
Check the console for specific error messages and the manifest.json for syntax issues.
