export type OpenSourceProject = {
  slug: string;
  name: string;
  /** Short Bangla name or description, used on the Bangla page. */
  nameBn: string;
  kind: string;
  summary: string;
  summaryBn: string;
  features: string[];
  stack: string[];
  license?: string;
  status?: string;
  repoUrl?: string;
  accent: "sky" | "butter" | "apricot";
};

/*
  Open-source work, largest first. Descriptions follow each repository's own
  README, so keep them in step when a project changes direction.
*/
export const OPEN_SOURCE_PROJECTS: OpenSourceProject[] = [
  {
    slug: "breefercp",
    name: "BreeferCP",
    nameBn: "ব্রিফারসিপি (BreeferCP)",
    kind: "Web hosting control panel",
    summary:
      "A free, open-source alternative to cPanel & WHM: one panel for server admins and resellers, one for hosting customers.",
    summaryBn:
      "cPanel আর WHM-এর বিনা পয়সার, ওপেন-সোর্স বিকল্প। একটা প্যানেল সার্ভার অ্যাডমিন ও রিসেলারের জন্য, আরেকটা হোস্টিং গ্রাহকের জন্য।",
    features: [
      "Each account is a real Linux user with its own PHP pool, cgroups v2 slice and disk quota",
      "File manager, email, DNS, MariaDB, backups, Git and a WordPress toolkit with staging",
      "Resellers, packages, MultiPHP, firewall and one-click updates",
      "Provisioning API with WHMCS and Paymenter modules",
    ],
    stack: ["Go", "React", "TypeScript", "Tailwind CSS", "PostgreSQL / SQLite"],
    license: "AGPL-3.0",
    status: "Alpha",
    repoUrl: "https://github.com/BreeferCp/cpanel",
    accent: "sky",
  },
  {
    slug: "breefer-page-builder",
    name: "Breefer Page Builder",
    nameBn: "ব্রিফার পেজ বিল্ডার",
    kind: "WordPress & WooCommerce page builder",
    summary:
      "A performance-first visual builder with a free-form canvas, a full theme builder and WooCommerce store pages, shipping plain static HTML.",
    summaryBn:
      "WordPress আর WooCommerce-এর জন্য হালকা ভিজ্যুয়াল পেজ বিল্ডার। ক্যানভাসে যেখানে খুশি টেনে বসানো যায়, পুরো থিমও সাজানো যায়, আর সাইটে যায় সাধারণ HTML, ভারী কিছু নয়।",
    features: [
      "Free-form canvas: drag, resize, rotate, overlap and snap like an image editor",
      "Theme builder for header, footer, posts, archives, search and 404",
      "50+ widgets, plus shop, product, cart, checkout and account pages",
      "Global colours, type scale and section library that follow your brand",
    ],
    stack: ["PHP 8.2", "WordPress", "WooCommerce", "React", "TypeScript", "Vite"],
    license: "GPL-3.0",
    repoUrl: "https://github.com/shineakhanda/breefer-page-builder",
    accent: "butter",
  },
  {
    slug: "breefer-admin-theme",
    name: "Breefer Admin Theme",
    nameBn: "ব্রিফার অ্যাডমিন প্যানেল থিম",
    kind: "WordPress admin panel theme",
    summary:
      "A clean, white-label skin for the WordPress dashboard with a custom home screen, so client sites feel like their own product.",
    summaryBn:
      "WordPress ড্যাশবোর্ডের জন্য পরিষ্কার একটা অ্যাডমিন থিম। নিজের ব্র্যান্ডের নাম-লোগো বসানো যায়, তাই ক্লায়েন্টের কাছে সাইটটা তাদের নিজেদের প্রোডাক্ট মনে হয়।",
    features: [
      "Minimal, focused admin interface",
      "White-label branding for agencies and clients",
      "Custom dashboard instead of the default widgets",
    ],
    stack: ["PHP", "WordPress", "CSS"],
    accent: "apricot",
  },
];

/** Smaller work that doesn't need its own card. */
export const OPEN_SOURCE_EXTRAS = {
  title: "Smaller tools, fixes and translations",
  body: "Alongside the Breefer projects I've put out a handful of smaller open-source tools and themes, sent fixes upstream, and translated interfaces into Bangla so more people here can use them in their own language.",
  titleBn: "ছোট টুল, ফিক্স ও অনুবাদ",
  bodyBn:
    "ব্রিফারের বাইরেও ছোটখাটো কিছু ওপেন-সোর্স টুল ও থিম বানিয়েছি। অন্যদের প্রজেক্টে ফিক্স পাঠিয়েছি, আর কিছু সফটওয়্যার বাংলায় অনুবাদ করেছি, যাতে আমাদের দেশের মানুষ নিজের ভাষায় ব্যবহার করতে পারে।",
} as const;
