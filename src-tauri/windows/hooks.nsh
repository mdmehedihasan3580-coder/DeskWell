!macro NSIS_HOOK_POSTUNINSTALL
  ; Clean leftover auto-start registry values and app data only on a real uninstall (never on upgrade)
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "DeskWell (Rust)"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.deskwell.rust"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "deskwell-rust"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "DeskWell (Rust)"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "com.deskwell.rust"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "deskwell-rust"
    RMDir /r "$LOCALAPPDATA\com.deskwell.rust"
    RMDir /r "$APPDATA\com.deskwell.rust"
    RMDir /r "$LOCALAPPDATA\DeskWell (Rust)"
    RMDir /r "$APPDATA\DeskWell (Rust)"
  ${EndIf}
!macroend
