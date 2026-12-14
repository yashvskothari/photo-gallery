/**
 * Site-wide settings and the album registry.
 * Load this file BEFORE photos/manifest.js and app.js.
 */
const SITE_HANDLE = "The Unposted";
const SITE_BIO = "A personal collection of photographs from my walks, travels and everyday life.";

// About page text: one string per paragraph.
const ABOUT_TEXT = [
  "The Unposted is my own little corner of the internet for sharing the photographs I take along the way.",
  "I created this space because I wanted a simple place to collect and share photographs without the noise of conventional social media. There are no likes, comments, follower counts or public profiles here — just photographs, albums and the moments behind them.",
  "Photography is a hobby for me, not a profession. I don’t claim to be an expert, and I’m still learning the basics, experimenting with what I see and figuring out what makes a photograph meaningful. I hope to keep improving through practice, curiosity and experience.",
  "The pictures here come from ordinary days, walks, places I visit and things that catch my attention. Some may be better than others, but each one is part of that learning process. This portfolio is a personal record of those moments and how my eye for photography develops over time.",
  "Thanks for taking a look. I hope you enjoy exploring the gallery as much as I enjoy putting it together."
];

// Contact page: leave a value empty to hide that card.
const CONTACT = { email: "yashkotjpr@gmail.com", instagram: "@yash_vskothari", linkedin: "https://www.linkedin.com/in/yashvskothari", github: "https://github.com/yashvskothari" };

// Text stamped in the top-left corner of every photo.
const WATERMARK_TEXT = "Yashvardhan Singh Kothari";
const WATERMARK_OPACITY = 0.18;   // 0 to 1
const WATERMARK_SIZE = 0.015;     // text height as a fraction of image width
const WATERMARK_MARGIN = 0.025;   // gap from the top and left edges, as a fraction of image width

// Base URL of your image repo (jsDelivr serves GitHub files).
// Photos can then be written as "goa-2026/sunset.jpg". Full https:// URLs also work.
const IMAGE_REPO_BASE_URL = "https://cdn.jsdelivr.net/gh/y41786558-cyber/photo-gallery@master/";

// File extension of your numbered pictures (1.jpg, 2.jpg ...). Change if yours are .jpeg/.png/.webp.
const IMAGE_EXTENSION = "jpg";   // only used by the folder/count shortcut; albums now list full links

const ALBUMS = [];
/* An album can list photos by hand, or just give `folder` + `count` and the
   site builds 1..count for you (folder/1.jpg ... folder/N.jpg).
   `details` adds info to a specific number: details: { 3: { title: "...", taken: "..." } }
   `cover` picks which number is the thumbnail (default 1). */
function registerAlbum(a) {
  if (a.folder && a.count && !a.photos) {
    const ext = a.ext || IMAGE_EXTENSION;
    a.photos = Array.from({ length: a.count }, (_, i) => ({
      src: `${a.folder}/${i + 1}.${ext}`, ...((a.details || {})[i + 1] || {})
    }));
    if (a.cover) a.photos.unshift(...a.photos.splice(a.cover - 1, 1));
  }
  ALBUMS.push(a);
}
