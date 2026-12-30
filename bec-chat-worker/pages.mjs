/** Verified public pages and sections on australianbusinessstartup.com.au.
 *  Every live URL in https://australianbusinessstartup.com.au/sitemap.xml is listed here, plus the
 *  newsletter sign-up anchor. Summaries were written from the live pages on 22 Dec 2026.
 *  "keywords" are used only for matching a visitor's question to pages (not shown to visitors). */

export const SITE_ORIGIN = "https://australianbusinessstartup.com.au";
export const FACEBOOK_GROUP = "https://www.facebook.com/groups/AusBusStart";

export const PAGES = [
  {
    path: "/",
    title: "Home",
    summary: "Home page: free Australian start-a-business guides, a plain-English newsletter, The Australian Business Startup Show (weekly video with AI-generated cartoon hosts), and the free Scam Watch guide emailed when you sign up. The community began as a Facebook group in December 2015.",
    keywords: ["home page", "homepage", "what is this site", "who are you", "what do you offer", "newsletter", "sign up", "subscribe"],
  },
  {
    path: "/#signup",
    title: "Newsletter and free Scam Watch guide",
    summary: "Sign up for the free newsletter (short, practical Australian tips by email) and get the full Scam Watch guide emailed to you. Unsubscribe any time.",
    keywords: ["newsletter", "sign up", "signup", "subscribe", "email list", "free guide", "scam watch guide", "unsubscribe"],
  },
  {
    path: "/guides/",
    title: "Startup guides",
    summary: "Index of the fifteen practical Australian start-up guides: business idea viability, how to start, start from scratch vs buy a business vs buy a franchise, ABN, business name, trade marks, structure, grants, GST, bookkeeping, licences and permits, insurance, marketing, selling a small business, and turning a business into a franchise.",
    keywords: ["guides", "all guides", "list of guides", "start up guides", "startup guides", "where do i start", "getting started"],
  },
  {
    path: "/guides/is-my-business-idea-viable.html",
    title: "Is my business idea viable?",
    summary: "A short check before you register anything: the three official questions (is there a need, how hard to develop, is it financially viable), talking to potential customers, a small test sale, a rough break-even with made-up example figures, and go, pivot or stop. Covers whether you need a full business plan first and where to get free help. General information, not advice.",
    keywords: ["viable", "viability", "business idea", "validate", "test my idea", "idea", "break even", "break-even", "business plan", "test sale", "customer conversations", "should i start a business"],
  },
  {
    path: "/guides/how-to-start-a-business-in-australia.html",
    title: "How to start a business in Australia",
    summary: "The usual order of decisions (there is no single form): are you ready, structure, ABN, business name, tax, GST and a bank account, licences and insurance, records and hiring, plus where to get free help. Links to the government pages each rule comes from.",
    keywords: ["start a business", "starting a business", "how to start", "steps to start", "set up a business", "setting up", "checklist to start", "new business", "begin"],
  },
  {
    path: "/guides/how-to-apply-for-an-abn.html",
    title: "How to apply for an ABN",
    summary: "What an Australian Business Number is, who is entitled to one, that applying is free, what you need before you apply, where to apply (Australian Business Register), what happens next, and why an ABN does not expire or need a renewal invoice. Also covers whether an ABN replaces a tax file number and updating your details.",
    keywords: ["abn", "australian business number", "apply for an abn", "abn renewal", "abn expire", "abn free", "abn cost", "tax file number", "tfn", "abr"],
  },
  {
    path: "/guides/register-a-business-name.html",
    title: "Register a business name",
    summary: "What a business name is, when ASIC says you must register one, how to check a name is available, the current fee and how to register, what to do afterwards, and how renewals and fake renewal invoices work. A business name is not a company or a trade mark and gives no exclusive rights.",
    keywords: ["business name", "register a name", "trading name", "asic", "name available", "business name fee", "business name cost", "business name renewal", "fictitious name"],
  },
  {
    path: "/guides/trade-marks-australia.html",
    title: "Trade marks in Australia",
    summary: "General information on trade marks: how they differ from a business name, company name or domain, how to search a name before paying for branding, classes of goods and services, how to apply and what IP Australia charges, timeframes, renewals, when you can use the TM and R symbols, and unofficial invoices and letters. It does not say whether a name is available or infringes.",
    keywords: ["trade mark", "trademark", "trade marks", "trademarking", "brand name", "logo protection", "ip australia", "register a brand", "protect my name", "tm symbol", "registered symbol", "class of goods"],
  },
  {
    path: "/guides/sole-trader-partnership-or-company.html",
    title: "Sole trader, partnership or company",
    summary: "A plain comparison of the three structures people ask about first: what a sole trader, partnership and company each are, how tax, liability and registration costs compare, and whether you can change structure later. Mentions a trust briefly. General information, not advice on which structure to choose.",
    keywords: ["sole trader", "partnership", "company", "pty ltd", "structure", "business structure", "trust", "limited liability", "incorporate", "register a company", "which structure"],
  },
  {
    path: "/guides/small-business-grants-australia.html",
    title: "Small business grants and support",
    summary: "What a small business grant is and is not (most new businesses will not get one for start-up costs), where to look for grants for free, other free support, how to spot a grant scam (paying for lists, 'already approved'), and what to check before applying.",
    keywords: ["grant", "grants", "government funding", "funding", "free money", "grant scam", "financial support", "assistance", "business.gov.au"],
  },
  {
    path: "/guides/gst-registration-basics.html",
    title: "GST registration basics",
    summary: "What GST is (10% on most goods and services), the $75,000 registration threshold and how turnover is worked out, who must register even with low turnover, how to register, what changes once registered, and what to do if unsure. Based on ATO rules checked in October 2026.",
    keywords: ["gst", "goods and services tax", "gst threshold", "75000", "75,000", "register for gst", "gst registration", "turnover", "bas", "gst rate", "10%"],
  },
  {
    path: "/guides/bookkeeping-basics-australia.html",
    title: "Bookkeeping basics",
    summary: "General information on bookkeeping for Australian startups: a separate business bank account, setting money aside, what records to keep and for how long, tax invoices and receipts, cash vs accrual for GST, a simple weekly and monthly routine, spreadsheet vs accounting software, records if you have employees, and the difference between a bookkeeper, BAS agent, tax agent and accountant. Not tax advice.",
    keywords: ["bookkeeping", "bookkeeper", "records", "record keeping", "receipts", "tax invoice", "bank account", "accounting software", "bas agent", "tax agent", "accountant", "cash or accrual", "how long keep records", "xero", "myob"],
  },
  {
    path: "/guides/business-licences-and-permits-australia.html",
    title: "Business licences and permits in Australia",
    summary: "General information on finding which licences and permits may apply: registrations vs licences vs permits, start with ABLIS (the government licence finder), the three levels (council, state and territory, federal), what to check before signing a commercial lease or launching from home, renewals and conditions, and common traps. Covers whether an ABN is a licence, selling online, costs, and home-based business council approval. It does not say which licence a particular business needs.",
    keywords: ["licence", "licences", "license", "licenses", "permit", "permits", "ablis", "council approval", "home based business", "home business", "commercial lease", "food business", "trade licence", "do i need a licence", "regulated"],
  },
  {
    path: "/guides/business-insurance-australia.html",
    title: "Business insurance in Australia",
    summary: "General information on business insurance: cover the law may require (workers' compensation, compulsory third party motor injury, industry-specific cover), cover that contracts, leases and councils often ask for (such as public liability), other covers worth knowing about (professional indemnity, cyber, income protection), the home and contents trap for home businesses, a founder checklist, reading a PDS and TMD, GST and stamp duty on premiums, and where to complain. Not insurance advice.",
    keywords: ["insurance", "business insurance", "public liability", "professional indemnity", "workers compensation", "workers' compensation", "cyber insurance", "ctp", "compulsory third party", "home and contents", "pds", "cover", "insured", "product liability", "income protection"],
  },
  {
    path: "/guides/marketing-your-business-australia.html",
    title: "Marketing your new business in Australia",
    summary: "General information on marketing a new business on a tight budget: pick one customer and one offer, say why you exist and what changes for your customer (draws on Simon Sinek's Start With Why and Lisa Earle McLeod's Selling with Noble Purpose), free and low-cost foundations (Google Business Profile, simple website, one or two social channels, email capture), getting first customers, what not to spend on in month one, and Australian rules: Spam Act 2003 (email and SMS consent), Australian Consumer Law (honest claims, prices including GST, online reviews and Google reviews, incentives for reviews), state and territory giveaway and competition permits, privacy, plus budget and tax-deduction basics. Not advice.",
    keywords: ["marketing", "market my business", "advertising my business", "promote my business", "promotion", "customers", "first customers", "find customers", "get customers", "branding", "why", "start with why", "simon sinek", "sinek", "lisa earle mcleod", "mcleod", "noble purpose", "selling with noble purpose", "spam act", "spam", "email marketing", "sms", "google business profile", "google reviews", "reviews", "testimonials", "giveaway", "giveaways", "competition", "competitions", "permit for giveaway", "social media marketing", "marketing budget", "marketing tax deduction", "acl", "consumer law", "misleading"],
  },
  {
    path: "/guides/selling-a-business-australia.html",
    title: "Selling a small business in Australia",
    summary: "General information on selling a small business in Australia: getting ready, how value is usually worked out, asset sale versus share sale, GST including a going concern, capital gains tax and the small business CGT concessions, staff and transfer of business, leases, licences, business name, domains, trade marks, and the handover. Not legal, financial, tax or valuation advice.",
    keywords: ["sell a business", "selling a business", "selling my business", "sell my business", "sell my small business", "selling my small business", "selling a small business", "sell a small business", "sell the business", "selling the business", "how to sell a business", "how to sell my business", "business sale", "exit", "exiting", "valuation", "value my business", "business broker", "asset sale", "share sale", "going concern", "goodwill", "cgt", "capital gains tax", "handover", "transfer of business"],
  },
  {
    path: "/guides/buy-build-or-franchise-australia.html",
    title: "Should you start from scratch, buy a business or buy a franchise?",
    summary: "General information comparing starting from scratch, buying an existing business and buying a franchise in Australia: control, cost, speed and risk, plus due diligence, asset purchase versus share purchase, GST on a going concern, transfer duty, staff and the Franchising Code of Conduct. Not legal, financial, tax or valuation advice.",
    keywords: ["buy a business", "buying a business", "buy an existing business", "buy a franchise", "buying a franchise", "franchisee", "start from scratch", "build or buy", "franchise or independent", "due diligence", "going concern", "franchise disclosure"],
  },
  {
    path: "/guides/turning-your-business-into-a-franchise-australia.html",
    title: "Turning your business into a franchise in Australia",
    summary: "General information on franchising a proven Australian business: readiness, franchising versus licensing, protecting the brand, and what the Franchising Code of Conduct asks of a franchisor, including disclosure, the Franchise Disclosure Register and recruiting franchisees. Not legal, financial or tax advice.",
    keywords: ["franchise my business", "franchising", "franchisor", "turn into a franchise", "franchise agreement", "franchising code", "franchise disclosure register", "operations manual", "licensing vs franchise"],
  },
  {
    path: "/tools.html",
    title: "Recommended tools",
    summary: "Tools members use to get set up, with affiliate links labelled 'Affiliate link' (VentraIP domains, hosting and email; Lawpath company registration and legal documents; Shopify online stores; Tidio live chat and AI customer service; Fiverr freelancers; Xero accounting and BAS), plus free official resources with no affiliate links: Australian Business Register (ABN), ABN Lookup, ASIC business names, the ATO, business.gov.au, the Fair Work Ombudsman, and the free Paid On Time resource for chasing overdue invoices.",
    keywords: ["tools", "recommended tools", "software", "affiliate", "ventraip", "domain", "hosting", "lawpath", "shopify", "tidio", "fiverr", "xero", "abn lookup", "fair work", "paid on time", "overdue invoices", "late payment", "chase invoices", "resources", "freelancer"],
  },
  {
    path: "/show.html",
    title: "The Australian Business Startup Show",
    summary: "The Australian Business Startup Show is a weekly video series, usually about five minutes, with a new episode each week. Tagline: Real news, plain English, no hype. The hosts, Bootstrap Bec and Venture Vinny, are AI-generated cartoon characters, not real people. Bootstrap Bec is a Queensland bootstrapper who runs a coffee van; her line is \"Show me the first sale\". Venture Vinny is a Sydney seed-funded tech founder; his line is \"But does it scale?\". They argue both sides of Australian startup and small-business news, each headline ends with a short practical tip, and sources are listed in the YouTube description. Latest episode: Episode 7, \"Government portals offline, AI vs cyber security & free Australian Standards\", published 27 December 2026, 5 minutes 33 seconds. Earlier episodes: Episode 6, \"Sole traders lead new businesses, late payments double & retail crime\", 20 December 2026, 5 minutes 29 seconds; Episode 5, \"Australia Post data breach, new privacy rule & small-business productivity\", 13 December 2026, 5 minutes 14 seconds; Episode 4, \"TikTok Shop is coming, founders bankroll their startups & the EU trade deal\", 6 December 2026, 5 minutes 1 second; Episode 3, \"Inflation hits 4.9%, me&u's reported $450m deal & founders grade governments\", 29 November 2026, 5 minutes 12 seconds; Episode 2, \"Black Friday on credit, ChatGPT listings & a comeback seed round\", 22 November 2026, 5 minutes 16 seconds; Episode 1, \"Solo founders, AI rules and getting paid\", 15 November 2026, 5 minutes 1 second. Watch on this page or the YouTube playlist. Listen on Spotify, Apple Podcasts, or https://go.australianbusinessstartup.com.au/podcast. 5 in 25 is a separate interview series. Show sponsorship is part of the Silver and Gold monthly packages from 8 Feb 2027. See Monthly sponsorship packages on the Advertise with us page. Enquiries go to admin@australianbusinessstartup.com.au. General information, not advice.",
    keywords: ["show", "startup show", "the show", "australian business startup show", "video", "youtube", "episode", "episodes", "episode 7", "episode 6", "bootstrap bec", "venture vinny", "bec", "vinny", "weekly news", "podcast", "spotify", "apple podcasts", "listen", "watch", "hosts"],
  },
  {
    path: "/5-in-25.html",
    title: "5 in 25",
    summary: "5 in 25 is a short interview series at https://australianbusinessstartup.com.au/5-in-25.html. Tagline: Five questions, one founder's story. Short interviews with Australian business owners: five questions in about 25 minutes about why they took the leap, how the first year really went, how they win customers, and the lessons and money mistakes they'd pass on. A couple of questions change from guest to guest, so every story is a bit different. Published episode: Ray Griffin, \"Built It. Sold It. (Then Bought It Back): Ray Griffin's Business Lessons\", 25 November 2026, 30 minutes 7 seconds, recorded 21 November 2026. Ray left a job at 27, built a practice from scratch in a town of about 10,000 people, sold it, and a few years later bought it back. He talks through the leap, a first year when cashflow was terrible, winning clients without a big marketing budget, what buyers valued, and a one-page SWOT he still recommends. Ray Griffin: Talking Returns. General information only, not personal financial advice. Australian founders and business owners can apply to be a guest from the Be a guest section on the page; the application is a Google Form. 5 in 25 is a separate series from the weekly Startup Show. Page last updated 30 November 2026.",
    keywords: ["5 in 25", "5-in-25", "five in 25", "interview", "interviews", "founder story", "founder stories", "ray griffin", "talking returns", "business owner story", "guest", "be a guest", "apply to be a guest", "apply as a guest"],
  },
  {
    path: "/articles/",
    title: "Articles",
    summary: "Articles from Australian Business Startup and, when booked, sponsored partners (paid articles are labelled as sponsored and kept separate from the guides). Currently features an example sponsored-article format on getting first customers.",
    keywords: ["articles", "article", "blog", "posts", "sponsored article", "read"],
  },
  {
    path: "/articles/first-10-customers.html",
    title: "How to get your first 10 customers",
    summary: "Example article (written by Australian Business Startup, not paid for) with practical steps to find early customers without a big ad budget: tell people who already know you, ask for specific introductions, keep messages Spam Act friendly, and other low-cost ways. It shows the sponsored article format advertisers get.",
    keywords: ["first 10 customers", "first ten customers", "first customers", "early customers", "get customers", "no ad budget", "without advertising", "referrals", "introductions", "example sponsored article", "sample article"],
  },
  {
    path: "/scam-watch-summary.html",
    title: "Scam Watch summary",
    summary: "Public summary of scams aimed at new Australian businesses after an ABN or business name registration: fake ASIC or business-name renewal invoices (including the ACCC warning of 26 November 2026), websites charging to apply for an ABN, ATO impersonation, bank-detail change by email, domain, trade mark and directory invoices, overpayment and up-front money scams, fake 'Facebook Page will be disabled' warnings, gift cards from the boss, fake grants, and cold pitches and fake job ads. Where to report (Scamwatch). The full guide is emailed on sign-up.",
    keywords: ["scam", "scams", "scam watch", "scamwatch", "fake invoice", "renewal invoice", "phishing", "ato impersonation", "payment redirection", "fake bank details", "facebook page disabled", "fraud", "report a scam", "suspicious", "overpayment"],
  },
  {
    path: "/gift-card-scam-from-the-boss.html",
    title: "Gift card scam from the boss",
    summary: "How the 'gift cards from the boss' scam works (a message that seems to come from your manager asking you to buy gift cards and send the codes), the red flags, what to do (check with them on a number you already have, do not reply), the related 'your Facebook Page will be disabled' scam, and where to report to Scamwatch.",
    keywords: ["gift card", "gift cards", "boss", "manager asks", "gift card scam", "impersonating", "urgent request", "send codes", "facebook page will be disabled"],
  },
  {
    path: "/checklists/christmas-shutdown.html",
    title: "Christmas shutdown checklist",
    summary: "Free 3-page Christmas and New Year shutdown checklist for Australian small businesses: public holidays by state for 25 Dec 2026 to 26 Jan 2027, who to tell and what to update (customers, suppliers, website, Google Business Profile), Payday Super timing, BAS dates around Christmas, staff leave and public holiday pay under Fair Work, scam, security and insurance checks, cash flow and a January restart plan. General information, not advice.",
    keywords: ["christmas", "shutdown", "christmas shutdown", "holiday", "holidays", "public holiday", "new year", "closing for christmas", "festive", "boxing day", "checklist", "payday super", "bas dates", "staff leave"],
  },
  {
    path: "/handbook.html",
    title: "Complete Starter Guides Handbook",
    summary: "All 15 Australian Business Startup website guides compiled in step-by-step launch order (90 A4 pages, checked 29 December 2026) plus a 3-page Printable Bonus Toolkit: 4-Week Start Your Business Launch Checklist, Startup Costs and Break-Even Worksheet, and Official Australian Portals and First-Meeting Adviser Questions. Sent by email after sign-up. General information, not advice.",
    keywords: ["handbook", "complete starter guides handbook", "starter guides", "printable toolkit", "launch checklist", "break-even worksheet", "all 15 guides", "pdf handbook"],
  },
  {
    path: "/advertise.html",
    title: "Advertise with us",
    summary: "Advertising options and prices (Australian dollars, all inc GST): Sponsored post in the group $55; Sponsored post pinned to the top of the group for 7 days $110; Paid job post $55 (Australian businesses with an ABN, pay rate or range required, no commission-only roles, labelled as a paid job post, up for at least 30 days); Member Spotlight $110 (short Q&A, labelled Sponsored, pinned for 7 days); Sponsored website article $220 inc GST per article (1,000+ words, up to 2 links with rel=\"sponsored\", labelled sponsored, published within 5 business days of approval and payment); Boosted sponsored website article $330 inc GST (the article plus one labelled Facebook group post, one mention in the next newsletter labelled 'Sponsored by', and a report about 7 days after the post); for both sponsored website articles and Boosted sponsored website articles, the advertiser supplies the article and the price includes light edits by ABS for style, clarity, content rules, accuracy and labelling, and ABS sends any edited version back to the advertiser for approval before publishing; writing the article from scratch is an optional extra of $110 inc GST per article for either a sponsored website article or a Boosted sponsored website article, ABS writes it from the advertiser's brief, and the advertiser approves it before publishing. To add the writing extra, email us and we'll send you a tax invoice for the article and the writing fee together. If ABS declines the article, it refunds in full what was paid for that article, including any writing fee. A quoted price is valid for 14 days from the date of the quote. The 14 days are calendar days and do not include the date of the quote. The quote expires at 11:59pm Brisbane time on the last day. We may change our published price list. If you accept your booking within those 14 days, the quoted price applies to that booking, even if you pay later and even if our published price list changes. This rule applies to quotes issued on or after 31 December 2026; Monthly sponsorship packages available from February 2027, one sponsor per tier and 3 sponsors at most: Bronze $550 a month inc GST (2 sponsored group posts, 1 of them pinned for 7 days; named once on Promo Friday; 1 newsletter mention; monthly report); Silver $1,100 a month inc GST (3 sponsored group posts, 1 pinned for 7 days; named on Promo Friday every week; mentioned in every newsletter issue published during the month; 1 Startup Show episode read a month, pilot from 8 Feb 2027; monthly report); Gold $2,200 a month inc GST (4 sponsored group posts, 2 pinned for 7 days, with first choice of dates; named group sponsor in the group guide; named first on Promo Friday; featured in every newsletter issue published during the month, one featured sponsor per issue; \"Sponsored: presented by\" on 2 Startup Show episodes a month: credit, logo and short spoken host read about 10–15 seconds, pilot from 8 Feb 2027; category exclusivity on paid placements across all ABS channels, see Advertising Terms; monthly report). All monthly packages have a 3-month minimum, then month-to-month with 30 days' notice. Pin dates are scheduled by ABS, with Gold choosing first. Every post is labelled Sponsored, and its copy is approved before it goes live. Monthly packages are invoiced monthly in advance and paid by bank transfer or PayPal link. Enquire with the button on a package or email admin. Startup Show sponsorship is part of Silver and Gold from 8 Feb 2027 and is not sold separately during the pilot. New weekly show (launched Nov 2026). Audience still growing, and we report actual YouTube views and podcast plays each month. A report on views or reach, engagement and tracked link clicks is emailed about a week after a group post. Book a single post with Buy now (pay with PayPal or send for review first) or email for an invoice. Every paid post is labelled Sponsored; scams, get-rich-quick offers and misleading claims are not accepted; AI-assisted content is allowed if it is accurate, original and checked by a person. We do not accept fake or AI-generated images of real people. This includes deepfakes, realistic AI images of real, identifiable people, cartoon or stylised AI images of real, identifiable people, and photos of real people that have been altered to show something that did not happen. We also do not accept AI-generated or cloned voices of real people. This does not apply to our own fictional AI characters, such as the Startup Show hosts, which are disclosed as AI-generated. Images supplied by the advertiser must be owned or licensed by the advertiser, who must be able to authorise ABS to publish them; no results are guaranteed. The page also shows recent audience figures with dates.",
    keywords: ["advertise", "advertising", "sponsor", "sponsored", "sponsored post", "pinned post", "pinned", "7 day", "7-day", "seven day", "7 day pinned post", "pin a post", "boosted", "boosted article", "sponsored article", "paid job post", "job post", "job ad", "member spotlight", "spotlight", "monthly sponsorship", "bronze", "silver", "gold", "advertising price", "advertising prices", "advertising cost", "how much to advertise", "price of a sponsored post", "buy now", "media kit", "promote in the group", "reach", "audience", "members", "newsletter sponsorship", "newsletter mention", "paypal"],
  },
  {
    path: "/advertising-terms.html",
    title: "Advertising Terms",
    summary: "The terms that apply to advertising and sponsorship (including free or prize sponsored posts), version 31 December 2026, from Enviga Pty Ltd: how a contract is formed; what each product includes (sponsored post, pinned post for 7 days, paid job post, Member Spotlight, sponsored website article, Boosted sponsored website article, monthly Bronze/Silver/Gold with inclusions and prices listed on advertise.html); Startup Show placement included in Silver and Gold from episodes released on or after 8 February 2027, not sold separately during the pilot; content standards and labelling (everything paid is labelled sponsored, including a spoken and on-screen Sponsored label on a sponsored Startup Show episode); sponsored website articles are guaranteed to stay live at least 12 months, with links tagged rel=\"sponsored\" and no dofollow links; under clauses 3(e), 3(e1) and 3(e2), for sponsored website articles and Boosted sponsored website articles the advertiser supplies the article, light edits for style, clarity, content rules, accuracy and labelling are included, and the advertiser approves any edited version before publishing; optional writing from scratch from the advertiser's brief costs an extra $110 inc GST per article, for either type of article, and the advertiser approves the article before publishing. To add the writing extra, email us and we'll send you a tax invoice for the article and the writing fee together. If ABS declines an article, including after editing or writing it, it refunds in full what was paid for that article, including any writing fee. A quoted price is valid for 14 days from the date of the quote. The 14 days are calendar days and do not include the date of the quote. The quote expires at 11:59pm Brisbane time on the last day. We may change our published price list. If you accept your booking within those 14 days, in one of the ways set out in clause 2, the quoted price applies to that booking, even if you pay later and even if our published price list changes. This rule applies to quotes issued on or after 31 December 2026. A tax invoice we send you for a booking before you accept or pay for it counts as a quote for this purpose. A monthly invoice for a monthly sponsorship already in place does not. If we gave you a written quote before 31 December 2026, and it does not state its own validity period, that quote stays open for 14 days from 31 December 2026, counted in the same way. Under clause 4, AI-assisted content is allowed if it is accurate, original and checked by a person. We do not accept fake or AI-generated images of real people. This includes deepfakes, realistic AI images of real, identifiable people, cartoon or stylised AI images of real, identifiable people, and photos of real people that have been altered to show something that did not happen. We also do not accept AI-generated or cloned voices of real people. This does not apply to our own fictional AI characters, such as the Startup Show hosts, which are disclosed as AI-generated. Under clause 5, the advertiser owns the content and images it supplies or has a licence to use them and authorise ABS to publish them. Under clause 3(e2), ABS owns the copyright in a website article it writes from scratch; payment is due before publishing; refunds and cancellations (full refund before publication); monthly sponsorships have a 3-month minimum then month-to-month with 30 days' notice; no guaranteed results; liability, changes to terms, and Queensland governing law. Does not cover ordinary free member promotion such as Promo Friday.",
    keywords: ["advertising terms", "terms", "terms and conditions", "t&c", "conditions", "refund", "refunds", "cancel", "cancellation", "12 months", "twelve months", "guarantee", "live for 12 months", "rel sponsored", "dofollow", "nofollow", "pre-publication review", "payment before publishing", "indemnity", "liability", "labelling", "prize post", "complimentary post", "minimum term", "gold category", "exclusivity", "promo friday"],
  },
  {
    path: "/about.html",
    title: "About",
    summary: "Who runs what: the website and newsletter are run by Enviga Pty Ltd, and the Facebook group and Page are operated by James McMahon. The group started in December 2015 and the site states 80,000+ members. Explains what the website is for (short Australian guides, a public Scam Watch summary, the weekly Show) and that the guides are general information, not advice. Has the group join link and contact details.",
    keywords: ["about", "about us", "who runs", "who are you", "who is behind", "james mcmahon", "james", "enviga", "contact", "contact us", "email us", "po box", "address", "facebook group", "join the group", "how many members", "founded", "history"],
  },
  {
    path: "/privacy.html",
    title: "Privacy Policy",
    summary: "Privacy policy under the Privacy Act 1988 and the Australian Privacy Principles: what is collected when you sign up to the newsletter (first name, email, optional state, consent record, IP address, Cloudflare Turnstile bot check), advertising booking forms, what is done with the information, and how to contact us about your information.",
    keywords: ["privacy", "privacy policy", "personal information", "data", "my data", "collect", "cookies", "unsubscribe", "turnstile", "ip address", "consent", "delete my data"],
  },
];

export const ALLOWED_PATHS = new Set(PAGES.map((page) => page.path));

export function catalogForPrompt() {
  return PAGES.map(
    (page) => `- ${page.title}: ${SITE_ORIGIN}${page.path} — ${page.summary}`,
  ).join("\n");
}

const STOPWORDS = new Set(["the", "and", "for", "you", "are", "can", "how", "what", "who", "does", "have", "has", "with", "about", "your", "from", "this", "that", "any", "all", "get", "need", "want", "tell", "more", "detail", "details", "info", "information", "please", "there", "page", "site", "website", "guide", "guides", "business", "australia", "australian", "my", "do", "i", "a", "an", "of", "to", "in", "on", "is", "it", "me", "we", "or", "be", "if", "up", "out", "know", "should"]);

function stem(word) {
  return word.length > 4 ? word.replace(/(ing|ed|es|s)$/, "") : word.replace(/s$/, "");
}

function tokens(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9$%\s'-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ""))
    .filter((w) => w && !STOPWORDS.has(w))
    .map(stem);
}

/** Keyword search over the catalog. Returns up to "limit" pages with a score, best first. */
export function matchPages(question, limit = 3) {
  const q = String(question || "").toLowerCase();
  const qTokens = new Set(tokens(q));
  if (!qTokens.size) return [];
  const scored = PAGES.map((page) => {
    let score = 0;
    for (const phrase of page.keywords || []) {
      const p = phrase.toLowerCase();
      if (p.length >= 3 && q.includes(p)) score += 4 + Math.min(p.length / 8, 3);
    }
    const kwTokens = new Set((page.keywords || []).flatMap((k) => tokens(k)));
    const titleTokens = new Set(tokens(page.title));
    const sumTokens = new Set(tokens(page.summary));
    for (const t of qTokens) {
      if (kwTokens.has(t)) score += 2;
      if (titleTokens.has(t)) score += 2;
      if (sumTokens.has(t)) score += 0.5;
    }
    return { page, score };
  })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

export function isAllowedUrl(url) {
  if (typeof url !== "string") return false;
  if (url === FACEBOOK_GROUP) return true;
  if (url === "https://go.australianbusinessstartup.com.au/podcast") return true;
  if (url === "https://open.spotify.com/show/7nMv8UmVLbkzjHWpqrYC45") return true;
  if (url === "https://podcasts.apple.com/au/podcast/the-australian-business-startup-show/id6853056683") return true;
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
