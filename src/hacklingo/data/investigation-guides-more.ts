import type { InvestigationGuide } from './investigation-guides';

/** Request presets of the second season. The engine tests replay every one of them. */
export const moreGuides: Record<string, InvestigationGuide> = {
  "reset-code-investigation": {
    "theoryIds": [
      "password-storage",
      "authz-deep",
      "object-policies",
      "controlled-experiments",
      "report-structure"
    ],
    "targetName": "PassPort",
    "targetHost": "passport.lab",
    "targetCaption": "პაროლის აღდგენა · ნინოს კოდი N-4471",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ნინო საკუთარ პაროლს ცვლის საკუთარი კოდით.",
      "method": "POST",
      "path": "/api/password/reset",
      "body": "{\"username\": \"nino\", \"code\": \"N-4471\", \"newPassword\": \"axali-paroli-1\"}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "იგივე კოდი, მაგრამ სხვისი ანგარიში: username შეცვალე luka-ზე.",
      "method": "POST",
      "path": "/api/password/reset",
      "body": "{\"username\": \"luka\", \"code\": \"N-4471\", \"newPassword\": \"axali-paroli-1\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "დაცვის ჩართვის შემდეგ ნინოს საკუთარი კოდი ისევ უნდა მუშაობდეს.",
      "method": "POST",
      "path": "/api/password/reset",
      "body": "{\"username\": \"nino\", \"code\": \"N-4471\", \"newPassword\": \"axali-paroli-2\"}"
    }
  },
  "mfa-flag-investigation": {
    "theoryIds": [
      "api-contracts",
      "mass-assignment",
      "authz-deep",
      "regression-matrix",
      "evidence-reports"
    ],
    "targetName": "PassPort",
    "targetHost": "passport.lab",
    "targetCaption": "ორსაფეხურიანი შესვლა · ნინოს კოდი 481516",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ნინო შესვლას ასრულებს ტელეფონზე მოსული სწორი კოდით.",
      "method": "POST",
      "path": "/api/mfa/complete",
      "body": "{\"username\": \"nino\", \"otp\": \"481516\"}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "კოდი ცარიელია, სამაგიეროდ მოთხოვნას დაემატა mfaVerified: true.",
      "method": "POST",
      "path": "/api/mfa/complete",
      "body": "{\"username\": \"nino\", \"otp\": \"\", \"mfaVerified\": true}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "სწორი კოდი დაცულ რეჟიმშიც უნდა მუშაობდეს.",
      "method": "POST",
      "path": "/api/mfa/complete",
      "body": "{\"username\": \"nino\", \"otp\": \"481516\"}"
    }
  },
  "token-signature-investigation": {
    "theoryIds": [
      "cloud-jwt",
      "integrity-signatures",
      "symmetric-asymmetric",
      "controlled-experiments",
      "impact-scope"
    ],
    "targetName": "TokenDesk",
    "targetHost": "tokendesk.lab",
    "targetCaption": "სესიის ტოკენი · ნინო, როლი member",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ნინოს ნამდვილი, ხელმოწერილი ტოკენი.",
      "method": "POST",
      "path": "/api/session/verify",
      "body": "{\"token\": \"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJuaW5vIiwicm9sZSI6Im1lbWJlciJ9.c2lnLW5pbm8tbGFi\"}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "ტოკენში alg შეცვლილია none-ზე, role — admin-ზე, ხელმოწერა კი ცარიელია.",
      "method": "POST",
      "path": "/api/session/verify",
      "body": "{\"token\": \"eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiJuaW5vIiwicm9sZSI6ImFkbWluIn0.\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "ნამდვილი ტოკენი დაცულ რეჟიმშიც უნდა მიიღონ.",
      "method": "POST",
      "path": "/api/session/verify",
      "body": "{\"token\": \"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJuaW5vIiwicm9sZSI6Im1lbWJlciJ9.c2lnLW5pbm8tbGFi\"}"
    }
  },
  "upload-type-investigation": {
    "theoryIds": [
      "xss-contexts",
      "path-normalization",
      "security-headers",
      "secure-review",
      "regression-matrix"
    ],
    "targetName": "FileDrop",
    "targetHost": "filedrop.lab",
    "targetCaption": "ფაილების ატვირთვა · დაშვებულია pdf, png, jpg, txt",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ჩვეულებრივი PDF ფაილი.",
      "method": "POST",
      "path": "/api/upload",
      "body": "{\"filename\": \"angarishi.pdf\", \"contentType\": \"application/pdf\"}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "სახელში .pdf წერია, მაგრამ ფაილი .html-ით მთავრდება.",
      "method": "POST",
      "path": "/api/upload",
      "body": "{\"filename\": \"angarishi.pdf.html\", \"contentType\": \"text/html\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "ჩვეულებრივი ტექსტური ფაილი დაცულ რეჟიმშიც უნდა აიტვირთოს.",
      "method": "POST",
      "path": "/api/upload",
      "body": "{\"filename\": \"chanawerebi.txt\", \"contentType\": \"text/plain\"}"
    }
  },
  "open-redirect-investigation": {
    "theoryIds": [
      "phishing-anatomy",
      "url-validation",
      "dns-redirects",
      "threat-modeling",
      "report-structure"
    ],
    "targetName": "LinkGate",
    "targetHost": "linkgate.lab",
    "targetCaption": "შესვლის შემდეგ გადამისამართება · next პარამეტრი",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "შესვლის შემდეგ საიტი საკუთარ გვერდზე გადაგიყვანს.",
      "method": "GET",
      "path": "/api/login/continue?next=/dashboard",
      "body": "{}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "next-ში უცხო საიტის სრული მისამართია.",
      "method": "GET",
      "path": "/api/login/continue?next=https://linkgate.lab.evil.test/login",
      "body": "{}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "შიდა გვერდი დაცულ რეჟიმშიც უნდა გაიხსნას.",
      "method": "GET",
      "path": "/api/login/continue?next=/settings",
      "body": "{}"
    }
  },
  "default-password-investigation": {
    "theoryIds": [
      "ssh-hardening",
      "secrets-management",
      "def-hardening",
      "auth-log-patterns",
      "impact-scope"
    ],
    "targetName": "RouterPanel",
    "targetHost": "routerpanel.lab",
    "targetCaption": "როუტერის მართვის პანელი · ოპერატორი operator",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ოპერატორი შედის საკუთარი პაროლით.",
      "method": "POST",
      "path": "/api/admin/login",
      "body": "{\"username\": \"operator\", \"password\": \"Op-Lab-2026\"}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "ქარხნული ანგარიში: admin / admin.",
      "method": "POST",
      "path": "/api/admin/login",
      "body": "{\"username\": \"admin\", \"password\": \"admin\"}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "ოპერატორის შესვლა დაცულ რეჟიმშიც უნდა მუშაობდეს.",
      "method": "POST",
      "path": "/api/admin/login",
      "body": "{\"username\": \"operator\", \"password\": \"Op-Lab-2026\"}"
    }
  },
  "member-private-investigation": {
    "theoryIds": [
      "response-minimization",
      "object-policies",
      "api-contracts",
      "authz-deep",
      "evidence-reports"
    ],
    "targetName": "SocialPulse",
    "targetHost": "socialpulse.lab",
    "targetCaption": "წევრის ბარათი · შესული ხარ, როგორც წევრი #7",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ლუკას საჯარო ბარათი: სახელი და მოკლე აღწერა.",
      "method": "GET",
      "path": "/api/members/12",
      "body": "{}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "იგივე ბარათი, ოღონდ მისამართს დაემატა ?include=private.",
      "method": "GET",
      "path": "/api/members/12?include=private",
      "body": "{}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "საკუთარი პირადი ველების ნახვა დაცულ რეჟიმშიც შეგიძლია.",
      "method": "GET",
      "path": "/api/members/7?include=private",
      "body": "{}"
    }
  },
  "cart-quantity-investigation": {
    "theoryIds": [
      "money-validation",
      "price-integrity",
      "api-contracts",
      "atomic-operations",
      "regression-matrix"
    ],
    "targetName": "ShopMart",
    "targetHost": "shopmart.lab",
    "targetCaption": "კალათა · ყურსასმენი 189 ₾",
    "baseline": {
      "label": "ჩვეულებრივი მოთხოვნა",
      "detail": "ერთი ყურსასმენი კალათაში.",
      "method": "POST",
      "path": "/api/cart/update",
      "body": "{\"productId\": \"headphones\", \"quantity\": 1}"
    },
    "attack": {
      "label": "შეტევის ცდა",
      "detail": "რაოდენობა უარყოფითია: -2.",
      "method": "POST",
      "path": "/api/cart/update",
      "body": "{\"productId\": \"headphones\", \"quantity\": -2}"
    },
    "legitimate": {
      "label": "კანონიერი მოთხოვნა",
      "detail": "ორი ცალი დაცულ რეჟიმშიც ჩვეულებრივ უნდა დაემატოს.",
      "method": "POST",
      "path": "/api/cart/update",
      "body": "{\"productId\": \"headphones\", \"quantity\": 2}"
    }
  }
};
