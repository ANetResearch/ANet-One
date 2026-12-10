import React from "react";
import { createRoot } from "react-dom/client";
import { WorkflowArtifactSidePane } from "@/app-shell/WorkflowArtifactSidePane.js";
import { PlatformProvider } from "@/hooks/usePlatform.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { saveBrowserFile } from "../../../../../web/src/platform/saveBrowserFile.js";
import type { IPlatformService } from "@anet-one/shared";
import "@/styles.css";

const params = new URLSearchParams(location.search);
const locale = params.get("locale") === "en-US" ? "en-US" : "zh-CN";
document.documentElement.className =
  params.get("theme") === "dark" ? "theme-anet-dark dark" : "theme-anet-light";
const platform = { canOpenLocalFiles: false, saveFile: saveBrowserFile } as IPlatformService;

createRoot(document.getElementById("root")!).render(
  <ANetOneIntlProvider initialLocale={locale}>
    <PlatformProvider platform={platform}>
      <WorkflowArtifactSidePane
        tab={{
          id: "workflow-artifact:review",
          type: "workflow-artifact",
          workspaceKey: "/workspace",
          workspacePath: "/workspace",
          parentSessionId: "review-parent",
          runId: "review-run",
          artifactId: "review-file",
        }}
        onRevealFileInTree={(path) => {
          document.body.dataset.revealed = path;
        }}
      />
    </PlatformProvider>
  </ANetOneIntlProvider>,
);
