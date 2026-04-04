[中文](./README.md) | [English](./README.en.md)

# FFmpeg Converter Desktop

FFmpeg Converter Desktop 是一个面向 Windows 的本地音视频格式转换工具。应用基于 `ffmpeg` 和 `ffprobe` 构建，提供批量任务、预设、命令预览、亮暗主题和桌面端图形界面。

## 功能特性

- 支持音频和视频文件的格式转换
- 支持批量导入文件或文件夹
- 支持输入格式识别和多格式混合导入提示
- 支持输出格式与预设联动
- 支持任务列表、文件列表和命令预览
- 支持总任务进度展示
- 支持亮色、暗色、跟随系统三种主题模式
- 支持顶部占位文案随机显示
- 支持 Windows 安装包打包

## 适用场景

- 批量处理常见音频格式和视频格式
- 将多个输入文件统一转换为同一种目标格式
- 希望通过桌面界面管理 FFmpeg 转换任务
- 在 Windows 环境下使用本地媒体处理工具

## 项目结构

```text
.
|-- app-data/
|   `-- placeholders.json
|-- ffmpeg/
|   |-- ffmpeg.exe
|   `-- ffprobe.exe
|-- font/
|   `-- LXGWWenKai-Regular.ttf
|-- src/
|   |-- app/
|   |-- core/
|   |-- desktop/
|   `-- services/
|-- package.json
|-- tsconfig.json
|-- README.md
`-- README.en.md
```

## 环境要求

- Windows 10/11（64 位）

## 获取方式

- 普通使用：直接从 GitHub `Releases` 下载 Windows 安装包或免安装版
- 二次开发：克隆仓库后按下方“开发启动”步骤运行项目

## 快速开始

1. 打开 GitHub `Releases` 页面，下载最新版本
2. 安装包版：运行 `FFmpeg-Converter-Setup-x.y.z.exe` 完成安装
3. 免安装版：解压 `win-unpacked` 后，双击 `FFmpeg Converter Desktop.exe` 启动

说明：

- 免安装版需要保留整个 `win-unpacked` 目录，不能只单独拷贝其中的 `.exe` 文件
- 应用运行时会使用安装目录或程序目录中的 `ffmpeg` 资源，无需额外手动配置命令行环境

## 可用命令

开发态桌面启动：

```bash
npm run dev:desktop
```

CLI 环境检查：

```bash
npm run dev -- doctor
```

查看内置预设：

```bash
npm run dev -- presets
```

Windows 安装包打包：

```bash
npm run pack:win
```

## 开发启动

1. 安装依赖：

```bash
npm install
```

2. 按以下目录准备运行资源：

```text
ffmpeg/ffmpeg.exe
ffmpeg/ffprobe.exe
font/LXGWWenKai-Regular.ttf
app-data/placeholders.json
```

3. 进行类型检查：

```bash
npm run typecheck
```

4. 启动桌面程序：

```bash
npm run dev:desktop
```

## 打包为 EXE

执行以下命令后可生成 Windows 安装包：

```bash
npm run pack:win
```

打包成功后，产物位于：

- `release/FFmpeg-Converter-Setup-x.y.z.exe`
- `release/win-unpacked/`

其中：

- `FFmpeg-Converter-Setup-x.y.z.exe` 为安装包版本
- `release/win-unpacked/FFmpeg Converter Desktop.exe` 为可直接双击启动的免安装目录版

免安装目录版需要保留整个 `win-unpacked` 目录，不能只单独拷贝一个 `.exe` 文件。

## 资源说明

- `ffmpeg/`：应用运行所需的 FFmpeg 可执行文件
- `font/`：界面显示所需字体资源
- `app-data/placeholders.json`：首页顶部文案数据
- `release/`：打包后的安装包与免安装版输出目录
- `dist/`、`output/`、`.runtime/`：构建或运行过程中生成的目录

## 注意事项

- 当前版本仅支持 Windows 桌面环境
- 安装包未进行代码签名，首次运行时 Windows 可能显示安全提示
- 免安装版请保持目录结构完整后再启动
- 若运行目录缺少 `ffmpeg.exe`、`ffprobe.exe` 或必要资源文件，应用将无法正常工作
