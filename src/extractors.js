/**
 * Content Extractors for Zyke Reader
 * Provides page-specific content extraction logic
 */

window.ZykeExtractors = (function () {
  'use strict';

  /**
   * Extract content from a Zyke post page
   */
  function extractZykePost() {
    const postElement = document.querySelector('.post_full');
    if (!postElement) return null;

    // Get post title
    const titleElement = postElement.querySelector('h1');
    const title = titleElement ? titleElement.textContent.trim() : 'Untitled Post';

    // Get post body text (main content)
    const bodyElement = postElement.querySelector('.post_body');
    let content = '';
    if (bodyElement) {
      // Extract clean text, preserving paragraphs
      content = bodyElement.innerText.trim();
    }

    // Get author info
    const authorElement = postElement.querySelector('a[rel="author"]');
    const author = authorElement ? authorElement.textContent.trim() : 'Unknown';

    // Get community if available
    const communityElement = postElement.querySelector('a[href*="/z/"]');
    const community = communityElement ? communityElement.textContent.trim() : '';

    // Get post timestamp
    const timeElement = postElement.querySelector('time');
    const timestamp = timeElement ? timeElement.getAttribute('datetime') : new Date().toISOString();

    // Get post URL
    const url = window.location.href;

    return {
      type: 'zyke_post',
      title,
      content,
      author,
      community,
      timestamp,
      url,
      extractedAt: new Date().toISOString()
    };
  }

  /**
   * Check if current page is a valid Zyke post page
   */
  function isValidZykePost() {
    const postElement = document.querySelector('.post_full');
    const bodyElement = postElement ? postElement.querySelector('.post_body') : null;
    return !!(postElement && bodyElement);
  }

  /**
   * Get all paragraphs from post content
   */
  function getPostParagraphs() {
    const bodyElement = document.querySelector('.post_body');
    if (!bodyElement) return [];

    const paragraphs = Array.from(bodyElement.querySelectorAll('p'))
      .map(p => p.textContent.trim())
      .filter(text => text.length > 0);

    return paragraphs;
  }

  /**
   * Calculate reading time in minutes
   */
  function calculateReadingTime(text) {
    const wordsPerMinute = 200;
    const words = text.split(/\s+/).length;
    return Math.ceil(words / wordsPerMinute);
  }

  /**
   * Get word count from post content
   */
  function getWordCount(text) {
    return text.split(/\s+/).filter(word => word.length > 0).length;
  }

  // Public API
  return {
    extractZykePost: extractZykePost,
    isValidZykePost: isValidZykePost,
    getPostParagraphs: getPostParagraphs,
    calculateReadingTime: calculateReadingTime,
    getWordCount: getWordCount
  };
})();
