import type { Lab, LabTask } from "@/hacklingo/data/types";

export interface ShellState {
  ctx: string;
  flags: string[];
}

export interface RunResult {
  out: string;
  state: ShellState;
}

const KNOWN = new Set([
  "nmap", "ftp", "ssh", "curl", "gobuster", "sqlmap", "john", "hashid", "strings", "exiftool",
  "base64", "grep", "awk", "sort", "head", "tail", "wc", "find", "sudo", "bash", "echo", "cat",
  "ls", "tr", "sleep", "uname", "id", "whoami", "pwd", "cd", "ping", "nc", "hydra", "hashcat",
  "smbclient", "ldapsearch", "GetUserSPNs.py", "winrs", "aircrack-ng", "capinfos", "tshark",
  "aws", "gdb", "checksec", "file", "python3", "vol", "sha256sum", "exit",
]);

export function normalize(s: string) {
  return s.trim().replace(/\s+/g, " ");
}

export function runCommand(lab: Lab, state: ShellState, raw: string): RunResult {
  const cmd = normalize(raw);
  if (!cmd) return { out: "", state };

  if (cmd === "help") return { out: lab.helpText, state };

  for (const rule of lab.rules) {
    if (rule.ctx && !rule.ctx.includes(state.ctx)) continue;
    if (rule.need && !rule.need.every((f) => state.flags.includes(f))) continue;
    if (rule.not && rule.not.some((f) => state.flags.includes(f))) continue;
    if (!rule.re.test(cmd)) continue;
    const flags = rule.set ? Array.from(new Set([...state.flags, ...rule.set])) : state.flags;
    return { out: rule.out, state: { ctx: rule.goto ?? state.ctx, flags } };
  }

  const first = cmd.split(" ")[0] ?? "";
  if (KNOWN.has(first)) {
    return {
      out: `(სიმულაცია) ეს ბრძანება ან არგუმენტები ამ ლაბში არ მუშაობს ან შედეგი არ აქვს.\nსცადეთ \`help\` ან \`hint\`.`,
      state,
    };
  }
  return { out: `bash: ${first}: command not found`, state };
}

export function normalizeAnswer(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, "").replace(/["']/g, "");
}

export function checkTask(task: LabTask, input: string) {
  const a = normalizeAnswer(input);
  if (!a) return false;
  return task.answer.some((x) => normalizeAnswer(x) === a);
}
