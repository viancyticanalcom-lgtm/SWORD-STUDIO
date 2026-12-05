const STORAGE_KEY = 'sword-studio.project.v1';

function createEmptyProject() {
  return {
    schema: 'sword-studio-project',
    schemaVersion: 1,
    name: 'Proyecto sin título',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    characters: [],\n    character: { morphs: {} },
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

  setCharacterState(morphs) {\n    this.project.character = { ...(this.project.character || {}), morphs: { ...morphs } };\n    this.touch();\n  }\n\n  setSceneAsset(file) {
    this.project.scene.asset = file ? {
      name: file.name,
      format: file.format,
      size: file.size,
      importedAt: new Date().toISOString()
    } : null;
    this.touch();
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
      this.project = { ...createEmptyProject(), ...data };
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
    link.click();
    URL.revokeObjectURL(url);
  }
}
