export interface ChatAttachment {
  name: string;
  type: string;
  size: number;
  /** Text and code files travel as text. */
  text?: string;
  /** Images live in the private ai-attachments bucket under the owner's folder. */
  path?: string;
}

export const MAX_FILES = 3;
export const MAX_TEXT_BYTES = 20000;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const TEXT_EXTENSIONS = /\.(txt|md|json|csv|py|js|ts|tsx|jsx|html|css|sql|java|cpp|c|go|rs|rb|php|yaml|yml)$/i;
export const FILE_ACCEPT =
  '.txt,.md,.json,.csv,.py,.js,.ts,.tsx,.jsx,.html,.css,.sql,.java,.cpp,.c,.go,.rs,.rb,.php,.yaml,.yml,image/png,image/jpeg,image/webp';

export const isImage = (file: { type: string }) => /^image\/(png|jpeg|webp)$/.test(file.type);

/** Returns the reason a file is refused, or null when it may be attached. */
export function validateChatFile(file: { name: string; type: string; size: number }) {
  if (isImage(file)) return file.size <= MAX_IMAGE_BYTES ? null : 'სურათის მაქსიმალური ზომაა 5 MB';
  if (!TEXT_EXTENSIONS.test(file.name)) return 'აირჩიე სურათი (PNG, JPG, WebP), ტექსტი ან კოდის ფაილი';
  if (file.size === 0) return 'ფაილი ცარიელია';
  return file.size <= MAX_TEXT_BYTES ? null : 'ტექსტური ფაილის მაქსიმალური ზომაა 20 KB';
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const RUNNABLE = ['python', 'javascript', 'typescript', 'java', 'csharp', 'cpp', 'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'sql', 'web'];
const ALIASES: Record<string, string> = {
  js: 'javascript', node: 'javascript', ts: 'typescript', py: 'python', python3: 'python',
  'c++': 'cpp', 'c#': 'csharp', cs: 'csharp', rb: 'ruby', rs: 'rust', golang: 'go', kt: 'kotlin',
  html: 'web', css: 'web', markup: 'web',
};

/** The run-code language for a code fence label, "web" for HTML/CSS, or null when it cannot run. */
export function runnerLanguage(language: string) {
  const key = language.trim().toLowerCase();
  const normalized = ALIASES[key] || key;
  return RUNNABLE.includes(normalized) ? normalized : null;
}

/** Groups a conversation by how long ago it was last used. */
export function historyGroup(date: string, now = new Date()) {
  const days = Math.floor((new Date(now).setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86400000);
  return days <= 0 ? 'დღეს' : days === 1 ? 'გუშინ' : days < 7 ? 'ბოლო 7 დღე' : 'ძველი საუბრები';
}
export const HISTORY_GROUPS = ['დღეს', 'გუშინ', 'ბოლო 7 დღე', 'ძველი საუბრები'];
