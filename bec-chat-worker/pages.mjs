/** Verified public pages and sections on australianbusinessstartup.com.au. */

export const SITE_ORIGIN = "https://australianbusinessstartup.com.au";
export const FACEBOOK_GROUP = "https://www.facebook.com/groups/AusBusStart";

export const PAGES = [
  {
    path: "/",
    title: "Home",
    summary: "Start-a-business guides, the newsletter, and the free Scam Watch offer.",
  },
  {
    path: "/#signup",
    title: "Newsletter and free Scam Watch guide",
    summary: "Sign up for the newsletter and the free Scam Watch guide.",
  },
  {
    path: "/guides/",
    title: "Startup guides",
    summary: "Index of the practical Australian start-up guides.",
  },
  {
    path: "/guides/is-my-business-idea-viable.html",
    title: "Is my business idea viable?",
    summary: "A short check before you register: the three official questions, talking to potential customers, a small test sale and a rough break-even. General information, not advice.",
  },
  {
    path: "/guides/how-to-start-a-business-in-australia.html",
    title: "How to start a business in Australia",
    summary: "The usual order of steps, from structure and ABN to tax, licences and records.",
  },
  {
    path: "/guides/how-to-apply-for-an-abn.html",
    title: "How to apply for an ABN",
    summary: "Who can get an ABN, how to apply for free, and why there is no renewal fee.",
  },
  {
    path: "/guides/register-a-business-name.html",
    title: "Register a business name",
    summary: "When ASIC says you need a business name, and the published fee.",
  },
  {
    path: "/guides/trade-marks-australia.html",
    title: "Trade marks in Australia",
    summary: "General information on trade marks, how they differ from a business name or domain, IP Australia fees, and unofficial invoices. This page does not say whether a name is available or whether it infringes.",
  },
  {
    path: "/guides/sole-trader-partnership-or-company.html",
    title: "Sole trader, partnership or company",
    summary: "A plain comparison of the three common structures.",
  },
  {
    path: "/guides/small-business-grants-australia.html",
    title: "Small business grants and support",
    summary: "Where to look for free grant information, and how to spot a grant scam.",
  },
  {
    path: "/guides/gst-registration-basics.html",
    title: "GST registration basics",
    summary: "The $75,000 threshold, and who has to register before they reach it.",
  },
  {
    path: "/guides/bookkeeping-basics-australia.html",
    title: "Bookkeeping basics",
    summary: "General information on what records an Australian business must keep, for how long, a simple weekly routine, and when a BAS agent or accountant may help. Not tax advice.",
  },
  {
    path: "/guides/business-licences-and-permits-australia.html",
    title: "Business licences and permits in Australia",
    summary: "General information on finding licences and permits: start with ABLIS, then check council, state and federal rules. This page does not say which licence a particular business needs.",
  },
  {
    path: "/guides/business-insurance-australia.html",
    title: "Business insurance in Australia",
    summary: "General information on insurance the law may require, cover that leases and councils often ask for, and how to check a policy. Not insurance advice.",
  },
  {
    path: "/tools.html",
    title: "Recommended tools",
    summary: "Official registers and a few labelled tools, including affiliate links.",
  },
  {
    path: "/show.html",
    title: "The Australian Business Startup Show",
    summary: "Weekly video series with AI-generated hosts Bootstrap Bec and Venture Vinny.",
  },
  {
    path: "/5-in-25.html",
    title: "5 in 25",
    summary: "Short interviews with Australian business owners.",
  },
  {
    path: "/articles/",
    title: "Articles",
    summary: "Articles from Australian Business Startup and, when booked, sponsored partners.",
  },
  {
    path: "/articles/first-10-customers.html",
    title: "How to get your first 10 customers",
    summary: "Practical steps for finding early customers without a large advertising budget.",
  },
  {
    path: "/scam-watch-summary.html",
    title: "Scam Watch summary",
    summary: "Short public notes on scams that follow an ABN or business name registration.",
  },
  {
    path: "/gift-card-scam-from-the-boss.html",
    title: "Gift card scam from the boss",
    summary: "What to do if a message from your boss asks you to buy gift cards.",
  },
  {
    path: "/checklists/christmas-shutdown.html",
    title: "Christmas shutdown checklist",
    summary: "Free Christmas and New Year shutdown checklist for Australian small businesses.",
  },
  {
    path: "/advertise.html",
    title: "Advertise with us",
    summary: "Sponsored posts, job posts and website articles for Australian businesses.",
  },
  {
    path: "/advertising-terms.html",
    title: "Advertising Terms",
    summary: "Terms for advertising and sponsorship with Australian Business Startup.",
  },
  {
    path: "/about.html",
    title: "About",
    summary: "Who runs the website and newsletter, and how to contact them.",
  },
  {
    path: "/privacy.html",
    title: "Privacy Policy",
    summary: "How Australian Business Startup collects, uses and protects personal information.",
  },
];

export const ALLOWED_PATHS = new Set(PAGES.map((page) => page.path));

export function catalogForPrompt() {
  return PAGES.map(
    (page) => `- ${page.title}: ${SITE_ORIGIN}${page.path} — ${page.summary}`,
  ).join("\n");
}

export function isAllowedUrl(url) {
  if (typeof url !== "string") return false;
  if (url === FACEBOOK_GROUP) return true;
  try {
    const parsed = new URL(url, SITE_ORIGIN);
    if (parsed.origin !== SITE_ORIGIN && parsed.origin !== "https://www.australianbusinessstartup.com.au") {
      return false;
    }
    const path = parsed.pathname + parsed.hash;
    if (ALLOWED_PATHS.has(path)) return true;
    if (parsed.hash === "" && ALLOWED_PATHS.has(parsed.pathname)) return true;
    if (parsed.pathname === "/" && parsed.hash === "#signup") return true;
    return false;
  } catch {
    return false;
  }
}

export function sanitizeLinks(links) {
  if (!Array.isArray(links)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of links) {
    if (!item || typeof item !== "object") continue;
    const title = typeof item.title === "string" ? item.title.trim().slice(0, 120) : "";
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!title || !isAllowedUrl(url) || seen.has(url)) continue;
    seen.add(url);
    clean.push({ title, url: url.startsWith("http") ? url : SITE_ORIGIN + (url.startsWith("/") ? url : `/${url}`) });
    if (clean.length >= 4) break;
  }
  return clean;
}
