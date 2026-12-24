/**
 * Sample content for the social screens that have no saved data behind them yet
 * (chat, notifications, rewards, leaderboard, collabs, community). Nothing here is
 * read from or written to Lovable Cloud; every screen using it shows <PreviewNotice />.
 */
export type PreviewPerson = {
  id: string;
  display_name: string;
  username: string;
  avatar_url: null;
  is_verified: boolean;
  /** True only for the seeded sample creators, who have a profile page to open. */
  has_profile: boolean;
};

const person = (
  id: string,
  display_name: string,
  username: string,
  is_verified = false,
  has_profile = false,
): PreviewPerson => ({
  id,
  display_name,
  username,
  avatar_url: null,
  is_verified,
  has_profile,
});

export const PEOPLE = {
  maya: person("p-maya", "Maya Okafor", "maya.moves", true, true),
  rafa: person("p-rafa", "Rafa Mendes", "chef.rafa", true, true),
  freya: person("p-freya", "Freya Lind", "freya.outdoors", false, true),
  dario: person("p-dario", "Dario Conti", "dario.strings", true, true),
  noor: person("p-noor", "Noor Siddiqui", "noor.draws"),
  kabir: person("p-kabir", "Kabir Anand", "kabir.fit"),
  anika: person("p-anika", "Anika Rao", "anika.eats"),
  leo: person("p-leo", "Leo Park", "leo.cuts"),
};

export type PreviewMessage = { id: string; mine: boolean; text: string; time: string };
export type PreviewChat = {
  id: string;
  person: PreviewPerson;
  unread: number;
  request: boolean;
  online: boolean;
  messages: PreviewMessage[];
};

export const PREVIEW_CHATS: PreviewChat[] = [
  {
    id: "c-maya",
    person: PEOPLE.maya,
    unread: 2,
    request: false,
    online: true,
    messages: [
      { id: "1", mine: false, text: "Hey! Loved your comment on the sunrise routine.", time: "09:12" },
      { id: "2", mine: true, text: "It got me moving before work for once.", time: "09:14" },
      { id: "3", mine: false, text: "That's the goal. I'm filming part two tomorrow.", time: "09:15" },
      { id: "4", mine: false, text: "Want me to tag you when it's up?", time: "09:15" },
    ],
  },
  {
    id: "c-rafa",
    person: PEOPLE.rafa,
    unread: 0,
    request: false,
    online: false,
    messages: [
      { id: "1", mine: true, text: "Which chilli did you use in the noodle video?", time: "Yesterday" },
      { id: "2", mine: false, text: "Kashmiri for colour, a little bird's eye for heat.", time: "Yesterday" },
      { id: "3", mine: true, text: "Perfect, trying it tonight.", time: "Yesterday" },
    ],
  },
  {
    id: "c-dario",
    person: PEOPLE.dario,
    unread: 0,
    request: false,
    online: true,
    messages: [
      { id: "1", mine: false, text: "Thanks for the gift on the acoustic set!", time: "Mon" },
      { id: "2", mine: true, text: "You earned it. Any chance of a full cover?", time: "Mon" },
    ],
  },
  {
    id: "c-noor",
    person: PEOPLE.noor,
    unread: 1,
    request: true,
    online: false,
    messages: [
      { id: "1", mine: false, text: "Hi! I illustrate cover art. Could we do a duet on your last video?", time: "Sun" },
    ],
  },
  {
    id: "c-kabir",
    person: PEOPLE.kabir,
    unread: 1,
    request: true,
    online: false,
    messages: [{ id: "1", mine: false, text: "Great feed. Do you take workout requests?", time: "Sat" }],
  },
];

export type NotificationKind = "like" | "comment" | "follow" | "gift" | "call" | "reward" | "system";
export type PreviewNotification = {
  id: string;
  kind: NotificationKind;
  person: PreviewPerson | null;
  text: string;
  time: string;
  group: "Today" | "This week";
  unread: boolean;
};

export const PREVIEW_NOTIFICATIONS: PreviewNotification[] = [
  { id: "n1", kind: "like", person: PEOPLE.freya, text: "liked your video.", time: "5m", group: "Today", unread: true },
  { id: "n2", kind: "comment", person: PEOPLE.anika, text: "commented: “Saving this one!”", time: "22m", group: "Today", unread: true },
  { id: "n3", kind: "gift", person: PEOPLE.leo, text: "sent you a Rose gift.", time: "1h", group: "Today", unread: true },
  { id: "n4", kind: "follow", person: PEOPLE.kabir, text: "started following you.", time: "3h", group: "Today", unread: false },
  { id: "n5", kind: "reward", person: null, text: "You finished the “Watch 10 videos” mission.", time: "6h", group: "Today", unread: false },
  { id: "n6", kind: "call", person: PEOPLE.maya, text: "missed your audio call.", time: "2d", group: "This week", unread: false },
  { id: "n7", kind: "comment", person: PEOPLE.dario, text: "replied to your comment.", time: "3d", group: "This week", unread: false },
  { id: "n8", kind: "system", person: null, text: "Your creator application is being reviewed.", time: "4d", group: "This week", unread: false },
  { id: "n9", kind: "follow", person: PEOPLE.noor, text: "started following you.", time: "5d", group: "This week", unread: false },
];

export type PreviewMission = {
  id: string;
  title: string;
  text: string;
  progress: number;
  goal: number;
  reward: number;
  period: "daily" | "weekly";
};

export const PREVIEW_MISSIONS: PreviewMission[] = [
  { id: "m1", title: "Watch 10 videos", text: "Watch ten videos to the end.", progress: 10, goal: 10, reward: 5, period: "daily" },
  { id: "m2", title: "Leave 3 comments", text: "Join the conversation on three videos.", progress: 1, goal: 3, reward: 5, period: "daily" },
  { id: "m3", title: "Share a video", text: "Send one video to a friend.", progress: 0, goal: 1, reward: 3, period: "daily" },
  { id: "m4", title: "Follow 5 creators", text: "Find five new creators this week.", progress: 3, goal: 5, reward: 15, period: "weekly" },
  { id: "m5", title: "Post 2 videos", text: "Upload two videos this week.", progress: 2, goal: 2, reward: 30, period: "weekly" },
  { id: "m6", title: "7-day streak", text: "Open the app seven days in a row.", progress: 4, goal: 7, reward: 50, period: "weekly" },
];

export const PREVIEW_STREAK = {
  current: 4,
  best: 11,
  days: [
    { label: "Mon", done: true, reward: 1 },
    { label: "Tue", done: true, reward: 1 },
    { label: "Wed", done: true, reward: 2 },
    { label: "Thu", done: true, reward: 2 },
    { label: "Fri", done: false, reward: 3 },
    { label: "Sat", done: false, reward: 3 },
    { label: "Sun", done: false, reward: 10 },
  ],
};

export const PREVIEW_BADGES = [
  { id: "b1", name: "First upload", text: "Posted your first video", earned: true },
  { id: "b2", name: "Conversation starter", text: "Left 25 comments", earned: true },
  { id: "b3", name: "Generous", text: "Sent 10 gifts", earned: false },
  { id: "b4", name: "On fire", text: "Kept a 30-day streak", earned: false },
  { id: "b5", name: "Rising creator", text: "Reached 1,000 followers", earned: false },
  { id: "b6", name: "Collaborator", text: "Finished a collab", earned: false },
];

export type LeaderboardKind = "creators" | "gifters" | "streaks";
export type LeaderboardRow = { person: PreviewPerson; value: number };

export const PREVIEW_LEADERBOARD: Record<LeaderboardKind, { unit: string; rows: LeaderboardRow[] }> = {
  creators: {
    unit: "gift coins received",
    rows: [
      { person: PEOPLE.maya, value: 48200 },
      { person: PEOPLE.dario, value: 39150 },
      { person: PEOPLE.rafa, value: 31800 },
      { person: PEOPLE.freya, value: 22400 },
      { person: PEOPLE.leo, value: 18950 },
      { person: PEOPLE.anika, value: 12300 },
      { person: PEOPLE.noor, value: 9800 },
      { person: PEOPLE.kabir, value: 7450 },
    ],
  },
  gifters: {
    unit: "coins gifted",
    rows: [
      { person: PEOPLE.kabir, value: 15600 },
      { person: PEOPLE.anika, value: 12900 },
      { person: PEOPLE.leo, value: 9400 },
      { person: PEOPLE.noor, value: 7700 },
      { person: PEOPLE.freya, value: 5100 },
      { person: PEOPLE.rafa, value: 3300 },
    ],
  },
  streaks: {
    unit: "day streak",
    rows: [
      { person: PEOPLE.noor, value: 124 },
      { person: PEOPLE.freya, value: 96 },
      { person: PEOPLE.maya, value: 81 },
      { person: PEOPLE.leo, value: 60 },
      { person: PEOPLE.kabir, value: 44 },
      { person: PEOPLE.dario, value: 31 },
    ],
  },
};

export const COLLAB_TYPES = ["Duet", "Brand deal", "Shoutout", "Series"] as const;
export type CollabType = (typeof COLLAB_TYPES)[number];
export type PreviewCollab = {
  id: string;
  person: PreviewPerson;
  type: CollabType;
  title: string;
  text: string;
  budget: string | null;
  tags: string[];
  applicants: number;
  closes: string;
};

export const PREVIEW_COLLABS: PreviewCollab[] = [
  {
    id: "k1",
    person: PEOPLE.maya,
    type: "Duet",
    title: "Dance duet partner for a 5-part series",
    text: "Looking for a dancer comfortable with contemporary and street styles. We film remotely and stitch the takes.",
    budget: null,
    tags: ["dance", "duet"],
    applicants: 14,
    closes: "Closes in 3 days",
  },
  {
    id: "k2",
    person: PEOPLE.rafa,
    type: "Brand deal",
    title: "Home cooks to test a spice kit",
    text: "Three creators will each get a kit and film one honest 60-second recipe.",
    budget: "2,000 coins each",
    tags: ["food", "review"],
    applicants: 31,
    closes: "Closes in 6 days",
  },
  {
    id: "k3",
    person: PEOPLE.dario,
    type: "Series",
    title: "Vocalist for weekly acoustic covers",
    text: "I play guitar, you sing. One cover every Friday for a month, credits shared.",
    budget: "Revenue split",
    tags: ["music", "cover"],
    applicants: 9,
    closes: "Closes in 10 days",
  },
  {
    id: "k4",
    person: PEOPLE.freya,
    type: "Shoutout",
    title: "Swap shoutouts with outdoor creators",
    text: "Small trekking and camping channels: let's introduce each other's audiences.",
    budget: null,
    tags: ["outdoors", "travel"],
    applicants: 6,
    closes: "Open",
  },
];

export type PreviewPoll = {
  id: string;
  person: PreviewPerson;
  question: string;
  options: { id: string; label: string; votes: number }[];
  ends: string;
};

export const PREVIEW_POLLS: PreviewPoll[] = [
  {
    id: "o1",
    person: PEOPLE.rafa,
    question: "What should I cook next week?",
    options: [
      { id: "a", label: "Street-style pav bhaji", votes: 412 },
      { id: "b", label: "15-minute ramen", votes: 268 },
      { id: "c", label: "No-oven chocolate cake", votes: 190 },
    ],
    ends: "Ends in 2 days",
  },
  {
    id: "o2",
    person: PEOPLE.maya,
    question: "Tutorial length you actually finish?",
    options: [
      { id: "a", label: "Under 30 seconds", votes: 154 },
      { id: "b", label: "About a minute", votes: 377 },
      { id: "c", label: "Three minutes or more", votes: 89 },
    ],
    ends: "Ends in 5 hours",
  },
];

export type PreviewQuestion = {
  id: string;
  asker: PreviewPerson;
  creator: PreviewPerson;
  text: string;
  answer: string | null;
  upvotes: number;
  time: string;
};

export const PREVIEW_QUESTIONS: PreviewQuestion[] = [
  {
    id: "q1",
    asker: PEOPLE.anika,
    creator: PEOPLE.dario,
    text: "Which guitar would you suggest for a complete beginner?",
    answer: "A nylon-string classical. It's easier on your fingers while you build calluses.",
    upvotes: 86,
    time: "2d",
  },
  {
    id: "q2",
    asker: PEOPLE.kabir,
    creator: PEOPLE.freya,
    text: "How do you keep batteries alive on a winter trek?",
    answer: "Inside jacket pocket, close to your body, and a spare in your sleeping bag overnight.",
    upvotes: 54,
    time: "4d",
  },
  {
    id: "q3",
    asker: PEOPLE.leo,
    creator: PEOPLE.maya,
    text: "Do you plan your choreography or improvise on camera?",
    answer: null,
    upvotes: 23,
    time: "6h",
  },
];

export const PREVIEW_AMAS = [
  { id: "a1", host: PEOPLE.dario, title: "Ask me anything: recording music at home", when: "Sat, 7:00 PM", interested: 318 },
  { id: "a2", host: PEOPLE.rafa, title: "Ask me anything: starting a food channel", when: "Sun, 5:30 PM", interested: 204 },
];

export const REMIX_MODES = [
  { id: "duet", name: "Duet", text: "Your video plays side by side with this one." },
  { id: "react", name: "React", text: "Your camera appears in a small window over this video." },
  { id: "stitch", name: "Stitch", text: "Use the first 5 seconds of this video, then continue with yours." },
] as const;
