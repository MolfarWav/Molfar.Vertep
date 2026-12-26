<!-- source: cac640d1edab -->
# 桌面应用

Molfar Vertep 作为一个独立程序，适用于 Windows、macOS 和 Linux。它在自己的窗口中打开，无需浏览器。如果你想要一个可以点击的图标并且不想多开窗口，或者你的浏览器出现问题，就选它。

## 安装

在 GitHub 的发布页面上，选择文件名中带有“Desktop”的文件。

- **Windows：** 以 `.exe` 结尾的文件。双击它，选择一个文件夹存放 Molfar Vertep，任意磁盘都可以。程序、你的聊天和设置都留在那个文件夹里。
- **macOS:** 文件以 `.dmg` 结尾，`arm64` 用于 Apple 芯片，`x64` 用于 Intel。打开它并将 Molfar Vertep 拖到“应用程序”。
- **Linux:** Ubuntu 和 Debian 使用 `.deb` 文件，其他发行版使用 `.AppImage` 文件。

第一次运行时系统会警告你，因为文件没有付费签名。在 Windows 上点击“更多信息”，然后点击“仍要运行”。在 Mac 上先打开一次应用，关闭警告，然后在“系统设置”>“隐私与安全性”中点击“仍要打开”。

第一次启动比之后的启动需要更长时间。

## 关闭和停止

在 Windows 和 macOS 上，关闭窗口不会停止 Molfar Vertep。一个图标会留在托盘或菜单栏中，你的手机仍然可以访问它。在 Windows 上，点击该图标可以把窗口重新调出来；右键点击它并选择“Stop and quit”可停止 Molfar Vertep。在 Mac 上，这两个操作都在该图标的菜单中。在 Linux 上，关闭窗口会停止它。

## 你的聊天

在 Windows 上，你的聊天存放在安装应用时选择的文件夹里。如果你删除了应用，聊天还在那里：重新把它安装到同一个文件夹，它们就回来了。要彻底删除，就删除那个文件夹。在 macOS 和 Linux 上，桌面应用和浏览器里打开的下载版共用同一个账户和同一份聊天。

在 Windows 上首次启动时，桌面应用会寻找这台电脑上已有的聊天：来自用 `Molfar-Vertep.bat` 启动的副本，或来自浏览器里打开的下载版。它会提议把它们移入自己的文件夹；移动之后旧位置会清空。之后，时钟图标菜单里的 “Move chats here from another copy…” 也能做同样的事。你也可以继续用 `Molfar-Vertep.bat`：在它的菜单里按 9，那份副本从此就会在自己的窗口里打开。其他转移方式见 [[moving]]。

## 更新与回退

Molfar Vertep 用和平时一样的按钮进行更新。窗口本身很少变化。有新版本时，应用会先询问是否下载，再询问是否安装。图标菜单中的"Check for a newer window…"会立即查看。在 Linux 上，在窗口中按 Alt 即可看到菜单。

如果 Molfar Vertep 的更新出了问题，在同一菜单中选择"Go back to the previous version…"。你的聊天记录会保留。

另见 [[devices]] 和 [[first-steps]]。
