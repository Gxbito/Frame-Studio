import { notFound } from "next/navigation";

import { requireWorkspaceUser } from "@/features/auth/server";
import { ReviewerScreen } from "@/features/reviews/components/reviewer-screen";
import { getReviewerData } from "@/features/reviews/data";

export default async function ReviewerPage({ params }: { params: Promise<{ assetId: string }> }) {
  const [{ assetId }, user] = await Promise.all([params, requireWorkspaceUser()]);
  const data = await getReviewerData(assetId);
  if (!data) notFound();
  return <ReviewerScreen data={data} userName={user.userName} userRole={user.userRole} />;
}
