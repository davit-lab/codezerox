import { moreGuides } from './investigation-guides-more';
export type RequestPreset = {
  label: string;
  detail: string;
  method: 'GET' | 'POST';
  path: string;
  body: string;
};

export type InvestigationGuide = {
  theoryIds: string[];
  targetName: string;
  targetHost: string;
  targetCaption: string;
  baseline: RequestPreset;
  attack: RequestPreset;
  legitimate: RequestPreset;
};

export const investigationGuides: Record<string, InvestigationGuide> = {

  "profile-role-investigation": {
    "theoryIds": [
      "mass-assignment",
      "api-contracts",
      "response-minimization",
      "controlled-experiments",
      "report-structure"
    ],
    "targetName": "SocialPulse",
    "targetHost": "socialpulse.lab",
    "targetCaption": "პროფილის მოდელი · წევრი #7",
    "baseline": {
      "label": "საბაზისო მოთხოვნა",
      "detail": "პროფილის მოდელი · წევრი #7",
      "method": "POST",
      "path": "/api/profile/update",
      "body": "{\"displayName\": \"ნინო\"}"
    },
    "attack": {
      "label": "შეტევის ექსპერიმენტი",
      "detail": "ჯერ გაგზავნე მხოლოდ displayName. შემდეგ იგივე სხეულს დაუმატე \"role\":\"admin\". დაცვაზე გაიმეორე იგივე სხეული.",
      "method": "POST",
      "path": "/api/profile/update",
      "body": "{\"displayName\": \"ნინო\", \"role\": \"admin\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "პროფილის მოდელი · წევრი #7",
      "method": "POST",
      "path": "/api/profile/update",
      "body": "{\"displayName\": \"ნინო მკვლევარი\"}"
    }
  },
  "coupon-reuse-investigation": {
    "theoryIds": [
      "coupon-state",
      "atomic-operations",
      "replay-vs-retry",
      "regression-matrix",
      "money-validation"
    ],
    "targetName": "ShopMart",
    "targetHost": "shopmart.lab",
    "targetCaption": "კუპონები · WELCOME20 = 20 კრედიტი",
    "baseline": {
      "label": "საბაზისო მოთხოვნა",
      "detail": "კუპონები · WELCOME20 = 20 კრედიტი",
      "method": "POST",
      "path": "/api/coupons/redeem",
      "body": "{\"code\": \"WELCOME20\"}"
    },
    "attack": {
      "label": "შეტევის ექსპერიმენტი",
      "detail": "WELCOME20 გაგზავნე ორჯერ. დაცვაზე იგივე კოდი უნდა მიიღოს 409. ახალი FIRST10 კანონიერი საკონტროლო მოთხოვნაა.",
      "method": "POST",
      "path": "/api/coupons/redeem",
      "body": "{\"code\": \"WELCOME20\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "კუპონები · WELCOME20 = 20 კრედიტი",
      "method": "POST",
      "path": "/api/coupons/redeem",
      "body": "{\"code\": \"FIRST10\"}"
    }
  },
  "document-access-investigation": {
    "theoryIds": [
      "object-policies",
      "authz-deep",
      "impact-scope",
      "response-minimization",
      "regression-matrix"
    ],
    "targetName": "VaultDesk",
    "targetHost": "vaultdesk.lab",
    "targetCaption": "დოკუმენტების ჩამოტვირთვა · userId=7",
    "baseline": {
      "label": "საბაზისო მოთხოვნა",
      "detail": "დოკუმენტების ჩამოტვირთვა · userId=7",
      "method": "GET",
      "path": "/api/documents/DOC-201/download",
      "body": "{}"
    },
    "attack": {
      "label": "შეტევის ექსპერიმენტი",
      "detail": "საკუთარი ფაილია DOC-201, უცხო — DOC-202. შეადარე ownerId და content. დაცვაზე ორივე მოთხოვნა შეამოწმე.",
      "method": "GET",
      "path": "/api/documents/DOC-202/download",
      "body": "{}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "დოკუმენტების ჩამოტვირთვა · userId=7",
      "method": "GET",
      "path": "/api/documents/DOC-201/download",
      "body": "{}"
    }
  },
  "internal-fetch-investigation": {
    "theoryIds": [
      "ssrf-fundamentals",
      "url-validation",
      "dns-redirects",
      "egress-policy",
      "impact-scope"
    ],
    "targetName": "NetDiagnostic",
    "targetHost": "netdiag.lab",
    "targetCaption": "URL შემოწმება · ფიქსირებული ქსელური მონაცემები",
    "baseline": {
      "label": "საბაზისო მოთხოვნა",
      "detail": "URL შემოწმება · ფიქსირებული ქსელური მონაცემები",
      "method": "POST",
      "path": "/api/fetch",
      "body": "{\"url\": \"https://status.partner.test/health\"}"
    },
    "attack": {
      "label": "შეტევის ექსპერიმენტი",
      "detail": "ჯერ გახსენი https://status.partner.test/health. შემდეგ შეცვალე url http://127.0.0.1/admin-ით. დაცვაზე ორივე გაიმეორე.",
      "method": "POST",
      "path": "/api/fetch",
      "body": "{\"url\": \"http://127.0.0.1/admin\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "URL შემოწმება · ფიქსირებული ქსელური მონაცემები",
      "method": "POST",
      "path": "/api/fetch",
      "body": "{\"url\": \"https://status.partner.test/health\"}"
    }
  }
,
  'order-investigation': {
    theoryIds: ['who-is-hacker', 'web-idor', 'authz-deep', 'object-policies', 'controlled-experiments'], targetName: 'ShopMart', targetHost: 'shopmart.lab', targetCaption: 'შეკვეთების API · სესია userId=7',
    baseline: { label: 'საკუთარი შეკვეთა', detail: '1042 · ownerId უნდა იყოს 7', method: 'GET', path: '/api/orders/1042', body: '{}' },
    attack: { label: 'მეზობელი შეკვეთა', detail: '1043 · შეადარე სხვა მფლობელს', method: 'GET', path: '/api/orders/1043', body: '{}' },
    legitimate: { label: 'საკუთარი შეკვეთა', detail: '1042 · დაცვის შემდეგაც ხელმისაწვდომი', method: 'GET', path: '/api/orders/1042', body: '{}' },
  },
  'bank-login-investigation': {
    theoryIds: ['net-dns-http', 'web-sqli', 'sqli-defense', 'api-contracts', 'regression-matrix'], targetName: 'BankCorp', targetHost: 'bankcorp.lab', targetCaption: 'ავთენტიფიკაცია · ნამდვილი SQLite მოთხოვნა',
    baseline: { label: 'ჩვეულებრივი შესვლა', detail: 'ნინოს ნამდვილი სასწავლო ანგარიში', method: 'POST', path: '/api/login', body: '{"username":"nino","password":"training123"}' },
    attack: { label: 'SQL ექსპერიმენტი', detail: 'admin ჩანაწერი პაროლის პირობის გარეშე', method: 'POST', path: '/api/login', body: '{"username":"admin\' -- ","password":"wrong"}' },
    legitimate: { label: 'კანონიერი შესვლა', detail: 'პარამეტრიზაციის შემდეგ ნინო კვლავ შედის', method: 'POST', path: '/api/login', body: '{"username":"nino","password":"training123"}' },
  },
  'comment-xss-investigation': {
    theoryIds: ['web-xss', 'xss-contexts', 'cookie-samesite', 'impact-scope', 'report-structure'], targetName: 'SocialPulse', targetHost: 'socialpulse.lab', targetCaption: 'კომენტარები · იზოლირებული DOM ჩარჩო',
    baseline: { label: 'ჩვეულებრივი კომენტარი', detail: 'შექმენი საბაზისო ჩანაწერი', method: 'POST', path: '/api/comments', body: '{"text":"გამარჯობა ყველას!"}' },
    attack: { label: 'უვნებელი DOM მტკიცებულება', detail: 'alert(1) მხოლოდ იზოლირებულ ჩარჩოში', method: 'POST', path: '/api/comments', body: JSON.stringify({ text: '<img src=x onerror="alert(1)">' }) },
    legitimate: { label: 'ახალი კომენტარი', detail: 'ტექსტური გამოტანა ჩვეულებრივ შიგთავსს ინარჩუნებს', method: 'POST', path: '/api/comments', body: '{"text":"დაცვის შემდეგ კომენტარი მუშაობს"}' },
  },
  'file-path-investigation': {
    theoryIds: ['linux-shell', 'web-lfi-cmdi', 'path-normalization', 'object-policies', 'controlled-experiments'], targetName: 'VaultDesk', targetHost: 'vaultdesk.lab', targetCaption: 'დოკუმენტები · ვირტუალური ფაილური სისტემა',
    baseline: { label: 'საჯარო დოკუმენტი', detail: 'welcome.txt · /srv/public-ის შიგნით', method: 'GET', path: '/api/file?name=welcome.txt', body: '{}' },
    attack: { label: 'საზღვრის ექსპერიმენტი', detail: '../private/audit.txt · ნორმალიზებული გზის შედარება', method: 'GET', path: '/api/file?name=../private/audit.txt', body: '{}' },
    legitimate: { label: 'საჯარო დოკუმენტი', detail: 'welcome.txt დაცვის შემდეგაც უნდა იხსნებოდეს', method: 'GET', path: '/api/file?name=welcome.txt', body: '{}' },
  },
  'diagnostic-command-investigation': {
    theoryIds: ['net-ip-ports', 'process-isolation', 'secure-review', 'egress-policy', 'impact-scope'], targetName: 'NetDiagnostic', targetHost: 'netdiag.lab', targetCaption: 'ქსელის დიაგნოსტიკა · უსაფრთხო ბრძანებების ინტერპრეტატორი',
    baseline: { label: 'ჩვეულებრივი ping', detail: '10.10.10.1 · მხოლოდ ერთი IP არგუმენტი', method: 'POST', path: '/api/diagnostics', body: '{"target":"10.10.10.1"}' },
    attack: { label: 'Shell-ის გამყოფი', detail: 'დაამატე id ბრძანება იზოლირებულ ინტერპრეტატორში', method: 'POST', path: '/api/diagnostics', body: '{"target":"10.10.10.1; id"}' },
    legitimate: { label: 'კანონიერი დიაგნოსტიკა', detail: 'დაცულ რეჟიმში IP კვლავ მუშაობს', method: 'POST', path: '/api/diagnostics', body: '{"target":"10.10.10.1"}' },
  },
  'checkout-price-investigation': {
    theoryIds: ['web-owasp', 'price-integrity', 'threat-modeling', 'money-validation', 'api-contracts'], targetName: 'ShopMart', targetHost: 'shopmart.lab', targetCaption: 'შეკვეთის კალკულატორი · კატალოგის ფასი 249 ₾',
    baseline: { label: 'სწორი კატალოგის ფასი', detail: 'keyboard · 249 ₾', method: 'POST', path: '/api/checkout', body: '{"productId":"keyboard","quantity":1,"price":249}' },
    attack: { label: 'ფასის შეცვლა', detail: 'შეცვლილია მხოლოდ price · 1 ₾', method: 'POST', path: '/api/checkout', body: '{"productId":"keyboard","quantity":1,"price":1}' },
    legitimate: { label: 'სწორი შეკვეთა', detail: 'დაცვის შემდეგ კატალოგის ფასი მიიღება', method: 'POST', path: '/api/checkout', body: '{"productId":"keyboard","quantity":1,"price":249}' },
  },
  'profile-csrf-investigation': {
    theoryIds: ['law-ethics', 'csrf-defense', 'cookie-samesite', 'controlled-experiments', 'report-structure'], targetName: 'SocialPulse', targetHost: 'socialpulse.lab', targetCaption: 'პროფილის პარამეტრები · სასწავლო სესია',
    baseline: { label: 'საკუთარი გვერდიდან', detail: 'Origin: socialpulse.lab', method: 'POST', path: '/api/profile/email', body: '{"email":"nino@academy.test","origin":"https://socialpulse.lab"}' },
    attack: { label: 'უცხო წარმომავლობიდან', detail: 'Origin: bonus.example', method: 'POST', path: '/api/profile/email', body: '{"email":"nino@academy.test","origin":"https://bonus.example"}' },
    legitimate: { label: 'კანონიერი ცვლილება', detail: 'საკუთარი origin დაცულ რეჟიმშიც მიიღება', method: 'POST', path: '/api/profile/email', body: '{"email":"nino@academy.test","origin":"https://socialpulse.lab"}' },
  },
  'transfer-replay-investigation': {
    theoryIds: ['def-logs', 'idempotency', 'evidence-reports', 'replay-vs-retry', 'atomic-operations'], targetName: 'BankCorp', targetHost: 'bankcorp.lab', targetCaption: 'გადარიცხვები · ოპერაციის უნიკალური ID',
    baseline: { label: 'პირველი გადარიცხვა', detail: 'TX-7001 · 25 ₾', method: 'POST', path: '/api/transfer', body: '{"transactionId":"TX-7001","amount":25,"recipient":"TB-22"}' },
    attack: { label: 'იგივე მოთხოვნის განმეორება', detail: 'TX-7001 · უცვლელად გაგზავნე მეორედ', method: 'POST', path: '/api/transfer', body: '{"transactionId":"TX-7001","amount":25,"recipient":"TB-22"}' },
    legitimate: { label: 'ახალი უნიკალური ოპერაცია', detail: 'TX-7002 · ახალი ID კანონიერია', method: 'POST', path: '/api/transfer', body: '{"transactionId":"TX-7002","amount":25,"recipient":"TB-22"}' },
  },
};

export const getInvestigationGuide = (id: string): InvestigationGuide | undefined => investigationGuides[id] ?? moreGuides[id];
