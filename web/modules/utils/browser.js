'use strict';

window.byazenModules = Object.create(null);
window.byazenUtils = (() => {
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  function coverStyle(url) {
    if (!url) return '';
    return "background-image:url('" + escapeAttr(url).replace(/'/g, '%27') + "')";
  }

  function formatTime(ms) {
    const value = Number(ms);
    if (!Number.isFinite(value) || value < 0) return '0:00';
    const total = Math.round(value / 1000);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return minutes + ':' + String(seconds).padStart(2, '0');
  }

  function formatBytes(bytes) {
    const value = Number(bytes || 0);
    if (value < 1024 * 1024) return Math.max(1, Math.round(value / 1024)) + ' КБ';
    return (value / 1024 / 1024).toFixed(1).replace('.', ',') + ' МБ';
  }

  function readStored(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }

  function writeStored(key, value, onFailure) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (error) { onFailure?.(error); }
  }

  function debounce(previous, callback, delay) {
    clearTimeout(previous);
    return setTimeout(callback, delay);
  }

  function throttleFrame(previous, callback) {
    return previous || requestAnimationFrame(callback);
  }

  return { $, $$, escapeHtml, escapeAttr, coverStyle, formatTime, formatBytes, readStored, writeStored, debounce, throttleFrame };
})();
