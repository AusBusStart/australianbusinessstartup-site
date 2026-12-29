/*
 * Ask Bec — floating site-guide widget.
 * Quick buttons answer immediately in the browser. Typed questions try
 * the chat Worker, then fall back to a client-side site index.
 */
(function () {
  "use strict";

  if (window.__absBecChat) return;
  window.__absBecChat = true;

  var CHAT_URL = "https://chat.australianbusinessstartup.com.au/api/chat";
  var CHAT_TIMEOUT_MS = 6000;
  var MAX_QUESTION = 300;
  var FACEBOOK_GROUP = "https://www.facebook.com/groups/AusBusStart";

  var PAGES = [
    { path: "/", title: "Home", summary: "Start-a-business guides, the newsletter, and the free Scam Watch offer.", keywords: "home start business australia founder newsletter community" },
    { path: "/#signup", title: "Newsletter and free Scam Watch guide", summary: "Sign up for the newsletter and we will send the free Scam Watch guide.", keywords: "newsletter signup sign up subscribe email scam watch guide free guide" },
    { path: "/guides/", title: "Startup guides", summary: "Practical Australian guides for idea viability, ABN, business name, trade marks, structure, GST, bookkeeping, licences, insurance, marketing, grants, buying a business or franchise, selling a small business and turning a business into a franchise.", keywords: "guides startup start-up how to start trade mark trademark bookkeeping viable idea licences permits insurance marketing selling franchise buy" },
    { path: "/guides/is-my-business-idea-viable.html", title: "Is my business idea viable?", summary: "A short check before you register: business.gov.au's three questions, talking to customers, a small test sale and a rough break-even. General information, not advice.", keywords: "viable viability business idea feasibility market research customers test sale break-even validate" },
    { path: "/guides/how-to-start-a-business-in-australia.html", title: "How to start a business in Australia", summary: "The usual order, from structure and an ABN through to tax, licences and records.", keywords: "start a business starting business steps licences insurance records hobby" },
    { path: "/guides/how-to-apply-for-an-abn.html", title: "How to apply for an ABN", summary: "Who can get an ABN, how to apply for free, and why there is no renewal fee.", keywords: "abn australian business number apply register renewal expire invoice abr" },
    { path: "/guides/register-a-business-name.html", title: "Register a business name", summary: "When ASIC says you need a name, and what the current fee is.", keywords: "business name asic register trading name renewal fake invoice" },
    { path: "/guides/trade-marks-australia.html", title: "Trade marks in Australia", summary: "General information on what a trade mark is, how it differs from a business name or domain, and IP Australia's published fees. This page does not say whether a name is available or infringes.", keywords: "trade mark trademark brand protection IP Australia TM Headstart ® logo protection" },
    { path: "/guides/sole-trader-partnership-or-company.html", title: "Sole trader, partnership or company", summary: "A plain comparison of tax, liability and the cost of registering.", keywords: "sole trader partnership company pty ltd structure liability" },
    { path: "/guides/small-business-grants-australia.html", title: "Small business grants and support", summary: "Where to look for free, and how to spot a grant scam.", keywords: "grants grant funding support government scam" },
    { path: "/guides/gst-registration-basics.html", title: "GST registration basics", summary: "The $75,000 threshold, and who has to register before they reach it.", keywords: "gst goods services tax threshold 75000 register bas" },
    { path: "/guides/bookkeeping-basics-australia.html", title: "Bookkeeping basics", summary: "General information on what records to keep, for how long, a simple weekly routine, and when a BAS agent or accountant may help. Not tax advice.", keywords: "bookkeeping receipts records 5 years tax invoice BAS agent bookkeeper Payday Super STP cash vs accrual" },
    { path: "/guides/business-licences-and-permits-australia.html", title: "Business licences and permits in Australia", summary: "General information on finding licences and permits: start with ABLIS, then check council, state and federal rules. This page does not say which licence a particular business needs.", keywords: "licence license permit ABLIS council approval food business home-based zoning" },
    { path: "/guides/business-insurance-australia.html", title: "Business insurance in Australia", summary: "General information on insurance the law may require, cover that leases and councils often ask for, and how to check a policy. Not insurance advice.", keywords: "insurance public liability workers compensation CTP professional indemnity PDS TMD broker" },
    { path: "/guides/marketing-your-business-australia.html", title: "Marketing your new business in Australia", summary: "General information on marketing a new business on a tight budget: one customer, a Google profile, honest claims and Spam Act consent. Not advice.", keywords: "marketing customers first customers google business profile spam act reviews giveaway" },
    { path: "/guides/selling-a-business-australia.html", title: "Selling a small business in Australia", summary: "General information on preparing, valuing, selling and handing over a small business, including asset sale vs share sale, GST, CGT, staff and leases. Not advice.", keywords: "sell selling business sale valuation broker asset sale share sale going concern goodwill cgt handover" },
    { path: "/guides/buy-build-or-franchise-australia.html", title: "Should you start from scratch, buy a business or buy a franchise?", summary: "General information comparing starting from scratch, buying an existing business and buying a franchise, including due diligence, GST, staff and the Franchising Code. Not advice.", keywords: "buy a business buying a franchise franchisee start from scratch due diligence going concern" },
    { path: "/guides/turning-your-business-into-a-franchise-australia.html", title: "Turning your business into a franchise in Australia", summary: "General information on franchising a proven business: readiness, licensing, brand protection and the Franchising Code. Not advice.", keywords: "franchise my business franchisor franchising code franchise disclosure register" },
    { path: "/tools.html", title: "Recommended tools", summary: "Official registers and a few labelled tools. Some links are affiliate links.", keywords: "tools recommend software shopify domain hosting accounting invoice paid on time" },
    { path: "/show.html", title: "The Australian Business Startup Show", summary: "Weekly video series, usually about five minutes. AI-generated hosts Bootstrap Bec and Venture Vinny. Latest is Episode 7, published 27 December 2026. Watch on the show page or YouTube, or listen on Spotify, Apple Podcasts, or go.australianbusinessstartup.com.au/podcast.", keywords: "show startup show video youtube episode episode 7 bootstrap bec venture vinny hosts podcast spotify apple podcasts listen" },
    { path: "/5-in-25.html", title: "5 in 25", summary: "Short interviews with Australian business owners. Five questions in about 25 minutes. Published episode: Ray Griffin, 25 November 2026. Apply to be a guest from the 5 in 25 page. Separate from the weekly Show.", keywords: "5 in 25 five in 25 interview guest ray griffin founder story apply to be a guest" },
    { path: "/articles/", title: "Articles", summary: "Articles from Australian Business Startup and, when booked, sponsored partners.", keywords: "articles blog posts sponsored" },
    { path: "/articles/first-10-customers.html", title: "How to get your first 10 customers", summary: "Finding early customers without a big ad budget.", keywords: "customers marketing first 10 sales google business profile" },
    { path: "/scam-watch-summary.html", title: "Scam Watch summary", summary: "Scams that follow an ABN or business name registration, and where to report them.", keywords: "scam scams fraud ato asic renewal invoice phishing report scamwatch" },
    { path: "/gift-card-scam-from-the-boss.html", title: "Gift card scam from the boss", summary: "What to do if a message from your boss asks you to buy gift cards.", keywords: "gift card boss manager facebook page disabled scam" },
    { path: "/checklists/christmas-shutdown.html", title: "Christmas shutdown checklist", summary: "Free Christmas and New Year shutdown checklist for Australian small businesses.", keywords: "christmas shutdown checklist holiday pay bas super january" },
    { path: "/handbook.html", title: "Complete Starter Guides Handbook", summary: "All 15 Australian startup guides in launch order, plus a 3-page printable toolkit, sent by email after sign-up.", keywords: "handbook complete starter guides handbook printable pdf toolkit launch checklist" },
    { path: "/advertise.html", title: "Advertise with us", summary: "Sponsored posts in the Facebook group, job posts and website articles.", keywords: "advertise advertising sponsor sponsored post job ad booking paypal" },
    { path: "/advertising-terms.html", title: "Advertising Terms", summary: "Terms for advertising and sponsorship with Australian Business Startup.", keywords: "advertising terms sponsorship conditions refund" },
    { path: "/about.html", title: "About", summary: "Who runs Australian Business Startup, and how to contact them.", keywords: "about who runs enviga contact james facebook group" },
    { path: "/privacy.html", title: "Privacy Policy", summary: "What we collect through the website and newsletter, and what we do with it.", keywords: "privacy policy personal information data" }
  ];

  var SYNONYMS = {
    abn: ["abn", "australian business number", "business number"],
    gst: ["gst", "goods and services tax"],
    bookkeeping: ["bookkeeping", "receipts", "records", "5 years", "tax invoice", "bas agent", "bookkeeper", "payday super", "stp", "cash vs accrual"],
    scam: ["scam", "scams", "fraud", "phishing", "scamwatch", "scam watch"],
    newsletter: ["newsletter", "subscribe", "signup", "sign up", "email list"],
    facebook: ["facebook", "fb", "group", "community"],
    advertise: ["advertise", "advertising", "sponsor", "sponsorship", "promoted"],
    show: ["show", "podcast", "youtube", "episode", "bec", "vinny", "spotify", "apple podcasts"],
    tools: ["tools", "software", "recommend", "recommended"],
    grant: ["grant", "grants", "funding"],
    name: ["business name", "trading name", "asic"],
    trademark: ["trade mark", "trademark", "brand protection", "ip australia", "tm headstart", "logo protection"],
    viable: ["viable", "viability", "business idea", "feasibility", "break-even", "break even", "test sale", "market research"],
    licences: ["licence", "licences", "license", "licenses", "permit", "permits", "ablis", "council approval"],
    insurance: ["insurance", "public liability", "workers compensation", "workers' compensation", "ctp", "professional indemnity"],
    structure: ["sole trader", "partnership", "company", "pty", "structure"],
    christmas: ["christmas", "shutdown", "holiday", "new year"],
    gift: ["gift card", "gift cards", "boss"],
    privacy: ["privacy", "personal information"],
    customers: ["customers", "clients", "marketing", "sales"],
    selling: ["sell a business", "selling a business", "selling my business", "business sale", "valuation", "business broker", "going concern"],
    interview: ["5 in 25", "interview", "guest", "apply to be a guest", "ray griffin"]
  };

  var QUICK = [
    { id: "guides", label: "Startup guides", reply: "The startup guides cover the usual steps for starting a business in Australia.", links: [
      { title: "Startup guides", url: "/guides/" },
      { title: "How to start a business in Australia", url: "/guides/how-to-start-a-business-in-australia.html" },
      { title: "How to apply for an ABN", url: "/guides/how-to-apply-for-an-abn.html" }
    ]},
    { id: "tools", label: "Recommended tools", reply: "Here are the tools and official registers we list for getting set up.", links: [
      { title: "Tools we recommend", url: "/tools.html" }
    ]},
    { id: "show", label: "Startup Show", reply: "The Australian Business Startup Show is the weekly video series with Bootstrap Bec and Venture Vinny. The latest episode is Episode 7. 5 in 25 is the separate interview series.", links: [
      { title: "The Startup Show", url: "/show.html" },
      { title: "5 in 25 interviews", url: "/5-in-25.html" }
    ]},
    { id: "newsletter", label: "Newsletter & free Scam Watch guide", reply: "Sign up on the home page for the newsletter and the free Scam Watch guide. There is also a short public summary.", links: [
      { title: "Newsletter sign-up", url: "/#signup" },
      { title: "Scam Watch summary", url: "/scam-watch-summary.html" }
    ]},
    { id: "advertise", label: "Advertise with us", reply: "You can book a sponsored post, a paid job post, a website article, or a monthly Bronze, Silver or Gold sponsorship.", links: [
      { title: "Advertise with us", url: "/advertise.html" },
      { title: "Advertising Terms", url: "/advertising-terms.html" }
    ]},
    { id: "facebook", label: "Join the Facebook group", reply: "The Facebook group is where Australian founders ask questions and share what works.", links: [
      { title: "Join the Facebook group", url: FACEBOOK_GROUP }
    ]}
  ];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function avatarHtml(size) {
    return (
      '<picture>' +
      '<source type="image/webp" srcset="/images/bec-avatar.webp">' +
      '<img class="bec-avatar" src="/images/bec-avatar.png" width="' + size + '" height="' + size + '" alt="">' +
      "</picture>"
    );
  }

  function normalise(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9$]+/g, " ")
      .trim();
  }

  var STOP = {
    a: 1, an: 1, the: 1, and: 1, or: 1, to: 1, of: 1, in: 1, on: 1, for: 1,
    how: 1, do: 1, i: 1, my: 1, me: 1, is: 1, it: 1, what: 1, where: 1,
    can: 1, with: 1, from: 1, this: 1, that: 1, please: 1, about: 1
  };

  function tokens(text) {
    return normalise(text).split(/\s+/).filter(function (t) {
      return t && !STOP[t];
    });
  }

  function expandQuery(query) {
    var q = normalise(query);
    var extra = [];
    Object.keys(SYNONYMS).forEach(function (key) {
      var words = SYNONYMS[key];
      for (var i = 0; i < words.length; i++) {
        if (q.indexOf(words[i]) !== -1) {
          extra = extra.concat(words);
          break;
        }
      }
    });
    return q + " " + extra.join(" ");
  }

  function scorePage(page, query) {
    var hay = normalise(page.title + " " + page.summary + " " + page.keywords + " " + page.path);
    var qTokens = tokens(query).concat(tokens(expandQuery(query)));
    if (!qTokens.length) return 0;
    var score = 0;
    var seen = {};
    for (var i = 0; i < qTokens.length; i++) {
      var t = qTokens[i];
      if (t.length < 2 || seen[t]) continue;
      seen[t] = true;
      if (hay.indexOf(t) !== -1) score += t.length > 4 ? 3 : 2;
      if (normalise(page.title).indexOf(t) !== -1) score += 3;
    }
    if (hay.indexOf(normalise(query)) !== -1) score += 6;
    return score;
  }

  function clientSearch(question) {
    var ranked = PAGES.map(function (page) {
      return { page: page, score: scorePage(page, question) };
    }).filter(function (row) {
      return row.score > 0;
    }).sort(function (a, b) {
      return b.score - a.score;
    });

    if (!ranked.length) {
      return {
        reply: "I could not match that to a page. These sections are a good place to start, or you can ask in the Facebook group.",
        links: [
          { title: "Startup guides", url: "/guides/" },
          { title: "Scam Watch summary", url: "/scam-watch-summary.html" },
          { title: "Join the Facebook group", url: FACEBOOK_GROUP }
        ]
      };
    }

    var top = ranked.slice(0, 3);
    var links = top.map(function (row) {
      return { title: row.page.title, url: row.page.path };
    });
    var reply = top.length === 1
      ? "This page looks like the closest match: " + top[0].page.summary
      : "Here are the closest pages on this site for that question.";
    return { reply: reply, links: links };
  }

  function isSafeUrl(url) {
    if (url === FACEBOOK_GROUP) return true;
    if (typeof url !== "string") return false;
    if (url.charAt(0) === "/") return PAGES.some(function (p) { return p.path === url; });
    try {
      var parsed = new URL(url, "https://australianbusinessstartup.com.au");
      if (parsed.hostname !== "australianbusinessstartup.com.au" && parsed.hostname !== "www.australianbusinessstartup.com.au") {
        return false;
      }
      var path = parsed.pathname + parsed.hash;
      return PAGES.some(function (p) { return p.path === path || (parsed.hash === "" && p.path === parsed.pathname); });
    } catch (err) {
      return false;
    }
  }

  function localHref(url) {
    if (url === FACEBOOK_GROUP) return url;
    try {
      var parsed = new URL(url, window.location.origin);
      if (parsed.hostname === "australianbusinessstartup.com.au" || parsed.hostname === "www.australianbusinessstartup.com.au") {
        return parsed.pathname + parsed.hash;
      }
    } catch (err) {}
    return url;
  }

  function renderLinks(links) {
    if (!links || !links.length) return "";
    var html = '<ul class="bec-links">';
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      if (!link || !isSafeUrl(link.url)) continue;
      var href = localHref(link.url);
      var external = href.indexOf("http") === 0;
      html += '<li><a href="' + esc(href) + '"' + (external ? ' target="_blank" rel="noopener"' : "") + ">" + esc(link.title || href) + "</a></li>";
    }
    html += "</ul>";
    return html;
  }

  function askWorker(question) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (ctl) ctl.abort();
    }, CHAT_TIMEOUT_MS);
    return fetch(CHAT_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ question: question }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      clearTimeout(timer);
      if (!res.ok) throw new Error("bad status");
      return res.json();
    }).then(function (data) {
      if (!data || typeof data.reply !== "string" || !data.reply.trim()) throw new Error("bad payload");
      var links = Array.isArray(data.links) ? data.links.filter(function (link) {
        return link && isSafeUrl(link.url);
      }) : [];
      return { reply: data.reply.trim(), links: links };
    }).catch(function (err) {
      clearTimeout(timer);
      throw err;
    });
  }

  function mount() {
    if (document.getElementById("bec-chat-root")) return;

    var root = document.createElement("div");
    root.id = "bec-chat-root";
    root.innerHTML =
      '<button type="button" class="bec-launcher" aria-expanded="false" aria-controls="bec-chat-panel">' +
        avatarHtml(40) +
        '<span>Ask Bec</span>' +
      "</button>" +
      '<div class="bec-panel" id="bec-chat-panel" role="dialog" aria-modal="true" aria-labelledby="bec-chat-title" hidden>' +
        '<div class="bec-header">' +
          avatarHtml(42) +
          '<div class="bec-heading">' +
            '<p class="bec-title" id="bec-chat-title">Ask Bec</p>' +
            '<p class="bec-subtitle">AI site guide</p>' +
          "</div>" +
          '<button type="button" class="bec-close" aria-label="Close Ask Bec">×</button>' +
        "</div>" +
        '<div class="bec-body">' +
          '<div class="bec-messages" id="bec-chat-messages" aria-live="polite"></div>' +
          '<div class="bec-quick" role="group" aria-label="Quick sections"></div>' +
          '<form class="bec-form">' +
            '<label class="bec-sr" for="bec-chat-input">Ask a question</label>' +
            '<input class="bec-input" id="bec-chat-input" type="text" maxlength="' + MAX_QUESTION + '" placeholder="Ask a question (no personal details)…" autocomplete="off">' +
            '<button class="bec-send" type="submit">Send</button>' +
          "</form>" +
          '<p class="bec-disclaimer">Automated AI site guide — general navigation only, not legal, tax or financial advice. Please don\'t enter personal or confidential details — we keep anonymised topic notes to plan future guides. <a href="/privacy.html">Privacy Policy</a></p>' +
        "</div>" +
      "</div>";

    document.body.appendChild(root);

    var launcher = root.querySelector(".bec-launcher");
    var panel = root.querySelector(".bec-panel");
    var closeBtn = root.querySelector(".bec-close");
    var messages = root.querySelector(".bec-messages");
    var quick = root.querySelector(".bec-quick");
    var form = root.querySelector(".bec-form");
    var input = root.querySelector(".bec-input");
    var send = root.querySelector(".bec-send");
    var lastFocus = null;
    var busy = false;
    var mobileMq = window.matchMedia ? window.matchMedia("(max-width: 640px)") : null;
    var viewportBound = false;

    function isMobileChat() {
      if (mobileMq) return mobileMq.matches;
      return window.innerWidth <= 640;
    }

    function resetPanelViewport() {
      panel.style.top = "";
      panel.style.height = "";
      panel.style.maxHeight = "";
      panel.style.bottom = "";
    }

    function syncVisualViewport() {
      var open = root.classList.contains("is-open");
      setScrollLock(open);
      if (!open || !isMobileChat()) {
        resetPanelViewport();
        return;
      }
      var vv = window.visualViewport;
      if (!vv) {
        resetPanelViewport();
        return;
      }
      panel.style.top = vv.offsetTop + "px";
      panel.style.height = vv.height + "px";
      panel.style.maxHeight = vv.height + "px";
      panel.style.bottom = "auto";
    }

    function setScrollLock(on) {
      var lock = !!on && isMobileChat();
      document.documentElement.classList.toggle("bec-chat-open", lock);
      document.body.classList.toggle("bec-chat-open", lock);
    }

    function bindViewportListeners() {
      if (viewportBound) return;
      viewportBound = true;
      if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", syncVisualViewport);
        window.visualViewport.addEventListener("scroll", syncVisualViewport);
      }
      window.addEventListener("resize", syncVisualViewport);
      window.addEventListener("orientationchange", syncVisualViewport);
      if (mobileMq) {
        if (mobileMq.addEventListener) mobileMq.addEventListener("change", syncVisualViewport);
        else if (mobileMq.addListener) mobileMq.addListener(syncVisualViewport);
      }
    }

    QUICK.forEach(function (item) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = item.label;
      btn.addEventListener("click", function () {
        addBec(item.reply, item.links);
      });
      quick.appendChild(btn);
    });

    function addUser(text) {
      var el = document.createElement("div");
      el.className = "bec-msg bec-user";
      el.innerHTML = "<p>" + esc(text) + "</p>";
      messages.appendChild(el);
      messages.scrollTop = messages.scrollHeight;
    }

    function addBec(text, links) {
      var el = document.createElement("div");
      el.className = "bec-msg bec-bot";
      el.innerHTML = "<p>" + esc(text) + "</p>" + renderLinks(links);
      messages.appendChild(el);
      messages.scrollTop = messages.scrollHeight;
    }

    function setOpen(open) {
      root.classList.toggle("is-open", open);
      launcher.setAttribute("aria-expanded", open ? "true" : "false");
      panel.hidden = !open;
      if (open) {
        lastFocus = document.activeElement;
        if (!messages.childNodes.length) {
          addBec("G'day, I'm Bec. Tap a quick button, or type what you're looking for on the site.");
        }
        bindViewportListeners();
        setScrollLock(true);
        syncVisualViewport();
        input.focus();
        syncVisualViewport();
      } else {
        setScrollLock(false);
        resetPanelViewport();
        if (lastFocus && lastFocus.focus) {
          lastFocus.focus();
        } else {
          launcher.focus();
        }
      }
    }

    function setBusy(on) {
      busy = on;
      input.disabled = on;
      send.disabled = on;
    }

    launcher.addEventListener("click", function () {
      setOpen(true);
    });
    closeBtn.addEventListener("click", function () {
      setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("is-open")) {
        setOpen(false);
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var question = input.value.trim();
      if (!question) return;
      if (question.length > MAX_QUESTION) question = question.slice(0, MAX_QUESTION);
      addUser(question);
      input.value = "";
      setBusy(true);
      askWorker(question).then(function (result) {
        addBec(result.reply, result.links);
      }).catch(function () {
        var fallback = clientSearch(question);
        addBec(fallback.reply, fallback.links);
      }).then(function () {
        setBusy(false);
        input.focus();
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
