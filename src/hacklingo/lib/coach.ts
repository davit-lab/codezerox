import type { Evidence } from './academyEngine';

/** What a response number means, in plain words for someone who has never seen one. */
export function statusMeaning(status: number) {
  if (status === 200 || status === 201) return `${status} — გამოვიდა: საიტმა მოთხოვნა შეასრულა.`;
  if (status === 400) return '400 — საიტმა მოთხოვნა ვერ გაიგო: რაღაც აკლია ან არასწორად წერია.';
  if (status === 401) return '401 — საიტმა ვერ გიცნო: სახელი, პაროლი ან კოდი არ ემთხვევა.';
  if (status === 403) return '403 — საიტმა გიცნო, მაგრამ ამის უფლება არ მოგცა. დაცვამ იმუშავა.';
  if (status === 404) return '404 — ასეთი რამ საიტზე ვერ მოიძებნა.';
  if (status === 405) return '405 — ამ მისამართზე სხვა მეთოდია საჭირო (GET ან POST).';
  if (status === 409) return '409 — ეს მოქმედება უკვე შესრულებულია და მეორედ არ გაიმეორება.';
  if (status >= 500) return `${status} — საიტი თვითონ შეცდა მოთხოვნის დამუშავებისას.`;
  return `${status} — საიტის პასუხის კოდი.`;
}

type Labels = { baseline: string; attack: string; legitimate: string; secure: string; send: string };
export type CoachItem = { text: string; done: boolean };
/** The next actions of the two hands-on steps, ticked off as the evidence comes in. */
export function investigationCoach(step: number, evidence: Evidence, secure: boolean, labels: Labels): CoachItem[] {
  if (step === 2) return [
    { text: `დააჭირე ღილაკს „${labels.baseline}“ და შემდეგ „${labels.send}“. ასე ნახავ, როგორ პასუხობს საიტი ჩვეულებრივ.`, done: evidence.own },
    { text: `ახლა დააჭირე „${labels.attack}“ და ისევ „${labels.send}“. შეადარე ორი პასუხი: რა მიიღე ისეთი, რაც არ უნდა მიგეღო?`, done: evidence.foreignSignature !== null },
    { text: 'ორივე ნიშანი მწვანეა? გადადი შემდეგ ეტაპზე.', done: evidence.own && evidence.foreignSignature !== null },
  ];
  if (step === 3) return [
    { text: `მონიშნე „${labels.secure}“. ამით საიტის შესწორებულ ვერსიას რთავ.`, done: secure || evidence.blocked },
    { text: `დააჭირე „${labels.attack}“ და „${labels.send}“. იგივე მოთხოვნაზე საიტმა ახლა უარი უნდა თქვას.`, done: evidence.blocked },
    { text: `დააჭირე „${labels.legitimate}“ და „${labels.send}“. დაცვამ წესიერ მომხმარებელს ხელი არ უნდა შეუშალოს.`, done: evidence.legitimate },
  ];
  return [];
}
