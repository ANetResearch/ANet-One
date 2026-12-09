!include nsDialogs.nsh
!include FileFunc.nsh

!ifndef ANET_ONE_INSTALLER_DEFAULT_LOG_PATH
  !define ANET_ONE_INSTALLER_DEFAULT_LOG_PATH "$TEMP\ANet-One-installer.log"
!endif
!ifndef ANET_ONE_INSTALLER_ELEVATED_LOG_PATH
  !define ANET_ONE_INSTALLER_ELEVATED_LOG_PATH "$WINDIR\Logs\ANet-One-installer.log"
!endif
!ifndef ANET_ONE_INSTALLER_IS_ELEVATED_INNER
  ; 修复原因：来源只在测试夹具模拟内层，正式默认恒假会让提权进程继续使用调用方 /LOG。
  ; 使用 electron-builder 同一 UAC 判据；隔离夹具仍可显式替换，不改变真正的提权流程。
  !include UAC.nsh
  !define ANET_ONE_INSTALLER_IS_ELEVATED_INNER `${UAC_IsInnerInstance}`
!endif

!ifndef ANET_ONE_INSTALLER_PROCESS_HELPER
  ; CR-01 修复原因：普通 NSIS 只有 APP_64/APP_ARM64（压缩包路径），没有 APP_DIR_*；
  ; 正式构建由 afterPack 落盘按架构的 helper define 文件（见 electron-builder.config.js），
  ; 编译时按目标架构 include；缺失不在此报错，宏内在真正使用处明确失败。
  !ifdef APP_ARM64
    !include /NONFATAL "${__FILEDIR__}\generated\anet-one-process-helper-arm64.nsh"
  !else
    !include /NONFATAL "${__FILEDIR__}\generated\anet-one-process-helper-x64.nsh"
  !endif
!endif

!ifndef ANET_ONE_INSTALL_MANIFEST_NAME
  !define ANET_ONE_INSTALL_MANIFEST_NAME ".anet-one-install-manifest"
!endif

!ifndef ANET_ONE_UNINSTALLER_LOG_PATH
  !define ANET_ONE_UNINSTALLER_LOG_PATH "$TEMP\ANet-One-uninstaller.log"
!endif
!ifndef ANET_ONE_UNINSTALLER_FUNCTION_PREFIX
  !define ANET_ONE_UNINSTALLER_FUNCTION_PREFIX "un."
!endif

!ifdef BUILD_UNINSTALLER
  Var ANetOneUninstallerLogUnavailable

  ; 卸载器只在更新时删除旧文件；单独记录清理阶段，避免外层把权限/空间错误误报成应用仍在运行。
  !macro ANetOneReportUninstallerStage MESSAGE
    DetailPrint "ANet One: ${MESSAGE}"
    Push "${MESSAGE}"
    Call ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneWriteUninstallerLog
  !macroend

  Function ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneWriteUninstallerLog
    Exch $R9
    Push $R0
    Push $R1
    Push $R2

    StrCmp $ANetOneUninstallerLogUnavailable "1" anetOneUninstallerLogDone
    ClearErrors
    FileOpen $R1 "${ANET_ONE_UNINSTALLER_LOG_PATH}" a
    IfErrors anetOneUninstallerLogFailed anetOneUninstallerLogWrite
    anetOneUninstallerLogWrite:
      System::Call "kernel32::GetCurrentProcessId() i.R0"
      FileSeek $R1 0 END
      FileWrite $R1 "[pid=$R0] $R9$\r$\n"
      FileClose $R1
      Goto anetOneUninstallerLogDone
    anetOneUninstallerLogFailed:
      ; 日志不可写不应改变卸载结果，保留原始清理错误供外层处理。
      StrCpy $ANetOneUninstallerLogUnavailable "1"
      ClearErrors
    anetOneUninstallerLogDone:
      Pop $R2
      Pop $R1
      Pop $R0
      Pop $R9
  FunctionEnd

  !macro customRemoveFilesDiagnosticsStart
    !insertmacro ANetOneReportUninstallerStage "cleanup-started"
  !macroend

  !macro customRemoveFilesDiagnosticsComplete
    !insertmacro ANetOneReportUninstallerStage "cleanup-completed"
  !macroend

  ; $R1 为清单相对路径；$R3 返回 present、missing 或失败原因，$R2 为 Win32 错误码。
  Function ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneCheckOwnedPath
    StrCpy $R3 "invalid-path"
    StrCpy $R2 0
    StrCpy $0 $R1 1
    StrCmp $0 "" anetOneCheckPathDone
    StrCmp $0 "\" anetOneCheckPathDone
    StrCpy $1 0
    StrCpy $3 ""
    anetOneCheckPathChar:
      StrCpy $0 $R1 1 $1
      StrCmp $0 "" anetOneCheckPathEndComponent
      StrCmp $0 ":" anetOneCheckPathDone
      StrCmp $0 "/" anetOneCheckPathDone
      StrCmp $0 "*" anetOneCheckPathDone
      StrCmp $0 "?" anetOneCheckPathDone
      StrCmp $0 '"' anetOneCheckPathDone
      StrCmp $0 "<" anetOneCheckPathDone
      StrCmp $0 ">" anetOneCheckPathDone
      StrCmp $0 "|" anetOneCheckPathDone
      StrCmp $0 "$\r" anetOneCheckPathDone
      StrCmp $0 "$\n" anetOneCheckPathDone
      StrCmp $0 "$\t" anetOneCheckPathDone
      StrCmp $0 "\" 0 anetOneCheckPathAdvance
    anetOneCheckPathEndComponent:
      StrCmp $3 "." anetOneCheckPathDone
      StrCmp $3 " " anetOneCheckPathDone
      StrCmp $3 "\" anetOneCheckPathDone
      StrCmp $0 "" anetOneCheckPathAbsolute
    anetOneCheckPathAdvance:
      StrCpy $3 $0
      IntOp $1 $1 + 1
      Goto anetOneCheckPathChar
    anetOneCheckPathAbsolute:
      StrCpy $0 "$INSTDIR\$R1"
      StrLen $1 $INSTDIR
      StrLen $3 $R1
      IntOp $1 $1 + $3
      IntOp $1 $1 + 1
      StrLen $3 $0
      StrCmp $1 $3 0 anetOneCheckPathDone
      ; GetFullPathName 会因已被删除的条目失败；用字面组件约束路径，再检查实际属性。
      ; 逐级检查实际属性，防止词法上在树内、实际却经过 junction 的路径被清理。
      ${GetRoot} $0 $2
      StrCmp $2 "" anetOneCheckPathDone
      StrCpy $R3 "present"
      StrCpy $4 "file"
    anetOneCheckPathAttributes:
      System::Call 'kernel32::GetFileAttributesW(w r0) i.r1 ?e'
      Pop $R2
      ${If} $1 == -1
        ${If} $R2 != 2
        ${AndIf} $R2 != 3
          StrCpy $R3 "unsafe-path"
          Goto anetOneCheckPathDone
        ${EndIf}
        ${If} $4 == "file"
          StrCpy $R3 "missing"
        ${EndIf}
      ${Else}
        IntOp $3 $1 & 0x400
        ${If} $3 != 0
          StrCpy $R3 "reparse-point"
          Goto anetOneCheckPathDone
        ${EndIf}
        IntOp $3 $1 & 0x10
        ${If} $4 == "file"
        ${AndIf} $3 != 0
          StrCpy $R3 "unsafe-path"
          Goto anetOneCheckPathDone
        ${EndIf}
      ${EndIf}
      ${GetParent} $0 $1
      StrCmp $1 "" anetOneCheckPathDone
      StrCmp $1 $0 anetOneCheckPathDone
      ; 路径根以上没有安装目录；不能把裸盘符当成当前驱动器目录读取。
      StrCmp $1 $2 anetOneCheckPathDone
      StrCmp $1 "$2\" anetOneCheckPathDone
      StrCpy $0 $1
      StrCpy $4 "directory"
      Goto anetOneCheckPathAttributes
    anetOneCheckPathDone:
  FunctionEnd

  Var ANetOneOwnedCleanupIsUpdate

  !macro customRemoveFiles
    ; 修复：electron-builder 的 isUpdated 会覆盖 $R9；先保存模式，随后 $R9 专用于清单解码缓冲区。
    StrCpy $ANetOneOwnedCleanupIsUpdate "0"
    ${if} ${isUpdated}
      StrCpy $ANetOneOwnedCleanupIsUpdate "1"
    ${endIf}
    ${if} $ANetOneOwnedCleanupIsUpdate == "0"
      SetOutPath $TEMP
    ${endIf}
    !insertmacro customRemoveFilesDiagnosticsStart
    StrCpy $R0 ""
    StrCpy $R4 "validate"
    StrCpy $R8 0
    StrCpy $R9 0
    StrCpy $R1 "${ANET_ONE_INSTALL_MANIFEST_NAME}"
    StrCpy $R5 0
    ClearErrors
    GetFullPathName $0 "$INSTDIR"
    IfErrors anetOneOwnedBadManifest
    StrCmp $0 "$INSTDIR" 0 anetOneOwnedBadManifest
    ${GetRoot} "$INSTDIR" $0
    StrCmp $0 "" anetOneOwnedBadManifest
    StrCmp $0 "$INSTDIR" anetOneOwnedBadManifest
    StrCmp "$0\" "$INSTDIR" anetOneOwnedBadManifest
    StrCpy $0 $INSTDIR 1 -1
    StrCmp $0 "\" anetOneOwnedBadManifest
    Call ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneCheckOwnedPath
    ${If} $R3 == "missing"
      ${if} $ANetOneOwnedCleanupIsUpdate == "1"
        ; 仅确实缺少清单时保留历史安装的兼容行为。
        !insertmacro ANetOneReportUninstallerStage "cleanup-skipped reason=manifest-missing action=preserve"
        Goto anetOneOwnedCleanupComplete
      ${endIf}
      StrCpy $R3 "manifest-missing"
    ${EndIf}
    StrCmp $R3 "present" 0 anetOneOwnedCleanupFailed
    ; 两遍共用同一个只读句柄；只共享读访问，防止验证后清单被修改或替换。
    System::Call 'kernel32::CreateFileW(w "$INSTDIR\$R1", i 0x80000000, i 1, p 0, i 3, i 0, p 0) p.r0 ?e'
    Pop $R2
    ${If} $0 == -1
      Goto anetOneOwnedBadManifestWithError
    ${EndIf}
    StrCpy $R0 $0
    ClearErrors
    FileSeek $R0 0 END $R6
    IfErrors anetOneOwnedBadManifest
    IntOp $0 ${NSIS_MAX_STRLEN} * 4
    System::Alloc $0
    Pop $R8
    IntOp $0 ${NSIS_MAX_STRLEN} * 2
    System::Alloc $0
    Pop $R9
    ${If} $R8 == 0
    ${OrIf} $R9 == 0
      Goto anetOneOwnedBadManifest
    ${EndIf}
    StrCpy $R5 ""
    StrCpy $R7 0

    ; 修复：旧更新边读边删并跳过坏条目，可能带着部分清理的旧版本继续安装。
    ; 两种模式都完整校验后才删除；只有普通卸载会再移除空目录和卸载元数据。
    anetOneOwnedPass:
      ClearErrors
      FileSeek $R0 0 SET
      IfErrors anetOneOwnedBadManifest
    anetOneOwnedRead:
      ClearErrors
      FileSeek $R0 0 CUR $5
      IfErrors anetOneOwnedBadManifest
      FileRead $R0 $R1
      IfErrors anetOneOwnedEndPass
      FileSeek $R0 0 CUR $6
      IfErrors anetOneOwnedBadManifest
      ; FileRead 按系统代码页解码，只用它定位行尾，再按打包约定解码原始 UTF-8 字节。
      IntOp $6 $6 - $5
      IntOp $0 ${NSIS_MAX_STRLEN} * 4
      ${If} $6 < 3
      ${OrIf} $6 > $0
        Goto anetOneOwnedBadManifest
      ${EndIf}
      FileSeek $R0 $5 SET
      IfErrors anetOneOwnedBadManifest
      System::Call 'kernel32::ReadFile(p R0, p R8, i r6, *i .r5, p 0) i.r0'
      StrCmp $0 0 anetOneOwnedBadManifest
      StrCmp $5 $6 0 anetOneOwnedBadManifest
      IntOp $0 ${NSIS_MAX_STRLEN} - 1
      System::Call 'kernel32::MultiByteToWideChar(i 65001, i 8, p R8, i r6, p R9, i r0) i.r5'
      StrCmp $5 0 anetOneOwnedBadManifest
      IntOp $6 $5 * 2
      IntOp $6 $R9 + $6
      System::Call '*$6(&i2 0)'
      System::Call '*$R9(&w${NSIS_MAX_STRLEN} .R1)'
      StrLen $0 $R1
      StrCmp $0 $5 0 anetOneOwnedBadManifest
      StrCpy $0 $R1 2 -2
      StrCmp $0 "$\r$\n" 0 anetOneOwnedBadManifest
      StrCpy $R1 $R1 -2
      Call ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneCheckOwnedPath
      StrCmp $R3 "present" anetOneOwnedChecked
      StrCmp $R3 "missing" 0 anetOneOwnedCleanupFailed
    anetOneOwnedChecked:
      StrCmp $R1 "${APP_EXECUTABLE_FILENAME}" 0 +2
      StrCpy $R5 "1"
      ; 卸载入口和清单留到最后；受管文件失败时用户可以重试。
      StrCmp $R1 "${UNINSTALL_FILENAME}" anetOneOwnedRead
      StrCmp $R1 "${ANET_ONE_INSTALL_MANIFEST_NAME}" anetOneOwnedRead
      StrCmp $R4 "validate" anetOneOwnedRead
      StrCmp $R4 "prune" anetOneOwnedPrune
      StrCmp $R3 "missing" anetOneOwnedRead
      !insertmacro ANetOneReportUninstallerStage "cleanup-file path=$R1"
      ${if} $ANetOneOwnedCleanupIsUpdate == "1"
        ; 条目已拒绝通配符；保留更新时 NSIS 对只读受管文件的删除行为。
        ClearErrors
        Delete "$INSTDIR\$R1"
        IfErrors 0 anetOneOwnedRead
        System::Call 'kernel32::GetLastError() i.R2'
        Goto anetOneOwnedDeleteFailed
      ${endIf}
      System::Call 'kernel32::DeleteFileW(w "$INSTDIR\$R1") i.r0 ?e'
      Pop $R2
      StrCmp $0 0 anetOneOwnedDeleteFailed
      Goto anetOneOwnedRead
    anetOneOwnedPrune:
      StrCpy $0 "$INSTDIR\$R1"
    anetOneOwnedPruneParent:
      ${GetParent} $0 $1
      StrCmp $1 "" anetOneOwnedRead
      StrCmp $1 "$INSTDIR" anetOneOwnedRead
      RMDir "$1"
      StrCpy $0 $1
      Goto anetOneOwnedPruneParent
    anetOneOwnedEndPass:
      ClearErrors
      FileSeek $R0 0 CUR $0
      IfErrors anetOneOwnedBadManifest
      StrCmp $0 $R6 0 anetOneOwnedBadManifest
      ${If} $R4 == "validate"
        StrCmp $R5 "1" 0 anetOneOwnedBadManifest
        ${if} $ANetOneOwnedCleanupIsUpdate == "1"
          StrCpy $R4 "delete"
          Goto anetOneOwnedPass
        ${endIf}
        Goto anetOneOwnedArtifact
      ${ElseIf} $R4 == "delete"
        ${if} $ANetOneOwnedCleanupIsUpdate == "0"
          StrCpy $R4 "prune"
          Goto anetOneOwnedPass
        ${endIf}
      ${EndIf}
      FileClose $R0
      StrCpy $R0 ""
      System::Free $R8
      System::Free $R9
      StrCpy $R8 0
      StrCpy $R9 0
      StrCpy $R5 0
      ${if} $ANetOneOwnedCleanupIsUpdate == "1"
        Goto anetOneOwnedCleanupComplete
      ${endIf}

      ; 这些名称由 NSIS 在打包清单生成后写入安装树，不扫描其余内容。
    anetOneOwnedArtifact:
      ${Select} $R7
        ${Case} 0
          StrCpy $R1 "uninstallerIcon.ico"
        ${Case} 1
          StrCpy $R1 "resources\elevate.exe"
        ${Case} 2
          StrCpy $R1 "${ANET_ONE_INSTALL_MANIFEST_NAME}"
        ${Case} 3
          StrCpy $R1 "${UNINSTALL_FILENAME}"
        ${Default}
          ${If} $R4 == "validate"
            StrCpy $R7 0
            StrCpy $R4 "delete"
            Goto anetOneOwnedPass
          ${EndIf}
          Goto anetOneOwnedCleanupDone
      ${EndSelect}
      Call ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneCheckOwnedPath
      StrCmp $R3 "missing" anetOneOwnedNextArtifact
      StrCmp $R3 "present" 0 anetOneOwnedCleanupFailed
      StrCmp $R4 "validate" anetOneOwnedNextArtifact
      ${If} $R7 == 2
        ; 卸载器自身可能仍被占用；先备份小型清单，失败时保留原卸载入口可重试。
        InitPluginsDir
        System::Call 'kernel32::CopyFileW(w "$INSTDIR\$R1", w "$PLUGINSDIR\$R1", i 1) i.r0 ?e'
        Pop $R2
        ${If} $0 == 0
          StrCpy $R3 "manifest-copy-failed"
          Goto anetOneOwnedCleanupFailed
        ${EndIf}
      ${EndIf}
      System::Call 'kernel32::DeleteFileW(w "$INSTDIR\$R1") i.r0 ?e'
      Pop $R2
      StrCmp $0 0 anetOneOwnedDeleteFailed
      ${If} $R7 == 2
        StrCpy $R5 1
      ${EndIf}
    anetOneOwnedNextArtifact:
      ${If} $R4 != "validate"
      ${AndIf} $R7 == 1
        ; 只有已通过文件/父路径检查才尝试移除该目录；非空属于正常情况。
        RMDir "$INSTDIR\resources"
      ${EndIf}
      IntOp $R7 $R7 + 1
      Goto anetOneOwnedArtifact
    anetOneOwnedDeleteFailed:
      StrCpy $R3 "delete-failed"
      Goto anetOneOwnedCleanupFailed
    anetOneOwnedBadManifest:
      StrCpy $R2 0
    anetOneOwnedBadManifestWithError:
      StrCpy $R3 "invalid-manifest"
    anetOneOwnedCleanupFailed:
      ${if} $ANetOneOwnedCleanupIsUpdate == "1"
      ${andIf} $R4 == "validate"
        StrCpy $R3 "invalid-manifest"
      ${endIf}
      ${If} $R0 != ""
        FileClose $R0
      ${EndIf}
      ${If} $R8 != 0
        System::Free $R8
      ${EndIf}
      ${If} $R9 != 0
        System::Free $R9
      ${EndIf}
      !insertmacro ANetOneReportUninstallerStage "cleanup-failed reason=$R3 path=$R1 win32-error=$R2"
      ${If} $R4 == "prune"
      ${AndIf} $R5 == 1
        ; 保留失败路径的诊断；仅在原路径仍安全且缺失时恢复清单。
        Push $R1
        Push $R2
        Push $R3
        StrCpy $R1 "${ANET_ONE_INSTALL_MANIFEST_NAME}"
        Call ${ANET_ONE_UNINSTALLER_FUNCTION_PREFIX}ANetOneCheckOwnedPath
        ${If} $R3 == "missing"
          System::Call 'kernel32::CopyFileW(w "$PLUGINSDIR\$R1", w "$INSTDIR\$R1", i 1) i.r0 ?e'
          Pop $R2
          ${If} $0 == 0
            !insertmacro ANetOneReportUninstallerStage "cleanup-manifest-restore-failed win32-error=$R2"
          ${EndIf}
        ${ElseIf} $R3 != "present"
          !insertmacro ANetOneReportUninstallerStage "cleanup-manifest-restore-failed reason=$R3"
        ${EndIf}
        Pop $R3
        Pop $R2
        Pop $R1
      ${EndIf}
      SetErrorLevel 2
      ${If} $LANGUAGE == 2052
        Abort "无法安全卸载 ANet One：$R1（$R3，Win32 错误 $R2）"
      ${Else}
        Abort "ANet One could not uninstall safely: $R1 ($R3, Win32 error $R2)"
      ${EndIf}
    anetOneOwnedCleanupDone:
      RMDir "$INSTDIR"
    anetOneOwnedCleanupComplete:
      ClearErrors
      !insertmacro customRemoveFilesDiagnosticsComplete
  !macroend
!endif

!ifndef BUILD_UNINSTALLER
  Var ANetOneInstallerLogPath
  Var ANetOneInstallerLogUnavailable
  Var ANetOneInstallerProcessRole
  Var ANetOneUninstallerDetailsUnavailable
  Var ANetOnePreviousUninstallerSupportsManifest

  ; 详情面板和文件日志共用同一条阶段事件，避免静默安装丢失关键上下文。
  !macro ANetOneReportInstallerStage MESSAGE
    SetDetailsPrint listonly
    DetailPrint "ANet One: ${MESSAGE}"
    Push "${MESSAGE}"
    Call ANetOneWriteInstallerLog
  !macroend

  Function ANetOneWriteInstallerLog
    Exch $R9
    Push $R0
    Push $R1
    Push $R2

    StrCmp $ANetOneInstallerLogPath "" anetOneInstallerLogDone
    StrCmp $ANetOneInstallerLogUnavailable "1" anetOneInstallerLogDone
    StrCpy $R2 0
    anetOneInstallerLogOpen:
      ClearErrors
      FileOpen $R1 $ANetOneInstallerLogPath a
      IfErrors anetOneInstallerLogRetry anetOneInstallerLogWrite
    anetOneInstallerLogRetry:
      IntOp $R2 $R2 + 1
      IntCmp $R2 3 anetOneInstallerLogFailed anetOneInstallerLogWait anetOneInstallerLogFailed
    anetOneInstallerLogWait:
      Sleep 50
      Goto anetOneInstallerLogOpen
    anetOneInstallerLogWrite:
      System::Call "kernel32::GetCurrentProcessId() i.R0"
      FileSeek $R1 0 END
      FileWrite $R1 "[pid=$R0] $R9$\r$\n"
      FileClose $R1
      Goto anetOneInstallerLogDone
    anetOneInstallerLogFailed:
      StrCpy $ANetOneInstallerLogUnavailable "1"
      ClearErrors
    anetOneInstallerLogDone:
      Pop $R2
      Pop $R1
      Pop $R0
      Pop $R9
  FunctionEnd

  Function ANetOneResetUninstallerLog
    StrCpy $ANetOneUninstallerDetailsUnavailable ""
    ClearErrors
    FileOpen $R0 "${ANET_ONE_UNINSTALLER_LOG_PATH}" w
    IfErrors anetOneUninstallerDetailsResetFailed anetOneUninstallerDetailsResetSucceeded
    anetOneUninstallerDetailsResetSucceeded:
      FileClose $R0
      Goto anetOneUninstallerDetailsResetDone
    anetOneUninstallerDetailsResetFailed:
      ; 外层详情不能读取旧卸载器日志时仍继续安装，文件日志和退出码仍是最终依据。
      StrCpy $ANetOneUninstallerDetailsUnavailable "1"
      ClearErrors
    anetOneUninstallerDetailsResetDone:
  FunctionEnd

  Function ANetOneShowUninstallerCleanupDetails
    Push $R0
    Push $R1
    Push $R2

    StrCmp $ANetOneUninstallerDetailsUnavailable "1" anetOneShowUninstallerDetailsDone
    ClearErrors
    FileOpen $R0 "${ANET_ONE_UNINSTALLER_LOG_PATH}" r
    IfErrors anetOneShowUninstallerDetailsDone
    anetOneShowUninstallerDetailsRead:
      ClearErrors
      FileRead $R0 $R1
      IfErrors anetOneShowUninstallerDetailsClose
      StrCmp $R1 "" anetOneShowUninstallerDetailsRead
      SetDetailsPrint listonly
      DetailPrint "ANet One: cleanup-log $R1"
      Goto anetOneShowUninstallerDetailsRead
    anetOneShowUninstallerDetailsClose:
      FileClose $R0
    anetOneShowUninstallerDetailsDone:
      Pop $R2
      Pop $R1
      Pop $R0
  FunctionEnd

  !macro preInit
    Call ANetOneInitializeInstallerLog
  !macroend

  !macro customInit
    IfSilent anetOneInstallerInitSilent anetOneInstallerInitInteractive
    anetOneInstallerInitSilent:
      !insertmacro ANetOneReportInstallerStage "installer-initialized mode=silent"
      Goto anetOneInstallerInitDone
    anetOneInstallerInitInteractive:
      !insertmacro ANetOneReportInstallerStage "installer-initialized mode=interactive"
    anetOneInstallerInitDone:
  !macroend

  ; 这些宏由打包时的 electron-builder installSection.nsh 补丁按安装顺序调用。
  ; 只有阶段 marker 写入详情和日志，解压文件明细由 NSIS 的 File 命令在 listonly 模式输出。
  !macro customInstallSectionStarted
    !insertmacro ANetOneReportInstallerStage "install-started"
  !macroend

  !macro customInstallCleanupStarted
    Call ANetOneResetUninstallerLog
    !insertmacro ANetOneReportInstallerStage "cleanup-started"
  !macroend

  !macro customInstallCleanupCompleted
    !insertmacro ANetOneReportInstallerStage "cleanup-completed"
    Call ANetOneShowUninstallerCleanupDetails
  !macroend

  !macro customInstallExtractStarted
    !insertmacro ANetOneReportInstallerStage "extract-started"
  !macroend

  !macro customInstallExtractCompleted
    !insertmacro ANetOneReportInstallerStage "extract-completed"
  !macroend

  !macro customInstallShortcutsStarted
    !insertmacro ANetOneReportInstallerStage "shortcuts-started"
  !macroend

  !macro customInstallShortcutsCompleted
    !insertmacro ANetOneReportInstallerStage "shortcuts-completed"
  !macroend

  Function ANetOneDetectPreviousUninstallerCapabilities
    StrCpy $ANetOnePreviousUninstallerSupportsManifest "0"
    ; manifest 是卸载器能力标记：存在即表示旧卸载器会按清单选择性删除。
    IfFileExists "$INSTDIR\${ANET_ONE_INSTALL_MANIFEST_NAME}" 0 anetOnePreviousUninstallerCapabilityCheckNested
      StrCpy $ANetOnePreviousUninstallerSupportsManifest "1"
      Return

    anetOnePreviousUninstallerCapabilityCheckNested:
      ; assisted installer 的目录页会在后续 instfilesPre 才补上 APP_FILENAME 子目录，提前兼容两种形态。
      IfFileExists "$INSTDIR\${APP_FILENAME}\${ANET_ONE_INSTALL_MANIFEST_NAME}" 0 anetOnePreviousUninstallerCapabilityDone
        StrCpy $ANetOnePreviousUninstallerSupportsManifest "1"

    anetOnePreviousUninstallerCapabilityDone:
  FunctionEnd

  !macro ANetOneCleanupErrorMessage CHINESE ENGLISH
    ${If} $LANGUAGE == 2052
      MessageBox MB_OK|MB_ICONSTOP "${CHINESE}" /SD IDOK
    ${Else}
      MessageBox MB_OK|MB_ICONSTOP "${ENGLISH}" /SD IDOK
    ${EndIf}
  !macroend

  Var ANetOneCleanupSource
  Var ANetOneCleanupBackup
  Var ANetOneCleanupMode
  Var ANetOneCleanupFailed
  Var ANetOneCleanupManifest
  Var ANetOneCleanupManifestHasSelf

  ; 修复原因：PowerShell 或 Add-Type 被禁用时不能阻断已退出应用的更新；随包 helper 按路径验证句柄。
  !macro ANetOneStopPreviousInstallProcesses
    InitPluginsDir
    SetOutPath "$PLUGINSDIR"
    ; CR-01 修复原因：普通 NSIS 只有 APP_64/APP_ARM64（压缩包路径），没有 APP_DIR_*；
    ; helper 来源由文件顶层的生成 define 提供，缺失在此明确失败，不得回退压缩包宏。
    !ifndef ANET_ONE_INSTALLER_PROCESS_HELPER
      !error "Installer process helper requires ANET_ONE_INSTALLER_PROCESS_HELPER or generated define"
    !endif
    File /oname=anet-one-installer-process-helper.exe "${ANET_ONE_INSTALLER_PROCESS_HELPER}"
    nsExec::ExecToStack /TIMEOUT=30000 `"$PLUGINSDIR\anet-one-installer-process-helper.exe" "$installationDir\${APP_EXECUTABLE_FILENAME}"`
    Pop $R1
    Pop $R2
    StrCmp $R1 "0" anetOnePreviousProcessesStopped
    !insertmacro ANetOneReportInstallerStage "process-cleanup-failed exit-code=$R1 install-dir=$installationDir details=$R2"
    !insertmacro ANetOneCleanupErrorMessage "无法验证或关闭旧版本进程，安装已停止。请关闭 ANet One 后重试。进程信息：$R2" "Cannot verify or close previous-version processes. Setup stopped. Close ANet One and retry. Process details: $R2"
    SetErrorLevel 2
    Quit
    anetOnePreviousProcessesStopped:
      !insertmacro ANetOneReportInstallerStage "process-cleanup-completed install-dir=$installationDir details=$R2"
  !macroend

  ; 旧卸载器已删除的文件不会自行恢复。新安装器在调用旧代码前尽力保存受管文件，
  ; 只有完整备份才能用于清理失败后的恢复；备份失败不阻断安装。
  ; 自定义 include 先于 common.nsh；延迟展开，确保卸载器名称已定义，避免正式打包 warning 6000。
  !macro ANetOneDefineCleanupSnapshot
  Function ANetOneCleanupSnapshot
    Push $R0
    Push $R1
    Push $R2
    Push $R3
    Push $R4
    Push $R5
    Push $0
    Push $1
    Push $2
    Push $3
    Push $4
    StrCpy $4 0
    StrCpy $R5 ""
    StrCpy $ANetOneCleanupFailed "0"
    StrCmp $ANetOneCleanupMode "restore" anetOneSnapshotRead
    StrCpy $ANetOneCleanupBackup ""
    StrCpy $ANetOneCleanupManifestHasSelf "0"
    IfFileExists "$ANetOneCleanupSource\${ANET_ONE_INSTALL_MANIFEST_NAME}" 0 anetOneSnapshotDone
    ${GetParent} $ANetOneCleanupSource $R0
    ClearErrors
    GetTempFileName $ANetOneCleanupBackup $R0
    IfErrors anetOneSnapshotFailed
    Delete "$ANetOneCleanupBackup"
    CreateDirectory "$ANetOneCleanupBackup"
    IfErrors anetOneSnapshotFailed
    System::Call 'kernel32::CopyFileW(w "$ANetOneCleanupSource\${ANET_ONE_INSTALL_MANIFEST_NAME}", w "$ANetOneCleanupBackup\${ANET_ONE_INSTALL_MANIFEST_NAME}", i 1) i.R3 ?e'
    Pop $R4
    StrCmp $R3 "0" anetOneSnapshotFailed
    GetTempFileName $ANetOneCleanupManifest "$ANetOneCleanupBackup"
    IfErrors anetOneSnapshotFailed
    FileOpen $R5 "$ANetOneCleanupManifest" w
    IfErrors anetOneSnapshotFailed
    IntOp $0 ${NSIS_MAX_STRLEN} * 4
    System::Alloc $0
    Pop $4
    StrCmp $4 0 anetOneSnapshotFailed

    anetOneSnapshotRead:
      StrCmp $ANetOneCleanupBackup "" anetOneSnapshotDone
      ClearErrors
      FileOpen $R0 "$ANetOneCleanupBackup\${ANET_ONE_INSTALL_MANIFEST_NAME}" r
      IfErrors anetOneSnapshotFailed
      FileSeek $R0 0 END $3
      IfErrors anetOneSnapshotFailedClose
      FileSeek $R0 0 SET
      IfErrors anetOneSnapshotFailedClose
    anetOneSnapshotNext:
      ClearErrors
      FileSeek $R0 0 CUR $1
      IfErrors anetOneSnapshotFailedClose
      FileRead $R0 $R1
      IfErrors anetOneSnapshotEof
      ; 兼容旧清单时只移除自引用，不能补齐坏行或按系统代码页改写 UTF-8 文件名。
      StrCpy $R2 $R1 2 -2
      StrCmp $R2 "$\r$\n" 0 anetOneSnapshotFailedClose
      StrCpy $R1 $R1 -2
      StrCmp $R1 "" anetOneSnapshotFailedClose
      StrCmp $ANetOneCleanupMode "restore" anetOneSnapshotValidateEntry
      StrCmp $R1 "${ANET_ONE_INSTALL_MANIFEST_NAME}" anetOneSnapshotSelfEntry
      FileSeek $R0 0 CUR $2
      IfErrors anetOneSnapshotFailedClose
      IntOp $2 $2 - $1
      IntOp $0 ${NSIS_MAX_STRLEN} * 4
      ${If} $2 < 3
      ${OrIf} $2 > $0
        Goto anetOneSnapshotFailedClose
      ${EndIf}
      FileSeek $R0 $1 SET
      IfErrors anetOneSnapshotFailedClose
      System::Call 'kernel32::ReadFile(p R0, p r4, i r2, *i .r1, p 0) i.r0'
      StrCmp $0 0 anetOneSnapshotFailedClose
      StrCmp $1 $2 0 anetOneSnapshotFailedClose
      System::Call 'kernel32::WriteFile(p R5, p r4, i r2, *i .r1, p 0) i.r0'
      StrCmp $0 0 anetOneSnapshotFailedClose
      StrCmp $1 $2 0 anetOneSnapshotFailedClose
      Goto anetOneSnapshotValidateEntry
    anetOneSnapshotEof:
      ClearErrors
      FileSeek $R0 0 CUR $0
      IfErrors anetOneSnapshotFailedClose
      StrCmp $0 $3 anetOneSnapshotClose anetOneSnapshotFailedClose
    anetOneSnapshotSelfEntry:
      StrCpy $ANetOneCleanupManifestHasSelf "1"
      Goto anetOneSnapshotNext
    anetOneSnapshotFailedClose:
      StrCpy $ANetOneCleanupFailed "1"
      Goto anetOneSnapshotClose
    anetOneSnapshotValidateEntry:
      ; 只接受清单中规范的相对路径，拒绝越界、通配符和卸载器自身。
      StrCpy $R2 $R1 1
      StrCmp $R2 "\" anetOneSnapshotNext
      StrCmp $R2 "/" anetOneSnapshotNext
      StrCpy $R2 $R1 2
      StrCmp $R2 ".." anetOneSnapshotNext
      StrCmp $R1 "${UNINSTALL_FILENAME}" anetOneSnapshotNext
      ; 清单已在循环前单独备份；自引用时再次排他复制会因目标存在而中止更新。
      StrCmp $R1 "${ANET_ONE_INSTALL_MANIFEST_NAME}" anetOneSnapshotNext
      ; Windows NSIS 对已删除的目标返回空路径；恢复时校验仍存在的备份，不能跳过待补回文件。
      StrCpy $R3 "$ANetOneCleanupSource"
      StrCmp $ANetOneCleanupMode "restore" 0 +2
        StrCpy $R3 "$ANetOneCleanupBackup"
      GetFullPathName $R2 "$R3\$R1"
      StrCmp $R2 "$R3\$R1" 0 anetOneSnapshotNext
      StrCpy $R2 0
    anetOneSnapshotValidate:
      StrCpy $R3 $R1 1 $R2
      StrCmp $R3 "" anetOneSnapshotCopy
      StrCmp $R3 "*" anetOneSnapshotInvalidPath
      StrCmp $R3 "?" anetOneSnapshotInvalidPath
      StrCmp $R3 ":" anetOneSnapshotInvalidPath
      IntOp $R2 $R2 + 1
      Goto anetOneSnapshotValidate
    anetOneSnapshotInvalidPath:
      StrCpy $ANetOneCleanupFailed "1"
      Goto anetOneSnapshotClose
    anetOneSnapshotCopy:
      StrCmp $ANetOneCleanupMode "restore" anetOneSnapshotRestore
      IfFileExists "$ANetOneCleanupSource\$R1" 0 anetOneSnapshotNext
      ${GetParent} "$ANetOneCleanupBackup\$R1" $R2
      CreateDirectory "$R2"
      System::Call 'kernel32::CopyFileW(w "$ANetOneCleanupSource\$R1", w "$ANetOneCleanupBackup\$R1", i 1) i.R3 ?e'
      Pop $R4
      Goto anetOneSnapshotCopyResult
    anetOneSnapshotRestore:
      IfFileExists "$ANetOneCleanupBackup\$R1" 0 anetOneSnapshotNext
      IfFileExists "$ANetOneCleanupSource\$R1" 0 anetOneSnapshotRestoreMissing
      ; 同名目录不能充当恢复后的文件，否则会误报已恢复主程序。
      System::Call 'kernel32::GetFileAttributesW(w "$ANetOneCleanupSource\$R1") i.R3'
      IntOp $R3 $R3 & 0x10
      StrCmp $R3 0 anetOneSnapshotNext
      StrCpy $ANetOneCleanupFailed "1"
      Goto anetOneSnapshotNext
    anetOneSnapshotRestoreMissing:
      ${GetParent} "$ANetOneCleanupSource\$R1" $R2
      CreateDirectory "$R2"
      System::Call 'kernel32::CopyFileW(w "$ANetOneCleanupBackup\$R1", w "$ANetOneCleanupSource\$R1", i 1) i.R3 ?e'
      Pop $R4
    anetOneSnapshotCopyResult:
      ; System 的 ?e 在 CopyFileW 返回时保存 Win32 错误，避免插件后续调用覆盖 GetLastError。
      StrCmp $R3 "0" 0 anetOneSnapshotNext
      !insertmacro ANetOneReportInstallerStage "cleanup-$ANetOneCleanupMode-file-failed path=$R1 win32-error=$R4"
      StrCpy $ANetOneCleanupFailed "1"
      StrCmp $ANetOneCleanupMode "restore" anetOneSnapshotNext
    anetOneSnapshotClose:
      FileClose $R0
      StrCmp $ANetOneCleanupMode "restore" anetOneSnapshotRestoreManifest
      FileClose $R5
      StrCpy $R5 ""
      StrCmp $ANetOneCleanupFailed "1" anetOneSnapshotDone
      StrCmp $ANetOneCleanupManifestHasSelf "1" 0 anetOneSnapshotDone
      ; 旧卸载器也会删除打开中的清单。完整备份后，仅原子移除自引用项供旧代码读取。
      System::Call 'kernel32::MoveFileExW(w "$ANetOneCleanupManifest", w "$ANetOneCleanupSource\${ANET_ONE_INSTALL_MANIFEST_NAME}", i 9) i.R3 ?e'
      Pop $R4
      StrCmp $R3 "0" anetOneSnapshotFailed anetOneSnapshotDone
    anetOneSnapshotRestoreManifest:
      ; 旧清单可能仍存在但已去掉自引用；失败回滚须恢复原始字节，而非仅补不存在的文件。
      System::Call 'kernel32::CopyFileW(w "$ANetOneCleanupBackup\${ANET_ONE_INSTALL_MANIFEST_NAME}", w "$ANetOneCleanupSource\${ANET_ONE_INSTALL_MANIFEST_NAME}", i 0) i.R3 ?e'
      Pop $R4
      StrCmp $R3 "0" anetOneSnapshotFailed anetOneSnapshotDone
    anetOneSnapshotFailed:
      StrCpy $ANetOneCleanupFailed "1"
    anetOneSnapshotDone:
      StrCmp $R5 "" +2
        FileClose $R5
      StrCmp $4 0 +2
        System::Free $4
      !insertmacro ANetOneReportInstallerStage "cleanup-$ANetOneCleanupMode-completed failed=$ANetOneCleanupFailed backup=$ANetOneCleanupBackup"
      Pop $4
      Pop $3
      Pop $2
      Pop $1
      Pop $0
      Pop $R5
      Pop $R4
      Pop $R3
      Pop $R2
      Pop $R1
      Pop $R0
  FunctionEnd
  !macroend

  !macro customOldUninstallPrepare
    StrCpy $ANetOneCleanupSource "$installationDir"
    !insertmacro ANetOneStopPreviousInstallProcesses
    StrCpy $ANetOneCleanupMode "backup"
    Call ANetOneCleanupSnapshot
    ${If} $ANetOneCleanupFailed == "1"
      ; 修复原因：备份是可选保护；失败时弃用半份备份，避免旧卸载失败后误用它恢复。
      !insertmacro ANetOneReportInstallerStage "cleanup-backup-skipped path=$ANetOneCleanupBackup"
      StrCmp $ANetOneCleanupBackup "" anetOnePreviousBackupCleanupDone
      ClearErrors
      RMDir /r "$ANetOneCleanupBackup"
      IfErrors anetOnePreviousBackupCleanupFailed
      Goto anetOnePreviousBackupCleanupDone
      anetOnePreviousBackupCleanupFailed:
        !insertmacro ANetOneReportInstallerStage "cleanup-backup-delete-failed path=$ANetOneCleanupBackup"
      anetOnePreviousBackupCleanupDone:
      StrCpy $ANetOneCleanupBackup ""
    ${EndIf}
  !macroend

  !macro customOldUninstallRetryFailed
    ; 上游把任意卸载非零都显示成应用未关闭；实际进程检查仍由 CHECK_APP_RUNNING 负责。
    ; 备份失败被弃用后没有可恢复的完整备份；提示必须与能否恢复一致，不能在无备份时承诺恢复。
    StrCmp $ANetOneCleanupBackup "" anetOneRetryExhaustedNoBackup
    !insertmacro ANetOneReportInstallerStage "cleanup-retries-exhausted exit-code=$R0 recoverable=1"
    ${If} $LANGUAGE == 2052
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "旧版本清理失败（错误码 $R0）。请排除文件占用或权限问题后重试，或取消以恢复旧版本。日志：$ANetOneInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${Else}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Previous version cleanup failed (exit code $R0). Resolve file locks or permissions and retry, or cancel to restore the previous version. Log: $ANetOneInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${EndIf}
    Goto anetOneRetryExhaustedDone
    anetOneRetryExhaustedNoBackup:
    !insertmacro ANetOneReportInstallerStage "cleanup-retries-exhausted exit-code=$R0 recoverable=0"
    ${If} $LANGUAGE == 2052
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "旧版本清理失败（错误码 $R0）。本次更新没有完整备份：排除占用后可重试，取消将退出安装且无法自动恢复旧版本文件。日志：$ANetOneInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${Else}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Previous version cleanup failed (exit code $R0). No complete backup exists for this update: retry after resolving file locks, or cancel to exit setup without automatic restore. Log: $ANetOneInstallerLogPath" /SD IDCANCEL IDRETRY OneMoreAttempt
    ${EndIf}
    anetOneRetryExhaustedDone:
  !macroend

  Function ANetOneFinishOldUninstall
    ${If} $R0 != 0
      ; 修复原因：没有完整备份时不能用半份文件恢复，旧卸载失败仍由原流程报告。
      StrCmp $ANetOneCleanupBackup "" anetOneFinishOldUninstallDone
      StrCpy $ANetOneCleanupMode "restore"
      Call ANetOneCleanupSnapshot
      ${If} $ANetOneCleanupFailed == "1"
        !insertmacro ANetOneCleanupErrorMessage "旧版本文件恢复失败，备份已保留：$ANetOneCleanupBackup。详细日志：$ANetOneInstallerLogPath" "Cannot restore the previous version. Backup retained: $ANetOneCleanupBackup. Log: $ANetOneInstallerLogPath"
        Return
      ${EndIf}
    ${EndIf}
    StrCmp $ANetOneCleanupBackup "" anetOneFinishOldUninstallDone
    ClearErrors
    RMDir /r "$ANetOneCleanupBackup"
    IfErrors anetOneFinishOldUninstallBackupDeleteFailed
    StrCpy $ANetOneCleanupBackup ""
    Goto anetOneFinishOldUninstallDone
    anetOneFinishOldUninstallBackupDeleteFailed:
      ; 修复原因：备份清理故障不影响旧卸载结果及后续新版本安装，只保留路径供排查。
      !insertmacro ANetOneReportInstallerStage "cleanup-backup-delete-failed path=$ANetOneCleanupBackup"
    anetOneFinishOldUninstallDone:
  FunctionEnd

  !macro customUnInstallCheck
    Call ANetOneFinishOldUninstall
    ; handleUninstallResult 会把旧卸载器的退出码放在 $R0；失败时显示清理诊断，
    ; 不再复用 appCannotBeClosed（该文案只适用于进程占用）。
    ${if} $R0 != 0
      ; 修复原因：静默自动更新无人值守，未设置 /SD 的模态框会一直等待用户点击，
      ; 使明确的退出码无法返回 electron-updater。静默时自动采用 IDOK，交互时仍显示提示。
      SetDetailsPrint listonly
      DetailPrint "ANet One: cleanup-failed exit-code=$R0"
      Call ANetOneShowUninstallerCleanupDetails
      ; 最终错误也沿用安装器语言，避免英文 Retry/Cancel 之后固定切回中文。
      !insertmacro ANetOneCleanupErrorMessage "旧版本清理失败（错误码 $R0）。可能是文件被占用、权限不足或磁盘空间不足。详细日志：${ANET_ONE_UNINSTALLER_LOG_PATH}" "Previous version cleanup failed (exit code $R0). Files may be in use, permissions may be insufficient, or disk space may be low. Log: ${ANET_ONE_UNINSTALLER_LOG_PATH}"
      SetErrorLevel 2
      Quit
    ${endif}
  !macroend

  !macro customUnInstallCheckCurrentUser
    ; per-machine 安装切换到 HKCU 旧版本时，electron-builder 会走另一条 hook；
    ; 复用同一诊断，避免同一个清理失败因注册表根键不同又退回默认文案。
    !insertmacro customUnInstallCheck
  !macroend
!endif

!define ANET_ONE_INSTALL_DIR_BACK_BUTTON_WIDTH 180

!macro customHeader
  !ifndef BUILD_UNINSTALLER
    !insertmacro ANetOneDefineCleanupSnapshot
    ; 修复原因：异步生成的 header 可能先 include 本文件，再注册 UAC 插件目录。
    ; 在 customHeader 展开函数，确保插件已注册；preInit 仍调用同一函数和真实 UAC 判据。
    Function ANetOneInitializeInstallerLog
      Push $R0
      Push $R1
      Push $R2
      StrCpy $ANetOneInstallerLogUnavailable ""
      ${If} ${ANET_ONE_INSTALLER_IS_ELEVATED_INNER}
        StrCpy $ANetOneInstallerProcessRole "elevated-inner"
        StrCpy $ANetOneInstallerLogPath "${ANET_ONE_INSTALLER_ELEVATED_LOG_PATH}"
      ${Else}
        StrCpy $ANetOneInstallerProcessRole "outer"
        StrCpy $R0 $CMDLINE
        ClearErrors
        ${GetOptions} $R0 "/LOG=" $R1
        IfErrors anetOneInstallerLogUseDefault
        StrCmp $R1 "" anetOneInstallerLogUseDefault
        StrCpy $ANetOneInstallerLogPath $R1
        Goto anetOneInstallerLogPathReady
        anetOneInstallerLogUseDefault:
          StrCpy $ANetOneInstallerLogPath "${ANET_ONE_INSTALLER_DEFAULT_LOG_PATH}"
        anetOneInstallerLogPathReady:
          ${GetParent} $ANetOneInstallerLogPath $R2
          StrCmp $R2 "" anetOneInstallerLogInitialized
          CreateDirectory "$R2"
      ${EndIf}
      anetOneInstallerLogInitialized:
        !insertmacro ANetOneReportInstallerStage "installer-process-started role=$ANetOneInstallerProcessRole"
      Pop $R2
      Pop $R1
      Pop $R0
    FunctionEnd

    ; 修复原因：electron-builder 的 common.nsh 先设置 ShowInstDetails nevershow；
    ; hide 在该模板组合下仍可能留下空白列表且没有可展开入口，因此直接常显阶段详情。
    ShowInstDetails show
    !ifdef allowToChangeInstallationDirectory
      ; 修复原因：electron-builder 已在 assistedInstaller.nsh 中用该开关生成安装目录页面，
      ; 但 installUtil.nsh 随后还会用它禁止无 --updated 的手动覆盖保留快捷方式，导致旧卸载器
      ; 调用 UninstShortcut 注销开始菜单固定项。页面生成后撤掉开关，让自动更新和手动覆盖
      ; 在同一安装目录覆盖时都通过 KeepShortcuts 保留同一个 .lnk。
      !undef allowToChangeInstallationDirectory
    !endif
  !endif
!macroend

!ifndef BUILD_UNINSTALLER
  ; 修复原因：electron-builder 会先编译卸载器，但快捷方式目标读取只在安装更新流程中调用。
  ; 若把函数带入卸载器，NSIS 会产生 6010 未引用告警，并在 /WX 下直接中断 Windows CI。
  Function ANetOneReadShortcutTarget
    Exch $R9
    Push $R1
    Push $R2

    StrCpy $R2 ""
    System::Call 'Kernel32::SetEnvironmentVariableW(w "ANET_ONE_SHORTCUT_PATH", w "$R9") i.R1'
    StrCmp $R1 "0" anetOneReadShortcutTargetDone 0

    nsExec::ExecToStack /TIMEOUT=5000 `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "[Console]::Out.Write(([Activator]::CreateInstance([type]::GetTypeFromProgID('WScript.Shell'))).CreateShortcut([Environment]::GetEnvironmentVariable('ANET_ONE_SHORTCUT_PATH')).TargetPath)"`
    Pop $R1
    Pop $R2
    StrCmp $R1 "0" anetOneReadShortcutTargetDone 0
    StrCpy $R2 ""

    anetOneReadShortcutTargetDone:
      System::Call 'Kernel32::SetEnvironmentVariableW(w "ANET_ONE_SHORTCUT_PATH", p 0) i.R1'
      StrCpy $R9 "$R2"
      Pop $R2
      Pop $R1
      Exch $R9
  FunctionEnd
!endif

!macro ANetOneRepairShortcutIfNeeded SHORTCUT_PATH LABEL_PREFIX
  ${if} ${FileExists} "${SHORTCUT_PATH}"
    Push "${SHORTCUT_PATH}"
    Call ANetOneReadShortcutTarget
    Pop $R0
    StrCmp $R0 "$appExe" ${LABEL_PREFIX}Done 0

    ; 修复原因：历史版本可能留下指向已移动 exe 的 .lnk，但无条件覆盖正确快捷方式会让
    ; 部分 Windows 11 丢失“所有应用”索引或用户固定关系，因此只修复目标不一致的项。
    ClearErrors
    CreateShortCut "${SHORTCUT_PATH}" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
    IfErrors ${LABEL_PREFIX}Failed ${LABEL_PREFIX}Succeeded
    ${LABEL_PREFIX}Failed:
      DetailPrint "Unable to repair shortcut: ${SHORTCUT_PATH}"
      ClearErrors
      Goto ${LABEL_PREFIX}Done
    ${LABEL_PREFIX}Succeeded:
      WinShell::SetLnkAUMI "${SHORTCUT_PATH}" "${APP_ID}"
      ; 修复后的 .lnk 必须在最后一次写入后通知 Shell，避免开始菜单继续使用旧索引。
      System::Call 'Shell32::SHChangeNotify(i 0x00002000, i 0x0005, w "${SHORTCUT_PATH}", p 0)'
    ${LABEL_PREFIX}Done:
  ${endIf}
!macroend

!macro customInstall
  !ifndef BUILD_UNINSTALLER
    !insertmacro ANetOneReportInstallerStage "install-finalization-started"
  !endif
  ${if} ${isUpdated}
  ${orIf} $keepShortcuts == "true"
    !ifndef DO_NOT_CREATE_START_MENU_SHORTCUT
      !insertmacro ANetOneRepairShortcutIfNeeded "$newStartMenuLink" anetOneStartMenuShortcutRepair
    !endif

    !ifndef DO_NOT_CREATE_DESKTOP_SHORTCUT
      !insertmacro ANetOneRepairShortcutIfNeeded "$newDesktopLink" anetOneDesktopShortcutRepair
    !endif
  ${endIf}

  ; 修复原因：手动覆盖没有 --updated，继承旧快捷方式时仍需检查目标；首次安装没有旧项，
  ; 不应额外启动 PowerShell。用户已删除的快捷方式也不会重建。
  ; assisted installer 完成页始终直接运行本次安装落盘的 exe。
  ; 修复原因：安装信息键的 InstallLocation 用于旧卸载器路径解析；卸载注册表键也写入相同值，
  ; 避免 Windows 应用列表中的卸载项长期为空，并为后续迁移提供确定目录。
  WriteRegStr SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" InstallLocation "$INSTDIR"
  !ifdef UNINSTALL_REGISTRY_KEY_2
    WriteRegStr SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY_2}" InstallLocation "$INSTDIR"
  !endif
  StrCpy $launchLink "$appExe"
  !ifndef BUILD_UNINSTALLER
    !insertmacro ANetOneReportInstallerStage "install-completed"
  !endif
!macroend

!macro customPageAfterChangeDir
  Function ANetOneResizeInstallDirBackButton
    GetDlgItem $1 $HWNDPARENT 3
    StrCmp $1 0 anetOneResizeInstallDirBackButtonDone 0

    System::Call "*(i 0, i 0, i 0, i 0) p.r2"
    StrCmp $2 0 anetOneResizeInstallDirBackButtonDone 0
    System::Call "user32::GetWindowRect(p r1, p r2)"
    System::Call "user32::MapWindowPoints(p 0, p $HWNDPARENT, p r2, i 2)"
    System::Call "*$2(i.r3,i.r4,i.r5,i.r6)"
    System::Free $2

    IntOp $7 $5 - $3
    IntOp $8 $6 - $4
    IntCmp $7 ${ANET_ONE_INSTALL_DIR_BACK_BUTTON_WIDTH} anetOneResizeInstallDirBackButtonDone anetOneResizeInstallDirBackButtonResize anetOneResizeInstallDirBackButtonDone

    anetOneResizeInstallDirBackButtonResize:
      ; 修复原因：阻断页把“上一步”改成中文动作文案，NSIS 默认按钮宽度可能裁掉文字。
      ; 保持右边缘不动向左扩宽，避免和右侧“安装/取消”按钮重叠。
      IntOp $3 $5 - ${ANET_ONE_INSTALL_DIR_BACK_BUTTON_WIDTH}
      System::Call "user32::MoveWindow(p r1, i r3, i r4, i ${ANET_ONE_INSTALL_DIR_BACK_BUTTON_WIDTH}, i r8, i 1)"

    anetOneResizeInstallDirBackButtonDone:
  FunctionEnd

  Function ANetOneFindNestedDataDir
    Exch $R9
    Push $0
    Push $1

    StrCpy $R2 ""

    IfFileExists "$R9\.anet-one\*.*" 0 +2
      StrCpy $R2 "$R9\.anet-one"
    StrCmp $R2 "" 0 anetOneFindNestedDataDirDone
    IfFileExists "$R9\.anet-one" 0 anetOneFindNestedDataDirListChildren
      StrCpy $R2 "$R9\.anet-one"
    StrCmp $R2 "" 0 anetOneFindNestedDataDirDone

    anetOneFindNestedDataDirListChildren:
      FindFirst $0 $1 "$R9\*"
      IfErrors anetOneFindNestedDataDirDone

    anetOneFindNestedDataDirNext:
      StrCmp $1 "" anetOneFindNestedDataDirClose
      StrCmp $1 "." anetOneFindNestedDataDirContinue
      StrCmp $1 ".." anetOneFindNestedDataDirContinue
      IfFileExists "$R9\$1\*.*" 0 anetOneFindNestedDataDirContinue
        Push "$R9\$1"
        Call ANetOneFindNestedDataDir
        StrCmp $R2 "" anetOneFindNestedDataDirContinue anetOneFindNestedDataDirClose

    anetOneFindNestedDataDirContinue:
      FindNext $0 $1
      IfErrors anetOneFindNestedDataDirClose
      Goto anetOneFindNestedDataDirNext

    anetOneFindNestedDataDirClose:
      FindClose $0

    anetOneFindNestedDataDirDone:
      Pop $1
      Pop $0
      Pop $R9
  FunctionEnd

  Function ANetOneBlockInstallDirContainsData
    Call ANetOneDetectPreviousUninstallerCapabilities
    StrCmp $ANetOnePreviousUninstallerSupportsManifest "1" anetOneInstallDirDataBlockSkip

    ; Bugfix: 用户可能把数据存储目录放进安装目录，Windows 更新覆盖安装目录时会清掉 .anet-one。
    ; assisted installer 会把不含应用名的选择目录补成 "$INSTDIR\${APP_FILENAME}"，所以这里按相同规则计算最终安装目录。
    ${StrContains} $R1 "${APP_FILENAME}" "$INSTDIR"
    StrCmp $R1 "" 0 anetOneInstallDirDataBlockUseSelectedDir
    StrCpy $R0 "$INSTDIR\${APP_FILENAME}"
    Goto anetOneInstallDirDataBlockCheckDir

    anetOneInstallDirDataBlockUseSelectedDir:
      StrCpy $R0 "$INSTDIR"

    anetOneInstallDirDataBlockCheckDir:
      ; 修复原因：旧阻断只检查最终安装目录直属的 .anet-one，漏掉 data\.anet-one 等子目录数据。
      ; 安装器覆盖安装时会管理整个安装目录树，递归命中任意 .anet-one 都必须阻断。
      Push "$R0"
      Call ANetOneFindNestedDataDir
      StrCmp $R2 "" anetOneInstallDirDataBlockSkip anetOneInstallDirDataBlockFound

    anetOneInstallDirDataBlockFound:
      IfSilent anetOneInstallDirDataBlockSilent

      !insertmacro MUI_HEADER_TEXT "需要修改安装目录" "当前安装目录或其子目录包含 ANet One 数据目录"
      nsDialogs::Create 1018
      Pop $0
      StrCmp $0 error anetOneInstallDirDataBlockDialogFailed 0

      ${NSD_CreateLabel} 0u 0u 300u 44u "检测到该安装目录或其子目录中存在 .anet-one 数据目录：$\r$\n$R2"
      Pop $1
      ${NSD_CreateLabel} 0u 54u 300u 70u "为避免历史会话和配置被安装器清理，请返回上一步选择其他安装目录。$\r$\n$\r$\n当前目录不能继续安装。"
      Pop $1

      GetDlgItem $1 $HWNDPARENT 1
      EnableWindow $1 0
      GetDlgItem $1 $HWNDPARENT 3
      EnableWindow $1 1
      SendMessage $1 ${WM_SETTEXT} 0 "STR:重选目录"
      Call ANetOneResizeInstallDirBackButton

      nsDialogs::Show
      Return

    anetOneInstallDirDataBlockDialogFailed:
      MessageBox MB_OK|MB_ICONSTOP "检测到安装目录或其子目录中存在 .anet-one 数据目录，安装已停止。请重新运行安装器并选择其他安装目录。"
      SetErrorLevel 1
      Quit

    anetOneInstallDirDataBlockSilent:
      SetErrorLevel 1
      Quit

    anetOneInstallDirDataBlockSkip:
      Abort
  FunctionEnd

  Function ANetOneBlockInstallDirContainsDataLeave
    ; 修复原因：阻断页的下一步按钮已禁用，但自动化或系统快捷键仍可能触发下一页。
    ; leave 回调只处理继续前进的路径，这里强制留在当前页，确保用户只能返回修改安装目录。
    Abort
  FunctionEnd

  Page custom ANetOneBlockInstallDirContainsData ANetOneBlockInstallDirContainsDataLeave
!macroend
