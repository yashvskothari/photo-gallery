/**
 * ALBUM TEMPLATE
 * Copy to photos/<your-slug>.js, remove this comment wrapper, then add "<your-slug>" to photos/manifest.js.
 * One photo = a single post. Several photos = a swipeable slideshow.
 * Anything you set on a photo overrides the album-level value.
 *
registerAlbum({
  id: "goa-2026",                    // used in the link: yoursite.com/#goa-2026
  title: "Goa, in the off season",
  caption: "What this post is about, in a sentence or two.",
  date: "December 14, 2026",         // posting date, used for sorting
  tags: ["Travel", "Beach"],         // used for the filter chips
  location: "Palolem, Goa",          // default for every photo
  camera: "iPhone 15",               // default for every photo

  // Shortcut: instead of `photos`, use  folder: "goa-2026", count: 12  (files 1.jpg ... 12.jpg)
  photos: [
    {
      src: "goa-2026/sunset.jpg",    // IMAGE_REPO_BASE_URL + this, or a full https:// URL
      title: "Last light",
      description: "What the picture shows or means.",
      taken: "November 29, 2026, 5:48 PM",
      location: "Palolem Beach",     // optional override
      camera: "Canon M50",           // optional override
      settings: "35mm, f/2.8, 1/500s, ISO 100"   // optional
    },
    { src: "goa-2026/boats.jpg", title: "Boats at rest", description: "...", taken: "November 30, 2026" }
  ]
});
 */
