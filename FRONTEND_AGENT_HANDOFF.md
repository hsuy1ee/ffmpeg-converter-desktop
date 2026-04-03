# 前端 Agent 对接说明 v0.1

本文件用于约束前端/UI 实现与程序逻辑层的对齐方式。前端 Agent 应以本文件为基础实现目录结构和交互，不直接侵入底层命令执行逻辑。

## 1. 对接原则

1. 前端只消费逻辑层暴露的数据和动作
2. 前端不直接拼接 `ffmpeg` 命令
3. 前端不直接读取媒体文件元信息源命令
4. 所有执行状态以逻辑层状态机为准
5. UI 可以重做，但数据模型字段名需尽量稳定

## 2. 推荐项目目录结构

```text
src/
  app/
    bootstrap/
    config/
  core/
    tasks/
    media/
    presets/
    commands/
    logs/
  services/
    ffmpeg/
    ffprobe/
    storage/
  ui/
    pages/
    components/
    sections/
    styles/
    assets/
      fonts/
```

目录职责：

- `app/`：应用启动、配置加载、依赖路径校验
- `core/`：业务模型与纯逻辑
- `services/`：外部进程、文件系统、持久化
- `ui/`：页面、组件、样式、字体资源

## 3. 逻辑层应提供的核心对象

### 3.1 Task

字段建议：

- `id`
- `name`
- `outputFormat`
- `outputDir`
- `presetId`
- `concurrency`
- `status`
- `createdAt`
- `startedAt`
- `finishedAt`
- `summary`

### 3.2 TaskFile

字段建议：

- `id`
- `taskId`
- `inputPath`
- `outputPath`
- `mediaType`
- `probeInfo`
- `status`
- `progress`
- `error`
- `commandPreview`

### 3.3 ProbeInfo

字段建议：

- `container`
- `duration`
- `videoCodec`
- `audioCodec`
- `bitrate`
- `sampleRate`
- `channels`
- `resolution`
- `frameRate`

### 3.4 Preset

字段建议：

- `id`
- `name`
- `scope`
- `params`
- `isBuiltIn`

## 4. 前端必须消费的状态

任务级状态：

- `pending`
- `running`
- `completed`
- `failed`
- `cancelled`

文件级状态：

- `pending`
- `probing`
- `ready`
- `running`
- `completed`
- `failed`
- `skipped`
- `cancelled`

## 5. 前端需要的动作接口

前端应假定逻辑层会提供以下动作：

1. `createTask`
2. `addFilesToTask`
3. `addFolderToTask`
4. `removeFileFromTask`
5. `probeTaskFiles`
6. `updateTaskParams`
7. `applyPreset`
8. `savePreset`
9. `startTask`
10. `cancelTask`
11. `retryFailedFiles`
12. `getCommandPreview`
13. `listTaskLogs`

## 6. 前端布局建议

### 页面主结构

1. 左侧任务面板
2. 中部文件表格
3. 右侧参数与命令面板
4. 顶部操作栏
5. 底部执行摘要

### 组件建议

1. TaskCard
2. TaskToolbar
3. FileTable
4. ProbeInfoPanel
5. ParamEditor
6. PresetSelector
7. CommandPreview
8. StatusBadge
9. LogDrawer

## 7. 视觉要求

1. 使用本地字体 `./font/LXGWWenKai-Regular.ttf`
2. 强调专业工具感，不做轻飘飘的玩具风格
3. 列表密度可偏高，但要保证可读性
4. 状态颜色要稳定一致
5. 错误态必须醒目，但不刺眼
6. 参数说明要用术语 + 解释同时出现

## 8. 前后端边界

这里的“前后端”指 UI 层与程序逻辑层边界。

前端负责：

1. 呈现状态
2. 收集用户输入
3. 渲染命令预览
4. 呈现日志摘要

逻辑层负责：

1. 参数校验
2. 文件探测
3. 命令生成
4. 任务调度
5. 进程取消
6. 日志写入

## 9. 联调要求

1. 前端不得自行推断转换是否成功
2. 前端不得自行生成输出路径
3. 前端不得缓存旧的命令预览覆盖最新结果
4. 前端所有状态展示必须基于逻辑层返回值

## 10. 结论

UI Agent 可以自由发挥视觉和交互，但不能破坏逻辑层已经定义的任务模型、状态模型、动作接口和目录边界。程序逻辑层是优先级更高的基线。
