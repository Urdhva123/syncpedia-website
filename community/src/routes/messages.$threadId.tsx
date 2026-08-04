import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useIdentity } from "@/lib/identity";
import { useDeviceKey } from "@/lib/use-device-key";
import { WhatsAppChat } from "@/components/whatsapp-chat";

export const Route = createFileRoute("/messages/$threadId")({
  head: () => ({
    meta: [
      { title: "Chat — Syncpedia" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThreadRoute,
});

function ThreadRoute() {
  const { threadId: rawThreadId } = Route.useParams();
  const threadId = decodeURIComponent(rawThreadId || "").trim();
  const navigate = useNavigate();
  const { uniqueId } = useIdentity();
  const me = uniqueId ?? "";
  const { deviceKey, hydrated } = useDeviceKey();

  if (!hydrated) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-[13px] text-ink-muted">
        Loading…
      </div>
    );
  }

  if (!me || !deviceKey || !threadId) {
    return (
      <div className="mx-auto max-w-sm px-6 py-16 text-center">
        <p className="text-[14px] font-medium text-foreground">Sign in to chat</p>
        <a
          href="/messages"
          className="mt-4 inline-flex rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-background"
        >
          Back to messages
        </a>
      </div>
    );
  }

  return (
    <WhatsAppChat
      threadId={threadId}
      otherId="Chat"
      me={me}
      deviceKey={deviceKey}
      onBack={() => void navigate({ to: "/messages" })}
    />
  );
}
