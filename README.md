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

- Windows
- Node.js 20 或更高版本
- 本地可用的 `ffmpeg.exe`
- 本地可用的 `ffprobe.exe`

## 快速开始

1. 安装依赖：

```bash
npm install
```

2. 按以下目录准备本地依赖：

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

## 打包为 EXE

执行以下命令后可生成 Windows 安装包：

```bash
npm run pack:win
```

打包成功后，产物位于：

- `release/FFmpeg-Converter-Setup-0.1.0.exe`
- `release/win-unpacked/`

其中：

- `FFmpeg-Converter-Setup-0.1.0.exe` 为安装包版本
- `release/win-unpacked/FFmpeg Converter Desktop.exe` 为可直接双击启动的免安装目录版

免安装目录版需要保留整个 `win-unpacked` 目录，不能只单独拷贝一个 `.exe` 文件。

## 资源说明

- `ffmpeg/` 目录中的可执行文件不会提交到 GitHub
- `font/` 目录中的字体文件不会提交到 GitHub
- `app-data/placeholders.json` 用于顶部随机占位文案
- `.runtime/`、`dist/`、`release/`、`output/` 为运行或构建产物，不进入版本库

## 注意事项

- 当前项目仅面向 Windows 桌面环境
- 打包时默认不包含 `ffplay.exe`
- 若缺少 `ffmpeg.exe`、`ffprobe.exe` 或字体文件，应用将无法完整运行
- 安装包未配置代码签名，Windows 可能出现安全提示
