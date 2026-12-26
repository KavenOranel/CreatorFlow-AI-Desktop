Unicode true
!include x64.nsh
Name "CreatorFlow AI Desktop"
OutFile "..\release\CreatorFlow-AI-Setup-0.1.4-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\CreatorFlow\app"
SetCompressor zlib
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Function .onInit
 ${IfNot} ${RunningX64}
  Abort
 ${EndIf}
 IfFileExists "D:\*.*" 0 +2
 StrCpy $INSTDIR "D:\CreatorFlow\app"
FunctionEnd
Section
 IfFileExists "$INSTDIR\*.*" conflict
 IfFileExists "$DESKTOP\CreatorFlow AI Desktop.lnk" conflict
 SetOutPath "$INSTDIR"
 File /r "payload\*.*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$DESKTOP\CreatorFlow AI Desktop.lnk" "$INSTDIR\CreatorFlow.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorFlowDesktop" "DisplayName" "CreatorFlow AI Desktop"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorFlowDesktop" "DisplayVersion" "0.1.4"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorFlowDesktop" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 Goto done
 conflict:
 MessageBox MB_OK "CreatorFlow already exists. Uninstall the existing version first." /SD IDOK
 SetErrorLevel 2
 Abort
 done:
SectionEnd
Section "Uninstall"
 Delete "$DESKTOP\CreatorFlow AI Desktop.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CreatorFlowDesktop"
 !include remove.nsh
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd



