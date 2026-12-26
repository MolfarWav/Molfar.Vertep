# The Windows installer's own part (electron-builder's assisted installer).
#
# One folder that the person chooses holds everything:
#   <folder>\program   this program; the only thing an update or uninstall removes
#   <folder>\runtime   the engine, the window's cache, a waiting update
#   <folder>\data      accounts, chats, settings (desktop/main.cjs)
# $INSTDIR is always <folder>\program: the uninstaller deletes $INSTDIR whole,
# so the chats must never be under it.

!ifndef BUILD_UNINSTALLER
  # "D:\" is a fine choice, it becomes D:\Molfar Vertep; without this line the
  # Next button is grey for the root of a disk
  AllowRootDirInstall true
  !define MUI_DIRECTORYPAGE_TEXT_TOP "$mvFolderText"
  !define MUI_DIRECTORYPAGE_TEXT_DESTINATION "$mvFolderLabel"
  Var mvFolderText
  Var mvFolderLabel

  # <folder>\program from whatever was chosen, typed or given with /D=
  Function mvProgramFolder
    Push $0
    Push $1
    mvSlash:
      StrCpy $0 $INSTDIR 1 -1
      StrCmp $0 "\" 0 mvNoSlash
      StrCpy $INSTDIR $INSTDIR -1
      Goto mvSlash
    mvNoSlash:
    # ours already? Only with the program's name before it: a folder of somebody
    # else that is just called "program" would be deleted by the uninstaller
    StrLen $1 "\${APP_FILENAME}\program"
    StrCpy $0 $INSTDIR "" -$1
    StrCmp $0 "\${APP_FILENAME}\program" mvDone
    # the same rule electron-builder has: a folder named after the program
    StrLen $1 "\${APP_FILENAME}"
    StrCpy $0 $INSTDIR "" -$1
    StrCmp $0 "\${APP_FILENAME}" +2
      StrCpy $INSTDIR "$INSTDIR\${APP_FILENAME}"
    StrCpy $INSTDIR "$INSTDIR\program"
    mvDone:
    Pop $1
    Pop $0
  FunctionEnd

  # Windows once did not say where programs go, and "\Molfar Vertep" became a
  # folder in the root of whatever disk was current
  Function mvUsualFolder
    Push $0
    StrCpy $0 $INSTDIR 1 1
    StrCmp $0 ":" +4
    StrCpy $0 $INSTDIR 2
    StrCmp $0 "\\" +2
      StrCpy $INSTDIR "$LOCALAPPDATA\Programs\${APP_FILENAME}"
    Pop $0
  FunctionEnd
!endif

# asked before the page "for me or for everyone": always for this person, no
# administrator needed. The folder page shows the folder without "\program".
!macro customInstallMode
  !insertmacro setInstallModePerUser
  !ifndef BUILD_UNINSTALLER
    Call mvUsualFolder
    Push $0
    StrCpy $0 $INSTDIR 8 -8
    ${if} $0 == "\program"
      StrCpy $INSTDIR $INSTDIR -8
    ${endif}
    Pop $0
  !endif
  Abort
!macroend

# a silent install and an update show no pages
!macro customInit
  ${if} $LANGUAGE == 1058
    StrCpy $mvFolderText "Оберіть, де житиме Molfar Vertep. У цій папці буде все: програма, ваші чати й налаштування. На іншому диску теж можна."
    StrCpy $mvFolderLabel "Папка для програми й чатів"
  ${else}
    StrCpy $mvFolderText "Choose where Molfar Vertep will live. Everything stays in this folder: the program, your chats and settings. Another disk is fine too."
    StrCpy $mvFolderLabel "Folder for the program and the chats"
  ${endif}
  Call mvUsualFolder
  ${if} ${Silent}
    Call mvProgramFolder
  ${endif}
!macroend

# a page nobody sees, between choosing the folder and installing
!macro customPageAfterChangeDir
  Page custom mvFolderChosen
  Function mvFolderChosen
    Call mvProgramFolder
    Abort
  FunctionEnd
!macroend

# the chosen folder goes too when nothing is left in it; RMDir without /r
# removes only an empty one
!macro customUnInstallSection
  Section "un.mvFolder"
    ${ifNot} ${isUpdated}
      RMDir "$INSTDIR\.."
    ${endif}
  SectionEnd
!macroend

!macro customInstall
  # the id main.cjs gives its windows, or they are not the shortcut's own:
  # no notifications, and a second button beside a pinned one
  ${if} ${FileExists} "$newStartMenuLink"
    WinShell::SetLnkAUMI "$newStartMenuLink" "MolfarWav.MolfarVertep"
  ${endif}
  ${if} ${FileExists} "$newDesktopLink"
    WinShell::SetLnkAUMI "$newDesktopLink" "MolfarWav.MolfarVertep"
  ${endif}

  # electron-builder keeps a copy of the installer (200 MB) on the system disk
  # for its own updater, which this program does not use
  Delete "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}"
  Push $0
  Push $OUTDIR
  SetOutPath $TEMP
  Pop $0
  RMDir "$LOCALAPPDATA\${APP_PACKAGE_NAME}-updater"
  SetOutPath $0
  Pop $0
!macroend
