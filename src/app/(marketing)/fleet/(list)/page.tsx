import type { Metadata } from "next";
import { Suspense } from "react";

import { CtaPanel } from "@/components/marketing/cta-panel";
import { FleetBrowser, FleetResults } from "@/components/fleet/fleet-browser";
import { JsonLd } from "@/components/marketing/json-ld";
import { PageBanner } from "@/components/marketing/page-banner";
import { Section } from "@/components/marketing/page-intro";
import { PAGE_SEO } from "@/lib/content/company";
import { COPY } from "@/lib/content/copy";
import { marketingImages } from "@/lib/content/marketing-images";
import { pageMetadata } from "@/lib/content/seo";
import {
  breadcrumbJsonLd,
  itemListJsonLd,
} from "@/lib/content/structured-data";
import {
  getPublicActiveClasses,
  getPublicModels,
} from "@/lib/fleet/get-public-models";

export const metadata: Metadata = pageMetadata({
  title: PAGE_SEO.fleet.title,
  description: PAGE_SEO.fleet.description,
  path: "/fleet",
});

export default async function FleetPage() {
  const publicModels = await getPublicModels();
  const classes = await getPublicActiveClasses();
  // The cards need neither the gallery nor custom specifications, so keep them
  // out of the payload sent to the browser.
  const models = publicModels.map((model) => ({
    ...model,
    images: [],
    customSpecs: [],
  }));

  return (
    <main>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Fleet", path: "/fleet" },
        ])}
      />
      {models.length > 0 ? (
        <JsonLd
          data={itemListJsonLd(
            models.map((model) => ({
              name: `${model.make} ${model.modelName}`,
              path: `/fleet/${model.slug}`,
            })),
          )}
        />
      ) : null}
      <PageBanner
        image={marketingImages.driving}
        eyebrow="Car hire fleet, Accra"
        title="Cars to hire in Accra: saloons, SUVs, 4x4s and coaches"
        lede={COPY.fleetLede}
        breadcrumbs={[
          { name: "Home", href: "/" },
          { name: "Fleet" },
        ]}
        compact
      />

      <div className="mx-auto w-full max-w-6xl px-4 pb-6 pt-8 sm:px-6">
        {/* The fallback is what the static HTML contains: the full fleet. */}
        <Suspense
          fallback={
            <FleetResults models={models} classes={classes} filters={{}} />
          }
        >
          <FleetBrowser models={models} classes={classes} />
        </Suspense>
      </div>
      <Section className="pt-4 pb-20" reveal>
        <CtaPanel
          title="Need a driven car instead?"
          body="Chauffeur, Kotoka pickup, and group vans are quoted by the Accra team. Self-drive still needs age 25+ and a full licence."
          primaryHref="/book"
          primaryLabel="Book a Vehicle"
          secondaryHref="/help/requirements"
          secondaryLabel="Hire rules"
        />
      </Section>
    </main>
  );
}
