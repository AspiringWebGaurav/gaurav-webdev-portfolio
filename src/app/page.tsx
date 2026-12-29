import { Suspense } from "react";
import { AssistantMount } from "@/components/assistant/AssistantMount";
import {
  PortfolioStaticDocument,
  PortfolioViewSwitch,
} from "@/components/sections/PortfolioViewSwitch";
import { loadPortfolioData } from "@/lib/db/portfolio-repo";

export const revalidate = 3600;

export default async function HomePage() {
  const otaConfigured = Boolean(process.env.NEXT_PUBLIC_OTA_MANIFEST_URL?.trim());
  const data = await loadPortfolioData();

  return (
    <>
      <Suspense fallback={<PortfolioStaticDocument otaConfigured={otaConfigured} data={data} />}>
        <PortfolioViewSwitch otaConfigured={otaConfigured} data={data} />
      </Suspense>
      <AssistantMount />
    </>
  );
}
