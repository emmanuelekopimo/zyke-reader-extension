/**
 * Zyke Reader Widget
 * Floating reader widget for Zyke posts
 */

window.ZykeReaderWidget = (function () {
  "use strict";

  // TTS Backend Configuration
  const TTS_API_BASE_URL = "http://localhost:3000/api/tts";
  const TTS_DEFAULT_VOICE = "nova";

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

  // HTML template for the widget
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

  /**
   * Fetch audio from TTS backend
   * @param {string} text - Text to convert to speech
   * @returns {Promise<Blob>} Audio blob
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
   * @param {Blob} audioBlob - Audio blob to play
   * @param {HTMLAudioElement} audioPlayer - Audio element
   */
  function playAudioBlob(audioBlob, audioPlayer) {
    const audioUrl = URL.createObjectURL(audioBlob);
    audioPlayer.src = audioUrl;
    audioPlayer.play().catch((error) => {
      console.error("Error playing audio:", error);
    });
  }

  /**
   * Initialize the widget
   */
  function init(container, postData) {
    if (!container) return;

    // Create widget wrapper
    const widget = document.createElement("div");
    widget.className = "zyke-reader-widget";
    widget.innerHTML = WIDGET_HTML;
    container.appendChild(widget);

    // Load Bootstrap Icons if not already loaded
    if (!document.querySelector('link[href*="bootstrap-icons"]')) {
      const iconLink = document.createElement("link");
      iconLink.rel = "stylesheet";
      iconLink.href =
        "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css";
      document.head.appendChild(iconLink);
    }

    // Populate post data
    populatePostData(widget, postData);

    // Attach event listeners
    attachEventListeners(widget);

    // Make widget draggable
    makeDraggable(widget);
  }

  /**
   * Populate widget with post data
   */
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

  /**
   * Attach event listeners to widget controls
   */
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

          // Show loading state
          const icon = generateBtn.querySelector(".zyke-generate-icon");
          const text = generateBtn.querySelector(".zyke-generate-text");
          generateBtn.disabled = true;
          generateBtn.classList.add("loading");
          icon.textContent = "⏳";
          text.textContent = "Generating...";
          generateHint.textContent = "Generating audio, please wait...";

          console.log("Starting audio generation...");

          // Fetch audio from TTS backend
          const audioBlob = await fetchAudioFromTTS(textContent);

          // Show player section
          if (generateSection) generateSection.style.display = "none";
          if (playerSection) playerSection.style.display = "flex";

          // Play the audio
          playAudioBlob(audioBlob, audioPlayer);

          // Update state
          state.isPlaying = true;
          generateBtn.classList.remove("loading");
          generateBtn.disabled = false;
          icon.textContent = "✓";
          text.textContent = "Generated";

          console.log("✓ Audio generated and playing");

          // Reset button text after 3 seconds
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
          // Play
          audioPlayer.play().catch((error) => {
            console.error("Error playing audio:", error);
          });
        } else {
          // Pause
          audioPlayer.pause();
        }
      });
    }

    // Progress bar - allow seeking through audio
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

    // Speed slider - control playback rate
    if (speedSlider) {
      speedSlider.addEventListener("input", function (e) {
        state.playbackRate = parseFloat(e.target.value);
        const speedValue = widget.querySelector("#zyke-speed-value");
        if (speedValue) {
          speedValue.textContent = state.playbackRate.toFixed(2) + "x";
        }

        // Apply playback rate to audio element if audio is loaded
        if (audioPlayer && audioPlayer.readyState > 0) {
          audioPlayer.playbackRate = state.playbackRate;
        }

        console.log("Speed changed to:", state.playbackRate + "x");
      });
    }

    // Volume slider - control audio volume
    if (volumeSlider) {
      volumeSlider.addEventListener("input", function (e) {
        state.volume = parseInt(e.target.value) / 100;

        // Apply volume to audio element
        if (audioPlayer) {
          audioPlayer.volume = state.volume;
        }

        console.log("Volume changed to:", Math.round(state.volume * 100) + "%");
      });
    }

    // Audio element event listeners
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
          playBtn.setAttribute("title", "Play");
        }
        const progressFill = widget.querySelector("#zyke-progress-fill");
        if (progressFill) {
          progressFill.style.width = "0%";
        }
        
        // Option to show generate button again after audio ends
        // Commented out - keep player visible for replay
        // if (generateSection) generateSection.style.display = "flex";
        // if (playerSection) playerSection.style.display = "none";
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

        // Apply current state settings
        audioPlayer.volume = state.volume;
        audioPlayer.playbackRate = state.playbackRate;
      });

      audioPlayer.addEventListener("error", function () {
        console.error("Audio playback error:", audioPlayer.error);
        state.isPlaying = false;
        if (playBtn) {
          playBtn.classList.remove("playing");
          playBtn.innerHTML = "<span>▶</span>";
          playBtn.setAttribute("title", "Play (Error)");
        }
      });
    }
  }

  /**
   * Make widget draggable
   */
  function makeDraggable(widget) {
    const header = widget.querySelector(".zyke-widget-header");
    if (!header) return;

    header.style.cursor = "grab";

    header.addEventListener("mousedown", function (e) {
      // Don't drag if clicking on buttons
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

  /**
   * Format time in seconds to MM:SS
   */
  function formatTime(seconds) {
    if (isNaN(seconds)) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return minutes + ":" + (secs < 10 ? "0" : "") + secs;
  }

  // Public API
  return {
    init: init,
  };
})();
