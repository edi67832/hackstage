// The id comes from the URL at request time, so the screen streams in under Suspense.
import { Suspense } from "react";
import { OfferScreen } from "./OfferScreen";

export default function OfferPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-paper" />}>
      <OfferScreen />
    </Suspense>
  );
}
