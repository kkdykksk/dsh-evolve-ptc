// Common stream-json message shape used by both the Claude and agy adapters.
export function messageText(message) {
  const content = message?.content ?? message;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text).join('');
}
