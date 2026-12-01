; Tauri invokes this macro before it starts copying files into $INSTDIR.
; Aura normally keeps its window alive in the tray, so an upgrade can otherwise
; fail while Windows still has aura.exe or aura-sidecar.exe open.
!macro NSIS_HOOK_PREINSTALL
  DetailPrint "正在关闭旧版 Aura…"
  nsExec::ExecToLog '"$SYSDIR\taskkill.exe" /F /T /IM aura.exe'
  nsExec::ExecToLog '"$SYSDIR\taskkill.exe" /F /T /IM aura-sidecar.exe'
  Sleep 800
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; Only seed the language for a new profile. Upgrades keep the user's choice.
  ${IfNot} ${FileExists} "$INSTDIR\config.local.json"
    Push $0
    FileOpen $0 "$INSTDIR\installer-language.txt" w
    ${Select} $LANGUAGE
      ${Case} 1028
        FileWrite $0 "zh-TW"
      ${Case} 1033
        FileWrite $0 "en"
      ${Case} 1041
        FileWrite $0 "ja"
      ${CaseElse}
        FileWrite $0 "zh-CN"
    ${EndSelect}
    FileClose $0
    Pop $0
  ${EndIf}
!macroend
