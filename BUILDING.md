# Reproduce the Windows x64 package

Use Windows x64 with .NET Framework 4.8 and its Framework64 C# compiler, a clean Git checkout, Git on PATH and a new output folder outside the checkout. No npm install is needed.

1. Check the current Node 24 security releases before distributing. This revision pins [Node 24.24.0](https://nodejs.org/dist/v24.24.0/). Fetch node-v24.24.0-win-x64.zip and SHASUMS256.txt.asc from that directory. Verify the signed list with the [Node release keys](https://github.com/nodejs/release-keys) and compare the ZIP SHA-256 with its exact entry before extracting. Stop if a security update is needed. Update the pins and receipt together and requalify.
2. Download [Microsoft.Web.WebView2 1.0.4443.33](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4443.33) from NuGet. Verify the package signature and SHA-256 `a570cb0767db31c525040c4f889aa32cedbd71ff92d5fc2e0e98b85f9530d44b`. Extract the nupkg as a ZIP to the SDK folder below. Keep its directory structure. The packager checks three DLLs and both notice files, compiles the window from committed source and embeds the existing 192 px app icon. The installed Evergreen runtime stays separate.
3. Use the extracted top-level directory containing node.exe and LICENSE. Verify the executable signature in Windows. Run the following from the checkout in PowerShell, replacing the example paths.

```powershell
$runtime = 'C:\Work\node-v24.24.0-win-x64'
$sdk = 'C:\Work\WebView2'
$exe = Join-Path $runtime 'node.exe'
$sig = Get-AuthenticodeSignature $exe
if ($sig.Status -ne 'Valid') { throw 'Check runtime signing' }
$sig.SignerCertificate.Subject
# Confirm the expected Node publisher before proceeding.
& $exe tools/package.mjs 'C:\Work\Portable' $runtime $sdk (git rev-parse HEAD)
if ($LASTEXITCODE) { throw 'Packaging failed' }
```

4. The ZIP and adjacent .sha256 are written beside Portable. Compare the ZIP using Get-FileHash. Expand into a new folder and run the checks below from its root.

```powershell
$entries = Get-Content Build/SHA256SUMS.txt
foreach ($line in $entries) {
  $hash, $path = $line -split '  ',2
  if ((Get-FileHash -LiteralPath $path -ErrorAction Stop).Hash -ne $hash) { throw $path }
}
if ((Get-ChildItem -Recurse -Force -File).Count -ne ($entries.Count + 1)) { throw 'Unexpected file count' }
Get-Content Build/BUILD.txt
```

5. Check the source commit, version and build receipt. Compiler timestamps can change binary hashes. Keep the checksum for the exact qualified archive. The build does not sign the application executable.
6. Test offline under a standard Windows account with current Evergreen and no system Node. Check the title, icon, resizing, display scaling, no console or separate browser, duplicate launch, unsaved edits, close and relaunch. Confirm the child exits after closing the app and after loss of the parent process. Verify a regular browser cannot read local data while the app runs. Test a second account, missing runtime and failure to open storage or bind a port. Check navigation, archive, dragging, profiles, backup download, import preview, confirmation, recovery and upgrades before distribution.
