import { redirect } from "next/navigation";
import AgedReport from "@/components/AgedReport";
import { getAgedReport } from "@/lib/aged-data";
import { getWorkspace } from "@/lib/data";
import { canManage } from "@/lib/types";

export const metadata = { title: "Aged creditors" };

export default async function AgedCreditorsPage({ searchParams }: { searchParams: Promise<{ asOf?: string; basis?: string }> }) {
  const workspace = await getWorkspace();
  if (workspace.status === "signed-out") redirect("/login");
  if (workspace.status !== "ready") redirect("/");

  const params = await searchParams;
  const { report, error } = await getAgedReport("Purchases", params.asOf, params.basis);

  return <AgedReport direction="Purchases" report={report} loadError={error} canOpenAccount={canManage(workspace.current.role)} organisationName={workspace.current.organisationName} />;
}
