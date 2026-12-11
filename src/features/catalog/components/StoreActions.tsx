"use client";

import { Bot, Check, Link2, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toaster";
import { followStore, useFollowing } from "@/features/cart/store";

export function StoreActions({ storeId, storeName }: { storeId: string; storeName: string }) {
  const following = useFollowing().includes(storeId);
  const toggle = () => {
    followStore.set((cur) => (cur.includes(storeId) ? cur.filter((x) => x !== storeId) : [...cur, storeId]));
    toast(following ? `Unfollowed ${storeName}` : `Following ${storeName}`, { description: "Saved on this device. Sign-in sync isn’t connected yet." });
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("?")[0]);
      toast("Store link copied");
    } catch {
      toast("Couldn’t copy the link", { tone: "error" });
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant={following ? "secondary" : "default"} onClick={toggle} aria-pressed={following}>
        {following ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
        {following ? "Following" : "Follow store"}
      </Button>
      <Button variant="secondary" disabled title="Stoa Assist isn’t available yet">
        <Bot className="size-4" aria-hidden />Ask Stoa Assist
      </Button>
      <Button variant="secondary" size="icon" onClick={share} aria-label="Copy store link"><Link2 className="size-4" aria-hidden /></Button>
    </div>
  );
}
