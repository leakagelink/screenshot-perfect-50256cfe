import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, type LegalSection } from "@/components/legal-page";
import { pageMeta } from "@/lib/head";

export const Route = createFileRoute("/guidelines")({
  head: () => pageMeta("Community guidelines", "What is and isn't allowed in videos, posts, comments, chats and calls."),
  component: Guidelines,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "Be respectful",
    paragraphs: [
      "No harassment, bullying, threats or hate towards people because of who they are. Disagree with ideas, not with people's right to be here.",
    ],
  },
  {
    heading: "Keep it safe",
    paragraphs: [
      "No nudity or sexual content, no content that sexualises or endangers minors, and no violence, self-harm or dangerous challenges.",
      "No illegal goods or activity, and nothing that puts someone's private information at risk.",
    ],
  },
  {
    heading: "Be honest",
    paragraphs: [
      "No spam, scams, impersonation or misleading claims. Do not use fake accounts, bots or paid activity to inflate views, followers, gifts or rewards.",
      "Only post content you made or have permission to share.",
    ],
  },
  {
    heading: "Calls, chats and gifts",
    paragraphs: [
      "The same rules apply in private messages and in audio and video calls. Never ask for or offer payment outside {brand}, and never pressure anyone into sending gifts.",
    ],
  },
  {
    heading: "Reporting and what happens next",
    paragraphs: [
      "Use Report on any video, post, comment, profile or call. Moderators review every report.",
      "Depending on how serious it is, we may remove the content, limit features, hold earnings, or suspend or ban the account.",
    ],
  },
];

function Guidelines() {
  return (
    <LegalPage
      title="Community guidelines"
      intro="{brand} is for creators and the people who follow them. These rules keep it a place people want to be."
      sections={SECTIONS}
    />
  );
}
