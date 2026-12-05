// Runtime morph-target editor for imported glTF/GLB characters.
// It only exposes morphs that actually exist on the loaded model.
export class CharacterEditor {
  constructor(container, onChange = () => {}) {
    this.container = container;
    this.onChange = onChange;
    this.meshes = [];
    this.values = {};
    this.controls = new Map();
  }

  attach(root, savedValues = {}) {
    this.meshes = [];
    root.traverse(object => {
      if (object.isMesh && object.morphTargetDictionary && object.morphTargetInfluences) {
        this.meshes.push(object);
      }
    });
    this.values = { ...savedValues };
    this.controls.clear();
    this.render();
    this.applyAll();
  }

  names() {
    const names = new Set();
    for (const mesh of this.meshes) {
      for (const name of Object.keys(mesh.morphTargetDictionary)) names.add(name);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }

  set(name, value) {
    const next = Math.max(0, Math.min(1, Number(value) || 0));
    this.values[name] = next;
    for (const mesh of this.meshes) {
      const index = mesh.morphTargetDictionary?.[name];
      if (index !== undefined) mesh.morphTargetInfluences[index] = next;
    }
    const control = this.controls.get(name);
    if (control) {
      control.input.value = String(next);
      control.value.textContent = next.toFixed(2);
    }
    this.onChange(this.snapshot());
  }

  applyAll() {
    for (const [name, value] of Object.entries(this.values)) this.set(name, value);
  }

  snapshot() {
    return { ...this.values };
  }

  render() {
    this.container.replaceChildren();
    const names = this.names();
    if (!names.length) {
      const note = document.createElement('p');
      note.className = 'editor-empty-note';
      note.textContent = 'Este modelo no contiene morph targets editables.';
      this.container.append(note);
      return;
    }

    const intro = document.createElement('p');
    intro.className = 'editor-note';
    intro.textContent = names.length + ' deformaciones disponibles en el modelo importado.';
    this.container.append(intro);

    const filter = document.createElement('input');
    filter.className = 'morph-filter';
    filter.type = 'search';
    filter.placeholder = 'Filtrar deformaciones…';
    filter.setAttribute('aria-label', 'Filtrar deformaciones');
    this.container.append(filter);

    const list = document.createElement('div');
    list.className = 'morph-list';
    this.container.append(list);

    const rows = [];
    for (const name of names) {
      const row = document.createElement('label');
      row.className = 'morph-row';
      const heading = document.createElement('span');
      heading.className = 'morph-heading';
      const title = document.createElement('span');
      title.textContent = name.replaceAll('_', ' ');
      const value = document.createElement('output');
      value.textContent = (this.values[name] ?? 0).toFixed(2);
      heading.append(title, value);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '1';
      input.step = '0.01';
      input.value = String(this.values[name] ?? 0);
      input.addEventListener('input', () => this.set(name, input.value));
      row.append(heading, input);
      list.append(row);
      this.controls.set(name, { input, value, row });
      rows.push({ name, row });
    }

    filter.addEventListener('input', () => {
      const query = filter.value.trim().toLocaleLowerCase();
      for (const item of rows) item.row.hidden = !item.name.toLocaleLowerCase().includes(query);
    });
  }
}
