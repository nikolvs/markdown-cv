import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DownloadButton } from "./download-button";

function blob() {
  return new Blob(["pdf"], { type: "application/pdf" });
}

describe("DownloadButton", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function captureAnchorClicks() {
    const clicks: Array<{ href: string | null; download: string }> = [];

    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicks.push({ href: this.getAttribute("href"), download: this.download });
    });

    return clicks;
  }

  it("downloads immediately with the derived filename when a name heading exists", () => {
    const clicks = captureAnchorClicks();

    render(
      <DownloadButton
        title="Jane Doe"
        blobUrl="blob:resume"
        blob={blob()}
        pageCount={1}
      />,
    );

    fireEvent.click(screen.getByTestId("download-button"));

    expect(clicks).toEqual([
      { href: "blob:resume", download: "Jane-Doe-CV.pdf" },
    ]);

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("is disabled while initial generation is pending", () => {
    const clicks = captureAnchorClicks();

    render(
      <DownloadButton
        title="Jane Doe"
        blobUrl={null}
        blob={null}
        pageCount={0}
      />,
    );

    const button = screen.getByTestId("download-button");

    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(clicks).toHaveLength(0);
  });

  it("shows the default filename warning on fallback, cancel starts no download", async () => {
    const clicks = captureAnchorClicks();

    render(
      <DownloadButton
        title=""
        blobUrl="blob:resume"
        blob={blob()}
        pageCount={1}
      />,
    );

    fireEvent.click(screen.getByTestId("download-button"));
    const dialog = await screen.findByRole("alertdialog");

    expect(dialog).toHaveTextContent("Resume-CV.pdf");
    expect(clicks).toHaveLength(0);

    fireEvent.click(screen.getByTestId("download-warning-cancel"));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );

    expect(clicks).toHaveLength(0);
  });

  it("downloads Resume-CV.pdf after confirming the fallback warning", async () => {
    const clicks = captureAnchorClicks();

    render(
      <DownloadButton
        title="!!!"
        blobUrl="blob:resume"
        blob={blob()}
        pageCount={1}
      />,
    );

    fireEvent.click(screen.getByTestId("download-button"));
    await screen.findByRole("alertdialog");
    fireEvent.click(screen.getByTestId("download-warning-confirm"));

    await waitFor(() => expect(clicks).toHaveLength(1));

    expect(clicks[0]).toEqual({
      href: "blob:resume",
      download: "Resume-CV.pdf",
    });
  });
});
