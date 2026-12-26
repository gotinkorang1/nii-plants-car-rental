"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { FleetCard } from "@/components/fleet/fleet-card";
import { FleetFilters } from "@/components/fleet/fleet-filters";
import {
  hasActivePublicFleetFilters,
  matchesPublicFleetFilters,
  parseFleetSearchParams,
  type PublicFleetFilters,
} from "@/lib/fleet/filters";
import type { PublicVehicleModel } from "@/lib/fleet/public-types";

type FleetBrowserProps = {
  /** Published models in active classes only. */
  models: PublicVehicleModel[];
  classes: { name: string; slug: string }[];
};

/**
 * Applies the URL filters in the browser so /fleet can be served as one static
 * page instead of being rendered on the server for every visit.
 */
export function FleetBrowser(props: FleetBrowserProps) {
  const searchParams = useSearchParams();
  const filters = parseFleetSearchParams(
    Object.fromEntries(
      [...new Set(searchParams.keys())].map((key) => [
        key,
        searchParams.getAll(key),
      ]),
    ),
  );

  return <FleetResults {...props} filters={filters} />;
}

export function FleetResults({
  models: allModels,
  classes,
  filters,
}: FleetBrowserProps & { filters: PublicFleetFilters }) {
  const filtered = hasActivePublicFleetFilters(filters);
  const models = allModels.filter((model) =>
    matchesPublicFleetFilters(
      { ...model, published: true, classActive: true },
      filters,
    ),
  );

  return (
    <>
      <FleetFilters
        // The form fields are uncontrolled, so remount when the URL changes.
        key={JSON.stringify(filters)}
        classes={classes}
        filters={filters}
      />

      {models.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-card p-8 ring-1 ring-border">
          <h2 className="font-heading text-2xl">No cars match these filters</h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Try another class or seat count
            {filtered
              ? ", or clear the filters to see every published model."
              : ". Published models will appear here once staff list them."}
          </p>
          {filtered ? (
            <p className="mt-4 text-sm">
              <Link href="/fleet" className="text-accent hover:underline">
                Clear filters
              </Link>
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <p className="mt-8 text-sm text-muted-foreground">
            {models.length} {models.length === 1 ? "model" : "models"} published
            for hire. You book a model or similar, not a plate.
          </p>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {models.map((model) => (
              <li key={model.id} className="reveal-on-scroll">
                <FleetCard model={model} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
