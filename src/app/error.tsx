"use client";

import { ErrorScreen } from "@/lib/observability/error-screen";

/**
 * Shown in place of a page that threw an error while loading. The header and
 * footer stay, because this sits inside the root layout. Error boundaries
 * must be Client Components.
 */
export default function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} boundary="route" />;
}
