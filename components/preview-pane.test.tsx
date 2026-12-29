import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreviewPane, type PreviewPaneProps } from "./preview-pane";

const baseProps: PreviewPaneProps = {
  blobUrl: null,
  status: "pending",
  isGenerating: false,
  error: null,
  pageCount: 0,
  pageSize: "A4",
  paperColor: "#FFFFFF",
};

describe("PreviewPane", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows a skeleton while the initial PDF is generating", () => {
    render(<PreviewPane {...baseProps} />);
    expect(screen.getByTestId("preview-skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("pdf-iframe")).not.toBeInTheDocument();
    expect(screen.queryByTestId("open-pdf-link")).not.toBeInTheDocument();
  });

  it("renders the generated blob URL with viewer toolbar hidden and an Open PDF link", () => {
    render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={1}
      />,
    );

    const iframe = screen.getByTestId("pdf-iframe");

    expect(iframe).toHaveAttribute(
      "src",
      "blob:resume-one#toolbar=0&navpanes=0",
    );

    expect(iframe).toHaveAttribute("title", "Resume PDF preview");

    expect(screen.getByTestId("pdf-edge-mask")).toHaveStyle({
      boxShadow: "inset 0 0 0 4px #FFFFFF",
    });

    const link = screen.getByTestId("open-pdf-link");

    expect(link).toHaveAttribute("href", "blob:resume-one");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.className).toContain("md:hidden");
  });

  it("keeps the previous frame visible during regeneration and shows errors non-destructively", () => {
    const { rerender } = render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={1}
      />,
    );

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={1}
      />,
    );

    expect(screen.getByTestId("pdf-iframe")).toHaveAttribute(
      "src",
      "blob:resume-one#toolbar=0&navpanes=0",
    );

    rerender(
      <PreviewPane
        {...baseProps}
        status="error"
        error="render failed"
        blobUrl="blob:resume-one"
        pageCount={1}
      />,
    );

    expect(screen.getByTestId("pdf-iframe")).toHaveAttribute(
      "src",
      "blob:resume-one#toolbar=0&navpanes=0",
    );

    expect(screen.getByTestId("preview-error")).toHaveTextContent(
      "render failed",
    );
  });

  it("hides a newly generated frame until it loads, then reveals it", () => {
    const { rerender } = render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={1}
      />,
    );

    const iframe = screen.getByTestId("pdf-iframe");

    expect(iframe).toHaveClass("opacity-0");

    fireEvent.load(iframe);
    expect(iframe).toHaveClass("opacity-100");
    expect(iframe).toHaveClass("mdcv-preview-frame-ready");

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-two"
        pageCount={1}
      />,
    );

    expect(iframe).toHaveClass("opacity-0");

    fireEvent.load(iframe);
    expect(iframe).toHaveClass("opacity-100");
  });

  it("keeps the previous page size until the new blob arrives", () => {
    const { rerender } = render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageSize="A4"
        pageCount={1}
      />,
    );

    const heightA4 = screen.getByTestId("pdf-page-frame").style.height;

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageSize="Letter"
        pageCount={1}
      />,
    );

    expect(screen.getByTestId("pdf-page-frame").style.height).toBe(heightA4);

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-two"
        pageSize="Letter"
        pageCount={1}
      />,
    );

    expect(screen.getByTestId("pdf-page-frame").style.height).not.toBe(
      heightA4,
    );
  });

  it("fits one page within the available height on mobile", () => {
    const width = vi
      .spyOn(HTMLElement.prototype, "clientWidth", "get")
      .mockReturnValue(390);
    const height = vi
      .spyOn(HTMLElement.prototype, "clientHeight", "get")
      .mockReturnValue(450);

    const { rerender } = render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={2}
        fitPageHeight
      />,
    );

    const frame = screen.getByTestId("pdf-page-frame");
    const initialWidth = parseFloat(frame.style.width);

    expect(initialWidth).toBeLessThan(390 - 24);
    expect(parseFloat(frame.style.height) / 2).toBeLessThanOrEqual(450 - 24);

    // Toolbar height changes must not resize an already loaded frame.
    height.mockReturnValue(320);
    width.mockReturnValue(390);

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={2}
        fitPageHeight
      />,
    );

    expect(parseFloat(screen.getByTestId("pdf-page-frame").style.width)).toBe(
      initialWidth,
    );
  });

  it("shows a thin loader while regenerating and hides it when ready", () => {
    const { rerender } = render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={1}
        isGenerating
      />,
    );

    const loader = screen.getByTestId("preview-loader");

    expect(loader).toHaveAttribute("role", "progressbar");
    expect(loader).toHaveAttribute("aria-label", "Regenerating preview");
    expect(loader).toHaveClass("bg-primary/20");
    expect(loader.innerHTML).not.toMatch(/green/i);

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-two"
        pageCount={1}
        isGenerating={false}
      />,
    );

    expect(screen.queryByTestId("preview-loader")).not.toBeInTheDocument();
  });

  it("restores the scroll offset after regeneration", () => {
    const { rerender } = render(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-one"
        pageCount={2}
      />,
    );

    const scroll = screen.getByTestId("preview-scroll");

    scroll.scrollTop = 240;
    fireEvent.scroll(scroll);

    rerender(
      <PreviewPane
        {...baseProps}
        status="ready"
        blobUrl="blob:resume-two"
        pageCount={2}
      />,
    );

    const iframe = screen.getByTestId("pdf-iframe");

    expect(iframe).toHaveAttribute(
      "src",
      "blob:resume-two#toolbar=0&navpanes=0",
    );

    // Simulate scroll reset caused by the iframe reload.
    scroll.scrollTop = 0;
    fireEvent.load(iframe);
    expect(scroll.scrollTop).toBe(240);
  });
});
