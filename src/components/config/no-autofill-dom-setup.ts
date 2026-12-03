import { JSDOM } from "jsdom";

// Loaded before react-dom. React decides at import time whether the input
// event exists, and that check needs window and document already in place.
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost",
});

const browser = dom.window;
const target = globalThis as typeof globalThis & Record<string, unknown>;
target.window = browser;
target.document = browser.document;
target.HTMLElement = browser.HTMLElement;
target.HTMLInputElement = browser.HTMLInputElement;
target.Element = browser.Element;
target.Node = browser.Node;
target.Document = browser.Document;
target.navigator = browser.navigator;
target.InputEvent = browser.InputEvent;
target.Event = browser.Event;
target.FocusEvent = browser.FocusEvent;
target.MutationObserver = browser.MutationObserver;
target.getComputedStyle = browser.getComputedStyle.bind(browser);
target.requestAnimationFrame = (callback: FrameRequestCallback): number => {
  const handle = setTimeout(() => callback(0), 0);
  return handle as unknown as number;
};
target.cancelAnimationFrame = (handle: number) => clearTimeout(handle);
target.IS_REACT_ACT_ENVIRONMENT = true;

// The test preload fires every timer as a microtask. React's event
// handling needs the real one while these checks run.
const originalSetTimeout = (globalThis as { __originalSetTimeout?: typeof setTimeout })
  .__originalSetTimeout;
if (originalSetTimeout) globalThis.setTimeout = originalSetTimeout;

export { dom };
