function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  let start = 0;

  for (let index = 0; index < text.length; index += 1) {
    if (!'.!?'.includes(text[index])) continue;

    let boundary = index + 1;
    while (boundary < text.length && /["'”’)\]]/.test(text[boundary])) {
      boundary += 1;
    }
    if (
      boundary < text.length &&
      !/\s/.test(text[boundary]) &&
      !/[A-ZÇĞİÖŞÜ“"‘]/.test(text[boundary])
    ) {
      continue;
    }

    let next = boundary;
    while (next < text.length && /\s/.test(text[next])) next += 1;
    if (next === text.length) {
      sentences.push(text.slice(start).trim());
      return sentences;
    }
    if (!/[A-ZÇĞİÖŞÜ“"‘]/.test(text[next])) continue;

    sentences.push(text.slice(start, boundary).trim());
    start = next;
    index = next - 1;
  }

  if (start < text.length) sentences.push(text.slice(start).trim());
  return sentences.filter(Boolean);
}

function splitLongBlock(block: string): string[] {
  const sentences = splitSentences(block);
  if (sentences.length <= 3) return [block];

  const paragraphs: string[] = [];
  for (let index = 0; index < sentences.length; index += 3) {
    paragraphs.push(sentences.slice(index, index + 3).join(' '));
  }
  return paragraphs;
}

export function formatInterpretationParagraphs(content: string): string[] {
  const normalized = content
    .replace(/\r\n?/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();

  if (!normalized) return [];
  return normalized
    .split('\n')
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .flatMap(splitLongBlock);
}
