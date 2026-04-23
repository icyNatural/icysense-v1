const els = {
  camera: document.getElementById('camera'),
  canvas: document.getElementById('captureCanvas'),
  startCameraBtn: document.getElementById('startCameraBtn'),
  scanBtn: document.getElementById('scanBtn'),
  speakBtn: document.getElementById('speakBtn'),
  displayName: document.getElementById('displayName'),
  alias: document.getElementById('alias'),
  useVoiceName: document.getElementById('useVoiceName'),
  voiceEnabled: document.getElementById('voiceEnabled'),
  saveSettingsBtn: document.getElementById('saveSettingsBtn'),
  voiceStatus: document.getElementById('voiceStatus'),
  resultType: document.getElementById('resultType'),
  resultName: document.getElementById('resultName'),
  resultDescription: document.getElementById('resultDescription'),
  resultMeta: document.getElementById('resultMeta'),
  scanTime: document.getElementById('scanTime'),
  historyList: document.getElementById('historyList'),
};

const STORAGE_KEY = 'icysense.settings.v1';
const HISTORY_KEY = 'icysense.history.v1';
let stream = null;
let latestResult = null;

const OPENAI_KEY_STORAGE = 'icysense.openai.key.v1';
const OPENAI_MODEL = 'gpt-4.1-mini';

function getStoredOpenAIKey() {
  return localStorage.getItem(OPENAI_KEY_STORAGE) || '';
}

function askForOpenAIKey() {
  const existing = getStoredOpenAIKey();
  const key = prompt('Paste your OpenAI API key. It will be saved in this browser for local testing.', existing);
  if (!key) return '';
  localStorage.setItem(OPENAI_KEY_STORAGE, key.trim());
  return key.trim();
}

function extractResponseText(data) {
  if (typeof data.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const parts = [];
  for (const item of (data.output || [])) {
    for (const piece of (item.content || [])) {
      if (piece.type === 'output_text' && piece.text) {
        parts.push(piece.text);
      }
    }
  }
  return parts.join('\n').trim();
}

function parseVisionJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned);

  return {
    type: parsed.type || 'Detected Object',
    name: parsed.name || 'Unknown Item',
    category: parsed.category || 'General',
    description: parsed.description || 'No description returned.',
  };
}

async function analyzeWithOpenAI(imageDataUrl) {
  let apiKey = getStoredOpenAIKey();
  if (!apiKey) {
    apiKey = askForOpenAIKey();
  }

  if (!apiKey) {
    alert('No API key entered. Falling back to demo scan.');
    return await classifyDemoByBrightness(imageDataUrl);
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        input: [
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: 'Analyze this camera image. Return ONLY valid JSON with exactly these keys: type, name, category, description. Keep type and category short. Keep description to 1-2 concise sentences. No markdown.'
              },
              {
                type: 'input_image',
                image_url: imageDataUrl,
                detail: 'auto'
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP ${response.status}`);
    }

    const data = await response.json();
    const text = extractResponseText(data);

    if (!text) {
      throw new Error('No text returned from OpenAI.');
    }

    return parseVisionJson(text);
  } catch (error) {
    console.error('OpenAI vision failed, falling back to demo mode.', error);
    alert('Real AI scan failed. Falling back to demo mode. Check your API key/model if needed.');
    return await classifyDemoByBrightness(imageDataUrl);
  }
}

function loadSettings() {
  const settings = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  els.displayName.value = settings.displayName || 'Chad';
  els.alias.value = settings.alias || 'Icy';
  els.useVoiceName.checked = settings.useVoiceName ?? true;
  els.voiceEnabled.checked = settings.voiceEnabled ?? true;
  syncVoiceStatus();
}

function saveSettings() {
  const settings = {
    displayName: els.displayName.value.trim(),
    alias: els.alias.value.trim(),
    useVoiceName: els.useVoiceName.checked,
    voiceEnabled: els.voiceEnabled.checked,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  syncVoiceStatus();
}

function syncVoiceStatus() {
  els.voiceStatus.textContent = `Voice: ${els.voiceEnabled.checked ? 'On' : 'Off'}`;
}

function getVoiceName() {
  if (!els.useVoiceName.checked) return '';
  const alias = els.alias.value.trim();
  const displayName = els.displayName.value.trim();
  return alias || displayName || '';
}

async function startCamera() {
  if (stream) return;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
    els.camera.srcObject = stream;
  } catch (error) {
    alert('Camera access failed. Open this on HTTPS or localhost and allow camera permission.');
    console.error(error);
  }
}

function captureFrame() {
  const video = els.camera;
  if (!video.videoWidth || !video.videoHeight) return null;
  const ctx = els.canvas.getContext('2d');
  els.canvas.width = video.videoWidth;
  els.canvas.height = video.videoHeight;
  ctx.drawImage(video, 0, 0, els.canvas.width, els.canvas.height);
  return els.canvas.toDataURL('image/jpeg', 0.88);
}

function classifyDemoByBrightness(imageDataUrl) {
  const img = new Image();
  return new Promise((resolve) => {
    img.onload = () => {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = img.width;
      tempCanvas.height = img.height;
      const ctx = tempCanvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, img.width, img.height).data;
      let total = 0;
      for (let i = 0; i < data.length; i += 4) {
        total += (data[i] + data[i + 1] + data[i + 2]) / 3;
      }
      const avg = total / (data.length / 4);
      if (avg > 180) {
        resolve({ type: 'Bright Object', name: 'Reflective Surface', category: 'Light / Surface', description: 'This appears to be a brighter object or strongly lit surface. In a real AI-connected version, the image would be identified with more precision.' });
      } else if (avg > 110) {
        resolve({ type: 'Balanced Frame', name: 'General Object', category: 'Everyday Item', description: 'This looks like a standard object under normal lighting. The v1 demo is using a simple local visual pass instead of a real model call.' });
      } else {
        resolve({ type: 'Dark Frame', name: 'Low-Light Object', category: 'Shadow / Device / Scene', description: 'This frame is darker overall. In a full AI version, this image would be sent to a vision model for a more specific spoken explanation.' });
      }
    };
    img.src = imageDataUrl;
  });
}

async function runScan() {
  const image = captureFrame();
  if (!image) {
    alert('No camera frame available yet. Start the camera first.');
    return;
  }

  const result = await analyzeWithOpenAI(image);
  const now = new Date();
  latestResult = {
    ...result,
    timestamp: now.toLocaleString(),
  };

  renderResult(latestResult);
  saveHistory(latestResult);
  if (els.voiceEnabled.checked) speakResult(latestResult);
}

function renderResult(result) {
  els.resultType.textContent = result.type;
  els.resultName.textContent = result.name;
  els.resultDescription.textContent = result.description;
  els.resultMeta.textContent = `Category: ${result.category}`;
  els.scanTime.textContent = result.timestamp;
}

function speakResult(result) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const who = getVoiceName();
  const prefix = who ? `${who}, ` : '';
  const line = `${prefix}object identified. ${result.name}. Category: ${result.category}. ${result.description}`;
  const utterance = new SpeechSynthesisUtterance(line);
  utterance.rate = 1;
  utterance.pitch = 0.92;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
}

function saveHistory(item) {
  const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  history.unshift(item);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 8)));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  if (!history.length) {
    els.historyList.innerHTML = '<div class="history-empty">No scans saved yet.</div>';
    return;
  }
  els.historyList.innerHTML = history.map((item) => `
    <div class="history-item">
      <strong>${escapeHtml(item.name)}</strong>
      <div>${escapeHtml(item.category)}</div>
      <div class="subtle">${escapeHtml(item.timestamp)}</div>
    </div>
  `).join('');
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

els.startCameraBtn.addEventListener('click', startCamera);
els.scanBtn.addEventListener('click', runScan);
els.speakBtn.addEventListener('click', () => latestResult && speakResult(latestResult));
els.saveSettingsBtn.addEventListener('click', saveSettings);
els.voiceEnabled.addEventListener('change', () => { saveSettings(); syncVoiceStatus(); });
els.useVoiceName.addEventListener('change', saveSettings);

loadSettings();
renderHistory();

