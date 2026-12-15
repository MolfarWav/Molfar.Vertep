<!-- source: 9e5da643ba50 -->
# 项目与聊天

Molfar Vertep 中有两种聊天，很容易混淆。本页解释这两种聊天，以及项目在其中的位置。

## 与 Molfar 的聊天

这是你和智能体之间关于应用、文件和设置的对话。它们位于智能体页面的侧边栏中。“New chat”会在你当前所在的项目中开始一个聊天（按钮上会写明是哪个项目）；它下面的“New chat without a project”会开始一个不属于任何项目的聊天。搜索框可以找到旧聊天。聊天的菜单里有 Rename、Move to project、Archive 和 Delete，点击顶部当前打开聊天的标题也可以重命名；已归档的聊天位于 Archived 下。Delete 会先询问，删除后的 10 秒内，一条 Undo 提示可以把聊天找回来。你也可以把聊天拖到某个项目上。侧边栏可以折叠成一条细边，在手机上它是一个抽屉。

把鼠标悬停在消息上会出现按钮：回复上有 Copy 和 Refresh（重新提问），你自己的消息上有 Edit。Edit 和 Refresh 会删除这条消息及其之后的所有内容，然后从那里重新运行。它们不会撤销已经对应用所做的修改；要撤销，请使用 Undo（参见 [[molfar]]）。

## Roleplay 聊天

这些是你和角色之间的故事。它们位于 Roleplay 应用内部，有自己的列表、分支、滑动切换和记忆。它们与你和 Molfar 的聊天是分开的。它们如何运作，请看 Roleplay 指南：[[roleplay:index]]。

## 项目

项目把与 Molfar 的聊天归为一组，并为它们提供相同的上下文。项目包含：

- **Instructions**：Molfar 在项目中每个聊天开始时阅读的文本。
- **Memory** 和 **Skills**：为这个项目单独保留。
- **Files**：你放进来的图片和文本文件，聊天可以使用。Molfar 会看到文件列表，并读取他需要的内容。
- **Default model**：项目中新聊天开始时使用的模型，或者你自己的默认模型。

项目中的聊天会显示“Project context attached”。

项目有两类：

- **应用项目。** 每个已安装的应用都是一个项目，标记为 APP。它的设置里还有 Checkpoints。
- **自由项目。** 用 Projects 旁边的 + 创建：输入标题并按 Create，或者用 Import zip 导入别人给你的项目。可用于想法、研究，或不属于应用的插件。

## 在哪里找到项目

在侧边栏中点击一个项目，会显示它最近的聊天（“Show all”列出其余的），旁边的齿轮会打开它的设置。设置以卡片形式呈现：Instructions、Memory、Skills、Checkpoints（仅限应用）、Files、Default model 和 Chats，每张卡片都显示当前内容；点开卡片会打开它自己的窗口，Back 返回卡片列表。聊天标题上方的项目名称、⋯ 菜单中的“Project settings”，以及输入框上方的项目标签，都会打开同样的设置。在手机上，设置从屏幕底部打开。

## 它们的关系

项目是给 Molfar 的聊天用的上下文书架。它不是 Roleplay 故事，也不存放 Roleplay 聊天。在某个应用的项目里开始聊天，意味着 Molfar 了解这个应用自己的笔记和指令。这些词语在 [[glossary]] 中有解释。
