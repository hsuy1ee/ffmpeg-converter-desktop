import { contextBridge, ipcRenderer } from "electron";

import { DesktopApi } from "./shared/desktop-api.js";
import { TaskEvent } from "../core/tasks/task-events.js";

const desktopApi: DesktopApi = {
  async getDoctorSnapshot() {
    return ipcRenderer.invoke("desktop:get-doctor-snapshot");
  },
  async listPresets() {
    return ipcRenderer.invoke("desktop:list-presets");
  },
  async pickFiles() {
    return ipcRenderer.invoke("desktop:pick-files");
  },
  async pickFolder() {
    return ipcRenderer.invoke("desktop:pick-folder");
  },
  async createTask(input) {
    return ipcRenderer.invoke("desktop:create-task", input);
  },
  async listTasks() {
    return ipcRenderer.invoke("desktop:list-tasks");
  },
  async runTask(taskId) {
    return ipcRenderer.invoke("desktop:run-task", taskId);
  },
  async cancelTask(taskId) {
    await ipcRenderer.invoke("desktop:cancel-task", taskId);
  },
  async retryFailedFiles(taskId) {
    return ipcRenderer.invoke("desktop:retry-failed-files", taskId);
  },
  onTaskEvent(listener) {
    const wrapped = (_event: Electron.IpcRendererEvent, payload: TaskEvent) => {
      listener(payload);
    };
    ipcRenderer.on("desktop:task-event", wrapped);
    return () => {
      ipcRenderer.removeListener("desktop:task-event", wrapped);
    };
  }
};

contextBridge.exposeInMainWorld("desktopApi", desktopApi);
