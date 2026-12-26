<!-- source: 05c9b8f90edd -->
# 桌面应用

Molfar Vertep 作为一个独立程序，适用于 Windows、macOS 和 Linux。它在自己的窗口中打开，无需浏览器。如果你想要一个可以点击的图标并且不想多开窗口，或者你的浏览器出现问题，就选它。

## 安装

在 GitHub 的发布页面上，选择文件名中带有“Desktop”的文件。

- **Windows:** 文件以 `.exe` 结尾。双击它。
- **macOS:** 文件以 `.dmg` 结尾，`arm64` 用于 Apple 芯片，`x64` 用于 Intel。打开它并将 Molfar Vertep 拖到“应用程序”。
- **Linux:** Ubuntu 和 Debian 使用 `.deb` 文件，其他发行版使用 `.AppImage` 文件。

第一次运行时系统会警告你，因为文件没有付费签名。在 Windows 上点击“更多信息”，然后点击“仍要运行”。在 Mac 上先打开一次应用，关闭警告，然后在“系统设置”>“隐私与安全性”中点击“仍要打开”。

第一次启动比之后的启动需要更长时间。

## 关闭和停止

在 Windows 和 macOS 上，关闭窗口不会停止 Molfar Vertep。一个图标会留在托盘或菜单栏中，你的手机仍然可以访问它。在 Windows 上，点击该图标可以把窗口重新调出来；右键点击它并选择“Stop and quit”可停止 Molfar Vertep。在 Mac 上，这两个操作都在该图标的菜单中。在 Linux 上，关闭窗口会停止它。

## 你的聊天

桌面应用和在浏览器中打开的下载版本共用同一个账号，在这台电脑上拥有相同的聊天记录和相同的设置。你可以在两者之间自由切换。

用 `Molfar-Vertep.bat` 启动的副本会把聊天放在自己的文件夹里。桌面应用首次启动时会找到它们，并提议把它们移入自身；原来的位置随后会清空。之后，图标菜单里的“Move chats here from another copy…”也能做同样的事。你也可以继续使用 `Molfar-Vertep.bat`：在其菜单中按 9，那份副本从此就会在自己的窗口里打开。其他转移方式见 [[moving]]。

## 更新与回退

Molfar Vertep 用和平时一样的按钮进行更新。窗口本身很少变化。有新版本时，应用会先询问是否下载，再询问是否安装。图标菜单中的"Check for a newer window…"会立即查看。在 Linux 上，在窗口中按 Alt 即可看到菜单。

如果 Molfar Vertep 的更新出了问题，在同一菜单中选择"Go back to the previous version…"。你的聊天记录会保留。

另见 [[devices]] 和 [[first-steps]]。
