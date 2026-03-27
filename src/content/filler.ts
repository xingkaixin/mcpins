import type { Bookmark, BookmarkTransport } from '../shared/types';
import {
  findHeaderNameInput,
  findHeaderValueInput,
  findTransportControl,
  findUrlInput
} from './selectors';

export interface FillResult {
  ok: boolean;
  warning?: string;
  fallbackLines?: string[];
}

const TRANSPORT_LABELS: Record<BookmarkTransport, string[]> = {
  sse: ['sse'],
  'streamable-http': ['streamable http', 'streamable-http'],
  stdio: ['stdio']
};

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function normalizeText(value: string | null | undefined) {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function setNativeValue(input: HTMLInputElement, value: string) {
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  );

  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function matchesTransportLabel(value: string | null | undefined, transport: BookmarkTransport) {
  const text = normalizeText(value);
  return TRANSPORT_LABELS[transport].some((label) => text.includes(label));
}

function isTransportSelected(control: HTMLElement, transport: BookmarkTransport): boolean {
  if (control instanceof HTMLSelectElement) {
    return control.value === transport;
  }

  return (
    matchesTransportLabel(control.textContent, transport) ||
    matchesTransportLabel(control.getAttribute('value'), transport) ||
    matchesTransportLabel(control.getAttribute('aria-label'), transport)
  );
}

async function findTransportOption(transport: BookmarkTransport) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const options = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[role="option"], [data-value], [cmdk-item], [data-radix-collection-item]'
      )
    );

    const matchedOption = options.find((option) => (
      matchesTransportLabel(option.textContent, transport) ||
      matchesTransportLabel(option.getAttribute('data-value'), transport) ||
      matchesTransportLabel(option.getAttribute('value'), transport)
    ));

    if (matchedOption) {
      return matchedOption;
    }

    await sleep(50);
  }

  return null;
}

async function clickTransportOption(transport: BookmarkTransport): Promise<boolean> {
  const control = findTransportControl();

  if (!control) {
    return false;
  }

  if (isTransportSelected(control, transport)) {
    return true;
  }

  if (control instanceof HTMLSelectElement) {
    control.value = transport;
    control.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  control.click();

  const option = await findTransportOption(transport);

  if (!option) {
    return false;
  }

  option.click();

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const currentControl = findTransportControl();
    if (currentControl && isTransportSelected(currentControl, transport)) {
      return true;
    }
    await sleep(50);
  }

  return false;
}

function buildFallbackLines(bookmark: Bookmark): string[] {
  const lines = [
    `Transport: ${bookmark.transport}`
  ];

  if (bookmark.url) {
    lines.push(`URL: ${bookmark.url}`);
  }

  if (bookmark.headerName) {
    lines.push(`Header: ${bookmark.headerName}`);
  }

  if (bookmark.headerValue) {
    lines.push(`Header Value: ${bookmark.headerValue}`);
  }

  return lines;
}

export async function fillInspectorForm(bookmark: Bookmark): Promise<FillResult> {
  if (bookmark.transport === 'stdio') {
    return {
      ok: false,
      warning: 'stdio bookmarks cannot be auto-filled in Inspector v1.',
      fallbackLines: buildFallbackLines(bookmark)
    };
  }

  const transportChanged = await clickTransportOption(bookmark.transport);
  const urlInput = findUrlInput();

  if (!urlInput || !transportChanged) {
    return {
      ok: false,
      warning: 'Could not fill form — Inspector UI may have changed. Please fill manually.',
      fallbackLines: buildFallbackLines(bookmark)
    };
  }

  setNativeValue(urlInput, bookmark.url ?? '');

  const headerNameInput = findHeaderNameInput();
  const headerValueInput = findHeaderValueInput();

  if (headerNameInput) {
    setNativeValue(headerNameInput, bookmark.headerName ?? '');
  }

  if (headerValueInput) {
    setNativeValue(headerValueInput, bookmark.headerValue ?? '');
  }

  return { ok: true };
}
