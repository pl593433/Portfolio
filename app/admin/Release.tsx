import { useState } from "react";
import { request } from "@/components/Forms";

export function Release({ busy }: { busy: boolean }) {
  const [url, update] = useState(""),
    [working, set] = useState(false),
    [message, report] = useState("");
  async function download() {
    if (
      !confirm(
        "Build a public ZIP from the last local publication? Review all published text, links and media before sharing.",
      )
    )
      return;
    set(true);
    report("Building the public site on this computer…");
    try {
      const response = await request("export", { url: url.trim() });
      const blob = await response.blob();
      const a = document.createElement("a");
      a.download = "portfolio-public.zip";
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      report(
        "ZIP ready · " +
          (blob.size / 1048576).toFixed(2) +
          " MiB. Review and upload the extracted site when ready.",
      );
    } catch (error) {
      report(String(error));
    } finally {
      set(false);
    }
  }
  return (
    <details className="recovery release">
      <summary>Export public portfolio</summary>
      <h2>Build a read-only copy</h2>
      <p>
        Publish locally first. This download uses only the last publication.
        Draft edits, inbox, sign-in, database and local contact form stay on
        this computer. Include a public email or professional link on Contact.
        Hiding a section is a layout choice. Check shared text and links across
        the site.
      </p>
      <label>
        Public HTTPS origin (optional)
        <input
          type="url"
          value={url}
          onChange={(e) => update(e.target.value)}
          disabled={working}
          placeholder="Leave empty for local review"
        />
      </label>
      <p>
        Used only for canonical links, social cards and sitemap. No connection
        or upload is made. Leave blank to use the local origin.
      </p>
      <button
        className="btn primary"
        disabled={working || busy}
        onClick={download}
      >
        {working ? "Building…" : "Download public ZIP"}
      </button>
      <p role="status">{message}</p>
    </details>
  );
}
