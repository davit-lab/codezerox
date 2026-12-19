import type { Question } from "./types";
import { advancedCats, advancedQuestions } from "./exercises-extra";
import { moreCats, moreQuestions } from "./exercises-more";

const c = (id: string, cat: string, q: string, options: string[], answer: number, explain: string): Question => ({
  id,
  cat,
  type: "choice",
  q,
  options,
  answer,
  explain,
});
const ty = (id: string, cat: string, q: string, answer: string[], explain: string): Question => ({
  id,
  cat,
  type: "type",
  q,
  answer,
  explain,
});

export const exerciseCats: { id: string; title: string }[] = [
  { id: "intro", title: "შესავალი" },
  { id: "linux", title: "Linux" },
  { id: "net", title: "ქსელები" },
  { id: "recon", title: "რეკონი" },
  { id: "web", title: "ვებ" },
  { id: "crypto", title: "კრიპტო" },
  { id: "privesc", title: "Privesc" },
  { id: "defense", title: "დაცვა" },
  ...moreCats,
  ...advancedCats,
];

const baseQuestions: Question[] = [
  // intro
  c("i1", "intro", "რომელი არ შედის CIA ტრიადაში?", ["Confidentiality", "Integrity", "Authenticity", "Availability"], 2, "CIA = Confidentiality, Integrity, Availability."),
  c("i2", "intro", "DDoS შეტევა უპირველესად რომელ პრინციპს არღვევს?", ["Confidentiality", "Integrity", "Availability", "არცერთს"], 2, "სერვისი მიუწვდომელი ხდება — ეს Availability-ის დარღვევაა."),
  c("i3", "intro", "ჰაკერი, რომელსაც წერილობითი ნებართვა აქვს და სისტემას კანონიერად ამოწმებს, არის:", ["Black hat", "White hat", "Script kiddie", "Grey hat"], 1, "White hat — ეთიკური ჰაკერი ნებართვით."),
  c("i4", "intro", "რომელია პენტესტის სწორი თანმიმდევრობა?", ["Exploit → Recon → Report", "Recon → Scan → Exploit → Privesc → Report", "Scan → Report → Exploit", "Privesc → Recon → Exploit"], 1, "ჯერ ინფორმაცია, მერე სკანირება, შემდეგ შეღწევა და უფლებების ზრდა."),
  c("i5", "intro", "ქვემოთ ჩამოთვლილთაგან რა არის „Exploit“?", ["სისუსტე", "კოდი, რომელიც სისუსტეს იყენებს", "ლოგის ფაილი", "firewall წესი"], 1, "Vulnerability — სისუსტეა, Exploit — მისი გამოყენების საშუალება."),
  ty("i6", "intro", "როგორ ჰქვია პროგრამა, სადაც კომპანია სისუსტის პოვნაში გიხდის? (ორი სიტყვა, ინგლისურად)", ["bug bounty", "bugbounty"], "Bug Bounty — HackerOne, Bugcrowd."),
  // linux
  c("l1", "linux", "რომელი ბრძანება აჩვენებს მიმდინარე დირექტორიას?", ["ls", "pwd", "cd", "whoami"], 1, "pwd = print working directory."),
  c("l2", "linux", "რას ნიშნავს უფლებები `rwxr-xr--`?", ["754", "644", "755", "777"], 0, "rwx=7, r-x=5, r--=4."),
  c("l3", "linux", "რა გამოაქვს `find / -perm -4000 2>/dev/null` ბრძანებას?", ["ყველა ფარული ფაილი", "SUID ფაილები", "777 ფაილები", "ყველა სკრიპტი"], 1, "4000 — SUID ბიტი."),
  c("l4", "linux", "რომელ ფაილშია პაროლის ჰეშები Linux-ზე?", ["/etc/passwd", "/etc/shadow", "/etc/hosts", "/var/log/auth.log"], 1, "/etc/shadow ხელმისაწვდომია მხოლოდ root-ისთვის."),
  ty("l5", "linux", "რომელი ბრძანებით ვნახავთ, რომელი პორტები უსმენს პროცესებით (ss -...)? ჩაწერე სრული ბრძანება.", ["ss -tulpn", "ss -tlnp", "ss -ltnp", "ss -tulnp"], "ss -tulpn: TCP, UDP, listening, process, numeric."),
  c("l6", "linux", "რა აკეთებს `cmd1 | cmd2`?", ["ორივეს პარალელურად უშვებს", "cmd1-ის გამოტანას cmd2-ს გადასცემს", "cmd1-ს ფაილში წერს", "cmd2-ს მხოლოდ თუ cmd1 ჩავარდა"], 1, "Pipe — გამოტანა შესატანად."),
  c("l7", "linux", "რომელი დირექტორიაა განკუთვნილი ლოგებისთვის?", ["/etc", "/var/log", "/opt", "/usr"], 1, "/var/log."),
  ty("l8", "linux", "რომელი ბრძანება აჩვენებს, რა შეგიძლია sudo-თი გაუშვა? (ორი სიტყვა)", ["sudo -l"], "sudo -l — პირველი ნაბიჯი privesc-ში."),
  c("l9", "linux", "`chmod +x file` რას აკეთებს?", ["წაშლის ფაილს", "გაშვების უფლებას მიანიჭებს", "მფლობელს შეცვლის", "ფაილს დაშიფრავს"], 1, "x = execute."),
  // net
  c("n1", "net", "რომელ პორტზე მუშაობს SSH?", ["21", "22", "23", "80"], 1, "SSH — 22."),
  c("n2", "net", "TCP handshake-ის სწორი თანმიმდევრობა?", ["ACK, SYN, SYN/ACK", "SYN, SYN/ACK, ACK", "SYN, ACK, FIN", "SYN/ACK, SYN, ACK"], 1, "SYN → SYN/ACK → ACK."),
  c("n3", "net", "რომელი პროტოკოლი არ ამყარებს კავშირს და მიწოდებას არ ადასტურებს?", ["TCP", "UDP", "SSH", "HTTP"], 1, "UDP."),
  c("n4", "net", "რომელია კერძო (private) IP მისამართი?", ["8.8.8.8", "172.16.5.4", "185.12.4.1", "1.1.1.1"], 1, "172.16.0.0/12 — კერძო დიაპაზონია."),
  c("n5", "net", "რა დანიშნულება აქვს DNS-ს?", ["ფაილების გადაცემა", "დომენის თარგმნა IP-ად", "პაროლის დაშიფვრა", "ფოსტის გაგზავნა"], 1, "DNS — Domain Name System."),
  ty("n6", "net", "რომელ პორტზე მუშაობს HTTPS?", ["443"], "HTTPS — 443."),
  c("n7", "net", "HTTP სტატუს-კოდი 403 ნიშნავს:", ["გვერდი ვერ მოიძებნა", "წვდომა აკრძალულია", "სერვერის შეცდომა", "წარმატება"], 1, "403 Forbidden."),
  c("n8", "net", "OSI-ს რომელ ფენაზე მუშაობს IP?", ["2", "3", "4", "7"], 1, "მე-3 — Network."),
  ty("n9", "net", "რომელი სერვისი მუშაობს 3306 პორტზე? (ერთი სიტყვა)", ["mysql"], "MySQL — 3306."),
  // recon
  c("r1", "recon", "რომელი ბრძანება დაასკანირებს ყველა 65535 პორტს?", ["nmap -sV host", "nmap -p- host", "nmap -sn host", "nmap -A host"], 1, "-p- ნიშნავს ყველა პორტს."),
  c("r2", "recon", "რას ნიშნავს nmap-ში `filtered`?", ["პორტი ღიაა", "პორტი დახურულია, მაგრამ მიღწევადია", "firewall ბლოკავს და პასუხი არ ჩანს", "სერვისი გამორთულია"], 2, "filtered — ვერ ვხვდებით, ღიაა თუ არა."),
  ty("r3", "recon", "რომელი nmap პარამეტრები უშვებს default სკრიპტებს და ვერსიის აღმოჩენას? (მაგ.: -x -y)", ["-sc -sv", "-sv -sc", "-sc -sv", "-a"], "-sC -sV — ყველაზე გავრცელებული წყვილი."),
  c("r4", "recon", "რომელ ფაილში ხშირად ჩანს „დამალული“ გზები ვებსაიტზე?", ["index.html", "robots.txt", "favicon.ico", "style.css"], 1, "robots.txt-ის Disallow ხშირად გვიჩვენებს საინტერესო ადგილებს."),
  c("r5", "recon", "რისთვის გამოიყენება gobuster dir?", ["პაროლების გატეხვა", "დირექტორიებისა და ფაილების ძებნა", "ფაილების ატვირთვა", "SQL ინექცია"], 1, "ვებ დირექტორიების ბრუტფორსი."),
  c("r6", "recon", "რომელია პასიური რეკონის მაგალითი?", ["nmap -p- სამიზნე", "gobuster სამიზნეზე", "whois და Google dork", "hydra"], 2, "სამიზნესთან პირდაპირი კონტაქტი არ არის."),
  ty("r7", "recon", "ანონიმური FTP-ში შესასვლელი მომხმარებლის სახელი?", ["anonymous", "anon", "ftp"], "anonymous (ან ftp)."),
  // web
  c("w1", "web", "რომელი პეილოუდი ცდილობს SQL ავტორიზაციის გვერდის ავლას?", ["<script>alert(1)</script>", "' OR 1=1-- -", "../../etc/passwd", "; ls"], 1, "' OR 1=1-- - ცვლის SQL მოთხოვნის ლოგიკას."),
  c("w2", "web", "რომელი დაცვა აჩერებს SQLi-ს ყველაზე ეფექტურად?", ["JavaScript ვალიდაცია", "Prepared statements", "ბრაუზერის cookie", "გვერდის დამალვა"], 1, "პარამეტრიზებული მოთხოვნები."),
  c("w3", "web", "Stored XSS-ის მთავარი თავისებურება?", ["მხოლოდ URL-ში ჩანს", "პეილოუდი სერვერზე ინახება და ბევრ მომხმარებელზე მუშაობს", "მხოლოდ ადმინისთვის მუშაობს", "სერვერის OS-ს აზიანებს"], 1, "ბაზაში შენახული კოდი ყველა ვიზიტორზე სრულდება."),
  c("w4", "web", "რა არის IDOR?", ["სუსტი პაროლი", "სხვისი ობიექტის წვდომა ID-ის შეცვლით", "ბაზის გაჟონვა", "DDoS"], 1, "უფლების შემოწმება აკლია."),
  c("w5", "web", "რომელი გვაძლევს /etc/passwd-ის წაკითხვის საშუალებას?", ["' UNION SELECT", "?file=../../../../etc/passwd", "<img src=x>", "ping 8.8.8.8"], 1, "Path traversal / LFI."),
  c("w6", "web", "რომელი cookie-ატრიბუტი კრძალავს JavaScript-ისთვის წაკითხვას?", ["Secure", "HttpOnly", "SameSite", "Path"], 1, "HttpOnly."),
  c("w7", "web", "`ping -c 1 8.8.8.8; id` — რა სისუსტის მაგალითია?", ["XSS", "Command Injection", "CSRF", "IDOR"], 1, "მეორე ბრძანება გამყოფით ერთვება."),
  ty("w8", "web", "რომელი ხელსაწყო ავტომატურად ეძებს SQL ინექციას? (ერთი სიტყვა)", ["sqlmap"], "sqlmap."),
  c("w9", "web", "OWASP Top 10-ში პირველ ადგილზე მდგარი სისუსტეა:", ["Injection", "Broken Access Control", "XSS", "SSRF"], 1, "2021 ვერსიაში — Broken Access Control."),
  // crypto
  c("c1", "crypto", "Base64 არის:", ["დაშიფვრა", "ჰეშირება", "კოდირება", "ციფრული ხელმოწერა"], 2, "გასაღები არ არის, ამიტომ უსაფრთხოებას არ იძლევა."),
  c("c2", "crypto", "რამდენი სიმბოლოა MD5 ჰეშში (hex)?", ["16", "32", "40", "64"], 1, "128 ბიტი = 32 hex."),
  c("c3", "crypto", "პაროლის შესანახად რომელია სწორი არჩევანი?", ["MD5", "SHA-1", "bcrypt", "Base64"], 2, "bcrypt (ან argon2) განზრახ ნელია და salt-ს შეიცავს."),
  c("c4", "crypto", "salt-ის მთავარი როლი?", ["ჰეშს ამოკლებს", "ერთნაირი პაროლისგან განსხვავებულ ჰეშს ქმნის", "პაროლს აშიფრავს", "ბრუტფორსს სწრაფს ხდის"], 1, "rainbow table-ებს აჩერებს."),
  ty("c5", "crypto", "რომელი wordlist არის ყველაზე ცნობილი პაროლების სია Kali-ზე? (სახელი)", ["rockyou", "rockyou.txt"], "rockyou.txt — 14 მილიონი პაროლი."),
  c("c6", "crypto", "რომელი ბრძანება დეკოდირებს Base64-ს?", ["base64 -d", "md5sum", "xxd -p", "tr"], 0, "base64 -d."),
  c("c7", "crypto", "ჰეშიდან ორიგინალის პირდაპირ მიღება:", ["ყოველთვის შესაძლებელია", "ცალმხრივი ფუნქციის გამო შეუძლებელია, ხდება მხოლოდ გამოცნობა", "გასაღებით შესაძლებელია", "მხოლოდ SHA-256-ზე"], 1, "ჰეში ცალმხრივია; „გატეხვა“ = ცდა და შედარება."),
  // privesc
  c("p1", "privesc", "`sudo -l`-ში ვხედავთ `(root) NOPASSWD: /usr/bin/find`. შემდეგი ნაბიჯი?", ["დავიმალოთ", "GTFOBins-ზე find-ის გამოყენების ძიება", "ხელახლა ნმაპი", "ჩავთიშოთ ssh"], 1, "find -exec გვაძლევს shell-ს."),
  c("p2", "privesc", "რატომ საშიშია root-ის cron სკრიპტი `rwxrwxrwx`-ით?", ["ნელა მუშაობს", "ნებისმიერს შეუძლია მისი შეცვლა და root-ით შესრულება", "ლოგებს ავსებს", "არაფრით"], 1, "ჩაწერადი სკრიპტი = root-ის კოდი."),
  ty("p3", "privesc", "რომელი ბრძანებით ვიწყებთ SUID bash-ის გამოყენებას root-ის უფლებებით? (ორი სიტყვა)", ["bash -p"], "-p არ უშვებს effective UID-ის დაკარგვას."),
  c("p4", "privesc", "რა არის reverse shell?", ["სამიზნე თავად უკავშირდება თავდამსხმელს", "თავდამსხმელი უკავშირდება ღია პორტს", "ფაილის ატვირთვა", "VPN ტიპი"], 0, "სამიზნე იწყებს კავშირს."),
  c("p5", "privesc", "რომელი ხელსაწყო ამჟღავნებს root-ის პროცესებს ლოგინის გარეშე?", ["pspy", "gobuster", "hydra", "sqlmap"], 0, "pspy ადევნებს თვალს პროცესებს."),
  ty("p6", "privesc", "რომელი ბრძანებით ვაუმჯობესებთ shell-ს Python-ით? (მოდულის სახელი)", ["pty"], "python3 -c 'import pty; pty.spawn(\"/bin/bash\")'"),
  c("p7", "privesc", "GTFOBins არის:", ["ექსპლოიტების ბაზა Windows-ისთვის", "Unix ბინარების ბოროტად გამოყენების სია", "პაროლების ლექსიკონი", "Nmap სკრიპტი"], 1, "gtfobins.github.io."),
  // defense
  c("d1", "defense", "auth.log-ში ბევრი Failed password და მერე Accepted იმავე IP-დან ნიშნავს:", ["ნორმალურ აქტივობას", "წარმატებულ brute force-ს", "DNS-ის პრობლემას", "firewall-ის შეცდომას"], 1, "კლასიკური ბრუტფორსის წარმატება."),
  c("d2", "defense", "რა არის MFA?", ["ერთი პაროლი", "პაროლი + მეორე ფაქტორი", "VPN", "ანტივირუსი"], 1, "მრავალფაქტორიანი ავტორიზაცია."),
  c("d3", "defense", "რომელი SSH პარამეტრი კრძალავს root-ით შესვლას?", ["PermitRootLogin no", "PasswordAuthentication yes", "Port 22", "MaxSessions 10"], 0, "PermitRootLogin no."),
  c("d4", "defense", "SIEM-ის დანიშნულებაა:", ["ფაილების დაშიფვრა", "ლოგების ცენტრალიზაცია და ანალიზი", "ბრუტფორსი", "სკანირება"], 1, "Splunk, Wazuh, ELK."),
  c("d5", "defense", "CVSS 9.3 რომელ დონეს ეკუთვნის?", ["Low", "Medium", "High", "Critical"], 3, "9.0–10.0 — Critical."),
  ty("d6", "defense", "პრინციპი, როცა მომხმარებელს მხოლოდ საჭირო უფლებები აქვს — ინგლისურად (3 სიტყვა, პატარა ასოებით)", ["least privilege", "principle of least privilege"], "Least privilege."),
  c("d7", "defense", "პენტესტის ანგარიშის რომელი ნაწილია განკუთვნილი მენეჯმენტისთვის?", ["Findings", "Executive summary", "Appendix", "Raw logs"], 1, "ერთგვერდიანი, არატექნიკური დასკვნა."),
];

export const questions: Question[] = [...baseQuestions, ...moreQuestions, ...advancedQuestions];
