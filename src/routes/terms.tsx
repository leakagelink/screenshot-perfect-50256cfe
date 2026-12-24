import { createFileRoute } from "@tanstack/react-router";

import { LegalPage, type LegalSection } from "@/components/legal-page";
import { pageMeta } from "@/lib/head";

export const Route = createFileRoute("/terms")({
  head: () => pageMeta("Terms of use", "The rules for using the app, coins, gifts, calls and creator earnings."),
  component: Terms,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "Your account",
    paragraphs: [
      "You need an account to use {brand}. You must meet the minimum age shown when you sign up, give accurate details and keep your sign-in details to yourself.",
      "You are responsible for what happens on your account. Tell us straight away if you think someone else is using it.",
    ],
  },
  {
    heading: "What you post",
    paragraphs: [
      "You keep the rights to the videos, photos and text you post. By posting, you allow {brand} to show, store and share that content inside the app so other members can see it.",
      "Only post content you have the right to share, and follow the Community guidelines. We can remove content or suspend accounts that break them.",
    ],
  },
  {
    heading: "Coins, gifts and calls",
    paragraphs: [
      "Coins are a feature of the app, not money. Coins you buy or receive as a bonus can be spent on gifts and calls, and cannot be withdrawn or exchanged for cash.",
      "Calls with creators are charged in coins for each started minute once both people are connected. Ringing, declined calls and missed calls are free.",
    ],
  },
  {
    heading: "Creator earnings and withdrawals",
    paragraphs: [
      "Creators earn a share of gifts and calls they receive, and may earn from video views once approved for monetization. Earnings are reviewed before they can be withdrawn.",
      "Withdrawals need a minimum balance and are paid after review. We may hold or reverse earnings that come from fraud, fake activity or broken rules.",
    ],
  },
  {
    heading: "Memberships and purchases",
    paragraphs: [
      "Prices are shown before you pay. Memberships give the benefits listed on the membership page for the period you paid for.",
      "Refunds are handled case by case when something goes wrong with a purchase.",
    ],
  },
  {
    heading: "Ending or changing the service",
    paragraphs: [
      "You can delete your account at any time from Settings. We may change or stop features, and we may suspend accounts that break these terms.",
      "We will update this page when the terms change. Continuing to use {brand} after a change means you accept the new terms.",
    ],
  },
];

function Terms() {
  return (
    <LegalPage
      title="Terms of use"
      intro="These terms explain what you can expect from {brand} and what we expect from you when you use it."
      sections={SECTIONS}
    />
  );
}
