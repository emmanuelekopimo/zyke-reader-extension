# 🧪 Testing the Zyke Reader Extension - Step by Step

## ✅ Pre-Flight Checklist

Before testing, confirm:
- [ ] You have Chrome/Chromium browser installed
- [ ] Extension folder is at: `c:\fun-projects\zyke_reader-extension`
- [ ] manifest.json exists and is valid
- [ ] src/content.js exists with ~500 lines

---

## 🔧 Setup: Load Extension in Chrome

### Step 1: Open Extensions Page
1. Open Chrome
2. Type in address bar: `chrome://extensions/`
3. Press Enter

### Step 2: Enable Developer Mode
- Look at top-right corner of the page
- Toggle **"Developer mode"** to ON (blue switch)
- You should now see "Load unpacked" button

### Step 3: Load the Extension
1. Click **"Load unpacked"**
2. Navigate to: `c:\fun-projects\zyke_reader-extension`
3. Click **"Select Folder"**
4. You should see "Zyke Reader" extension appear in the list with a blue icon

---

## 🧪 Test 1: Widget Appears on Zyke Post

### Step 4: Navigate to a Zyke Post
1. Go to: https://zyke.social/
2. Find any post in the feed (look for `.post_full` elements)
3. Click on a post to open it in full view

### Step 5: Check for Widget
**Look at the bottom-right corner of the page**

✅ **Expected**: Cyan widget with header "📖 Zyke Reader"
- Header bar should be cyan (#2bb4f1)
- Contains minimize (−) and close (✕) buttons
- Shows post title, author, and body text
- Has audio player UI below content

❌ **If widget is missing**: Open console (F12) and report any errors you see

### Step 6: Check Console Logs
1. Press **F12** to open Developer Tools
2. Click **Console** tab
3. Look for messages:
   ```
   Zyke Reader content script loaded
   ✓ Zyke post detected, initializing widget...
   Extracted post data: {type: 'zyke_post', title: '...', ...}
   ✓ Zyke Reader widget initialized
   ```

---

## 🧪 Test 2: Widget Interactivity

If widget appears, test:

### Button Tests
1. **Minimize Button (−)**
   - Click the minus button in top-right
   - Content should hide, only header visible
   - Click again to expand

2. **Close Button (✕)**
   - Click the X button
   - Widget should disappear from page
   - Refresh page to restore it

### Drag Test
1. Click and hold on the widget header
2. Drag it around the screen
3. Release - it should stay in new position

### Content Display Test
- [ ] Post title displays correctly
- [ ] Post author name shows
- [ ] Post body text appears
- [ ] Text is readable (dark theme)

### Audio Player UI Test
- [ ] Play button (▶) visible
- [ ] Progress bar visible
- [ ] Volume control visible
- [ ] Playback speed control visible
- [ ] Time display (0:00) visible

---

## 🐛 Troubleshooting

### Problem: Widget doesn't appear
**Solution 1: Reload the extension**
1. Go back to `chrome://extensions/`
2. Find "Zyke Reader"
3. Click the **Reload** button (circular arrow)
4. Go back to Zyke post page
5. Press **Ctrl+R** to refresh the page

**Solution 2: Check if it's a Zyke post**
- Widget only appears on pages with `.post_full` elements
- Check console - should say "✓ Zyke post detected"
- If you see "✗ Not a Zyke post page", you're on the wrong page

**Solution 3: Check console for errors**
1. Press **F12**
2. Go to **Console** tab
3. Look for red error messages
4. Report the exact error text

### Problem: Styling looks wrong
- Colors might not match if Zyke website CSS changed
- Check if text is readable
- Report screenshot if needed

### Problem: Buttons don't work
- Minimize/Close buttons are functional in this version
- Audio controls are UI-only (no audio functionality yet)

---

## 📋 Test Report Template

When testing, note:

```
Browser: [Chrome/Edge/Brave]
Zyke URL tested: [full URL]
Widget appears: [YES/NO]
Console shows ✓ messages: [YES/NO]
Errors in console: [NONE/describe]
Buttons work: [YES/NO/NOT TESTED]
Dragging works: [YES/NO/NOT TESTED]
Content displays: [YES/NO/NOT TESTED]
Overall status: [WORKING/NEEDS FIX]
```

---

## 🎯 Success Criteria

Extension is **WORKING** when:
- ✅ Widget appears on bottom-right of Zyke posts
- ✅ Console shows "✓ Zyke Reader widget initialized"
- ✅ Post content (title, author, body) displays correctly
- ✅ Buttons (minimize, close) are clickable
- ✅ Widget can be dragged

Extension has **ISSUES** if:
- ❌ Widget doesn't appear at all
- ❌ Console shows JavaScript errors
- ❌ Buttons don't respond to clicks
- ❌ Content doesn't display
- ❌ Page layout is broken

---

## 📞 Report Back

After testing, tell me:
1. Did the widget appear?
2. What messages did you see in the console?
3. Did the buttons work?
4. Any issues or errors?

Then I can either mark the task complete or debug further! 🚀
