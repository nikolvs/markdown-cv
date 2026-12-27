import { act, render, screen } from "@testing-library/react";
import { EditorView } from "@codemirror/view";
import { describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "./markdown-editor";

function getView() {
  const wrapper = screen.getByTestId("markdown-editor");
  const editorDom = wrapper.querySelector(".cm-editor") as HTMLElement;
  const view = EditorView.findFromDOM(editorDom);

  if (!view) {
    throw new Error("CodeMirror EditorView not found");
  }

  return view;
}

describe("MarkdownEditor", () => {
  it("renders CodeMirror with markdown support and reports typing and paste changes", () => {
    const onChange = vi.fn();

    render(<MarkdownEditor value="# Start" onChange={onChange} />);

    const view = getView();

    expect(view.state.doc.toString()).toBe("# Start");

    // Typing: insert text through a CodeMirror transaction.
    act(() => {
      view.dispatch({
        changes: { from: 0, insert: "Hello " },
        userEvent: "input.type",
      });
    });

    expect(onChange).toHaveBeenLastCalledWith("Hello # Start");

    // Paste: insert pasted text through a paste transaction.
    act(() => {
      view.dispatch({
        changes: { from: view.state.doc.length, insert: "\nPasted line" },
        userEvent: "input.paste",
      });
    });

    expect(onChange).toHaveBeenLastCalledWith("Hello # Start\nPasted line");
  });

  it("syncs external value changes (e.g. restore example) into the editor", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <MarkdownEditor value="# One" onChange={onChange} />,
    );
    const view = getView();

    expect(view.state.doc.toString()).toBe("# One");

    rerender(<MarkdownEditor value="# Restored" onChange={onChange} />);
    expect(view.state.doc.toString()).toBe("# Restored");
  });
});
