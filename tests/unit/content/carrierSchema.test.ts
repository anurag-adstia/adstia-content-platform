import { describe, expect, it } from "vitest";

import { absoluteImageUrl } from "@/lib/carriers/schema";

describe("absoluteImageUrl (carrier JSON-LD)", () => {
  const origin = "https://affordableplans.net";

  it("prefixes site paths with the site's origin", () => {
    expect(absoluteImageUrl("/api/media/file/usaa.svg", origin)).toBe(
      "https://affordableplans.net/api/media/file/usaa.svg"
    );
    expect(absoluteImageUrl("/x.png", `${origin}/`)).toBe("https://affordableplans.net/x.png");
  });

  it("keeps absolute URLs, and paths when the origin is unknown", () => {
    expect(absoluteImageUrl("https://cdn.example.com/a.svg", origin)).toBe(
      "https://cdn.example.com/a.svg"
    );
    expect(absoluteImageUrl("//cdn.example.com/a.svg", origin)).toBe("//cdn.example.com/a.svg");
    expect(absoluteImageUrl("/x.png", "")).toBe("/x.png");
  });
});
