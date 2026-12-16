# Local storage and recovery

The previous deployment was deleted. Hosting, production domains and remote storage are deferred. No cloud account is required. Follow the [local setup](README.md).

## Updating a shared portfolio

1. Start the local editor using the [README](README.md). Keep the server on loopback and leave the local SITE_URL unchanged. Only a configured loopback origin may use SQLite writes. Forwarded IP headers are ignored.
2. Save and review the project, publication dates, article flags and contact information. Select **Publish** to update the local public record. A draft save alone leaves the previous public version in place.
3. Open **Export public portfolio**. Enter the actual HTTPS site origin for production metadata, without a path, query or fragment. The blank setting uses local metadata for review. Download **portfolio-public.zip**. The build uses the installed dependencies and /usr/bin/zip. It makes no deployment request.
4. Extract into a new directory. From that directory run `python3 -m http.server 8080 --bind 127.0.0.1` and open http://127.0.0.1:8080. Review links, the published project, media, interactive pages, contact details and sitemap. Do not run the file server from the source repository. Opening index.html directly cannot reproduce hosted navigation.
5. When you decide to share it, replace the entire previous static site with the contents of the extracted folder at the domain root. Keep all Next assets and companion text files. Remove stale files and invalidate any host cache so withdrawn pages and images are no longer served. The previous site URL can be reused. Remote hosting and account setup are deferred.

The archive is intended for static hosts with directory index support. Each HTML page carries a hash-based script policy. The included `_headers` file requests additional protections on compatible hosts. If the host ignores it, configure equivalent headers there and verify HTTPS before enabling HSTS. Avoid HTML rewriting or injected scripts because they can invalidate the hashes. A local test cannot verify hosting behavior.

**Publication is a disclosure decision.** Hiding a section can leave shared information visible in another page, metadata, search or the simulated terminal. Keep confidential information out of all published records. Public archives and previously downloaded files cannot be recalled. The public contact page uses published contact links. Local messages never go to the static site.

## Choose a recovery method

| Need | Method | Scope |
| --- | --- | --- |
| Recover wording | Roll back in the workspace | Creates a new private draft. The public version stays in place. The latest 40 revisions are listed. |
| Move draft text | Export JSON and import for review | Includes unpublished fields and paths. Image bytes and messages stay in SQLite. |
| Recover saved records | Restore database | Replaces draft, publication, media and inbox from a registered local snapshot after creating a safety copy. Sessions, limits, audit and current revision history stay in place. |

Save edits before making a snapshot. In the owner workspace expand **Draft preview, history and backups**, then choose **Back up database**. Match the UTC timestamp and identifier before confirming a restore. Recheck the published pages, inbox and media after the reload. If the selection was wrong, choose the safety snapshot taken just before restoration.

SQLite lives at `DATA_DIR/site.sqlite`. Snapshots under `DATA_DIR/backups` are full SQLite files and may include private messages, draft history and session hashes. Keep the whole directory private. For an independent device backup, stop all writers and copy the complete directory including any WAL files and the snapshot registry to protected storage. Keep credentials separate. Never place the database in public assets or commit it. In-app recovery requires the current registry. A snapshot on the same disk provides no protection against disk loss.

Public views use bundled content on a fresh installation. If storage is inaccessible, check the directory permissions and available disk space before attempting writes. Preserve the current files before investigating a damaged database.


## Backup protection and storage

For optional encryption, generate a separate random key with `openssl rand -hex 32`. Keep it in a password manager and assign the same value to BACKUP_KEY in .env.local. Restart the local server. Keep the key independent of OWNER_TOKEN. This applies to future manual and safety snapshots. It does not encrypt the live database, JSON downloads or existing copies. The snapshot registry in the live database holds the AES-GCM nonce, authentication tag and SHA-256 digest. Retain the registry, snapshot files and the matching key. Losing the original key prevents decryption. Private temporary SQLite files are used while making or opening encrypted snapshots. Use disk encryption as well.

Restore checks the registered file, verifies the recorded checksum where available, checks database integrity and previews record counts. It uses named columns and supplies defaults for legacy images and unread messages. Incompatible schemas are rejected. Inspect the timestamp before replacing saved content.

**Draft preview, history and backups** shows storage, event and session counts. Sign out other owner sessions there. Trimming history is optional and asks for confirmation. A safety snapshot is created first. The active database retains the latest 40 revisions and 1,000 audit rows. Regular in-app restore does not repopulate trimmed history. SQLite can reuse freed space and the file size can stay unchanged. Messages, media and snapshots are never automatically pruned.
