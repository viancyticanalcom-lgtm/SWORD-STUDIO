const STORAGE_KEY = 'sword-studio.project.v1';

function createEmptyProject() {
  return {
    schema: 'sword-studio-project',
    schemaVersion: 1,
    name: 'Proyecto sin título',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    characters: [],
    character: { morphs: {} },
    modelState: null,
    scene: { asset: null, camera: { position: [4.2, 2.7, 5.2], target: [0, 1, 0] } },
    notes: []
  };
}

export class ProjectStore {
  constructor() {
    this.project = createEmptyProject();
    this.loadLocal();
  }

  snapshot() {
    return structuredClone(this.project);
  }

  setCharacterState(morphs) {
    this.project.character = { ...(this.project.character || {}), morphs: { ...morphs } };
    this.touch();
    this.saveLocal();
  }

  setHumanConfig(config) {
    this.project.character = { ...(this.project.character || {}), humanConfig: structuredClone(config) };
    this.touch();
    this.saveLocal();
  }

  setRigPose(pose) {
    this.project.character = { ...(this.project.character || {}), rigPose: structuredClone(pose || {}) };
    this.touch();
    this.saveLocal();
  }

  setModelState(state) {
    this.project.modelState = state ? structuredClone(state) : null;
    this.touch();
    this.saveLocal();
  }

  setSceneAsset(file) {
    this.project.scene.asset = file ? {
      name: file.name,
      format: file.format,
      size: file.size,
      source: file.source || null,
      license: file.license || null,
      triangles: file.triangles || null,
      importedAt: new Date().toISOString()
    } : null;
    this.touch();
    this.saveLocal();
  }

  touch() {
    this.project.updatedAt = new Date().toISOString();
  }

  saveLocal() {
    this.touch();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.project));
      return true;
    } catch (error) {
      console.error('Project save failed:', error);
      return false;
    }
  }

  loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (data?.schema !== 'sword-studio-project' || data.schemaVersion !== 1) return false;
      this.project = { ...createEmptyProject(), ...data, character: { morphs: {}, ...(data.character || {}) }, scene: { ...createEmptyProject().scene, ...(data.scene || {}) } };
      return true;
    } catch (error) {
      console.error('Project restore failed:', error);
      return false;
    }
  }

  importDocument(data) {
    if (!data || data.schema !== 'sword-studio-project' || data.schemaVersion !== 1) {
      throw new Error('El archivo no es un proyecto SWORD STUDIO compatible.');
    }
    this.project = { ...createEmptyProject(), ...data };
    this.touch();
    this.saveLocal();
    return this.snapshot();
  }

  download() {
    this.touch();
    const blob = new Blob([JSON.stringify(this.project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sword-studio-project.sword.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
