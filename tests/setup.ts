import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { mediaQueryList } from './helpers/media';

// jsdom lacks these browser APIs. Minimal stand-ins: tests that care stub them further.
// A phone-sized window by default; stubWideScreen(true) for desktop.
window.matchMedia = (query: string) => mediaQueryList(query, false);
// Modal dialogs: open and close, with the close event. Focus trap and top layer are the
// browser's job and are not simulated.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};
Element.prototype.scrollBy = function scrollBy() {};

afterEach(() => {
  cleanup();
  // Favorites, settings and the last place must not leak into the next test.
  localStorage.clear();
});
