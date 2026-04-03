import type { Preset } from "../../core/presets/preset.types.js";
import type { Task } from "../../core/tasks/task.types.js";
import type { TaskEvent } from "../../core/tasks/task-events.js";
import type { DoctorSnapshot } from "../shared/desktop-api.js";

const state: {
  doctor?: DoctorSnapshot;
  presets: Preset[];
  selectedInputPaths: string[];
  activeTask?: Task;
} = {
  presets: [],
  selectedInputPaths: []
};

async function bootstrap(): Promise<void> {
  bindControls();

  const [doctor, presets, tasks] = await Promise.all([
    window.desktopApi.getDoctorSnapshot(),
    window.desktopApi.listPresets(),
    window.desktopApi.listTasks()
  ]);

  state.doctor = doctor;
  state.presets = presets;
  state.activeTask = tasks.at(-1);

  renderDoctor(doctor);
  renderRuntimeStatus(doctor);
  renderPresets(presets);
  renderPresetSelect(presets);
  renderSelectedFiles();
  renderTaskFeedback();

  window.desktopApi.onTaskEvent((event) => {
    handleTaskEvent(event);
  });
}

function bindControls(): void {
  queryButton("#pick-files-btn").addEventListener("click", async () => {
    state.selectedInputPaths = await window.desktopApi.pickFiles();
    renderSelectedFiles();
  });

  queryButton("#pick-folder-btn").addEventListener("click", async () => {
    const folder = await window.desktopApi.pickFolder();
    if (!folder) return;
    state.selectedInputPaths = [folder];
    renderSelectedFiles(true);
  });

  queryButton("#create-task-btn").addEventListener("click", async () => {
    const task = await createTaskFromForm();
    if (!task) return;
    state.activeTask = task;
    renderTaskFeedback();
    pushEvent(`Task created: ${task.id}`);
  });

  queryButton("#run-task-btn").addEventListener("click", async () => {
    if (!state.activeTask) {
      pushEvent("No active task to run.");
      return;
    }
    const task = await window.desktopApi.runTask(state.activeTask.id);
    state.activeTask = task;
    renderTaskFeedback();
  });

  queryButton("#cancel-task-btn").addEventListener("click", async () => {
    if (!state.activeTask) {
      pushEvent("No active task to cancel.");
      return;
    }
    await window.desktopApi.cancelTask(state.activeTask.id);
    pushEvent(`Cancellation requested: ${state.activeTask.id}`);
  });
}

async function createTaskFromForm(): Promise<Task | undefined> {
  if (state.selectedInputPaths.length === 0) {
    pushEvent("Select at least one input file or folder first.");
    return undefined;
  }

  const outputFormat = querySelect("#format-select").value as "mp3" | "wav" | "mp4";
  const presetId = querySelect("#preset-select").value;
  const preset = state.presets.find((item) => item.id === presetId);

  if (!preset) {
    pushEvent("Choose a preset before creating the task.");
    return undefined;
  }

  return window.desktopApi.createTask({
    name: `desktop-${outputFormat}-${Date.now()}`,
    outputFormat,
    params: preset.params,
    inputPaths: state.selectedInputPaths,
    concurrency: state.doctor?.defaultConcurrency ?? 3,
    presetId
  });
}

function handleTaskEvent(event: TaskEvent): void {
  if (event.type === "task-updated") {
    if (state.activeTask?.id === event.task.id) {
      state.activeTask = event.task;
      renderTaskFeedback();
    }
    pushEvent(`Task ${event.task.id}: ${event.task.status}`);
    return;
  }

  if (state.activeTask?.id === event.taskId) {
    state.activeTask = updateTaskFile(state.activeTask, event);
    renderTaskFeedback();
  }
  pushEvent(`File ${event.file.id}: ${event.file.status} ${event.file.progress}%`);
}

function updateTaskFile(task: Task, event: Extract<TaskEvent, { type: "file-updated" }>): Task {
  return {
    ...task,
    files: task.files.map((file) => (file.id === event.file.id ? event.file : file))
  };
}

function renderDoctor(doctor: DoctorSnapshot): void {
  const el = document.querySelector<HTMLPreElement>("#doctor-output");
  if (!el) return;
  el.textContent = JSON.stringify(doctor, null, 2);
}

function renderRuntimeStatus(doctor: DoctorSnapshot): void {
  const el = document.querySelector<HTMLDivElement>("#runtime-status");
  if (!el) return;

  const statuses = [
    { label: "FFmpeg", ready: doctor.ffmpegReady },
    { label: "FFprobe", ready: doctor.ffprobeReady },
    { label: "Font", ready: doctor.fontReady }
  ];

  el.innerHTML = statuses
    .map(
      (item) =>
        `<div class="status-pill ${item.ready ? "ok" : "bad"}"><span>${item.label}</span><strong>${
          item.ready ? "Ready" : "Missing"
        }</strong></div>`
    )
    .join("");
}

function renderPresets(presets: Preset[]): void {
  const el = document.querySelector<HTMLDivElement>("#preset-list");
  if (!el) return;

  el.innerHTML = presets
    .map(
      (preset) => `
        <div class="preset-card">
          <div class="preset-name">${preset.name}</div>
          <div class="preset-meta">
            <span>${preset.scope}</span>
            <span>${preset.isBuiltIn ? "Built-in" : "Custom"}</span>
          </div>
        </div>
      `
    )
    .join("");
}

function renderPresetSelect(presets: Preset[]): void {
  const select = querySelect("#preset-select");
  select.innerHTML = presets.map((preset) => `<option value="${preset.id}">${preset.name}</option>`).join("");
}

function renderSelectedFiles(isFolder = false): void {
  const el = document.querySelector<HTMLDivElement>("#selected-files");
  if (!el) return;

  if (state.selectedInputPaths.length === 0) {
    el.textContent = "还没有选择任何输入文件。";
    return;
  }

  el.innerHTML = state.selectedInputPaths
    .map((filePath) => `<div class="selected-item">${isFolder ? "目录" : "输入"}: ${filePath}</div>`)
    .join("");
}

function renderTaskFeedback(): void {
  const el = document.querySelector<HTMLDivElement>("#task-feedback");
  if (!el) return;

  const task = state.activeTask;
  if (!task) {
    el.textContent = "任务还未创建。";
    return;
  }

  const lines = [
    `任务 ID: ${task.id}`,
    `状态: ${task.status}`,
    `输出目录: ${task.outputDir}`,
    `总数: ${task.summary.total} / 完成: ${task.summary.completed} / 失败: ${task.summary.failed} / 跳过: ${task.summary.skipped} / 取消: ${task.summary.cancelled}`
  ];

  const fileLines = task.files
    .slice(0, 8)
    .map((file) => `${file.status.padEnd(9, " ")} ${String(file.progress).padStart(3, " ")}% ${file.inputPath}`);

  el.innerHTML = [...lines, ...fileLines].map((line) => `<div>${escapeHtml(line)}</div>`).join("");
}

function pushEvent(message: string): void {
  const el = document.querySelector<HTMLDivElement>("#event-log");
  if (!el) return;

  const line = `<div class="event-line">${escapeHtml(new Date().toLocaleTimeString())}  ${escapeHtml(message)}</div>`;
  el.innerHTML = line + el.innerHTML;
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
  const el = document.querySelector<HTMLPreElement>("#doctor-output");
  if (el) {
    el.textContent = `Renderer bootstrap failed:\n${message}`;
  }
});
