export type Block =
  | { t: "diagram"; id: "kerberos" | "handshake" | "stack" | "ssrf" | "incident" | "sqli" | "network" }
  | { t: "h"; x: string }
  | { t: "p"; x: string }
  | { t: "code"; x: string }
  | { t: "tip"; x: string }
  | { t: "warn"; x: string }
  | { t: "info"; x: string }
  | { t: "ul"; items: string[] };

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  blocks: Block[];
}

export interface Module {
  id: string;
  title: string;
  subtitle: string;
  icon: "shield" | "terminal" | "network" | "radar" | "globe" | "key" | "crown" | "eye";
  lessons: Lesson[];
}

export interface Term {
  term: string;
  ka: string;
  cat: string;
  example?: string;
  expansion?: string;
}

export interface Question {
  id: string;
  cat: string;
  type: "choice" | "type";
  q: string;
  options?: string[];
  /** choice: index of right option; type: accepted answers (lowercase) */
  answer: number | string[];
  explain: string;
}

export interface LabTask {
  id: string;
  q: string;
  answer: string[];
  hint: string;
  xp: number;
}

export interface LabRule {
  re: RegExp;
  out: string;
  ctx?: string[];
  need?: string[];
  not?: string[];
  set?: string[];
  goto?: string;
}

export interface Lab {
  id: string;
  title: string;
  difficulty: "მარტივი" | "საშუალო" | "რთული";
  kind: string;
  ip: string;
  story: string;
  startCtx: string;
  prompts: Record<string, string>;
  intro: string;
  helpText: string;
  tasks: LabTask[];
  rules: LabRule[];
}

export const b = {
  diagram: (id: Extract<Block, { t: "diagram" }>["id"]): Block => ({ t: "diagram", id }),
  h: (x: string): Block => ({ t: "h", x }),
  p: (x: string): Block => ({ t: "p", x }),
  code: (x: string): Block => ({ t: "code", x: x.replace(/^\n/, "").replace(/\n$/, "") }),
  tip: (x: string): Block => ({ t: "tip", x }),
  warn: (x: string): Block => ({ t: "warn", x }),
  info: (x: string): Block => ({ t: "info", x }),
  ul: (...items: string[]): Block => ({ t: "ul", items }),
};
