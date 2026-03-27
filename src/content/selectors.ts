const URL_SELECTORS = [
  'input[placeholder*="Server URL" i]',
  'input[placeholder*="URL" i]',
  'input[name="url"]',
  'input[type="url"]'
];

const HEADER_NAME_SELECTORS = [
  'input[placeholder*="Header name" i]',
  'input[placeholder*="Header Name" i]',
  'input[name="headerName"]'
];

const HEADER_VALUE_SELECTORS = [
  'input[placeholder*="Header value" i]',
  'input[placeholder*="Header Value" i]',
  'input[name="headerValue"]'
];

const TRANSPORT_SELECTORS = [
  'select[name="transport"]',
  'button[aria-haspopup="listbox"]',
  '[role="combobox"]'
];

function queryFirst(selectors: string[], root: ParentNode = document): HTMLElement | null {
  for (const selector of selectors) {
    const element = root.querySelector<HTMLElement>(selector);
    if (element) {
      return element;
    }
  }

  return null;
}

function findFieldNearLabel(labelPattern: RegExp): HTMLInputElement | null {
  const labels = Array.from(document.querySelectorAll('label'));

  for (const label of labels) {
    if (!labelPattern.test(label.textContent ?? '')) {
      continue;
    }

    const input = label.querySelector('input');
    if (input) {
      return input;
    }

    const nextInput = label.parentElement?.querySelector('input');
    if (nextInput instanceof HTMLInputElement) {
      return nextInput;
    }
  }

  return null;
}

export function findUrlInput(): HTMLInputElement | null {
  return queryFirst(URL_SELECTORS) as HTMLInputElement | null ??
    findFieldNearLabel(/url|server/i);
}

export function findHeaderNameInput(): HTMLInputElement | null {
  return queryFirst(HEADER_NAME_SELECTORS) as HTMLInputElement | null ??
    findFieldNearLabel(/header.*name/i);
}

export function findHeaderValueInput(): HTMLInputElement | null {
  return queryFirst(HEADER_VALUE_SELECTORS) as HTMLInputElement | null ??
    findFieldNearLabel(/header.*value/i);
}

export function findTransportControl(): HTMLElement | null {
  return queryFirst(TRANSPORT_SELECTORS);
}
