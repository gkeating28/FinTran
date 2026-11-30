import { redirect } from "next/navigation";
import AccountEnquiry from "@/components/AccountEnquiry";
import { getWorkspace } from "@/lib/data";
import { canManage } from "@/lib/types";

export const metadata = { title: "Account enquiry" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Choose a customer or a supplier, then see every posting to the account or only what is outstanding. */
export default async function AccountEnquiryPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; party?: string; from?: string; to?: string; outstanding?: string; page?: string }>;
}) {
  const workspace = await getWorkspace();
  if (workspace.status === "signed-out") redirect("/login");
  if (workspace.status !== "ready") redirect("/");
  if (!canManage(workspace.current.role)) redirect("/");

  const query = await searchParams;
  return (
    <AccountEnquiry
      query={{
        kind: query.kind === "supplier" ? "supplier" : "customer",
        party: UUID.test(query.party ?? "") ? (query.party as string) : "",
        from: DATE.test(query.from ?? "") ? (query.from as string) : "",
        to: DATE.test(query.to ?? "") ? (query.to as string) : "",
        outstanding: query.outstanding === "1",
        page: Math.max(Number.parseInt(query.page ?? "1", 10) || 1, 1),
      }}
    />
  );
}
