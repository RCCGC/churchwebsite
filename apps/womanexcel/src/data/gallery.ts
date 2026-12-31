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
  { type: "photo", src: "/images/conference/2026/day-one-09.jpg", alt: "Five Woman Excel 2026 leaders and panelists smiling together beside the pink celebration cake" },
  { type: "photo", src: "/images/conference/2026/day-one-01.jpg", alt: "A woman speaking at the lectern during Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-14.jpg", alt: "A prayer leader kneeling on stage with arms lifted in intercession during Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-11.jpg", alt: "Women in pink conference sweatshirts standing together around a table during morning worship" },
  { type: "photo", src: "/images/conference/2026/day-one-12.jpg", alt: "A woman in a pink “She Stands on the Word” sweatshirt singing with open hands during worship" },
  { type: "photo", src: "/images/conference/2026/day-one-13.jpg", alt: "An attendee in a pink conference sweatshirt clapping joyfully during morning praise" },
  { type: "photo", src: "/images/conference/2026/day-one-02.jpg", alt: "Women sharing a stage ministration on day one of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-15.jpg", alt: "Wide view of the conference hall as women in pink sweatshirts gather around tables" },
  { type: "photo", src: "/images/conference/2026/day-one-16.jpg", alt: "Attendees seated at round tables looking toward the worship team on stage" },
  { type: "photo", src: "/images/conference/2026/day-one-17.jpg", alt: "Pastor Reuben Adeleye ministering on stage during Day One of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-03.jpg", alt: "Woman Excel attendees seated together around a conference table" },
  { type: "photo", src: "/images/conference/2026/day-one-04.jpg", alt: "Women enjoying conversation around a decorated table" },
  { type: "photo", src: "/images/conference/2026/day-one-05.jpg", alt: "The day one gathering seated around tables at Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-18.jpg", alt: "Women seated together around a decorated table listening during the morning teaching" },
  { type: "photo", src: "/images/conference/2026/day-one-19.jpg", alt: "Women in pink conference sweatshirts gathered across the hall during Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-20.jpg", alt: "Conference attendees seated around decorated tables during the Day One session" },
  { type: "photo", src: "/images/conference/2026/day-one-21.jpg", alt: "Four women seated together around a table listening during the morning session" },
  { type: "photo", src: "/images/conference/2026/day-one-22.jpg", alt: "Women in pink sweatshirts connecting around tables on Day One of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-23.jpg", alt: "Attendees smiling around conference tables during the Word session" },
  { type: "photo", src: "/images/conference/2026/day-one-24.jpg", alt: "Women seated across decorated tables listening to the Day One teaching" },
  { type: "photo", src: "/images/conference/2026/day-one-25.jpg", alt: "Women gathered around a round table during the Day One conference session" },
  { type: "photo", src: "/images/conference/2026/day-one-26.jpg", alt: "Panelists and attendees seated around the front tables during Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-27.jpg", alt: "Women smiling and talking together around a conference table on Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-28.jpg", alt: "Four women seated together around a decorated table in pink conference sweatshirts" },
  { type: "photo", src: "/images/conference/2026/day-one-29.jpg", alt: "Five women in pink sweatshirts smiling together around a table on Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-30.jpg", alt: "Attendees taking notes and listening around a table during the morning session" },
  { type: "photo", src: "/images/conference/2026/day-one-31.jpg", alt: "Smiling women gathered around conference tables on Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-32.jpg", alt: "Women taking notes and reflecting around a table during the Word ministration" },
  { type: "photo", src: "/images/conference/2026/day-one-33.jpg", alt: "Attendees seated together listening closely during the Day One session" },
  { type: "photo", src: "/images/conference/2026/day-one-34.jpg", alt: "Guest panelists and attendees seated together during the morning program" },
  { type: "photo", src: "/images/conference/2026/day-one-35.jpg", alt: "Women seated around a conference table smiling during Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-36.jpg", alt: "Attendees seated at adjacent tables listening during Day One of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-37.jpg", alt: "Women seated together around a decorated table on Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-38.jpg", alt: "Women smiling warmly around a conference table during the Day One session" },
  { type: "photo", src: "/images/conference/2026/day-one-39.jpg", alt: "Guest worship minister singing on stage during Day One of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-one-40.jpg", alt: "Five women ministering in song together on the Woman Excel 2026 stage" },
  { type: "photo", src: "/images/conference/2026/day-one-06.jpg", alt: "Musicians playing keyboards together during the Day One worship session" },
  { type: "photo", src: "/images/conference/2026/day-one-10.jpg", alt: "Musician smiling at the keyboard during the Day One conference program" },
  { type: "photo", src: "/images/conference/2026/day-one-07.jpg", alt: "Women sharing brunch and fellowship on day one" },
  { type: "photo", src: "/images/conference/2026/day-one-41.jpg", alt: "Women sharing a meal and conversation around a brunch table on Day One" },
  { type: "photo", src: "/images/conference/2026/day-one-08.jpg", alt: "A panel of women seated together on the Woman Excel stage" },
];

export const conference2026DayTwo: PhotoItem[] = [
  { type: "photo", src: "/images/conference/2026/day-two-01.jpg", alt: "Three women leading worship on stage on day two" },
  { type: "photo", src: "/images/conference/2026/day-two-11.jpg", alt: "Four women dressed in white leading worship with raised hands on stage on Day Two" },
  { type: "photo", src: "/images/conference/2026/day-two-04.jpg", alt: "Three singers leading the congregation from the stage" },
  { type: "photo", src: "/images/conference/2026/day-two-02.jpg", alt: "Women dressed in white standing together in worship" },
  { type: "photo", src: "/images/conference/2026/day-two-03.jpg", alt: "Worshippers dressed in white clapping and praising during the Sunday service" },
  { type: "photo", src: "/images/conference/2026/day-two-12.jpg", alt: "The congregation dressed in white lifting their hands in Sunday morning worship" },
  { type: "photo", src: "/images/conference/2026/day-two-05.jpg", alt: "Men and women praying together during the Sunday service" },
  { type: "photo", src: "/images/conference/2026/day-two-06.jpg", alt: "The Woman Excel congregation gathered in prayer" },
  { type: "photo", src: "/images/conference/2026/day-two-13.jpg", alt: "Pastor Reuben Adeleye dressed in white clapping in praise during the Sunday service" },
  { type: "photo", src: "/images/conference/2026/day-two-14.jpg", alt: "Guest minister speaking on stage during the Day Two Woman Excel 2026 service" },
  { type: "photo", src: "/images/conference/2026/day-two-07.jpg", alt: "Women standing together during the day two worship service" },
  { type: "photo", src: "/images/conference/2026/day-two-15.jpg", alt: "A woman dressed in white lace speaking at the lectern during the Sunday service" },
  { type: "photo", src: "/images/conference/2026/day-two-08.jpg", alt: "Attendees embracing during a prayerful moment" },
  { type: "photo", src: "/images/conference/2026/day-two-16.jpg", alt: "The Cornerstone Excellent Women choir dressed in white singing together on stage" },
  { type: "photo", src: "/images/conference/2026/day-two-17.jpg", alt: "The Sunday congregation dressed in white listening during the Word ministration" },
  { type: "photo", src: "/images/conference/2026/day-two-18.jpg", alt: "Families and women seated across the sanctuary during the Day Two celebration service" },
  { type: "photo", src: "/images/conference/2026/day-two-19.jpg", alt: "Wide view of the congregation seated together on Sunday of Woman Excel 2026" },
  { type: "photo", src: "/images/conference/2026/day-two-09.jpg", alt: "Women on stage leading the congregation in worship" },
  { type: "photo", src: "/images/conference/2026/day-two-20.jpg", alt: "View from the stage as women dressed in white worship across the sanctuary" },
  { type: "photo", src: "/images/conference/2026/day-two-21.jpg", alt: "The full Sunday congregation standing together in praise facing the stage" },
  { type: "photo", src: "/images/conference/2026/day-two-22.jpg", alt: "Pastor Reuben Adeleye praying from the stage over women gathered at the altar" },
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
