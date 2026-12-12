// The id comes from the URL at request time, so the screen streams in under Suspense.
import { Suspense } from "react";
import { SentCampaignScreen } from "./SentCampaignScreen";

export default function SentCampaignPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-floor" />}>
      <SentCampaignScreen />
    </Suspense>
  );
}
