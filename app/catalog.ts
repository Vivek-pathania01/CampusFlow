export const categories = [
  "Technology",
  "Sports",
  "Music",
  "Arts & Culture",
  "Workshops",
  "Outdoors",
] as const;
type EventInfo = {
  id: string;
  title: string;
  category: (typeof categories)[number];
  club: string;
  offset: number;
  time: string;
  location: string;
  description: string;
  capacity: number;
  guests: number;
};

// Offsets are days from the first launch of this demo database.
export const catalog: EventInfo[] = [
  {
    id: "hack",
    title: "Hack the Campus",
    category: "Technology",
    club: "Code Collective",
    offset: 2,
    time: "9:00 AM",
    location: "Innovation Lab, Block A",
    guests: 128,
    capacity: 150,
    description:
      "Build a tool that solves a real campus problem in a 12-hour hackathon. Come solo or bring up to three friends. Mentors will help you form a team and turn an idea into a working demo. Bring your laptop and charger.",
  },
  {
    id: "ball",
    title: "3v3 Basketball Tournament",
    category: "Sports",
    club: "Campus Athletics",
    offset: 4,
    time: "4:00 PM",
    location: "Outdoor Basketball Court",
    guests: 42,
    capacity: 48,
    description:
      "Join a half-court tournament with ten-minute games. Register individually and check in 20 minutes early to confirm your trio or find teammates at the court. Bring water and court shoes.",
  },
  {
    id: "music",
    title: "Indie Music Night",
    category: "Music",
    club: "Sound Society",
    offset: 5,
    time: "6:30 PM",
    location: "Open Air Theatre",
    guests: 216,
    capacity: 300,
    description:
      "Catch three student bands and an acoustic closing set under the stars. Doors open at 6 PM. Bring a blanket for lawn seating and check in at the east gate.",
  },
  {
    id: "art",
    title: "Canvas & Coffee",
    category: "Arts & Culture",
    club: "Art Circle",
    offset: 7,
    time: "11:00 AM",
    location: "Fine Arts Studio",
    guests: 29,
    capacity: 30,
    description:
      "Paint a small abstract canvas with guided color mixing exercises over coffee. Paint, brushes and canvases are provided. Beginners are welcome.",
  },
  {
    id: "design",
    title: "Robotics Bootcamp",
    category: "Workshops",
    club: "Makers Club",
    offset: 9,
    time: "10:00 AM",
    location: "Engineering Workshop",
    guests: 32,
    capacity: 32,
    description:
      "Build a line-following robot in pairs and race it through a winding track. All electronics and tools are provided. No experience with robotics is required.",
  },
  {
    id: "hike",
    title: "Sunrise Trek",
    category: "Outdoors",
    club: "Adventure Club",
    offset: 11,
    time: "5:30 AM",
    location: "Main Gate",
    guests: 24,
    capacity: 40,
    description:
      "Meet at the main gate for a guided four-kilometer walk to the ridge. Wear trail shoes and bring a bottle of water. The group returns to campus by 9 AM.",
  },
  {
    id: "fest",
    title: "Pulse Fest",
    category: "Music",
    club: "Student Council",
    offset: 16,
    time: "5:00 PM",
    location: "Central Grounds",
    guests: 842,
    capacity: 1200,
    description:
      "Celebrate campus life with live bands, student performances, food stalls and a sunset DJ set. Gates open at 5 PM. Bring your student ID and show your registration at the entrance.",
  },
];

export type CampusEvent = EventInfo & {
  photo: string;
  hosting: boolean;
  ticket: string | null;
  checked: number | null;
  attended: boolean;
  waiting: boolean;
  queue: number;
  closed: boolean;
  cancelled: boolean;
  date: string;
  registered: boolean;
  saved: boolean;
};
export function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", options);
}

export function clock24(time: string) {
  const [h, minutes, meridiem] = time.split(/[: ]/);
  const hour = (Number(h) % 12) + (meridiem === "PM" ? 12 : 0);
  return String(hour).padStart(2, "0") + ":" + minutes;
}

type Schedule = Pick<CampusEvent, "date" | "time">;
export function soonestFirst(a: Schedule, b: Schedule) {
  return (
    a.date.localeCompare(b.date) ||
    clock24(a.time).localeCompare(clock24(b.time))
  );
}
