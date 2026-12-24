"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { setEmailReadAction } from "@/app/actions";
import { IconMail } from "@/components/ui/icons";

/** Marks the mail as read once it is really open (not when the link is only prefetched). */
export function MarkAsRead({ id, isRead }: { id: string; isRead: boolean }) {
  useEffect(() => {
    if (!isRead) void setEmailReadAction(id, true);
    // Only when a mail is opened: "mark as unread" must not be undone right away.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return null;
}

export function MarkUnreadButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setPending(true);
    const result = await setEmailReadAction(id, false);
    if (!result.ok) {
      setPending(false);
      setError(result.error);
      return;
    }
    router.push("/ai/emails");
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" onClick={run} disabled={pending} className="btn btn-ghost">
        <IconMail className="h-3.5 w-3.5" />
        Als ungelesen markieren
      </button>
      {error && <p className="text-[10.5px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}
