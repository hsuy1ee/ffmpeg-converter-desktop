[中文](./README.md) | [English](./README.en.md)

# FFmpeg Converter Desktop

FFmpeg Converter Desktop is a local Windows media format converter built on top of `ffmpeg` and `ffprobe`. It provides batch task handling, presets, command preview, theme switching, and a desktop GUI.

## Features

- Audio and video format conversion
- Batch import for files and folders
- Input format detection with mixed-format hints
- Output format and preset linkage
- Task list, file list, and command preview
- Overall task progress display
- Light, dark, and follow-system theme modes
- Random hero text from placeholder data
- Windows installer packaging

## Use Cases

- Batch conversion for common audio and video formats
- Converting multiple input files into one target format
- Managing FFmpeg tasks through a desktop interface
- Running a local media processing tool on Windows

## Project Structure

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

## Requirements

- Windows
- Node.js 20 or newer
- Local `ffmpeg.exe`
- Local `ffprobe.exe`

## Quick Start

1. Install dependencies:

```bash
npm install
```

2. Prepare local dependencies in the following layout:

```text
ffmpeg/ffmpeg.exe
ffmpeg/ffprobe.exe
font/LXGWWenKai-Regular.ttf
app-data/placeholders.json
```

3. Run typecheck:

```bash
npm run typecheck
```

4. Start the desktop app:

```bash
npm run dev:desktop
```

## Available Commands

Start the desktop app in development:

```bash
npm run dev:desktop
```

Run the CLI doctor command:

```bash
npm run dev -- doctor
```

List built-in presets:

```bash
npm run dev -- presets
```

Build the Windows installer:

```bash
npm run pack:win
```

## Packaging as EXE

Run the following command to build the Windows installer:

```bash
npm run pack:win
```

Build outputs are generated in:

- `release/FFmpeg-Converter-Setup-0.1.0.exe`
- `release/win-unpacked/`

Notes:

- `FFmpeg-Converter-Setup-0.1.0.exe` is the installer build
- `release/win-unpacked/FFmpeg Converter Desktop.exe` can be launched directly without installation

For the unpacked build, the whole `win-unpacked` directory must stay together. Copying only the single `.exe` file is not enough.

## Resource Notes

- Executables under `ffmpeg/` are not committed to GitHub
- The font file under `font/` is not committed to GitHub
- `app-data/placeholders.json` is used for random hero text
- `.runtime/`, `dist/`, `release/`, and `output/` are generated runtime or build artifacts and are excluded from version control

## Notes

- The project currently targets Windows desktop only
- `ffplay.exe` is not included in packaging
- The app cannot run completely without `ffmpeg.exe`, `ffprobe.exe`, and the required font file
- The installer is currently unsigned, so Windows may show a security warning
