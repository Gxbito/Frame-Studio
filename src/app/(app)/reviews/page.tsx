import { ReviewsInbox } from "@/features/reviews/components/reviews-inbox";
import { getReviews } from "@/features/reviews/data";

export default async function ReviewsPage() {
  const items = await getReviews();
  return <ReviewsInbox items={items} />;
}
