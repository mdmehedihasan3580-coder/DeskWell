!macro customUnInstall
  ; Only wipe user data & leftovers on a REAL uninstall, never during an in-place app update
  ${ifNot} ${isUpdated}
    InitPluginsDir
    File /oname=$PLUGINSDIR\cleanup-data.ps1 "${__FILEDIR__}\cleanup-data.ps1"
    nsExec::Exec 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "$PLUGINSDIR\cleanup-data.ps1" -PointerFile "$APPDATA\DeskWell\storage-location.json"'

    ; Extra direct NSIS cleanup for AppData / LocalAppData / auto-start Run entries
    RMDir /r "$APPDATA\DeskWell"
    RMDir /r "$APPDATA\deskwell"
    RMDir /r "$LOCALAPPDATA\DeskWell"
    RMDir /r "$LOCALAPPDATA\deskwell"
    RMDir /r "$LOCALAPPDATA\deskwell-updater"

    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "DeskWell"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.DeskWell"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.deskwell.app"
  ${endIf}
!macroend
