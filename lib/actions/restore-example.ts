import { EXAMPLE_RESUME } from "@/lib/resume/example";
import { saveContent, type StorageLike } from "@/lib/state/persistence";

/** Replaces only the Markdown content with the example resume. Settings are untouched. */
export function restoreExampleContent(storage?: StorageLike | null): string {
  saveContent(EXAMPLE_RESUME, storage);

  return EXAMPLE_RESUME;
}
