// LinkLens tests — run: node test.js
const assert = require("assert");
const { analyse, extractUrls, hostOf, levenshtein, deconfuse } = require("./logic.js");

let passed = 0;
function check(name, fn) { fn(); passed++; console.log("PASS", name); }

check("levenshtein basics", () => {
  assert.strictEqual(levenshtein("paypal", "paypal"), 0);
  assert.strictEqual(levenshtein("paypa1", "paypal"), 1);
  assert.ok(levenshtein("google", "banana") > 2);
});
check("deconfuse lookalikes", () => {
  assert.strictEqual(deconfuse("paypa1"), "paypal");
  assert.strictEqual(deconfuse("g00gle"), "google");
  assert.strictEqual(deconfuse("rnicrosoft"), "microsoft");
});
check("extract urls", () => {
  const urls = extractUrls("go to https://example.com/a and bit.ly/x now.");
  assert.deepStrictEqual(urls, ["https://example.com/a", "bit.ly/x"]);
});
check("hostOf strips path and userinfo trick", () => {
  assert.strictEqual(hostOf("https://paypal.com@evil.example/x"), "evil.example");
});
check("empty input", () => {
  assert.strictEqual(analyse("").verdict, "empty");
  assert.strictEqual(analyse("   ").score, 0);
});
check("normal message scores low", () => {
  const r = analyse("Hi, class moved to 10am tomorrow in room 204. See you there!");
  assert.strictEqual(r.verdict, "low");
  assert.strictEqual(r.flags.length, 0);
});
check("official domain alone is not flagged as lookalike", () => {
  const r = analyse("Your receipt is at https://www.paypal.com/activity");
  assert.ok(!r.flags.some(f => /misspelling|appears in the address/.test(f.text)));
});
check("prize scam is danger", () => {
  const r = analyse("CONGRATULATIONS you have won a free iPhone giveaway! Claim your prize within 2 hours at bit.ly/claim-now and pay a delivery fee to release it.");
  assert.strictEqual(r.verdict, "danger");
  assert.ok(r.score >= 55);
});
check("fake bank OTP phish is danger", () => {
  const r = analyse("URGENT dear customer, your account will be locked. Verify immediately at secure-login.bank-verify.top and send the OTP verification code.");
  assert.strictEqual(r.verdict, "danger");
  assert.ok(r.flags.some(f => /one-time code/i.test(f.text)));
});
check("seed phrase request is flagged high", () => {
  const r = analyse("Connect your wallet and enter your seed phrase to validate your wallet for the airdrop.");
  assert.ok(r.flags.some(f => f.level === "high" && /seed phrase/i.test(f.text)));
  assert.ok(r.score >= 55);
});
check("lookalike domain detected", () => {
  const r = analyse("Login at https://paypa1-secure.example.xyz now");
  assert.ok(r.flags.some(f => /misspelling of "paypal"/.test(f.text)));
});
check("brand in subdomain detected", () => {
  const r = analyse("Open https://paypal.com.secure-check.example/login");
  assert.ok(r.flags.some(f => /actual site is/.test(f.text)));
});
check("raw IP link flagged", () => {
  const r = analyse("Verify at http://185.220.10.4/login");
  assert.ok(r.flags.some(f => /raw IP/.test(f.text)));
});
check("indonesian scam phrasing detected", () => {
  const r = analyse("Selamat anda menang hadiah gratis! Segera klaim hadiah dan kirim kode OTP anda, akun akan diblokir.");
  assert.ok(r.score >= 30);
});
check("score capped at 100 and steps present", () => {
  const r = analyse("URGENT you won free crypto giveaway guaranteed profit double your money, send seed phrase and OTP code, pay fee to unlock, install app.apk, keep this secret, connect your wallet at bit.ly/x");
  assert.strictEqual(r.score, 100);
  assert.ok(r.steps.length >= 3);
});
check("flags deduplicated and sorted high first", () => {
  const r = analyse("Send the OTP code, send the OTP verification code now, urgent act now");
  const texts = r.flags.map(f => f.text);
  assert.strictEqual(new Set(texts).size, texts.length);
  assert.strictEqual(r.flags[0].level, "high");
});

console.log(`\n${passed} tests passed`);
