import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ query: "" }));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(navigation.query),
}));

vi.mock("@/components/fleet/fleet-card", () => ({
  FleetCard: ({ model }: { model: { slug: string } }) => <p>{model.slug}</p>,
}));

import { FleetBrowser } from "@/components/fleet/fleet-browser";
import type { PublicVehicleModel } from "@/lib/fleet/public-types";

function model(slug: string, classSlug: string, seats: number) {
  return {
    id: slug,
    slug,
    classSlug,
    seats,
    transmission: "automatic",
    dailyRatePesewas: 50_000,
  } as PublicVehicleModel;
}

const models = [model("kia-seltos", "suv", 5), model("toyota-coaster", "coach", 30)];
const classes = [
  { name: "SUV", slug: "suv" },
  { name: "Coach", slug: "coach" },
];

function renderWith(query: string) {
  navigation.query = query;
  render(<FleetBrowser models={models} classes={classes} />);
}

describe("FleetBrowser", () => {
  afterEach(() => cleanup());

  it("shows every model without filters", () => {
    renderWith("");
    expect(screen.getByText("kia-seltos")).toBeTruthy();
    expect(screen.getByText("toyota-coaster")).toBeTruthy();
  });

  it("applies the class and seat filters from the URL", () => {
    renderWith("class=suv&seats=5");
    expect(screen.getByText("kia-seltos")).toBeTruthy();
    expect(screen.queryByText("toyota-coaster")).toBeNull();
  });

  it("offers to clear filters that match nothing", () => {
    renderWith("class=suv&seats=20");
    expect(screen.getByText("No cars match these filters")).toBeTruthy();
    // One link in the filter form, one in the empty state.
    expect(screen.getAllByRole("link", { name: "Clear filters" })).toHaveLength(2);
  });
});
