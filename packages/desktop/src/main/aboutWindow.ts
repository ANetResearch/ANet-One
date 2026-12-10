interface CustomAboutDialogHtmlInput {
  applicationName: string;
  appVersion: string;
  copyright: string;
  optimizationLine: string;
  versionLabel: string;
  okButtonLabel: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createCustomAboutDialogHtml(input: CustomAboutDialogHtmlInput): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'"
    />
    <title>${escapeHtml(input.applicationName)}</title>
    <style>
      :root {
        color-scheme: light dark;
        font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        --startup-page-bg: #f9fafb;
        --about-primary: #111316;
        --about-primary-foreground: #ffffff;
        --about-primary-active: color-mix(in oklab, var(--about-primary) 80%, transparent);
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        width: 100%;
        height: 100%;
        margin: 0;
        overflow: hidden;
        background: var(--startup-page-bg);
      }

      body {
        display: grid;
        place-items: center;
        padding: 0;
        user-select: none;
      }

      .about-window {
        width: 100%;
        max-width: 256px;
        height: 280px;
        display: grid;
        place-items: stretch;
        padding: 0;
        background: transparent;
      }

      .about-card {
        width: 100%;
        height: 100%;
        padding: 22px 15px 14px;
        display: flex;
        flex-direction: column;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: #1d1d1f;
        box-shadow: none;
        -webkit-app-region: drag;
      }

      .content {
        width: 100%;
        max-width: 222px;
        margin: 0 auto;
        flex: 1;
        min-height: 0;
      }

      .app-icon {
        width: 52px;
        height: 52px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .app-logo {
        width: 48px;
        height: auto;
        display: block;
      }

      .title {
        margin: 20px 0 0;
        font-size: 13.5px;
        line-height: 1.18;
        font-weight: 700;
        letter-spacing: 0;
      }

      .meta {
        margin-top: 28px;
        display: flex;
        flex-direction: column;
        gap: 17px;
        font-size: 13px;
        line-height: 1.2;
        font-weight: 400;
        letter-spacing: 0;
        color: #303033;
      }


      .ok-button {
        width: 100%;
        height: 36px;
        border: 0;
        border-radius: 18px;
        background: var(--about-primary);
        color: var(--about-primary-foreground);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        letter-spacing: 0;
        outline: none;
        cursor: default;
        -webkit-app-region: no-drag;
      }

      .ok-button:active {
        background: var(--about-primary-active);
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --startup-page-bg: #0a0b0d;
          --about-primary: #f9fafb;
          --about-primary-foreground: #0a0b0d;
          --about-primary-active: color-mix(in oklab, var(--about-primary) 80%, transparent);
        }

        .about-card {
          color: #e8e8e8;
        }

        .meta {
          color: #e2e2e2;
        }
      }
    </style>
  </head>
  <body>
    <main class="about-window" aria-label="${escapeHtml(input.applicationName)} About Window">
      <section class="about-card" role="dialog" aria-modal="true" aria-labelledby="about-title">
        <div class="content">
          <div class="app-icon" aria-hidden="true">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="-0.5 -1.5 1194 1210"
              class="app-logo"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M177 57H1016A119 119 0 0 1 1135 176V912A119 119 0 0 1 1016 1031H874L775 1150L656 1031H177A119 119 0 0 1 58 912V176A119 119 0 0 1 177 57Z" fill="#000000" stroke="#000000" stroke-width="117" stroke-linejoin="round" />
              <path d="M177 57H1016A119 119 0 0 1 1135 176V912A119 119 0 0 1 1016 1031H874L775 1150L656 1031H177A119 119 0 0 1 58 912V176A119 119 0 0 1 177 57Z" fill="none" stroke="#E93024" stroke-width="37" stroke-linejoin="round" />
              <g fill="#E93024"><rect x="179" y="205" width="86" height="86" rx="14" /><rect x="467" y="205" width="86" height="86" rx="14" /><rect x="941" y="205" width="86" height="86" rx="14" /><rect x="467" y="418" width="86" height="86" rx="14" /><rect x="768" y="418" width="86" height="86" rx="14" /><rect x="179" y="598" width="86" height="86" rx="14" /></g>
              <g fill="#FFFFFF"><rect x="768" y="837" width="86" height="86" rx="14" /><rect x="397.5" y="620" width="82" height="82" rx="14" /><rect x="598.5" y="620" width="82" height="82" rx="14" /></g>
              <path d="M283 248H449M222 309V580M510 309V400M571 461H750M872 461H966A18 18 0 0 0 984 443V309M811 522V819" fill="none" stroke="#FFFFFF" stroke-width="23" />
              <path d="M357.35 754.95A272 272 0 0 0 720.65 754.95" fill="none" stroke="#FFFFFF" stroke-width="42" stroke-linecap="round" />
            </svg>
          </div>
          <h1 id="about-title" class="title">
            ${escapeHtml(input.applicationName)}<br />
            ${escapeHtml(input.versionLabel)} ${escapeHtml(input.appVersion)}
          </h1>
          <div class="meta">
            ${input.optimizationLine ? `<div>${escapeHtml(input.optimizationLine)}</div>` : ""}
            <div>${escapeHtml(input.copyright)}</div>
          </div>
        </div>
        <div class="spacer"></div>
        <button class="ok-button" type="button" autofocus>${escapeHtml(input.okButtonLabel)}</button>
      </section>
    </main>
    <script>
      const closeWindow = () => window.close();
      document.querySelector(".ok-button")?.addEventListener("click", closeWindow);
      window.addEventListener("keydown", (event) => {
        if (event.key === "Escape" || event.key === "Enter") {
          closeWindow();
        }
      });
    </script>
  </body>
</html>`;
}
