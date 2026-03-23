const STORAGE_KEY = 'free-fire-sensitivity-last-result';

const SENSITIVITY_LIMITS = {
  general: { min: 70, max: 100 },
  redDot: { min: 60, max: 95 },
  scope2x: { min: 45, max: 85 },
  scope4x: { min: 35, max: 75 },
  sniper: { min: 20, max: 60 },
  freeLook: { min: 55, max: 95 },
};

const STYLE_OFFSETS = {
  preciso: { general: -4, redDot: 6, scope2x: 7, scope4x: 8, sniper: 10, freeLook: -2 },
  agresivo: { general: 7, redDot: 4, scope2x: 1, scope4x: -2, sniper: -6, freeLook: 6 },
  equilibrado: { general: 2, redDot: 2, scope2x: 2, scope4x: 2, sniper: 1, freeLook: 2 },
};

const LEVEL_OFFSETS = {
  principiante: { general: -2, redDot: -2, scope2x: -1, scope4x: -1, sniper: 2, freeLook: -2 },
  intermedio: { general: 2, redDot: 2, scope2x: 2, scope4x: 2, sniper: 1, freeLook: 1 },
  avanzado: { general: 4, redDot: 4, scope2x: 5, scope4x: 5, sniper: 6, freeLook: 3 },
};

const form = document.getElementById('generator-form');
const formMessage = document.getElementById('form-message');
const resetButton = document.getElementById('reset-button');
const copyButton = document.getElementById('copy-button');
const copyMessage = document.getElementById('copy-message');
const resultCard = document.getElementById('result-card');
const resultEmpty = document.getElementById('result-empty');
const resultDevice = document.getElementById('result-device');
const resultBadge = document.getElementById('result-badge');
const sensitivityGrid = document.getElementById('sensitivity-grid');
const resultExplanation = document.getElementById('result-explanation');

const fields = {
  brand: document.getElementById('brand'),
  model: document.getElementById('model'),
  ram: document.getElementById('ram'),
  dpi: document.getElementById('dpi'),
  fireButton: document.getElementById('fireButton'),
  playStyle: document.getElementById('playStyle'),
  playerLevel: document.getElementById('playerLevel'),
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function normalizeScore(value, min, max) {
  return (value - min) / (max - min);
}

function showMessage(message, type) {
  formMessage.textContent = message;
  formMessage.className = 'message';

  if (type) {
    formMessage.classList.add(`message--${type}`);
  }
}

function validateForm(values) {
  const errors = [];

  if (values.brand.length < 2) {
    errors.push('Escribe una marca válida con al menos 2 caracteres.');
  }

  if (values.model.length < 2) {
    errors.push('Escribe un modelo válido con al menos 2 caracteres.');
  }

  if (!Number.isInteger(values.ram) || values.ram < 2 || values.ram > 24) {
    errors.push('La RAM debe ser un número entero entre 2 GB y 24 GB.');
  }

  if (!Number.isInteger(values.dpi) || values.dpi < 120 || values.dpi > 960) {
    errors.push('El DPI debe estar entre 120 y 960.');
  }

  if (!Number.isInteger(values.fireButton) || values.fireButton < 10 || values.fireButton > 100) {
    errors.push('El tamaño del botón de disparo debe estar entre 10% y 100%.');
  }

  if (!STYLE_OFFSETS[values.playStyle]) {
    errors.push('Selecciona un estilo de juego.');
  }

  if (!LEVEL_OFFSETS[values.playerLevel]) {
    errors.push('Selecciona un nivel del jugador.');
  }

  return errors;
}

function calculateSensitivity(values) {
  const ramScore = normalizeScore(values.ram, 2, 24);
  const dpiScore = normalizeScore(values.dpi, 120, 960);
  const buttonScore = normalizeScore(values.fireButton, 10, 100);

  const deviceStability = (ramScore * 0.5) + (dpiScore * 0.35) + ((1 - Math.abs(buttonScore - 0.48)) * 0.15);
  const styleOffset = STYLE_OFFSETS[values.playStyle];
  const levelOffset = LEVEL_OFFSETS[values.playerLevel];

  const baseValues = {
    general: 78 + Math.round((dpiScore * 14) + (ramScore * 6)),
    redDot: 70 + Math.round((dpiScore * 12) + (buttonScore * 8)),
    scope2x: 56 + Math.round((deviceStability * 10) + (dpiScore * 4)),
    scope4x: 46 + Math.round((deviceStability * 8) + (ramScore * 5)),
    sniper: 28 + Math.round((deviceStability * 10) + (ramScore * 4) - (buttonScore * 3)),
    freeLook: 66 + Math.round((dpiScore * 8) + (buttonScore * 10)),
  };

  return Object.entries(baseValues).reduce((accumulator, [key, value]) => {
    const adjusted = value + styleOffset[key] + levelOffset[key];
    accumulator[key] = clamp(adjusted, SENSITIVITY_LIMITS[key].min, SENSITIVITY_LIMITS[key].max);
    return accumulator;
  }, {});
}

function buildExplanation(values, sensitivity) {
  const styleDescriptions = {
    preciso: 'prioriza miras más controladas para mejorar seguimiento y precisión fina',
    agresivo: 'sube la velocidad general y la cámara libre para favorecer movimientos rápidos y presión cercana',
    equilibrado: 'mantiene un punto medio entre velocidad, control y estabilidad',
  };

  const levelDescriptions = {
    principiante: 'reduce algunos picos para que la adaptación sea más fácil',
    intermedio: 'deja valores más versátiles para duelos y consistencia',
    avanzado: 'permite ajustes más exigentes y reactivos para explotar reflejos y memoria muscular',
  };

  return `Se recomienda esta configuración porque tu dispositivo ${values.brand} ${values.model} con ${values.ram} GB de RAM y ${values.dpi} DPI puede soportar una respuesta ${values.dpi >= 420 ? 'rápida' : 'estable'}. Además, un botón de disparo al ${values.fireButton}% se combina con un estilo ${values.playStyle}, lo que ${styleDescriptions[values.playStyle]}. Tu nivel ${values.playerLevel} también ${levelDescriptions[values.playerLevel]}. Por eso la sensibilidad general queda en ${sensitivity.general} y las miras se ajustan de forma progresiva para conservar control al apuntar.`;
}

function buildCopyText(data) {
  const { inputs, sensitivity, explanation } = data;
  return [
    'Configuración recomendada de Sensibilidad Free Fire',
    `Dispositivo: ${inputs.brand} ${inputs.model}`,
    `RAM: ${inputs.ram} GB | DPI: ${inputs.dpi} | Botón de disparo: ${inputs.fireButton}%`,
    `Estilo: ${inputs.playStyle} | Nivel: ${inputs.playerLevel}`,
    '',
    `General: ${sensitivity.general}`,
    `Punto rojo: ${sensitivity.redDot}`,
    `Mira 2x: ${sensitivity.scope2x}`,
    `Mira 4x: ${sensitivity.scope4x}`,
    `Francotirador: ${sensitivity.sniper}`,
    `Cámara libre: ${sensitivity.freeLook}`,
    '',
    `Explicación: ${explanation}`,
  ].join('\n');
}

function renderResult(data) {
  const { inputs, sensitivity, explanation } = data;
  const labels = {
    general: 'General',
    redDot: 'Punto rojo',
    scope2x: 'Mira 2x',
    scope4x: 'Mira 4x',
    sniper: 'Francotirador',
    freeLook: 'Cámara libre',
  };

  sensitivityGrid.innerHTML = '';

  Object.entries(sensitivity).forEach(([key, value]) => {
    const item = document.createElement('article');
    item.className = 'sensitivity-item';
    item.innerHTML = `<strong>${labels[key]}</strong><span>${value}</span>`;
    sensitivityGrid.appendChild(item);
  });

  resultDevice.textContent = `${inputs.brand} ${inputs.model}`;
  resultBadge.textContent = `${inputs.playStyle} · ${inputs.playerLevel}`;
  resultExplanation.textContent = explanation;
  resultEmpty.classList.add('hidden');
  resultCard.classList.remove('hidden');
}

function saveResult(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadLastResult() {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

async function copyConfiguration() {
  const saved = loadLastResult();

  if (!saved) {
    copyMessage.textContent = 'Primero genera una configuración para poder copiarla.';
    return;
  }

  const text = buildCopyText(saved);

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.setAttribute('readonly', '');
      textArea.style.position = 'absolute';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }

    copyMessage.textContent = 'Configuración copiada al portapapeles.';
  } catch (error) {
    copyMessage.textContent = 'No se pudo copiar automáticamente. Inténtalo de nuevo.';
  }
}

function resetApplication() {
  form.reset();
  localStorage.removeItem(STORAGE_KEY);
  resultCard.classList.add('hidden');
  resultEmpty.classList.remove('hidden');
  sensitivityGrid.innerHTML = '';
  resultExplanation.textContent = '';
  resultDevice.textContent = '—';
  copyMessage.textContent = '';
  showMessage('Formulario reiniciado. Ya puedes generar otra configuración.', 'success');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  copyMessage.textContent = '';

  const values = {
    brand: fields.brand.value.trim(),
    model: fields.model.value.trim(),
    ram: Number.parseInt(fields.ram.value, 10),
    dpi: Number.parseInt(fields.dpi.value, 10),
    fireButton: Number.parseInt(fields.fireButton.value, 10),
    playStyle: fields.playStyle.value,
    playerLevel: fields.playerLevel.value,
  };

  const errors = validateForm(values);

  if (errors.length > 0) {
    showMessage(errors[0], 'error');
    return;
  }

  const sensitivity = calculateSensitivity(values);
  const explanation = buildExplanation(values, sensitivity);
  const result = {
    inputs: values,
    sensitivity,
    explanation,
    createdAt: new Date().toISOString(),
  };

  renderResult(result);
  saveResult(result);
  showMessage('Configuración generada y guardada correctamente.', 'success');
});

resetButton.addEventListener('click', resetApplication);
copyButton.addEventListener('click', copyConfiguration);

document.addEventListener('DOMContentLoaded', () => {
  const lastResult = loadLastResult();

  if (lastResult) {
    fields.brand.value = lastResult.inputs.brand;
    fields.model.value = lastResult.inputs.model;
    fields.ram.value = String(lastResult.inputs.ram);
    fields.dpi.value = String(lastResult.inputs.dpi);
    fields.fireButton.value = String(lastResult.inputs.fireButton);
    fields.playStyle.value = lastResult.inputs.playStyle;
    fields.playerLevel.value = lastResult.inputs.playerLevel;
    renderResult(lastResult);
    showMessage('Se cargó la última configuración guardada en este navegador.', 'success');
  }
});
