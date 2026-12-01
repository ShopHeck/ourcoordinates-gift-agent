import { describe, it, expect } from "vitest";
import { dedupe } from "@/lib/geo/geocode";

const c = (name: string, lat: number, lng: number) => ({ name, address: name, lat, lng, source: "nominatim" as const });

describe("dedupe", () => {
  it("collapses one landmark mapped as several OSM pieces", () => {
    const out = dedupe([c("Pier 60", 27.9772133, -82.8289048), c("Pier 60", 27.9775577, -82.8310435), c("Pier 60", 27.9777187, -82.8322568)]);
    expect(out).toHaveLength(1);
    expect(out[0].lng).toBeCloseTo(-82.8289048);
  });
  it("keeps same-named places in different towns", () => {
    expect(dedupe([c("Main Street Park", 27.9, -82.8), c("Main Street Park", 28.5, -81.4)])).toHaveLength(2);
  });
  it("collapses different names at the same spot", () => {
    expect(dedupe([c("A", 27.9, -82.8), c("B", 27.90005, -82.80005)])).toHaveLength(1);
  });
});
