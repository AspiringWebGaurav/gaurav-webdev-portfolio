import React from "react";
import { AdminPageContainer } from "@/components/admin/layout/AdminPageContainer";
import { statusRepository } from "@/lib/dal/repositories/cms/status.repository";
import { SEED_STATUS_DATA } from "@/lib/status/seed-status";
import { StatusAdminEditor } from "@/components/admin/status/StatusAdminEditor";

export const dynamic = "force-dynamic";

export default async function AdminStatusPage() {
  const statusRes = await statusRepository.getStatusDocument();
  const statusDoc = statusRes.data || SEED_STATUS_DATA;

  return (
    <AdminPageContainer
      breadcrumb="OPERATIONS / SYSTEM STATUS"
      title="System Status & Hobby Quota Guard"
      subtitle="OPENAI-STYLE STATUS PAGE, 90-DAY BASELINE & ON-DEMAND HEALTH PROBES (ZERO CRONS)"
    >
      <StatusAdminEditor initialData={statusDoc} />
    </AdminPageContainer>
  );
}
