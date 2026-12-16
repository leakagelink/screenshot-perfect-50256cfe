import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";

import { EmptyState, Page, PageTitle } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { DEFAULT_BRAND } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/_app/chat")({
  head: () => ({
    meta: [
      { title: `Chat — ${DEFAULT_BRAND}` },
      { name: "description", content: "Private messages between members." },
      { property: "og:title", content: `Chat — ${DEFAULT_BRAND}` },
      { property: "og:description", content: "Private messages between members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Chat,
});

function Chat() {
  return (
    <Page>
      <PageTitle title="Chat" />
      <EmptyState
        icon={MessageCircle}
        title="Messaging isn't switched on yet"
        text="Private messages, message requests and media sharing are being built in a later phase. For now you can talk to creators in the comments."
        action={
          <Button asChild variant="secondary">
            <Link to="/explore">Find creators</Link>
          </Button>
        }
      />
    </Page>
  );
}
