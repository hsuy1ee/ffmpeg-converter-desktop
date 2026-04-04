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

- Windows 10/11 (64-bit)

## Distribution

- End users: download the Windows installer or portable build from GitHub `Releases`
- Developers: clone the repository and follow the "Development" section below

## Quick Start

1. Open the GitHub `Releases` page and download the latest version
2. Installer build: run `FFmpeg-Converter-Setup-x.y.z.exe`
3. Portable build: extract `win-unpacked` and launch `FFmpeg Converter Desktop.exe`

Notes:

- Keep the entire `win-unpacked` folder together; copying only the `.exe` file is not enough
- The app uses the bundled FFmpeg resources in the installation or application directory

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

## Development

1. Install dependencies:

```bash
npm install
```

2. Prepare the runtime assets in this layout:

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

## Packaging as EXE

Run the following command to build the Windows installer:

```bash
npm run pack:win
```

Build outputs are generated in:

- `release/FFmpeg-Converter-Setup-x.y.z.exe`
- `release/win-unpacked/`

Notes:

- `FFmpeg-Converter-Setup-x.y.z.exe` is the installer build
- `release/win-unpacked/FFmpeg Converter Desktop.exe` can be launched directly without installation

For the unpacked build, the whole `win-unpacked` directory must stay together. Copying only the single `.exe` file is not enough.

## Resource Notes

- `ffmpeg/`: FFmpeg executables required by the application
- `font/`: font assets used by the desktop interface
- `app-data/placeholders.json`: source data for the rotating header text
- `release/`: packaged installer and portable build output
- `dist/`, `output/`, and `.runtime/`: generated build or runtime directories

## Notes

- The current release targets Windows desktop only
- The installer is unsigned, so Windows may display a security prompt on first launch
- For the portable build, keep the directory structure intact before launching
- The app requires `ffmpeg.exe`, `ffprobe.exe`, and the bundled resource files to run correctly
