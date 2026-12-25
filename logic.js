// LinkLens core heuristics — pure functions, no network, no storage.
// Works in the browser (window.LinkLens) and in Node (module.exports).
(function (root) {
  "use strict";

  var BRANDS = ["paypal","google","microsoft","apple","amazon","netflix","instagram","facebook","whatsapp","telegram","binance","coinbase","metamask","steam","roblox","discord","tiktok","youtube","github","devpost","bank","ovo","dana","gopay","shopee","tokopedia"];
  var SHORTENERS = ["bit.ly","tinyurl.com","t.co","goo.gl","rb.gy","cutt.ly","is.gd","s.id","rebrand.ly","shorturl.at","tiny.cc","ow.ly","buff.ly"];
  var RISKY_TLDS = ["zip","mov","top","xyz","click","link","online","site","fun","icu","buzz","work","live","quest","sbs","cfd","rest","gq","tk","ml","ga","cf"];

  function levenshtein(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1,
        d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    }
    return d[m][n];
  }

  // Normalise common lookalike substitutions: paypa1 -> paypal, g00gle -> google
  function deconfuse(s) {
    return s.toLowerCase()
      .replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e")
      .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t")
      .replace(/rn/g, "m").replace(/vv/g, "w").replace(/-/g, "");
  }

  function extractUrls(text) {
    var re = /\b((?:https?:\/\/)?(?:(?:\d{1,3}\.){3}\d{1,3}|(?:[a-z0-9-]+\.)+[a-z]{2,})(?:\/[^\s]*)?)/gi;
    var out = [], seen = {}, m;
    while ((m = re.exec(text || "")) !== null) {
      var raw = m[1].replace(/[.,;:!?)\]]+$/, "");
      if (!seen[raw]) { seen[raw] = 1; out.push(raw); }
    }
    return out;
  }

  function hostOf(url) {
    var u = url.replace(/^https?:\/\//i, "").split("/")[0].split("@").pop().split(":")[0];
    return u.toLowerCase();
  }

  function checkUrl(url, flags) {
    var host = hostOf(url), score = 0;
    var labels = host.split(".");
    var tld = labels[labels.length - 1];
    var sld = labels.length >= 2 ? labels[labels.length - 2] : host;

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      score += 30; flags.push({ level: "high", text: "Link goes to a raw IP address (" + host + "), not a named website." });
    }
    if (host.indexOf("xn--") !== -1) {
      score += 25; flags.push({ level: "high", text: "Punycode domain (" + host + ") can disguise lookalike letters." });
    }
    if (SHORTENERS.indexOf(host) !== -1) {
      score += 15; flags.push({ level: "medium", text: "Shortened link (" + host + ") hides the real destination." });
    }
    if (RISKY_TLDS.indexOf(tld) !== -1) {
      score += 10; flags.push({ level: "medium", text: "Unusual domain ending ." + tld + " is common in throwaway scam sites." });
    }
    if (labels.length >= 4) {
      score += 10; flags.push({ level: "medium", text: "Many subdomains (" + host + ") can bury the real site name." });
    }
    if ((host.match(/-/g) || []).length >= 2) {
      score += 8; flags.push({ level: "low", text: "Domain " + host + " uses several hyphens, a common impersonation trick." });
    }
    if (/^http:\/\//i.test(url)) {
      score += 8; flags.push({ level: "low", text: "Link uses plain http, so the connection is not encrypted." });
    }
    if (url.indexOf("@") !== -1) {
      score += 20; flags.push({ level: "high", text: "Link contains @, which can hide the real destination host." });
    }
    // Brand lookalike: a label that is close to, but not exactly, a known brand,
    // or a brand name buried in a subdomain of some other site.
    labels.forEach(function (label, idx) {
      var parts = label.split("-").concat([label]);
      parts.forEach(function (part) {
        var clean = deconfuse(part);
        BRANDS.forEach(function (brand) {
          if (clean === brand && sld !== brand && deconfuse(sld) !== brand) {
            score += 25;
            if (part.toLowerCase() !== brand) {
              flags.push({ level: "high", text: "Domain \"" + label + "\" looks like a misspelling of \"" + brand + "\" (lookalike letters)." });
            } else {
              flags.push({ level: "high", text: "\"" + brand + "\" appears in the address but the actual site is " + sld + "." + tld + "." });
            }
          } else if (idx === labels.length - 2 && clean !== brand &&
                     clean.length >= 4 && levenshtein(clean, brand) <= (brand.length <= 5 ? 1 : 2) &&
                     Math.abs(clean.length - brand.length) <= 2) {
            score += 25;
            flags.push({ level: "high", text: "Domain \"" + label + "\" looks like a misspelling of \"" + brand + "\"." });
          }
        });
      });
    });
    return score;
  }

  var TEXT_RULES = [
    { re: /\b(otp|one[- ]time (code|password)|verification code|kode verifikasi|kode otp)\b/i, score: 30, level: "high",
      text: "Asks for a one-time code. Real services never ask you to share it." },
    { re: /\b(seed phrase|recovery phrase|private key|mnemonic)\b/i, score: 35, level: "high",
      text: "Asks for a seed phrase or private key — that hands over the whole wallet." },
    { re: /\b(password|kata sandi)\b[^.]{0,40}\b(send|share|enter|kirim|masukkan)\b|\b(send|share|enter|kirim)\b[^.]{0,40}\b(password|kata sandi)\b/i, score: 25, level: "high",
      text: "Asks you to send or enter your password." },
    { re: /\b(urgent|immediately|act now|within \d+ (minutes|hours)|account (will be|has been) (suspended|locked|closed|deleted)|segera|mendesak|akun.*(diblokir|ditutup|dihapus))\b/i, score: 15, level: "medium",
      text: "Creates urgency or threatens account closure to stop you checking." },
    { re: /\b(you (have )?won|winner|prize|giveaway|free (iphone|money|crypto|usdt|bitcoin)|claim your|selamat.*menang|hadiah gratis|klaim hadiah)\b/i, score: 15, level: "medium",
      text: "Promises a prize or free money — a classic lure." },
    { re: /\b(double your|guaranteed profit|100% profit|investment.*guaranteed|pasti untung|dijamin untung)\b/i, score: 20, level: "high",
      text: "Guarantees profit. No real investment can promise that." },
    { re: /\b(pay|transfer|send|deposit|bayar|kirim uang|top ?up)\b[^.]{0,50}\b(fee|tax|unlock|release|activate|biaya|pajak|aktivasi)\b/i, score: 20, level: "high",
      text: "Asks for a payment to unlock or release something." },
    { re: /\b(gift card|steam card|voucher code|kode voucher)\b/i, score: 15, level: "medium",
      text: "Mentions gift cards or voucher codes, which scammers use because they are hard to trace." },
    { re: /\b(do not tell|don't tell|keep (this|it) secret|jangan beritahu|rahasiakan)\b/i, score: 15, level: "medium",
      text: "Tells you to keep it secret so nobody can warn you." },
    { re: /\b(install|download|unduh|pasang)\b[^.]{0,40}\.(apk|exe|msi|dmg)\b|\.(apk|exe)\b/i, score: 20, level: "high",
      text: "Pushes an app file (.apk/.exe) outside an official app store." },
    { re: /\b(connect (your )?wallet|validate (your )?wallet|sync (your )?wallet)\b/i, score: 20, level: "high",
      text: "Asks you to connect or \"validate\" a crypto wallet on an unknown site." },
    { re: /\b(dear (customer|user|member)|pelanggan yang terhormat)\b/i, score: 5, level: "low",
      text: "Generic greeting instead of your name." }
  ];

  function analyse(text) {
    text = (text || "").trim();
    var flags = [], score = 0;
    if (!text) return { score: 0, verdict: "empty", flags: [], urls: [], steps: [] };
    var urls = extractUrls(text);
    urls.forEach(function (u) { score += checkUrl(u, flags); });
    TEXT_RULES.forEach(function (rule) {
      if (rule.re.test(text)) { score += rule.score; flags.push({ level: rule.level, text: rule.text }); }
    });
    if (urls.length && /\b(login|log in|sign in|verify|confirm|masuk|verifikasi)\b/i.test(text)) {
      score += 10;
      flags.push({ level: "medium", text: "Message pushes you to log in or verify through its own link." });
    }
    score = Math.min(100, score);
    var verdict = score >= 55 ? "danger" : score >= 30 ? "suspicious" : score >= 10 ? "caution" : "low";
    var steps = verdict === "low"
      ? ["No strong scam signals found — still open the official app or type the address yourself instead of tapping links in messages.",
         "Never share one-time codes, passwords, or seed phrases with anyone."]
      : ["Do not tap the link, reply, or send money or codes.",
         "Open the official app, or type the official website address yourself, and check there.",
         "Ask a trusted person to look at the message with you.",
         "Report and block the sender in the app where it arrived.",
         "If you already entered a password or code, change the password now and turn on two-step verification."];
    // Deduplicate identical flag texts, keep highest level first.
    var seen = {}, uniq = [];
    flags.forEach(function (f) { if (!seen[f.text]) { seen[f.text] = 1; uniq.push(f); } });
    var rank = { high: 0, medium: 1, low: 2 };
    uniq.sort(function (a, b) { return rank[a.level] - rank[b.level]; });
    return { score: score, verdict: verdict, flags: uniq, urls: urls, steps: steps };
  }

  var api = { analyse: analyse, extractUrls: extractUrls, hostOf: hostOf, levenshtein: levenshtein, deconfuse: deconfuse };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.LinkLens = api;
})(typeof window !== "undefined" ? window : globalThis);
