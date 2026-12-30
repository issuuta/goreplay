Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "FileFunc.nsh"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\GoReplay"
Name "$(APP) ${V}"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\GoReplay"
BrandingText "GoReplay ${V}"
!define MUI_ICON "${ICO}"
!define MUI_UNICON "${ICO}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\GoReplay.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Korean"
!insertmacro MUI_LANGUAGE "English"
LangString APP ${LANG_KOREAN} "GoReplay"
LangString APP ${LANG_ENGLISH} "GoReplay"
LangString BUSY ${LANG_KOREAN} "GoReplay 앱이 켜져 있습니다. 앱을 끈 뒤 [다시 시도]를 누릅니다."
LangString BUSY ${LANG_ENGLISH} "GoReplay is running. Close it, then choose Retry."
VIProductVersion "${V}.0"
VIAddVersionKey /LANG=1042 "ProductName" "GoReplay"
VIAddVersionKey /LANG=1042 "FileDescription" "GoReplay 설치"
VIAddVersionKey /LANG=1042 "FileVersion" "${V}"
VIAddVersionKey /LANG=1042 "ProductVersion" "${V}"
VIAddVersionKey /LANG=1042 "CompanyName" "issuuta"
VIAddVersionKey /LANG=1042 "LegalCopyright" "(c) 2026 issuuta"
!macro Free un
Function ${un}Free
  StrCpy $1 0
  again:
  IfFileExists "$INSTDIR\GoReplay.exe" 0 ok
  ClearErrors
  FileOpen $0 "$INSTDIR\GoReplay.exe" a
  IfErrors 0 close
  ; 앱이 스스로 업데이트할 때는 앱이 꺼지기를 잠깐 기다린다
  IfSilent 0 ask
  IntOp $1 $1 + 1
  IntCmp $1 40 ask 0 ask
  Sleep 500
  Goto again
  ask:
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(BUSY)" /SD IDCANCEL IDRETRY again
  Abort
  close:
  FileClose $0
  ok:
FunctionEnd
!macroend
!insertmacro Free ""
!insertmacro Free "un."
Section
  Call Free
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  File /r "${SRC}/*.*"
  WriteUninstaller "$INSTDIR\uninstall.exe"
  ; 옛 이름(GoBackPause 1.0.0, GoVAR 1.1.0)이 있으면 먼저 지운다
  IfFileExists "$LOCALAPPDATA\Programs\GoBackPause\uninstall.exe" 0 +2
  ExecWait '"$LOCALAPPDATA\Programs\GoBackPause\uninstall.exe" /S'
  IfFileExists "$LOCALAPPDATA\Programs\GoVAR\uninstall.exe" 0 +2
  ExecWait '"$LOCALAPPDATA\Programs\GoVAR\uninstall.exe" /S'
  CreateShortCut "$SMPROGRAMS\$(APP).lnk" "$INSTDIR\GoReplay.exe"
  CreateShortCut "$DESKTOP\$(APP).lnk" "$INSTDIR\GoReplay.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "$(APP)"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${V}"
  WriteRegStr HKCU "${KEY}" "Publisher" "issuuta"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\GoReplay.exe"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "EstimatedSize" 330000
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/run" $R1
  IfErrors +2
  Exec '"$INSTDIR\GoReplay.exe"'
SectionEnd
Section "Uninstall"
  Call un.Free
  Delete "$SMPROGRAMS\GoReplay.lnk"
  Delete "$DESKTOP\GoReplay.lnk"
  IfFileExists "$INSTDIR\GoReplay.exe" 0 +2
  RMDir /r "$INSTDIR"
  RMDir /r "$APPDATA\GoReplay"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
