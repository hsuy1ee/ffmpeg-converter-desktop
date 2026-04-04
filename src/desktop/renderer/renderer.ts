import type { Preset } from "../../core/presets/preset.types.js";
import type { Task } from "../../core/tasks/task.types.js";
import type { TaskEvent } from "../../core/tasks/task-events.js";
import type { DoctorSnapshot, InputInspection, OutputDirectoryState, ThemeMode, ThemeState } from "../shared/desktop-api.js";

const initialTheme = window.desktopBootstrap?.initialTheme;
const initialOutputDirectory = window.desktopBootstrap?.initialOutputDirectory;

const state: {
  doctor?: DoctorSnapshot;
  theme?: ThemeState;
  outputDirectory?: OutputDirectoryState;
  presets: Preset[];
  selectedInputPaths: string[];
  tasks: Task[];
  activeTaskId?: string;
  activeFileId?: string;
  selectionMode: "files" | "folder";
  inputInspection?: InputInspection;
  heroText: string;
} = {
  theme: initialTheme,
  outputDirectory: initialOutputDirectory,
  presets: [],
  selectedInputPaths: [],
  tasks: [],
  selectionMode: "files",
  heroText: ""
};

async function bootstrap(): Promise<void> {
  bindControls();

  applyTheme();

  const [doctor, presets, tasks, heroText, theme] = await Promise.all([
    window.desktopApi.getDoctorSnapshot(),
    window.desktopApi.listPresets(),
    window.desktopApi.listTasks(),
    window.desktopApi.getHeroText(),
    initialTheme ? Promise.resolve(initialTheme) : window.desktopApi.getThemeState()
  ]);

  state.doctor = doctor;
  state.theme = theme;
  state.outputDirectory = initialOutputDirectory ?? (await window.desktopApi.getOutputDirectoryState());
  state.presets = presets;
  state.tasks = tasks;
  state.activeTaskId = tasks.at(-1)?.id;
  state.heroText = heroText;

  applyTheme();
  renderHeroTitle();
  renderThemePicker();
  renderHeroSummary();
  renderSelectedFiles();
  renderOutputDirectory();
  renderInputFormat();
  renderPresetSelect();
  renderTaskList();
  renderSidebarSummary();
  renderTaskFeedback();
  renderTaskProgress();
  renderFileTable();
  renderTaskMeta();
  renderCommandPreview();
  renderActionState();

  window.desktopApi.onTaskEvent((event) => {
    handleTaskEvent(event);
  });

  window.desktopApi.onThemeStateChanged((themeState) => {
    state.theme = themeState;
    applyTheme();
    renderThemePicker();
  });
}

function bindControls(): void {
  queryButton("#theme-toggle-btn").addEventListener("click", (event) => {
    event.stopPropagation();
    toggleThemeMenu();
  });

  document.querySelectorAll<HTMLButtonElement>(".theme-option").forEach((button) => {
    button.addEventListener("click", async () => {
      const themeMode = button.dataset.themeMode as ThemeMode | undefined;
      if (!themeMode) return;
      state.theme = await window.desktopApi.setThemeMode(themeMode);
      applyTheme();
      renderThemePicker();
      closeThemeMenu();
    });
  });

  document.addEventListener("click", () => {
    closeThemeMenu();
  });

  queryButton("#pick-files-btn").addEventListener("click", async () => {
    state.selectionMode = "files";
    state.selectedInputPaths = await window.desktopApi.pickFiles();
    state.inputInspection = await window.desktopApi.inspectInputSources(state.selectedInputPaths);
    renderSelectedFiles();
    renderInputFormat();
    renderPresetSelect();
    renderActionState();
  });

  queryButton("#pick-folder-btn").addEventListener("click", async () => {
    const folder = await window.desktopApi.pickFolder();
    if (!folder) return;
    state.selectionMode = "folder";
    state.selectedInputPaths = [folder];
    state.inputInspection = await window.desktopApi.inspectInputSources(state.selectedInputPaths);
    renderSelectedFiles();
    renderInputFormat();
    renderPresetSelect();
    renderActionState();
  });

  queryButton("#pick-output-dir-btn").addEventListener("click", async () => {
    const outputDirectory = await window.desktopApi.chooseOutputDirectory();
    if (!outputDirectory) return;
    state.outputDirectory = outputDirectory;
    renderOutputDirectory();
  });

  querySelect("#format-select").addEventListener("change", () => {
    renderPresetSelect();
  });

  queryButton("#create-task-btn").addEventListener("click", async () => {
    const task = await createTaskFromForm();
    if (!task) return;
    upsertTask(task);
    state.activeTaskId = task.id;
    state.activeFileId = task.files[0]?.id;
    renderHeroSummary();
    renderTaskList();
    renderSidebarSummary();
    renderTaskFeedback();
    renderTaskProgress();
    renderFileTable();
    renderTaskMeta();
    renderCommandPreview();
    renderActionState();
    pushEvent(`Task created: ${task.id}`);
  });

  queryButton("#run-task-btn").addEventListener("click", async () => {
    const activeTask = getActiveTask();
    if (!activeTask) {
      pushEvent("No active task to run.");
      return;
    }

    const task = await window.desktopApi.runTask(activeTask.id);
    upsertTask(task);
    renderHeroSummary();
    renderSidebarSummary();
    renderTaskFeedback();
    renderTaskProgress();
    renderTaskList();
    renderFileTable();
    renderTaskMeta();
    renderCommandPreview();
    renderActionState();
  });

  queryButton("#cancel-task-btn").addEventListener("click", async () => {
    const activeTask = getActiveTask();
    if (!activeTask) {
      pushEvent("No active task to cancel.");
      return;
    }

    await window.desktopApi.cancelTask(activeTask.id);
    pushEvent(`Cancellation requested: ${activeTask.id}`);
  });
}

function applyTheme(): void {
  const resolvedTheme = state.theme?.resolvedTheme;
  if (resolvedTheme) {
    document.documentElement.dataset.theme = resolvedTheme;
  }
}

function renderThemePicker(): void {
  const toggle = queryButton("#theme-toggle-btn");
  const current = state.theme ?? initialTheme ?? { themeMode: "system", resolvedTheme: "light" };
  const modeLabel = localizeThemeMode(current.themeMode);
  const resolvedLabel = current.resolvedTheme === "dark" ? "暗色" : "亮色";
  toggle.textContent = `主题：${modeLabel}${current.themeMode === "system" ? `（当前${resolvedLabel}）` : ""}`;

  document.querySelectorAll<HTMLButtonElement>(".theme-option").forEach((button) => {
    const selected = button.dataset.themeMode === current.themeMode;
    button.classList.toggle("selected", selected);
  });
}

function toggleThemeMenu(): void {
  const menu = queryElement("#theme-menu");
  const toggle = queryButton("#theme-toggle-btn");
  const opening = menu.classList.contains("hidden");
  menu.classList.toggle("hidden", !opening);
  toggle.setAttribute("aria-expanded", String(opening));
}

function closeThemeMenu(): void {
  const menu = queryElement("#theme-menu");
  const toggle = queryButton("#theme-toggle-btn");
  menu.classList.add("hidden");
  toggle.setAttribute("aria-expanded", "false");
}

async function createTaskFromForm(): Promise<Task | undefined> {
  if (state.selectedInputPaths.length === 0) {
    pushEvent("Select at least one input file or folder first.");
    return undefined;
  }

  const outputFormat = querySelect("#format-select").value as "mp3" | "wav" | "mp4";
  const presetId = querySelect("#preset-select").value;
  const preset = getFilteredPresets().find((item) => item.id === presetId);

  if (!preset) {
    pushEvent("Choose a preset before creating the task.");
    return undefined;
  }

  return window.desktopApi.createTask({
    name: createTaskDisplayName(outputFormat),
    outputFormat,
    params: preset.params,
    inputPaths: state.selectedInputPaths,
    concurrency: state.doctor?.defaultConcurrency ?? 3,
    presetId
  });
}

function handleTaskEvent(event: TaskEvent): void {
  if (event.type === "task-updated") {
    upsertTask(event.task);
    if (!state.activeTaskId) {
      state.activeTaskId = event.task.id;
    }
    renderHeroSummary();
    renderSidebarSummary();
    renderTaskList();
    if (state.activeTaskId === event.task.id) {
      renderTaskFeedback();
      renderTaskProgress();
      renderTaskMeta();
      renderActionState();
    }
    renderFileTable();
    renderCommandPreview();
    pushEvent(`任务 ${event.task.id}: ${localizeStatus(event.task.status)}`);
    return;
  }

  const updatedTask = state.tasks.find((task) => task.id === event.taskId);
  if (updatedTask) {
    upsertTask(updateTaskFile(updatedTask, event));
  }
  if (state.activeTaskId === event.taskId) {
    renderTaskFeedback();
    renderTaskProgress();
    renderFileTable();
    renderTaskMeta();
    renderCommandPreview();
  }
  pushEvent(`文件 ${event.file.id}: ${localizeStatus(event.file.status)}`);
}

function updateTaskFile(task: Task, event: Extract<TaskEvent, { type: "file-updated" }>): Task {
  return {
    ...task,
    files: task.files.map((file) => (file.id === event.file.id ? event.file : file))
  };
}

function upsertTask(task: Task): void {
  const index = state.tasks.findIndex((item) => item.id === task.id);
  if (index === -1) {
    state.tasks = [task, ...state.tasks];
    return;
  }
  state.tasks = state.tasks.map((item) => (item.id === task.id ? task : item));
}

function renderHeroTitle(): void {
  const el = document.querySelector<HTMLHeadingElement>("#hero-title");
  if (!el) return;
  el.textContent = state.heroText || "从这里开始，探索无限可能";
}

function renderHeroSummary(): void {
  const el = document.querySelector<HTMLDivElement>("#hero-summary");
  if (!el) return;

  const activeTask = getActiveTask();
  const lines = [
    { label: "当前任务", value: activeTask ? activeTask.name : "还没有创建" },
    { label: "任务数量", value: `${state.tasks.length}` },
    { label: "当前状态", value: activeTask ? localizeStatus(activeTask.status) : "空闲" }
  ];

  el.innerHTML = lines
    .map(
      (item) =>
        `<div class="summary-card"><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></div>`
    )
    .join("");
}

function renderSidebarSummary(): void {
  const el = document.querySelector<HTMLDivElement>("#sidebar-summary");
  if (!el) return;

  const total = state.tasks.length;
  const running = state.tasks.filter((task) => task.status === "running").length;
  const failed = state.tasks.filter((task) => task.status === "failed").length;

  el.innerHTML = [
    `<div class="summary-line"><strong>总任务</strong><span>${total}</span></div>`,
    `<div class="summary-line"><strong>运行中</strong><span>${running}</span></div>`,
    `<div class="summary-line"><strong>失败</strong><span>${failed}</span></div>`
  ].join("");
}

function renderPresetSelect(): void {
  const select = querySelect("#preset-select");
  const filtered = getFilteredPresets();
  select.innerHTML = filtered.map((preset) => `<option value="${preset.id}">${preset.name}</option>`).join("");
}

function renderSelectedFiles(): void {
  const el = document.querySelector<HTMLDivElement>("#selected-files");
  if (!el) return;

  if (state.selectedInputPaths.length === 0) {
    el.textContent = "文件还没来，等你把它们带过来。";
    return;
  }

  const intro =
    state.selectionMode === "folder"
      ? `目录已就位，共发现 ${state.inputInspection?.fileCount ?? 0} 个文件。`
      : `已选 ${state.inputInspection?.fileCount ?? state.selectedInputPaths.length} 个文件，准备开工。`;

  el.innerHTML =
    `<div class="selected-item">${escapeHtml(intro)}</div>` +
    state.selectedInputPaths
      .map((filePath) => `<div class="selected-item">${state.selectionMode === "folder" ? "目录" : "输入"}: ${filePath}</div>`)
      .join("");
}

function renderOutputDirectory(): void {
  const el = document.querySelector<HTMLDivElement>("#output-dir-field");
  if (!el) return;
  el.textContent = state.outputDirectory?.outputRootDir ?? "未设置";
}

function renderInputFormat(): void {
  const el = document.querySelector<HTMLDivElement>("#input-format-field");
  if (!el) return;
  el.textContent = state.inputInspection?.label ?? "未选择";
}

function renderTaskFeedback(): void {
  const el = document.querySelector<HTMLDivElement>("#task-feedback");
  if (!el) return;

  const task = getActiveTask();
  if (!task) {
    el.textContent = "任务还未创建。";
    return;
  }

  const lines = [
    `任务 ID: ${task.id}`,
    `状态: ${localizeStatus(task.status)}`,
    `输出目录: ${task.outputDir}`,
    `总数: ${task.summary.total} / 完成: ${task.summary.completed} / 失败: ${task.summary.failed} / 跳过: ${task.summary.skipped} / 取消: ${task.summary.cancelled}`
  ];

  el.innerHTML = lines.map((line) => `<div>${escapeHtml(line)}</div>`).join("");
}

function renderTaskProgress(): void {
  const fill = document.querySelector<HTMLDivElement>("#task-progress-fill");
  const label = document.querySelector<HTMLElement>("#task-progress-label");
  if (!fill || !label) return;

  const task = getActiveTask();
  const progress = task ? getTaskProgress(task) : 0;
  fill.style.width = `${progress}%`;
  label.textContent = `${progress}%`;
}

function renderTaskList(): void {
  const el = document.querySelector<HTMLDivElement>("#task-list");
  if (!el) return;

  if (state.tasks.length === 0) {
    el.innerHTML = `<div class="panel compact empty-task-list">还没有任务。先选择文件并创建任务。</div>`;
    return;
  }

  el.innerHTML = state.tasks
    .map((task) => {
      const active = task.id === state.activeTaskId ? " active" : "";
      return `
        <button class="task-card${active}" data-task-id="${task.id}">
          <div class="task-card-top">
            <span class="task-card-name">${escapeHtml(task.name)}</span>
            <span class="status-tag ${task.status}">${escapeHtml(localizeStatus(task.status))}</span>
          </div>
          <div class="task-card-meta">${escapeHtml(task.outputFormat)} · ${task.summary.total} files</div>
          <div class="task-card-meta">done ${task.summary.completed} · failed ${task.summary.failed}</div>
        </button>
      `;
    })
    .join("");

  el.querySelectorAll<HTMLButtonElement>(".task-card").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeTaskId = button.dataset.taskId;
      state.activeFileId = getActiveTask()?.files[0]?.id;
      renderHeroSummary();
      renderTaskList();
      renderSidebarSummary();
      renderTaskFeedback();
      renderTaskProgress();
      renderFileTable();
      renderTaskMeta();
      renderCommandPreview();
      renderActionState();
    });
  });
}

function renderFileTable(): void {
  const body = document.querySelector<HTMLTableSectionElement>("#file-table-body");
  if (!body) return;

  const task = getActiveTask();
  if (!task || task.files.length === 0) {
    body.innerHTML = `<tr><td colspan="4" class="empty-cell">还没有任务文件。</td></tr>`;
    return;
  }

  body.innerHTML = task.files
    .map((file) => {
      const active = file.id === state.activeFileId ? " active-row" : "";
      return `
        <tr class="file-row${active}" data-file-id="${file.id}">
          <td>
            <div class="file-name">${escapeHtml(getFileName(file.inputPath))}</div>
            <div class="file-sub">${escapeHtml(file.inputPath)}</div>
          </td>
          <td><span class="status-tag ${file.status}">${escapeHtml(localizeStatus(file.status))}</span></td>
          <td><div class="file-sub">${escapeHtml(file.outputPath)}</div></td>
          <td><div class="error-cell">${escapeHtml(file.error ?? "-")}</div></td>
        </tr>
      `;
    })
    .join("");

  body.querySelectorAll<HTMLTableRowElement>(".file-row").forEach((row) => {
    row.addEventListener("click", () => {
      state.activeFileId = row.dataset.fileId;
      renderFileTable();
      renderCommandPreview();
    });
  });
}

function renderTaskMeta(): void {
  const el = document.querySelector<HTMLDivElement>("#task-meta");
  if (!el) return;

  const task = getActiveTask();
  if (!task) {
    el.textContent = "还没有活动任务。";
    return;
  }

  const preset = task.presetId ? state.presets.find((item) => item.id === task.presetId) : undefined;

  el.innerHTML = [
    `<div><strong>任务名</strong> ${escapeHtml(task.name)}</div>`,
    `<div><strong>输出格式</strong> ${escapeHtml(task.outputFormat)}</div>`,
    `<div><strong>并发数</strong> ${task.concurrency}</div>`,
    `<div><strong>预设</strong> ${escapeHtml(preset?.name ?? task.presetId ?? "manual")}</div>`,
    `<div><strong>状态</strong> ${escapeHtml(localizeStatus(task.status))}</div>`
  ].join("");

  const params = document.querySelector<HTMLPreElement>("#params-output");
  if (params) {
    params.textContent = formatTaskParams(task);
  }
}

function renderCommandPreview(): void {
  const el = document.querySelector<HTMLPreElement>("#command-preview");
  if (!el) return;

  const task = getActiveTask();
  if (!task) {
    el.textContent = "等待命令预览...";
    return;
  }

  const file =
    task.files.find((item) => item.id === state.activeFileId) ??
    task.files.find((item) => Boolean(item.commandPreview)) ??
    task.files[0];

  el.textContent = file?.commandPreview ?? "当前文件还没有命令预览。";
}

function renderActionState(): void {
  const hasInput = state.selectedInputPaths.length > 0;
  const activeTask = getActiveTask();
  queryButton("#create-task-btn").disabled = !hasInput;
  queryButton("#run-task-btn").disabled = !activeTask || activeTask.status === "running";
  queryButton("#cancel-task-btn").disabled = !activeTask || activeTask.status !== "running";
}

function pushEvent(message: string): void {
  void message;
}

function getActiveTask(): Task | undefined {
  return state.tasks.find((task) => task.id === state.activeTaskId);
}

function getFilteredPresets(): Preset[] {
  const outputFormat = querySelect("#format-select").value as Task["outputFormat"];
  return state.presets.filter((preset) => preset.targetFormat === outputFormat);
}

function getTaskProgress(task: Task): number {
  if (task.files.length === 0) return 0;
  const total = task.files.reduce((sum, file) => sum + file.progress, 0);
  return Math.round(total / task.files.length);
}

function getFileName(filePath: string): string {
  const normalized = filePath.replaceAll("\\", "/");
  return normalized.slice(normalized.lastIndexOf("/") + 1);
}

function formatTaskParams(task: Task): string {
  if (task.params.kind === "audio") {
    const audio = task.params.audio;
    return [
      `预设类型：音频转换`,
      `编码器：${audio.codec ?? "未指定"}`,
      `码率：${audio.bitrateKbps ? `${audio.bitrateKbps} kbps` : "未指定"}`,
      `采样率：${audio.sampleRateHz ? `${audio.sampleRateHz} Hz` : "未指定"}`,
      `声道：${audio.channels ?? "未指定"}`
    ].join("\n");
  }

  const video = task.params.video;
  return [
    `预设类型：视频转换`,
    `视频编码器：${video.videoCodec ?? "未指定"}`,
    `分辨率：${video.width && video.height ? `${video.width}x${video.height}` : "未指定"}`,
    `帧率：${video.frameRate ?? "未指定"}`,
    `CRF：${video.crf ?? "未指定"}`,
    `音频编码器：${video.audioCodec ?? "未指定"}`,
    `音频码率：${video.audioBitrateKbps ? `${video.audioBitrateKbps} kbps` : "未指定"}`
  ].join("\n");
}

function localizeStatus(status: string): string {
  const labels: Record<string, string> = {
    pending: "待处理",
    probing: "探测中",
    ready: "已就绪",
    running: "转换中",
    completed: "已完成",
    failed: "失败",
    skipped: "已跳过",
    cancelled: "已取消"
  };

  return labels[status] ?? status;
}

function localizeThemeMode(themeMode: ThemeMode): string {
  const labels: Record<ThemeMode, string> = {
    system: "跟随系统",
    light: "亮色",
    dark: "暗色"
  };

  return labels[themeMode];
}

function createTaskDisplayName(outputFormat: "mp3" | "wav" | "mp4"): string {
  const time = new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
  return `${outputFormat.toUpperCase()} 转换任务 ${time}`;
}

function queryButton(selector: string): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>(selector);
  if (!el) throw new Error(`Missing button: ${selector}`);
  return el;
}

function querySelect(selector: string): HTMLSelectElement {
  const el = document.querySelector<HTMLSelectElement>(selector);
  if (!el) throw new Error(`Missing select: ${selector}`);
  return el;
}

function queryElement(selector: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

bootstrap().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  pushEvent(`Renderer bootstrap failed: ${message}`);
});
