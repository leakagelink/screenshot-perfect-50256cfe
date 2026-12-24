import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, type LegalSection } from "@/components/legal-page";
import { pageMeta } from "@/lib/head";

export const Route = createFileRoute("/privacy")({
  head: () => pageMeta("Privacy policy", "What information the app collects, why, and the choices you have."),
  component: Privacy,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "What we collect",
    paragraphs: [
      "Account details you give us: your email address, date of birth, username, display name, bio, interests and profile pictures.",
      "What you do in {brand}: the videos and posts you share, your likes, comments, follows, saves, reports, gifts, calls and wallet activity, and which videos you watch.",
    ],
  },
  {
    heading: "How we use it",
    paragraphs: [
      "To run the app: showing your profile and content, recommending videos, keeping coin balances and earnings correct, and connecting calls.",
      "To keep members safe: reviewing reports, preventing fraud and enforcing the Community guidelines.",
    ],
  },
  {
    heading: "What other members can see",
    paragraphs: [
      "Your profile, videos, posts, comments and follower counts are visible to signed-in members. Your email address, date of birth and wallet are never shown to other members.",
    ],
  },
  {
    heading: "Payments",
    paragraphs: [
      "Purchases are processed by a payment provider. {brand} does not store your card or bank details; we keep a record of what was bought and whether the payment succeeded.",
    ],
  },
  {
    heading: "Your choices",
    paragraphs: [
      "You can edit your profile at any time and delete your account from Settings, which removes your profile and the content you posted.",
      "You can ask us for a copy of your information or ask us to correct it.",
    ],
  },
  {
    heading: "Changes",
    paragraphs: ["We will update this page when our practices change and tell members about important changes in the app."],
  },
];

function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This page explains what information {brand} collects, what it is used for and the choices you have."
      sections={SECTIONS}
    />
  );
}
