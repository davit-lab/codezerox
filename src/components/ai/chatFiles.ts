export interface ChatAttachment { name: string; type: string; size: number; text?: string; path?: string }
export const MAX_TEXT_BYTES = 20000;
export function validateChatFile(file: { name: string; type: string; size: number }) {
  if (/^image\/(png|jpeg|webp)$/.test(file.type)) return file.size <= 5 * 1024 * 1024 ? null : 'სურათის მაქსიმალური ზომაა 5 MB';
  if (!/\.(txt|md|json|csv|py|js|ts|tsx|jsx|html|css|sql|java|cpp|c|go|rs|rb|php|yaml|yml)$/i.test(file.name)) return 'აირჩიე სურათი, ტექსტი ან კოდის ფაილი';
  return file.size <= MAX_TEXT_BYTES ? null : 'ტექსტური ფაილის მაქსიმალური ზომაა 20 KB';
}
export function runnerLanguage(language: string) {
 const aliases: Record<string,string> = { js: 'javascript', ts: 'typescript', py: 'python', 'c++': 'cpp', 'c#': 'csharp', html: 'web', css: 'web', markup: 'web' };
 const normalized = aliases[language.toLowerCase()] || language.toLowerCase();
 return ['python','javascript','typescript','java','csharp','cpp','go','rust','ruby','php','swift','kotlin','sql','web'].includes(normalized) ? normalized : null;
}
