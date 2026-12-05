import type { Metadata } from "next";
import { ReviewCard, Stars } from "../../../components/store/review-card";
import { ButtonLink } from "../../../components/ui/button";
import { Container } from "../../../components/ui/container";
import { Grid } from "../../../components/ui/grid";
import { getFormsSettings } from "../../../lib/cms/forms";
import { averageRating } from "../../../lib/forms";
import { getApprovedReviews } from "../../../lib/submissions";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getFormsSettings();
  return {
    title: "Reviews",
    description: settings.reviewsIntro || "What shoppers say about Papaya jewellery.",
    alternates: { canonical: "/reviews" },
  };
}

export default async function ReviewsPage() {
  const [settings, reviews] = await Promise.all([getFormsSettings(), getApprovedReviews()]);
  const average = averageRating(reviews);

  return (
    <Container className="space-y-lg py-lg">
      <header className="space-y-4 text-center">
        <h1 className="font-headline text-headline-xl text-primary">{settings.reviewsTitle}</h1>
        <p className="mx-auto max-w-2xl font-body text-body-lg text-on-surface-variant">{settings.reviewsIntro}</p>
        {settings.reviewsOpen && (
          <div className="flex justify-center">
            <ButtonLink href="/shop">Choose a piece to review</ButtonLink>
          </div>
        )}
      </header>

      {average === null ? (
        <p className="text-center font-body text-body-lg text-on-surface-variant">{settings.reviewsEmpty}</p>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Stars rating={average} />
          <p className="font-label text-label-md text-on-surface-variant">
            Average {average} out of 5 from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </p>
        </div>
      )}

      {reviews.length > 0 && (
        <Grid>
          {reviews.map((review) => (
            <div key={review.id} className="col-span-4 md:col-span-4 lg:col-span-4">
              <ReviewCard review={review} showProduct />
            </div>
          ))}
        </Grid>
      )}
    </Container>
  );
}
