/**
 * Read and safely retarget MakeHuman ASCII .proxy vertex references.
 * This is an offline preparation utility. It never treats a MakeHuman proxy
 * as a ready-to-use HumanForge module: a complete topology proxy is not a
 * detachable anatomical part, and source vertex indices are not interchangeable.
 */
export function parseMakeHumanProxy(source) {
  if (typeof source !== 'string' || !source.trim()) throw new TypeError('Falta el contenido ASCII del proxy MakeHuman.');
  const metadata = { name: '', baseMesh: '', objFile: '', license: '', tags: [] };
  const vertices = [];
  let section = '';
  for (const rawLine of source.split(/\\r?\\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      const comment = line.slice(1).trim();
      const match = comment.match(/^(author|license|homepage)\\s+(.+)$/i);
      if (match && match[1].toLowerCase() === 'license') metadata.license = match[2].trim();
      continue;
    }
    const words = line.split(/\\s+/);
    const key = words[0].toLowerCase();
    if (key === 'verts') { section = 'verts'; continue; }
    if (key === 'weights' || key === 'delete_verts') { section = key; continue; }
    if (key === 'name') { metadata.name = words.slice(1).join(' '); section = ''; continue; }
    if (key === 'basemesh') { metadata.baseMesh = words[1] || ''; section = ''; continue; }
    if (key === 'obj_file') { metadata.objFile = words[1] || ''; section = ''; continue; }
    if (key === 'tag') { metadata.tags.push(words.slice(1).join(' ').toLowerCase()); section = ''; continue; }
    if (section === 'verts') {
      if (!words.every(word => /^[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?$/i.test(word))) {
        section = '';
        continue;
      }
      const values = words.map(Number);
      if (values.length === 1) {
        const index = values[0];
        if (!Number.isInteger(index) || index < 0) throw new Error('Índice de referencia inválido en proxy.');
        vertices.push({ refs: [index], weights: [1], offset: [0, 0, 0] });
      } else {
        if (values.length < 6) throw new Error('Registro de vértice proxy incompleto.');
        const refs = values.slice(0, 3);
        const weights = values.slice(3, 6);
        const offset = values.length >= 9 ? values.slice(6, 9) : [0, 0, 0];
        if (refs.some(value => !Number.isInteger(value) || value < 0)
          || weights.some(value => !Number.isFinite(value) || value < 0)
          || Math.abs(weights.reduce((sum, value) => sum + value, 0) - 1) > 0.002
          || offset.some(value => !Number.isFinite(value))) {
          throw new Error('El proxy contiene referencias, pesos u offsets inválidos.');
        }
        vertices.push({ refs, weights, offset });
      }
    }
  }
  if (!vertices.length) throw new Error('El proxy no contiene una sección verts válida.');
  return { ...metadata, vertices, vertexCount: vertices.length,
    maxReference: Math.max(...vertices.flatMap(vertex => vertex.refs)) };
}

/**
 * Retarget the source reference indices through an explicit source-to-target
 * correspondence table. No nearest-index guessing is permitted.
 */
export function retargetMakeHumanProxy(proxy, sourceToTarget, targetVertexCount) {
  if (!proxy?.vertices?.length) throw new TypeError('Proxy analizado ausente.');
  if (!sourceToTarget || !Number.isInteger(targetVertexCount) || targetVertexCount < 1) {
    throw new TypeError('Se requiere una tabla explícita de correspondencia y el tamaño de la malla destino.');
  }
  const getTarget = index => Array.isArray(sourceToTarget)
    ? sourceToTarget[index]
    : sourceToTarget[index] ?? sourceToTarget[String(index)];
  const vertices = proxy.vertices.map((vertex, vertexIndex) => {
    const refs = vertex.refs.map(index => getTarget(index));
    if (refs.some(index => !Number.isInteger(index) || index < 0 || index >= targetVertexCount)) {
      throw new Error('No existe una correspondencia válida para el vértice fuente ' + vertexIndex + '.');
    }
    return { refs, weights: [...vertex.weights], offset: [...vertex.offset] };
  });
  return { ...proxy, vertices, targetVertexCount, retargeted: true };
}

export function assessMakeHumanProxyForHumanForge(proxy, { bodyVertexCount = 14517, sourceBaseMesh = null } = {}) {
  const referencesFitRange = !!proxy?.vertices?.length
    && proxy.maxReference < bodyVertexCount;
  const sameBaseMeshProven = !!sourceBaseMesh && !!proxy?.baseMesh
    && sourceBaseMesh === proxy.baseMesh;
  return {
    directlyCompatible: false,
    referencesFitRange,
    sameBaseMeshProven,
    requiresRetargeting: true,
    reason: 'Un proxy MakeHuman es una topología corporal completa, no un módulo independiente. Su índice de vértice no prueba correspondencia con HumanForge; hace falta una tabla de correspondencia verificada y una extracción/soldadura de la zona anatómica.'
  };
}
