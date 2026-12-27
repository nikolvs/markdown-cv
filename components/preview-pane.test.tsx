import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PreviewPane, type PreviewPaneProps } from "./preview-pane";

const baseProps: PreviewPaneProps = {
  blobUrl: null,
  status: "pending",
  error: null,
  pageCount: 0,
  pageSize: "A4",
  paperColor: "#FFFFFF",
};

describe("PreviewPane", () => {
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
