# Spool Holder Desktop

Keep track of filament and nozzle assemblies for your Anycubic Kobra S1 in a Windows app. Spool Holder works offline. It has no account, sync, printer connection or application telemetry.

## Start and stop

1. Use a Windows x64 PC with .NET Framework 4.8 or later and a current [Microsoft Edge WebView2 Evergreen Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). If WebView2 is missing, install the x64 Evergreen Standalone Installer before going offline. The runtime has its own Microsoft update and diagnostic settings.
2. Download the Windows x64 release ZIP and choose **Extract All** to a local folder. Keep the DLLs and **Build** folder beside **Spool Holder.exe**. The Git source archive contains no compiled app.
3. Double-click **Spool Holder.exe**. The app opens in its own window. A new inventory starts empty. Set up your printer or choose **Restore from a backup**.
4. Finish saving and close the window to stop the app. If you launch it twice, return to the original window.

If startup fails, check the runtime prerequisites and extract a fresh copy of the whole ZIP. Keep your existing data folder intact. The app needs a writable local Windows profile and permission to use a temporary loopback port.

## Data, backup and updates

Each Windows profile stores its database at `%LOCALAPPDATA%\SpoolHolder\Desktop\spools.sqlite`. Each launch uses a fresh session key between the app and its local inventory service. A regular browser cannot open the inventory by visiting its address. The database and exported JSON are ordinary files. Protect them with Windows account permissions.

- Use **Settings → Export backup** regularly and before updates, restores or moving PCs. Save the JSON separately and keep it private. Check that the file downloaded.
- To update, stop the app and extract the new release to a fresh folder. Open the new executable under the same Windows profile. Check your inventory before removing the old program folder. Spool Holder has no automatic updater.
- To move or restore, choose **Settings → Import**, choose the JSON and select **Check & preview**. Compare the totals. Restoring replaces the whole inventory. Tick the confirmation and select **Restore inventory** only if correct.
- To undo a restore, download a copy under **Before previous restores** and import it. The last five local recovery copies share the database, so keep independent backups.

## Credits and terms

See [catalogue notes and sources](docs/CATALOGUE.md). Reference settings are suggestions. Check the exact material and printer instructions. The Windows package includes Node.js from the OpenJS Foundation and its third-party notices in `Build/runtime/LICENSE`. Microsoft WebView2 SDK components are accompanied by `Build/WebView2/LICENSE.txt` and `Build/WebView2/NOTICE.txt`. The inventory service uses Node built-ins and has no npm dependencies. No open-source licence is granted for the application by this repository.

### 1.3.0 private preview

Use Add reel → Find a colour in SpoolmanDB for offline colour lookup. Each ACE Pro thermometer shows manual pre-drying guidance. See [catalogue notes](docs/CATALOGUE.md) for precautions. Collection → Labels prints selected active IDs on A4. Import review includes archived IDs and shows additions, replacements and removals before you confirm. Export your inventory before changing builds. The backup format remains version 1.
