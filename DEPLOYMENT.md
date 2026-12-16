# Local storage and recovery

The previous deployment was deleted. Hosting, production domains and remote storage are deferred. No cloud account is required. Follow the [local setup](README.md).

## Choose a recovery method

| Need | Method | Scope |
| --- | --- | --- |
| Recover wording | Roll back in the workspace | Creates a new private draft. The public version stays in place. The latest 40 revisions are listed. |
| Move draft text | Export JSON and import for review | Includes unpublished fields and paths. Image bytes and messages stay in SQLite. |
| Recover saved records | Restore database | Replaces draft, publication, media and inbox from a registered local snapshot after creating a safety copy. Sessions, limits, audit and current revision history stay in place. |

Save edits before making a snapshot. In the owner workspace expand **Draft preview, history and backups**, then choose **Back up database**. Match the UTC timestamp and identifier before confirming a restore. Recheck the published pages, inbox and media after the reload. If the selection was wrong, choose the safety snapshot taken just before restoration.

SQLite lives at `DATA_DIR/site.sqlite`. Snapshots under `DATA_DIR/backups` are full SQLite files and may include private messages, draft history and session hashes. Keep the whole directory private. For an independent device backup, stop all writers and copy the complete directory including any WAL files and the snapshot registry to protected storage. Keep credentials separate. Never place the database in public assets or commit it. In-app recovery requires the current registry. A snapshot on the same disk provides no protection against disk loss.

Public views use bundled content on a fresh installation. If storage is inaccessible, check the directory permissions and available disk space before attempting writes. Preserve the current files before investigating a damaged database.
