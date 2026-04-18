/**
 * Content Script for Zyke Reader Extension - Manifest V3
 * Detects Zyke posts and injects the reader widget with floating UI
 */

(function () {
  "use strict";

  // ============================================
  // CONFIGURATION
  // ============================================
  const TTS_API_BASE_URL = "http://localhost:3000/api/tts";
  const TTS_DEFAULT_VOICE = "nova";

  // Widget state
  let state = {
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    playbackRate: 1,
    isDragging: false,
    startX: 0,
    startY: 0,
    startLeft: 0,
    startTop: 0,
    isLoadingAudio: false,
  };

  // ============================================
  // CONTENT EXTRACTORS
  // ============================================
  const ZykeExtractors = {
    extractZykePost() {
      const postElement = document.querySelector(".post_full");
      if (!postElement) return null;

      const titleElement = postElement.querySelector("h1");
      const title = titleElement
        ? titleElement.textContent.trim()
        : "Untitled Post";

      const bodyElement = postElement.querySelector(".post_body");
      let content = "";
      if (bodyElement) {
        content = bodyElement.innerText.trim();
      }

      const authorElement = postElement.querySelector('a[rel="author"]');
      const author = authorElement
        ? authorElement.textContent.trim()
        : "Unknown";

      const communityElement = postElement.querySelector('a[href*="/z/"]');
      const community = communityElement
        ? communityElement.textContent.trim()
        : "";

      const timeElement = postElement.querySelector("time");
      const timestamp = timeElement
        ? timeElement.getAttribute("datetime")
        : new Date().toISOString();

      const url = window.location.href;

      return {
        type: "zyke_post",
        title,
        content,
        author,
        community,
        timestamp,
        url,
        extractedAt: new Date().toISOString(),
      };
    },

    isValidZykePost() {
      const postElement = document.querySelector(".post_full");
      const bodyElement = postElement
        ? postElement.querySelector(".post_body")
        : null;
      return !!(postElement && bodyElement);
    },
  };

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================
  function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return minutes + ":" + (secs < 10 ? "0" : "") + secs;
  }

  /**
   * Fetch audio from TTS backend
   */
  async function fetchAudioFromTTS(text) {
    try {
      state.isLoadingAudio = true;
      const response = await fetch(TTS_API_BASE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text,
          voice: TTS_DEFAULT_VOICE,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `TTS Error: ${response.status}`);
      }

      const audioBlob = await response.blob();
      console.log(
        `✓ Audio fetched successfully (${audioBlob.size} bytes, ${audioBlob.type})`,
      );
      return audioBlob;
    } catch (error) {
      console.error("Error fetching audio from TTS:", error);
      throw error;
    } finally {
      state.isLoadingAudio = false;
    }
  }

  /**
   * Play audio from blob
   */
  function playAudioBlob(audioBlob, audioPlayer) {
    const audioUrl = URL.createObjectURL(audioBlob);
    audioPlayer.src = audioUrl;
    audioPlayer.play().catch((error) => {
      console.error("Error playing audio:", error);
    });
  }

  // ============================================
  // WIDGET CODE
  // ============================================
  const ZykeReaderWidget = (function () {
    const WIDGET_HTML = `
      <div class="zyke-widget-header">
        <h2 class="zyke-widget-title">📖 Zyke Reader</h2>
        <div class="zyke-widget-controls">
          <button class="zyke-widget-btn" id="zyke-minimize-btn" title="Minimize" aria-label="Minimize reader">
            <i class="bi bi-dash-lg">−</i>
          </button>
          <button class="zyke-widget-btn" id="zyke-close-btn" title="Close" aria-label="Close reader">
            <i class="bi bi-x-lg">✕</i>
          </button>
        </div>
      </div>

      <div class="zyke-widget-content">
        <h3 class="zyke-widget-post-title" id="zyke-post-title">Loading post...</h3>
        <div class="zyke-widget-post-meta">
          <span id="zyke-post-author">by Unknown</span>
        </div>
        <p class="zyke-widget-post-body" id="zyke-post-body">Extracting content...</p>
      </div>

      <div class="zyke-widget-audio-section">
        <div class="zyke-widget-generate-section">
          <button class="zyke-widget-generate-btn-large" id="zyke-generate-btn" title="Generate Audio from Post" aria-label="Generate audio from text">
            <span class="zyke-generate-icon">🎤</span>
            <span class="zyke-generate-text">Generate Audio</span>
          </button>
          <p class="zyke-generate-hint" id="zyke-generate-hint">Click to generate and listen to this post</p>
        </div>

        <div class="zyke-widget-player" id="zyke-player-section" style="display: none;">
          <div class="zyke-widget-player-controls">
            <button class="zyke-widget-play-btn" id="zyke-play-btn" title="Play/Pause" aria-label="Play or pause audio">
              <span>▶</span>
            </button>
            <div class="zyke-widget-progress-container">
              <div class="zyke-widget-progress-bar" id="zyke-progress-bar">
                <div class="zyke-widget-progress-fill" id="zyke-progress-fill"></div>
              </div>
              <span class="zyke-widget-time" id="zyke-time">0:00</span>
            </div>
          </div>

          <div class="zyke-widget-speed-control">
            <label class="zyke-widget-speed-label">Speed:</label>
            <input type="range" class="zyke-widget-speed-slider" id="zyke-speed-slider" 
                   min="0.5" max="2" step="0.25" value="1" aria-label="Playback speed">
            <span class="zyke-widget-speed-value" id="zyke-speed-value">1.0x</span>
          </div>

          <div class="zyke-widget-volume-control">
            <span class="zyke-widget-volume-icon">🔊</span>
            <input type="range" class="zyke-widget-volume-slider" id="zyke-volume-slider" 
                   min="0" max="100" step="1" value="100" aria-label="Volume">
          </div>
        </div>

        <audio class="zyke-widget-audio-element" id="zyke-audio-player" crossorigin="anonymous"></audio>
      </div>
    `;

    function init(container, postData) {
      if (!container) return;

      const widget = document.createElement("div");
      widget.className = "zyke-reader-widget";
      widget.innerHTML = WIDGET_HTML;
      container.appendChild(widget);

      populatePostData(widget, postData);
      attachEventListeners(widget);
      makeDraggable(widget);

      console.log("✓ Zyke Reader widget initialized");
    }

    function populatePostData(widget, postData) {
      if (!postData) {
        widget.querySelector("#zyke-post-body").textContent = "No content found.";
        return;
      }

      widget.querySelector("#zyke-post-title").textContent =
        postData.title || "Untitled Post";
      widget.querySelector("#zyke-post-author").textContent =
        `by ${postData.author || "Unknown"}`;
      widget.querySelector("#zyke-post-body").textContent =
        postData.content || "No content found.";
    }

    function attachEventListeners(widget) {
      const closeBtn = widget.querySelector("#zyke-close-btn");
      const minimizeBtn = widget.querySelector("#zyke-minimize-btn");
      const generateBtn = widget.querySelector("#zyke-generate-btn");
      const playBtn = widget.querySelector("#zyke-play-btn");
      const progressBar = widget.querySelector("#zyke-progress-bar");
      const speedSlider = widget.querySelector("#zyke-speed-slider");
      const volumeSlider = widget.querySelector("#zyke-volume-slider");
      const audioPlayer = widget.querySelector("#zyke-audio-player");
      const playerSection = widget.querySelector("#zyke-player-section");
      const generateSection = widget.querySelector(".zyke-widget-generate-section");
      const generateHint = widget.querySelector("#zyke-generate-hint");

      // Close button
      if (closeBtn) {
        closeBtn.addEventListener("click", function () {
          widget.style.display = "none";
        });
      }

      // Generate Audio button - Main entry point
      if (generateBtn) {
        generateBtn.addEventListener("click", async function () {
          if (state.isLoadingAudio) {
            console.log("Audio is still generating...");
            return;
          }

          try {
            const postBody = widget.querySelector("#zyke-post-body");
            const textContent = postBody.textContent;

            if (!textContent || textContent.trim().length === 0) {
              console.error("No text content to read aloud");
              generateHint.textContent = "No text content to read";
              return;
            }

            const icon = generateBtn.querySelector(".zyke-generate-icon");
            const text = generateBtn.querySelector(".zyke-generate-text");
            generateBtn.disabled = true;
            generateBtn.classList.add("loading");
            icon.textContent = "⏳";
            text.textContent = "Generating...";
            generateHint.textContent = "Generating audio, please wait...";

            console.log("Starting audio generation...");

            const audioBlob = await fetchAudioFromTTS(textContent);

            if (generateSection) generateSection.style.display = "none";
            if (playerSection) playerSection.style.display = "flex";

            playAudioBlob(audioBlob, audioPlayer);

            state.isPlaying = true;
            generateBtn.classList.remove("loading");
            generateBtn.disabled = false;
            icon.textContent = "✓";
            text.textContent = "Generated";

            console.log("✓ Audio generated and playing");

            setTimeout(() => {
              icon.textContent = "🎤";
              text.textContent = "Generate Again";
            }, 3000);
          } catch (error) {
            console.error("Error generating audio:", error);
            generateBtn.classList.remove("loading");
            generateBtn.disabled = false;
            const icon = generateBtn.querySelector(".zyke-generate-icon");
            const text = generateBtn.querySelector(".zyke-generate-text");
            icon.textContent = "❌";
            text.textContent = "Error";
            generateHint.textContent = `Error: ${error.message}`;

            setTimeout(() => {
              icon.textContent = "🎤";
              text.textContent = "Generate Audio";
              generateHint.textContent = "Click to generate and listen to this post";
            }, 3000);
          }
        });
      }

      // Minimize button
      if (minimizeBtn) {
        minimizeBtn.addEventListener("click", function () {
          widget.classList.toggle("minimized");
        });
      }

      // Play/Pause button
      if (playBtn) {
        playBtn.addEventListener("click", async function () {
          if (!audioPlayer.src) {
            console.log("No audio loaded yet");
            return;
          }

          if (!state.isPlaying) {
            audioPlayer.play().catch((error) => {
              console.error("Error playing audio:", error);
            });
          } else {
            audioPlayer.pause();
          }
        });
      }

      // Progress bar
      if (progressBar) {
        progressBar.addEventListener("click", function (e) {
          if (!audioPlayer.duration) {
            console.log("Audio not loaded yet");
            return;
          }

          const rect = progressBar.getBoundingClientRect();
          const percent = (e.clientX - rect.left) / rect.width;
          const time = percent * audioPlayer.duration;

          audioPlayer.currentTime = Math.max(
            0,
            Math.min(time, audioPlayer.duration),
          );
          console.log(`Seeking to ${(percent * 100).toFixed(1)}%`);
        });
      }

      // Speed slider
      if (speedSlider) {
        speedSlider.addEventListener("input", function (e) {
          state.playbackRate = parseFloat(e.target.value);
          const speedValue = widget.querySelector("#zyke-speed-value");
          if (speedValue) {
            speedValue.textContent = state.playbackRate.toFixed(2) + "x";
          }

          if (audioPlayer && audioPlayer.readyState > 0) {
            audioPlayer.playbackRate = state.playbackRate;
          }

          console.log("Speed changed to:", state.playbackRate + "x");
        });
      }

      // Volume slider
      if (volumeSlider) {
        volumeSlider.addEventListener("input", function (e) {
          state.volume = parseInt(e.target.value) / 100;

          if (audioPlayer) {
            audioPlayer.volume = state.volume;
          }

          console.log("Volume changed to:", Math.round(state.volume * 100) + "%");
        });
      }

      // Audio element events
      if (audioPlayer) {
        audioPlayer.addEventListener("play", function () {
          console.log("✓ Audio playback started");
          state.isPlaying = true;
          if (playBtn) {
            playBtn.classList.add("playing");
            playBtn.innerHTML = "<span>⏸</span>";
          }
        });

        audioPlayer.addEventListener("pause", function () {
          console.log("✓ Audio playback paused");
          state.isPlaying = false;
          if (playBtn && !audioPlayer.ended) {
            playBtn.classList.remove("playing");
            playBtn.innerHTML = "<span>▶</span>";
          }
        });

        audioPlayer.addEventListener("ended", function () {
          console.log("✓ Audio playback ended");
          state.isPlaying = false;
          state.currentTime = 0;
          if (playBtn) {
            playBtn.classList.remove("playing");
            playBtn.innerHTML = "<span>▶</span>";
          }
          const progressFill = widget.querySelector("#zyke-progress-fill");
          if (progressFill) {
            progressFill.style.width = "0%";
          }
        });

        audioPlayer.addEventListener("timeupdate", function () {
          const timeEl = widget.querySelector("#zyke-time");
          if (timeEl) {
            timeEl.textContent = formatTime(audioPlayer.currentTime);
          }

          const progressFill = widget.querySelector("#zyke-progress-fill");
          if (progressFill && audioPlayer.duration) {
            const percent =
              (audioPlayer.currentTime / audioPlayer.duration) * 100;
            progressFill.style.width = percent + "%";
          }
        });

        audioPlayer.addEventListener("loadedmetadata", function () {
          state.duration = audioPlayer.duration;
          console.log("✓ Audio loaded - duration:", formatTime(state.duration));

          audioPlayer.volume = state.volume;
          audioPlayer.playbackRate = state.playbackRate;
        });

        audioPlayer.addEventListener("error", function () {
          console.error("Audio playback error:", audioPlayer.error);
          state.isPlaying = false;
          if (playBtn) {
            playBtn.classList.remove("playing");
            playBtn.innerHTML = "<span>▶</span>";
          }
        });
      }
    }

    function makeDraggable(widget) {
      const header = widget.querySelector(".zyke-widget-header");
      if (!header) return;

      header.style.cursor = "grab";

      header.addEventListener("mousedown", function (e) {
        if (e.target.closest("button")) return;

        state.isDragging = true;
        state.startX = e.clientX;
        state.startY = e.clientY;
        state.startLeft = widget.offsetLeft;
        state.startTop = widget.offsetTop;

        widget.classList.add("dragging");
        header.style.cursor = "grabbing";

        function onMouseMove(moveEvent) {
          if (!state.isDragging) return;

          const deltaX = moveEvent.clientX - state.startX;
          const deltaY = moveEvent.clientY - state.startY;

          widget.style.left = state.startLeft + deltaX + "px";
          widget.style.top = state.startTop + deltaY + "px";
          widget.style.right = "auto";
          widget.style.bottom = "auto";
        }

        function onMouseUp() {
          state.isDragging = false;
          widget.classList.remove("dragging");
          header.style.cursor = "grab";
          document.removeEventListener("mousemove", onMouseMove);
          document.removeEventListener("mouseup", onMouseUp);
        }

        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
      });
    }

    return {
      init: init,
    };
  })();

  // ============================================
  // CSS STYLES
  // ============================================
  function injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
      :root {
        --zyke-accent-color: #2bb4f1;
        --zyke-upvote-color: rgb(0, 220, 60);
        --zyke-downvote-color: #ff6600;
        --zyke-bg: #191a1c;
        --zyke-card-bg: #1a1a1a;
        --zyke-border: #3e5561;
        --zyke-text: #c2c5c7;
        --zyke-text-muted: #999;
      }

      #zyke-reader-widget-container {
        all: revert;
      }

      .zyke-reader-widget {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 400px;
        max-height: 600px;
        background-color: var(--zyke-card-bg);
        border: 1px solid var(--zyke-border);
        border-radius: 0;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
        display: flex;
        flex-direction: column;
        z-index: 10000;
        font-family: system-ui, -apple-system, "Inter", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif;
        color: var(--zyke-text);
        line-height: 1.5;
        font-size: 14px;
      }

      .zyke-reader-widget * {
        box-sizing: border-box;
      }

      .zyke-widget-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        border-bottom: 1px solid var(--zyke-border);
        background-color: var(--zyke-bg);
      }

      .zyke-widget-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--zyke-accent-color);
        margin: 0;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .zyke-widget-controls {
        display: flex;
        gap: 8px;
      }

      .zyke-widget-btn {
        background: none;
        border: none;
        color: var(--zyke-accent-color);
        cursor: pointer;
        font-size: 16px;
        padding: 4px 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: opacity 0.2s ease;
      }

      .zyke-widget-btn:hover {
        opacity: 0.7;
      }

      .zyke-widget-btn:active {
        opacity: 0.5;
      }

      .zyke-widget-content {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        background-color: var(--zyke-card-bg);
      }

      .zyke-widget-content::-webkit-scrollbar {
        width: 6px;
      }

      .zyke-widget-content::-webkit-scrollbar-track {
        background: transparent;
      }

      .zyke-widget-content::-webkit-scrollbar-thumb {
        background-color: var(--zyke-border);
        border-radius: 3px;
      }

      .zyke-widget-post-title {
        font-size: 15px;
        font-weight: 600;
        margin: 0 0 12px 0;
        color: var(--zyke-text);
        line-height: 1.4;
      }

      .zyke-widget-post-meta {
        font-size: 12px;
        color: var(--zyke-text-muted);
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid var(--zyke-border);
      }

      .zyke-widget-post-body {
        font-size: 13px;
        line-height: 1.6;
        color: var(--zyke-text);
        white-space: pre-wrap;
        word-wrap: break-word;
        margin: 0;
      }

      .zyke-widget-audio-section {
        border-top: 1px solid var(--zyke-border);
        padding: 16px;
        background-color: var(--zyke-bg);
      }

      .zyke-widget-generate-section {
        display: flex;
        flex-direction: column;
        gap: 12px;
        align-items: center;
        text-align: center;
      }

      .zyke-widget-generate-btn-large {
        width: 100%;
        padding: 24px 20px;
        background: linear-gradient(135deg, var(--zyke-accent-color) 0%, #1fa8e0 100%);
        color: white;
        border: none;
        border-radius: 6px;
        font-size: 16px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        box-shadow: 0 4px 12px rgba(43, 180, 241, 0.3);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .zyke-generate-icon {
        font-size: 32px;
        display: block;
      }

      .zyke-generate-text {
        display: block;
        font-size: 14px;
      }

      .zyke-widget-generate-btn-large:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 6px 16px rgba(43, 180, 241, 0.4);
        background: linear-gradient(135deg, #1fa8e0 0%, #1898d0 100%);
      }

      .zyke-widget-generate-btn-large:active:not(:disabled) {
        transform: translateY(0);
        box-shadow: 0 2px 8px rgba(43, 180, 241, 0.3);
      }

      .zyke-widget-generate-btn-large:disabled {
        opacity: 0.7;
        cursor: not-allowed;
      }

      .zyke-widget-generate-btn-large.loading {
        animation: pulse 1.5s ease-in-out infinite;
      }

      @keyframes pulse {
        0%, 100% {
          box-shadow: 0 4px 12px rgba(43, 180, 241, 0.3);
        }
        50% {
          box-shadow: 0 4px 24px rgba(43, 180, 241, 0.6);
        }
      }

      .zyke-generate-hint {
        font-size: 12px;
        color: var(--zyke-text-muted);
        margin: 0;
        font-style: italic;
      }

      .zyke-widget-player {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .zyke-widget-player-controls {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        background-color: var(--zyke-card-bg);
        border: 1px solid var(--zyke-border);
        border-radius: 0;
      }

      .zyke-widget-play-btn {
        background: none;
        border: none;
        color: var(--zyke-accent-color);
        cursor: pointer;
        font-size: 20px;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.2s ease;
      }

      .zyke-widget-play-btn:hover {
        color: var(--zyke-upvote-color);
      }

      .zyke-widget-play-btn.playing {
        color: var(--zyke-upvote-color);
      }

      .zyke-widget-progress-container {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .zyke-widget-progress-bar {
        flex: 1;
        height: 4px;
        background-color: var(--zyke-border);
        border-radius: 2px;
        cursor: pointer;
        position: relative;
      }

      .zyke-widget-progress-fill {
        height: 100%;
        background-color: var(--zyke-accent-color);
        border-radius: 2px;
        width: 0%;
        transition: width 0.1s linear;
      }

      .zyke-widget-time {
        font-size: 11px;
        color: var(--zyke-text-muted);
        min-width: 40px;
        text-align: right;
      }

      .zyke-widget-speed-control {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        background-color: var(--zyke-card-bg);
        border: 1px solid var(--zyke-border);
        border-radius: 0;
      }

      .zyke-widget-speed-label {
        font-size: 11px;
        color: var(--zyke-text-muted);
        min-width: 40px;
      }

      .zyke-widget-speed-slider {
        flex: 1;
        height: 4px;
        background-color: var(--zyke-border);
        border-radius: 2px;
        cursor: pointer;
        appearance: none;
        -webkit-appearance: none;
        outline: none;
      }

      .zyke-widget-speed-slider::-webkit-slider-thumb {
        appearance: none;
        -webkit-appearance: none;
        width: 12px;
        height: 12px;
        background-color: var(--zyke-accent-color);
        border-radius: 50%;
        cursor: pointer;
        transition: background-color 0.2s ease;
      }

      .zyke-widget-speed-slider::-webkit-slider-thumb:hover {
        background-color: var(--zyke-upvote-color);
      }

      .zyke-widget-speed-slider::-moz-range-thumb {
        width: 12px;
        height: 12px;
        background-color: var(--zyke-accent-color);
        border: none;
        border-radius: 50%;
        cursor: pointer;
        transition: background-color 0.2s ease;
      }

      .zyke-widget-speed-slider::-moz-range-thumb:hover {
        background-color: var(--zyke-upvote-color);
      }

      .zyke-widget-speed-value {
        font-size: 11px;
        color: var(--zyke-accent-color);
        min-width: 35px;
        text-align: right;
        font-weight: 600;
      }

      .zyke-widget-volume-control {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        background-color: var(--zyke-card-bg);
        border: 1px solid var(--zyke-border);
        border-radius: 0;
      }

      .zyke-widget-volume-icon {
        font-size: 16px;
        color: var(--zyke-accent-color);
      }

      .zyke-widget-volume-slider {
        flex: 1;
        height: 4px;
        background-color: var(--zyke-border);
        border-radius: 2px;
        cursor: pointer;
        appearance: none;
        -webkit-appearance: none;
        outline: none;
      }

      .zyke-widget-volume-slider::-webkit-slider-thumb {
        appearance: none;
        -webkit-appearance: none;
        width: 12px;
        height: 12px;
        background-color: var(--zyke-accent-color);
        border-radius: 50%;
        cursor: pointer;
        transition: background-color 0.2s ease;
      }

      .zyke-widget-volume-slider::-webkit-slider-thumb:hover {
        background-color: var(--zyke-upvote-color);
      }

      .zyke-widget-volume-slider::-moz-range-thumb {
        width: 12px;
        height: 12px;
        background-color: var(--zyke-accent-color);
        border: none;
        border-radius: 50%;
        cursor: pointer;
        transition: background-color 0.2s ease;
      }

      .zyke-widget-volume-slider::-moz-range-thumb:hover {
        background-color: var(--zyke-upvote-color);
      }

      .zyke-widget-audio-element {
        display: none;
      }

      .zyke-reader-widget.minimized {
        max-height: 50px;
      }

      .zyke-reader-widget.minimized .zyke-widget-content,
      .zyke-reader-widget.minimized .zyke-widget-audio-section {
        display: none;
      }

      .zyke-reader-widget.dragging {
        cursor: grabbing;
        opacity: 0.95;
      }

      @media (max-width: 768px) {
        .zyke-reader-widget {
          width: calc(100% - 20px);
          max-height: 70vh;
          right: 10px;
          bottom: 10px;
        }
      }

      @media (max-width: 480px) {
        .zyke-reader-widget {
          width: calc(100% - 16px);
          max-height: 60vh;
          right: 8px;
          bottom: 8px;
        }

        .zyke-widget-header {
          padding: 10px 12px;
        }

        .zyke-widget-content {
          padding: 12px;
        }

        .zyke-widget-audio-section {
          padding: 12px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // ============================================
  // INITIALIZATION
  // ============================================
  function isZykePost() {
    const postElement = document.querySelector(".post_full");
    return !!postElement;
  }

  function injectWidget() {
    const body = document.body;
    if (!body) return;

    // Avoid injecting multiple times
    if (document.getElementById("zyke-reader-widget-container")) {
      return;
    }

    const container = document.createElement("div");
    container.id = "zyke-reader-widget-container";
    body.appendChild(container);

    const postData = ZykeExtractors.extractZykePost();
    console.log("Extracted post data:", postData);

    ZykeReaderWidget.init(container, postData);
  }

  function initialize() {
    console.log("Zyke Reader content script loaded");

    if (isZykePost()) {
      console.log("✓ Zyke post detected, initializing widget...");
      injectStyles();
      injectWidget();
    } else {
      console.log("✗ Not a Zyke post page");
    }
  }

  // Start initialization
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="1.75">1.75x</option>
            <option value="2">2.0x</option>
          </select>
        </div>

        <audio class="zyke-audio-element" id="zyke-audio-player" crossorigin="anonymous"></audio>
      </div>
    `;

    function init(container, postData) {
      if (!container) return;

      const widget = document.createElement("div");
      widget.className = "zyke-audio-player-wrapper";
      widget.innerHTML = WIDGET_HTML;
      container.appendChild(widget);

      attachEventListeners(widget);

      console.log("✓ Zyke Reader audio player initialized");
    }

    function attachEventListeners(widget) {
      const playBtn = widget.querySelector("#zyke-play-btn");
      const speedDropdown = widget.querySelector("#zyke-speed-dropdown");

      if (playBtn) {
        playBtn.addEventListener("click", function () {
          state.isPlaying = !state.isPlaying;
          playBtn.classList.toggle("playing", state.isPlaying);
          playBtn.innerHTML = state.isPlaying
            ? "<span>⏸</span>"
            : "<span>▶</span>";
          console.log("Play button clicked - TTS not implemented yet");
        });
      }

      if (speedDropdown) {
        speedDropdown.addEventListener("change", function (e) {
          state.playbackRate = parseFloat(e.target.value);
          console.log("Playback speed set to:", state.playbackRate + "x");
        });
      }
    }

    return { init: init };
  })();

  // ============================================
  // INITIALIZATION
  // ============================================

  function isZykePost() {
    const postElement = document.querySelector(".post_full");
    return !!postElement;
  }

  function injectCSS() {
    // Inject CSS directly as a style element
    const style = document.createElement("style");
    style.textContent = `
      :root {
        --zyke-accent-color: #2bb4f1;
        --zyke-upvote-color: rgb(0, 220, 60);
        --zyke-downvote-color: #ff6600;
        --zyke-bg: #0f1011;
        --zyke-card-bg: #1a1b1d;
        --zyke-border: #2a2d31;
        --zyke-text: #e3e5e7;
        --zyke-text-muted: #888;
      }

      .zyke-reader-container {
        margin-top: 24px;
        margin-bottom: 24px;
      }

      .zyke-audio-player-wrapper {
        all: revert;
      }

      .zyke-audio-player {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        background-color: var(--zyke-card-bg);
        border: 1px solid var(--zyke-border);
        border-radius: 4px;
        font-family: system-ui, -apple-system, "Inter", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif;
        color: var(--zyke-text);
        line-height: 1.5;
        font-size: 14px;
      }

      .zyke-audio-player * {
        box-sizing: border-box;
      }

      .zyke-audio-label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--zyke-text-muted);
        margin: 0 0 12px 0;
        display: block;
      }

      .zyke-player-controls {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 10px;
        background-color: var(--zyke-bg);
        border: 1px solid var(--zyke-border);
        border-radius: 4px;
      }

      .zyke-play-btn {
        background: none;
        border: none;
        color: var(--zyke-accent-color);
        cursor: pointer;
        font-size: 20px;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.2s ease;
        flex-shrink: 0;
      }

      .zyke-play-btn:hover {
        color: var(--zyke-upvote-color);
      }

      .zyke-play-btn.playing {
        color: var(--zyke-upvote-color);
      }

      .zyke-progress-container {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
      }

      .zyke-progress-bar {
        flex: 1;
        height: 4px;
        background-color: var(--zyke-border);
        border-radius: 2px;
        cursor: pointer;
        position: relative;
      }

      .zyke-progress-fill {
        height: 100%;
        background-color: var(--zyke-accent-color);
        border-radius: 2px;
        width: 0%;
        transition: width 0.1s linear;
      }

      .zyke-time {
        font-size: 11px;
        color: var(--zyke-text-muted);
        min-width: 40px;
        text-align: right;
        flex-shrink: 0;
      }

      .zyke-speed-dropdown {
        padding: 6px 8px;
        background-color: var(--zyke-bg);
        border: 1px solid var(--zyke-border);
        color: var(--zyke-text);
        font-size: 12px;
        cursor: pointer;
        font-family: system-ui, -apple-system, "Inter", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif;
        flex-shrink: 0;
        border-radius: 4px;
        transition: border-color 0.2s ease;
      }

      .zyke-speed-dropdown:hover {
        border-color: var(--zyke-accent-color);
      }

      .zyke-speed-dropdown:focus {
        outline: none;
        border-color: var(--zyke-accent-color);
        box-shadow: 0 0 4px rgba(43, 180, 241, 0.2);
      }
    `;
    document.head.appendChild(style);
  }

  function injectWidget() {
    const postElement = document.querySelector(".post_full");
    if (!postElement) return;

    // Avoid injecting multiple times
    if (postElement.querySelector(".zyke-audio-player-wrapper")) {
      return;
    }

    const postBody = postElement.querySelector(".post_body");
    if (!postBody) return;

    const container = document.createElement("div");
    container.className = "zyke-reader-container";
    // Insert at the beginning of post_body, right under the header
    postBody.insertBefore(container, postBody.firstChild);

    const postData = ZykeExtractors.extractZykePost();
    console.log("Extracted post data:", postData);

    if (window.ZykeReaderWidget) {
      window.ZykeReaderWidget.init(container, postData);
    }
  }

  function initialize() {
    console.log("Zyke Reader content script loaded");

    if (isZykePost()) {
      console.log("✓ Zyke post detected, initializing widget...");
      injectCSS();
      injectWidget();
    } else {
      console.log("✗ Not a Zyke post page");
    }
  }

  // Start initialization
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();
