// Every album on /gallery. To add one, add an entry to `albums`: its tab, its link
// (/gallery#<id>), and its own photo viewer all come from here.

export interface PhotoItem {
  type: "photo";
  src: string;
  alt: string;
  /** Tile shape, for files already cropped to it: group 5:2, wide 5:3, tall 5:6. */
  shape?: "group" | "wide" | "tall";
}

export interface VideoItem {
  type: "video";
  /** A YouTube link or video ID. */
  youtube: string;
  alt: string;
}

export type AlbumItem = PhotoItem | VideoItem;

export interface Album {
  id: string;
  label: string;
  title: string;
  accent: string;
  summary: string;
  link: { href: string; label: string };
  items: AlbumItem[];
}

// Tiles are 3, 2 or 1 columns wide, and this order fills every row at 6, 4 and 2 columns.
export const sistersCirclePhotos: PhotoItem[] = [
  { type: "photo", shape: "group", src: "/images/gatherings/sisters-circle-01.jpg", alt: "The Sisters Circle together at the Christmas fellowship" },
  { type: "photo", shape: "group", src: "/images/gatherings/sisters-circle-02.jpg", alt: "Eight sisters and a little one, smiling side by side" },
  { type: "photo", shape: "tall", src: "/images/gatherings/sisters-circle-03.jpg", alt: "Eyes closed and hand raised in worship" },
  { type: "photo", shape: "tall", src: "/images/gatherings/sisters-circle-04.jpg", alt: "A sister in pink sharing with the group" },
  { type: "photo", shape: "wide", src: "/images/gatherings/sisters-circle-05.jpg", alt: "Listening as a sister in red shares with the group" },
  { type: "photo", shape: "wide", src: "/images/gatherings/sisters-circle-06.jpg", alt: "Standing together in worship, Christmas headbands and all" },
  { type: "photo", shape: "tall", src: "/images/gatherings/sisters-circle-07.jpg", alt: "A sister in a Santa hat speaking to the group" },
  { type: "photo", shape: "tall", src: "/images/gatherings/sisters-circle-08.jpg", alt: "A sister in a reindeer headband speaking at the front" },
  { type: "photo", shape: "wide", src: "/images/gatherings/sisters-circle-09.jpg", alt: "Trays of rice, stew, and salad ready to share" },
  { type: "photo", shape: "tall", src: "/images/gatherings/sisters-circle-10.jpg", alt: "Sharing a joyful word" },
  { type: "photo", shape: "tall", src: "/images/gatherings/sisters-circle-11.jpg", alt: "Sisters catching up with one another" },
];

export const conference2026DayOne: PhotoItem[] = [
  { type: "photo", src: "/images/conference/2026/day-one-group.jpg", alt: "The Woman Excel 2026 community smiling together in pink “She Stands on the Word” sweatshirts" },
  { type: "photo", src: "/images/conference/2026/day-one-01.jpg", alt: "A woman speaking at the lectern during Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-02.jpg", alt: "Women sharing a stage ministration on day one of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-03.jpg", alt: "Woman Excel attendees seated together around a conference table" },
  { type: "photo", src: "/images/conference/2026/day-one-04.jpg", alt: "Women enjoying conversation around a decorated table" },
  { type: "photo", src: "/images/conference/2026/day-one-05.jpg", alt: "The day one gathering seated around tables at Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-07.jpg", alt: "Women sharing brunch and fellowship on day one" },
  { type: "photo", src: "/images/conference/2026/day-one-08.jpg", alt: "A panel of women seated together on the Woman Excel stage" },
];

export const conference2026DayTwo: PhotoItem[] = [
  { type: "photo", src: "/images/conference/2026/day-two-01.jpg", alt: "Three women leading worship on stage on day two" },
  { type: "photo", src: "/images/conference/2026/day-two-02.jpg", alt: "Women dressed in white standing together in worship" },
  { type: "photo", src: "/images/conference/2026/day-two-04.jpg", alt: "Three singers leading the congregation from the stage" },
  { type: "photo", src: "/images/conference/2026/day-two-05.jpg", alt: "Men and women praying together during the Sunday service" },
  { type: "photo", src: "/images/conference/2026/day-two-06.jpg", alt: "The Woman Excel congregation gathered in prayer" },
  { type: "photo", src: "/images/conference/2026/day-two-07.jpg", alt: "Women standing together during the day two worship service" },
  { type: "photo", src: "/images/conference/2026/day-two-08.jpg", alt: "Attendees embracing during a prayerful moment" },
  { type: "photo", src: "/images/conference/2026/day-two-09.jpg", alt: "Women on stage leading the congregation in worship" },
  { type: "photo", src: "/images/conference/2026/day-two-10.jpg", alt: "Women gathered before the stage during the closing service" },
];

export const conference2025Photos: PhotoItem[] = [
  "Women praying together around a table at Woman Excel 2025",
  "Two women sharing a prayerful moment at Woman Excel 2025",
  "A group of women worshipping together at Woman Excel 2025",
  "Two attendees singing together during Woman Excel 2025",
  "Women standing together in prayer at Woman Excel 2025",
  "Two women connecting during the 2025 conference",
  "An attendee in a purple Excel sweatshirt during the conference",
  "Women praying together during the 2025 gathering",
  "Two women greeting one another at Woman Excel 2025",
  "Women gathered around a conference table",
  "Two attendees smiling together at Woman Excel 2025",
  "Women holding hands in prayer during the conference",
  "A group of attendees praying together at Woman Excel 2025",
  "Two women holding hands during a prayer session",
  "An attendee listening during the Woman Excel gathering",
  "Two women together on the conference stage",
  "A conference attendee seated at a decorated table",
  "Women standing together for prayer at Woman Excel 2025",
  "Women worshipping together during a conference session",
  "The Woman Excel team gathered around a conference table",
  "The Woman Excel team posing together after a session",
  "Women praying and recording a moment from Woman Excel 2025",
  "Women connecting in prayer during the conference",
  "The full Woman Excel 2025 gathering on stage",
  "A woman leading prayer during Woman Excel 2025",
  "Two women standing together during a conference session",
  "Two attendees holding hands in prayer",
  "Women sharing a prayerful moment at Woman Excel 2025",
  "Two women praying together during the gathering",
  "A group of women worshipping during Woman Excel 2025",
].map((alt, index) => ({
  type: "photo",
  src: `/images/conference/2025/gallery-${String(index + 1).padStart(2, "0")}.jpg`,
  alt,
}));

export const albums: Album[] = [
  {
    id: "sisters-circle",
    label: "Sisters Circle",
    title: "Sisters",
    accent: "Circle.",
    summary: "Worship, good food, and sisterhood at our Christmas fellowship.",
    link: { href: "/contact?about=sisters-circle#contact-form", label: "Request to join" },
    items: sistersCirclePhotos,
  },
  {
    id: "conference-2026",
    label: "Woman Excel 2026",
    title: "Woman Excel 2026:",
    accent: "The Word.",
    summary: "Two days of worship, prayer, and teaching on May 9 and 10, 2026.",
    link: { href: "/conference/2026", label: "About the 2026 conference" },
    items: [...conference2026DayOne, ...conference2026DayTwo],
  },
  {
    id: "conference-2025",
    label: "Woman Excel 2025",
    title: "Woman Excel 2025:",
    accent: "Excel.",
    summary: "A weekend of worship, prayer, and brunch on May 17 and 18, 2025.",
    link: { href: "/conference/2025", label: "About the 2025 conference" },
    items: conference2025Photos,
  },
];
