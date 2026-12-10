export const READER_LANGUAGES = ['python', 'javascript', 'typescript', 'cpp', 'java', 'csharp', 'go', 'rust', 'ruby', 'php', 'sql', 'swift', 'kotlin', 'web'] as const;
export type ReaderLanguage = typeof READER_LANGUAGES[number];
export const LANGUAGE_LABELS: Record<ReaderLanguage, string> = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', cpp: 'C++', java: 'Java', csharp: 'C#', go: 'Go', rust: 'Rust', ruby: 'Ruby', php: 'PHP', sql: 'SQL', swift: 'Swift', kotlin: 'Kotlin', web: 'HTML / CSS / JS' };
export const CODE_TEMPLATES: Record<ReaderLanguage, string> = {
 python: 'print("Hello, CodeZero!")\n', javascript: 'console.log("Hello, CodeZero!");\n', typescript: 'const message: string = "Hello, CodeZero!";\nconsole.log(message);\n',
 cpp: '#include <iostream>\nint main() {\n  std::cout << "Hello, CodeZero!" << std::endl;\n  return 0;\n}\n', java: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, CodeZero!");\n  }\n}\n', csharp: 'using System;\nclass Program {\n  static void Main() {\n    Console.WriteLine("Hello, CodeZero!");\n  }\n}\n', go: 'package main\nimport "fmt"\nfunc main() {\n  fmt.Println("Hello, CodeZero!")\n}\n', rust: 'fn main() {\n  println!("Hello, CodeZero!");\n}\n', ruby: 'puts "Hello, CodeZero!"\n', php: '<?php\necho "Hello, CodeZero!";\n', sql: "SELECT 'Hello, CodeZero!' AS message;\n", swift: 'print("Hello, CodeZero!")\n', kotlin: 'fun main() {\n  println("Hello, CodeZero!")\n}\n',
 web: '<!doctype html>\n<html lang="ka">\n<head>\n<meta charset="utf-8">\n<style>\n  body { font-family: system-ui; padding: 32px; }\n  button { padding: 12px 20px; cursor: pointer; }\n</style>\n</head>\n<body>\n  <h1>Hello, CodeZero!</h1>\n  <button onclick="this.textContent = \'მუშაობს!\'">სცადე</button>\n</body>\n</html>\n',
};
export function inferReaderLanguage(title: string): ReaderLanguage {
 const text = title.toLowerCase();
 if (/html|css|ვებ/.test(text)) return 'web';
 if (/c\+\+|cpp/.test(text)) return 'cpp';
 if (/c#|csharp/.test(text)) return 'csharp';
 if (/mysql|sql/.test(text)) return 'sql';
 return READER_LANGUAGES.find(language => language !== 'web' && text.includes(language)) ?? 'python';
}
export function draftKey(userId: string, bookId: string): string { return `codezero:reader-draft:${userId}:${bookId}`; }
