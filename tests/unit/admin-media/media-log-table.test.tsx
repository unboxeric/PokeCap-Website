import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MediaLogTable } from "@/components/admin/media-log-table";
import { buildMediaLog, type RawMediaEntry } from "@/lib/admin/media-log";

const raw: RawMediaEntry = {
  key: "photo:bad",
  id: "bad",
  kind: "photo",
  title: "A bad photo",
  width: 100,
  height: 100,
  licence: "CC BY-NC 4.0",
  author: "Someone",
  sourceUrl: "javascript:alert(1)",
  files: [{ role: "Image", path: "/media/photos/bad.webp" }],
};

describe("MediaLogTable", () => {
  it("shows a flagged row in words, with no image and no unsafe link", () => {
    const log = buildMediaLog([raw], { fileSize: () => null });
    render(<MediaLogTable caption="Nature photos" entries={log.entries} />);
    const row = screen.getByRole("row", { name: /A bad photo/ });
    expect(within(row).getByText("Needs a look")).toBeInTheDocument();
    expect(within(row).getByText(/Image file is missing/)).toBeInTheDocument();
    expect(within(row).getByText(/not one the site allows/)).toBeInTheDocument();
    expect(within(row).getByText("(not allowed)")).toBeInTheDocument();
    expect(within(row).queryByRole("link")).toBeNull();
    expect(within(row).queryByRole("img")).toBeNull();
  });
});
