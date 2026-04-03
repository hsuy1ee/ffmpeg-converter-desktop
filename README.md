# FFmpeg Converter App Scaffold

This project contains the local logic-layer scaffold for the Windows FFmpeg format converter.

## Available commands

```bash
npm run dev -- doctor
npm run build
npm run start -- doctor
```

## Current scope

- Runtime path bootstrap
- FFmpeg and FFprobe dependency checks
- Domain types for tasks, probe data, presets, logs
- Command preview generation
- Task manager skeleton with bounded concurrency
- JSON log and preset storage

## Local dependency layout

```text
ffmpeg/ffmpeg.exe
ffmpeg/ffprobe.exe
font/LXGWWenKai-Regular.ttf
```
