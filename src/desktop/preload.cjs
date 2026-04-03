const { contextBridge, ipcRenderer } = require("electron");

const desktopApi = {
  getDoctorSnapshot() {
    return ipcRenderer.invoke("desktop:get-doctor-snapshot");
  },
  getHeroText() {
    return ipcRenderer.invoke("desktop:get-hero-text");
  },
  listPresets() {
    return ipcRenderer.invoke("desktop:list-presets");
  },
  pickFiles() {
    return ipcRenderer.invoke("desktop:pick-files");
  },
  pickFolder() {
    return ipcRenderer.invoke("desktop:pick-folder");
  },
  inspectInputSources(inputPaths) {
    return ipcRenderer.invoke("desktop:inspect-input-sources", inputPaths);
  },
  createTask(input) {
    return ipcRenderer.invoke("desktop:create-task", input);
  },
  listTasks() {
    return ipcRenderer.invoke("desktop:list-tasks");
  },
  runTask(taskId) {
    return ipcRenderer.invoke("desktop:run-task", taskId);
  },
  cancelTask(taskId) {
    return ipcRenderer.invoke("desktop:cancel-task", taskId);
  },
  retryFailedFiles(taskId) {
    return ipcRenderer.invoke("desktop:retry-failed-files", taskId);
  },
  onTaskEvent(listener) {
    const wrapped = (_event, payload) => {
      listener(payload);
    };
    ipcRenderer.on("desktop:task-event", wrapped);
    return () => {
      ipcRenderer.removeListener("desktop:task-event", wrapped);
    };
  }
};

contextBridge.exposeInMainWorld("desktopApi", desktopApi);
