import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const captured = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));

vi.mock("@serwist/next/react", () => ({
  SerwistProvider: (props: Record<string, unknown>) => {
    captured.props = props;

    return <>{props.children as React.ReactNode}</>;
  },
}));

import { PwaProvider } from "./pwa-provider";

function renderProvider() {
  render(
    <PwaProvider>
      <span>child</span>
    </PwaProvider>,
  );

  return screen.getByText("child");
}

describe("PwaProvider", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    captured.props = null;
  });

  it("disables the worker in development", () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(renderProvider()).toBeInTheDocument();

    expect(captured.props).toMatchObject({
      swUrl: "/sw.js",
      disable: true,
      options: { scope: "/" },
    });
  });

  it("registers a base-path-aware worker in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/markdown-cv");

    expect(renderProvider()).toBeInTheDocument();

    expect(captured.props).toMatchObject({
      swUrl: "/markdown-cv/sw.js",
      disable: false,
      options: { scope: "/markdown-cv/" },
    });
  });
});
