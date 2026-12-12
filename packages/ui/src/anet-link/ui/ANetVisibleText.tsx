import { Fragment } from "react";
import { INVISIBLE_MARKER_CLASS, invisibleSegments } from "@/components/ai-elements/message.js";

/**
 * Plain text from an agent or another computer (a command, a path, a tool label, a title, a source
 * name or an option): each invisible or direction-changing character is shown as a bordered code
 * such as U+202E, so that it can neither reorder nor hide the text around it (invisibleSegments in components/ai-elements/message.tsx).
 * Text without such characters is returned as it is.
 */
export function ANetVisibleText({ text }: { text: string }) {
  const segments = invisibleSegments(text);
  if (segments.length === 1 && segments[0]!.kind === "text") return <>{text}</>;
  return (
    <>
      {segments.map((segment, index) =>
        segment.kind === "text" ? (
          <Fragment key={index}>{segment.text}</Fragment>
        ) : (
          <span
            key={index}
            className={INVISIBLE_MARKER_CLASS}
            title={segment.name}
            data-invisible={segment.code}
          >
            {segment.code}
          </span>
        ),
      )}
    </>
  );
}
