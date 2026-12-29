import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DownloadButton } from "./download-button";

function blob() {
  return new Blob(["pdf"], { type: "application/pdf" });
}

describe("DownloadButton", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "share");
    Reflect.deleteProperty(navigator, "canShare");
  });

  it("uses the system share sheet to save the PDF on iOS", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
    );

    const share =
      vi.fn<(data: { title?: string; files?: File[] }) => Promise<void>>();

    share.mockResolvedValue(undefined);
    const canShare = vi.fn(() => true);

    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: share,
    });

    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: canShare,
    });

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

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    const payload = share.mock.calls[0][0];

    expect(payload.title).toBe("Jane-Doe-CV.pdf");
    expect(payload.files).toHaveLength(1);
    const file = payload.files?.[0];

    expect(file).toBeInstanceOf(File);
    expect(file?.name).toBe("Jane-Doe-CV.pdf");
    expect(file?.type).toBe("application/pdf");
    expect(clicks).toHaveLength(0);
  });

  it("falls back to a blob anchor when iOS sharing is unavailable", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
    );

    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: vi.fn(),
    });

    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: vi.fn(() => false),
    });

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
  });

  it("does not fall back when the user cancels the iOS share sheet", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
    );

    const share =
      vi.fn<(data: { title?: string; files?: File[] }) => Promise<void>>();

    share.mockRejectedValue(new DOMException("cancelled", "AbortError"));

    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: share,
    });

    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: vi.fn(() => true),
    });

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

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));

    await act(async () => {
      await Promise.resolve();
    });

    expect(clicks).toHaveLength(0);
  });

  it("falls back to the anchor when iOS sharing fails", async () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
    );

    const share =
      vi.fn<(data: { title?: string; files?: File[] }) => Promise<void>>();

    share.mockRejectedValue(new DOMException("not allowed", "NotAllowedError"));

    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: share,
    });

    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: vi.fn(() => true),
    });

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

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(clicks).toHaveLength(1));

    expect(clicks[0]).toEqual({
      href: "blob:resume",
      download: "Jane-Doe-CV.pdf",
    });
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
