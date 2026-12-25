(function () {
  "use strict";
  var SAMPLES = [
    "CONGRATULATIONS! You have won a free iPhone in our giveaway. Claim your prize within 2 hours at bit.ly/claim-prize-now and pay a small delivery fee to release it.",
    "URGENT: Dear customer, your account will be locked today. Verify immediately at secure-login.bank-verify.top and send us the OTP verification code we just sent you.",
    "Official giveaway: double your crypto, guaranteed profit! Connect your wallet at metamask-airdrop-claim.xyz and enter your seed phrase to validate your wallet.",
    "Hi, class moved to 10am tomorrow in room 204. Notes are on the school portal, see you there!"
  ];
  var VERDICTS = {
    danger:    { icon: "⛔", title: "Very likely a scam", sub: "Multiple strong scam signals. Do not tap, reply, or send anything.", color: "#dc2626" },
    suspicious:{ icon: "⚠️", title: "Suspicious", sub: "Several scam signals. Treat it as unsafe until you verify through official channels.", color: "#d97706" },
    caution:   { icon: "🟡", title: "Be careful", sub: "Some warning signs. Verify through the official app or website yourself.", color: "#ca8a04" },
    low:       { icon: "✅", title: "No strong signals", sub: "Nothing obviously scammy found — but no checker can guarantee safety.", color: "#16a34a" }
  };
  var input = document.getElementById("input");
  var last = null, lastText = "";

  function render(result, text) {
    last = result; lastText = text;
    var v = VERDICTS[result.verdict] || VERDICTS.low;
    document.getElementById("result").classList.remove("hidden");
    document.getElementById("badge").textContent = v.icon;
    document.getElementById("verdict-title").textContent = v.title;
    document.getElementById("verdict-sub").textContent = v.sub;
    document.getElementById("score").textContent = result.score;
    var fill = document.getElementById("meter-fill");
    fill.style.width = result.score + "%";
    fill.style.background = v.color;
    var ul = document.getElementById("flags");
    ul.innerHTML = "";
    result.flags.forEach(function (f) {
      var li = document.createElement("li");
      li.className = f.level;
      var lvl = document.createElement("span");
      lvl.className = "lvl"; lvl.textContent = f.level;
      li.appendChild(lvl);
      li.appendChild(document.createTextNode(f.text));
      ul.appendChild(li);
    });
    document.getElementById("no-flags").classList.toggle("hidden", result.flags.length > 0);
    var ol = document.getElementById("steps");
    ol.innerHTML = "";
    result.steps.forEach(function (s) {
      var li = document.createElement("li");
      li.textContent = s;
      ol.appendChild(li);
    });
    document.getElementById("result").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function check() {
    var text = input.value.trim();
    if (!text) { input.focus(); return; }
    render(window.LinkLens.analyse(text), text);
  }

  document.getElementById("check").addEventListener("click", check);
  document.getElementById("clear").addEventListener("click", function () {
    input.value = "";
    document.getElementById("result").classList.add("hidden");
    input.focus();
  });
  document.querySelectorAll("[data-sample]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      input.value = SAMPLES[Number(btn.getAttribute("data-sample"))];
      check();
    });
  });
  // Deep link: ?sample=0..3 preloads a sample and checks it (handy for demos).
  var m = /[?&]sample=(\d)/.exec(window.location.search);
  if (m && SAMPLES[Number(m[1])]) { input.value = SAMPLES[Number(m[1])]; check(); }

  document.getElementById("copy").addEventListener("click", function () {
    if (!last) return;
    var lines = ["LinkLens check — risk " + last.score + "/100 (" + (VERDICTS[last.verdict] || {}).title + ")",
      "Message: " + lastText.slice(0, 300), "Signals:"];
    last.flags.forEach(function (f) { lines.push("- [" + f.level + "] " + f.text); });
    lines.push("Next: " + last.steps.join(" "));
    var done = function () {
      var c = document.getElementById("copied");
      c.classList.remove("hidden");
      setTimeout(function () { c.classList.add("hidden"); }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join("\n")).then(done, done);
    } else { done(); }
  });
})();
