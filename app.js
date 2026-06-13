// ═══════════════════════════════════════════════
//  FacturApp — Lógica principal + Agente IA
// ═══════════════════════════════════════════════

// ─── Estado global ───
let items = [];
let invoiceCounter = 1;
let config = {
  serviceId:  localStorage.getItem('cfg_service')  || '',
  templateId: localStorage.getItem('cfg_template') || '',
  pubKey:     localStorage.getItem('cfg_pubkey')   || '',
  apiKey:     localStorage.getItem('cfg_apikey')   || ''
};

// ─── Init ───
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('f-date').value = today();
  document.getElementById('f-invnum').value = nextInvNum();
  document.getElementById('f-company').value = localStorage.getItem('company') || '';
  document.getElementById('cfg-service').value  = config.serviceId;
  document.getElementById('cfg-template').value = config.templateId;
  document.getElementById('cfg-pubkey').value   = config.pubKey;
  document.getElementById('cfg-apikey').value   = config.apiKey;
  addItem();
  addItem();
});

// ─── Helpers ───
function today() {
  return new Date().toISOString().split('T')[0];
}

function nextInvNum() {
  return 'FAC-' + String(invoiceCounter).padStart(3, '0');
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ─── Tabs ───
function switchTab(id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab[data-tab="${id}"]`).classList.add('active');
  document.querySelectorAll('.tab-section').forEach(s => s.classList.remove('active'));
  document.getElementById('sec-' + id).classList.add('active');
  if (id === 'preview') renderPreview();
}

// ─── Items ───
function addItem() {
  const id = Date.now() + Math.random();
  items.push({ id, desc: '', qty: 1, price: 0 });
  renderItems();
}

function removeItem(id) {
  if (items.length <= 1) return;
  items = items.filter(i => i.id !== id);
  renderItems();
}

function renderItems() {
  const container = document.getElementById('items-list');
  container.innerHTML = items.map(item => `
    <div class="item-row">
      <input type="text" placeholder="Descripción del producto o servicio"
        value="${escHtml(item.desc)}"
        onchange="updateItem(${item.id}, 'desc', this.value)">
      <input type="number" placeholder="1" value="${item.qty}" min="1"
        onchange="updateItem(${item.id}, 'qty', this.value)">
      <input type="number" placeholder="0.00" value="${item.price}" min="0" step="0.01"
        onchange="updateItem(${item.id}, 'price', this.value)">
      <span class="item-subtotal">S/ ${(item.qty * item.price).toFixed(2)}</span>
      <button class="btn-del" onclick="removeItem(${item.id})" title="Eliminar">✕</button>
    </div>
  `).join('');
  calcTotals();
}

function updateItem(id, field, val) {
  const item = items.find(i => i.id === id);
  if (!item) return;
  if (field === 'qty')   item.qty   = Math.max(1, parseFloat(val) || 1);
  if (field === 'price') item.price = Math.max(0, parseFloat(val) || 0);
  if (field === 'desc')  item.desc  = val;
  renderItems();
}

// ─── Totals ───
function calcTotals() {
  const taxRate = parseFloat(document.getElementById('f-tax').value) || 0;
  const sub   = items.reduce((a, i) => a + i.qty * i.price, 0);
  const tax   = sub * taxRate / 100;
  const total = sub + tax;
  document.getElementById('t-sub').textContent = 'S/ ' + sub.toFixed(2);
  document.getElementById('t-tax').textContent = 'S/ ' + tax.toFixed(2);
  document.getElementById('t-total').textContent = 'S/ ' + total.toFixed(2);
  document.getElementById('t-taxlabel').textContent = taxRate;
  return { sub, tax, total, taxRate };
}

function syncPreview() { calcTotals(); }

// ─── Obtener datos del formulario ───
function getFormData() {
  return {
    name:    document.getElementById('f-name').value.trim(),
    email:   document.getElementById('f-email').value.trim(),
    addr:    document.getElementById('f-addr').value.trim(),
    company: document.getElementById('f-company').value.trim() || 'Mi Empresa S.A.C.',
    invNum:  document.getElementById('f-invnum').value.trim() || nextInvNum(),
    date:    document.getElementById('f-date').value,
    taxRate: parseFloat(document.getElementById('f-tax').value) || 0,
    notes:   document.getElementById('f-notes').value.trim(),
    items:   items.filter(i => i.desc.trim() || i.price > 0)
  };
}

// ─── Renderizar factura HTML ───
function renderPreview() {
  const d = getFormData();
  const sub   = d.items.reduce((a, i) => a + i.qty * i.price, 0);
  const tax   = sub * d.taxRate / 100;
  const total = sub + tax;

  const rows = d.items.length
    ? d.items.map(i => `
        <tr>
          <td>${escHtml(i.desc) || '—'}</td>
          <td>${i.qty}</td>
          <td>S/ ${i.price.toFixed(2)}</td>
          <td>S/ ${(i.qty * i.price).toFixed(2)}</td>
        </tr>`).join('')
    : '<tr><td colspan="4" style="color:#94a3b8; text-align:center; padding:1.5rem 0;">Sin ítems</td></tr>';

  document.getElementById('invoice-render').innerHTML = `
    <div class="inv-head">
      <div>
        <div class="inv-title">FACTURA</div>
        <div class="inv-num">${escHtml(d.invNum)}</div>
      </div>
      <div style="text-align:right">
        <div class="inv-company">${escHtml(d.company)}</div>
        <div class="inv-date">${d.date}</div>
      </div>
    </div>
    <hr class="inv-divider">
    <div class="inv-parties">
      <div>
        <div class="inv-party-label">Facturado a</div>
        <div class="inv-party-name">${escHtml(d.name) || '—'}</div>
        <div class="inv-party-detail">${escHtml(d.email) || ''}</div>
        <div class="inv-party-detail">${escHtml(d.addr) || ''}</div>
      </div>
      <div style="text-align:right">
        <div class="inv-party-label">Estado</div>
        <span style="display:inline-block; background:#fef3c7; color:#92400e; border-radius:20px; padding:3px 12px; font-size:12px; font-family:sans-serif;">⏳ Pendiente</span>
      </div>
    </div>
    <table class="inv-table">
      <thead>
        <tr>
          <th>Descripción</th>
          <th>Cant.</th>
          <th>P. Unit.</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="inv-totals">
      <div class="inv-total-line">Subtotal: S/ ${sub.toFixed(2)}</div>
      <div class="inv-total-line">IGV (${d.taxRate}%): S/ ${tax.toFixed(2)}</div>
      <div class="inv-total-line grand">Total: S/ ${total.toFixed(2)}</div>
    </div>
    ${d.notes ? `<div class="inv-footer">${escHtml(d.notes)}</div>` : ''}
  `;
}

// ─── Generar PDF con jsPDF ───
async function generatePDF(d) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const sub   = d.items.reduce((a, i) => a + i.qty * i.price, 0);
  const tax   = sub * d.taxRate / 100;
  const total = sub + tax;
  const W = 190; // ancho útil

  // Encabezado
  doc.setFontSize(32); doc.setTextColor(26, 86, 219);
  doc.setFont('helvetica', 'bold');
  doc.text('FACTURA', 20, 28);

  doc.setFontSize(11); doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.text(d.invNum, 20, 35);

  doc.setFontSize(13); doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(d.company, 210, 26, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11); doc.setTextColor(100, 116, 139);
  doc.text(d.date, 210, 33, { align: 'right' });

  // Línea divisora
  doc.setDrawColor(26, 86, 219); doc.setLineWidth(0.5);
  doc.line(20, 42, 210, 42);

  // Datos del cliente
  doc.setFontSize(9); doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.text('FACTURADO A', 20, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13); doc.setTextColor(15, 23, 42);
  doc.text(d.name || '—', 20, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11); doc.setTextColor(100, 116, 139);
  doc.text(d.email || '', 20, 66);
  if (d.addr) doc.text(d.addr, 20, 73);

  // Tabla de ítems
  const tableTop = d.addr ? 84 : 78;
  doc.setFillColor(241, 245, 249);
  doc.rect(20, tableTop - 7, W, 10, 'F');
  doc.setFontSize(9); doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.text('DESCRIPCIÓN', 23, tableTop - 1);
  doc.text('CANT.', 130, tableTop - 1, { align: 'center' });
  doc.text('P. UNIT.', 165, tableTop - 1, { align: 'right' });
  doc.text('TOTAL', 210, tableTop - 1, { align: 'right' });

  let y = tableTop + 7;
  doc.setFont('helvetica', 'normal');
  d.items.forEach(item => {
    doc.setFontSize(11); doc.setTextColor(30, 41, 59);
    doc.text(item.desc || '—', 23, y);
    doc.setTextColor(100, 116, 139);
    doc.text(String(item.qty), 130, y, { align: 'center' });
    doc.text('S/ ' + item.price.toFixed(2), 165, y, { align: 'right' });
    doc.setTextColor(30, 41, 59);
    doc.text('S/ ' + (item.qty * item.price).toFixed(2), 210, y, { align: 'right' });
    doc.setDrawColor(241, 245, 249); doc.setLineWidth(0.3);
    doc.line(20, y + 4, 210, y + 4);
    y += 12;
  });

  // Totales
  y += 4;
  doc.setFontSize(11); doc.setTextColor(100, 116, 139);
  doc.text('Subtotal:', 165, y, { align: 'right' });
  doc.setTextColor(30, 41, 59);
  doc.text('S/ ' + sub.toFixed(2), 210, y, { align: 'right' }); y += 9;
  doc.setTextColor(100, 116, 139);
  doc.text('IGV (' + d.taxRate + '%):', 165, y, { align: 'right' });
  doc.setTextColor(30, 41, 59);
  doc.text('S/ ' + tax.toFixed(2), 210, y, { align: 'right' }); y += 3;

  doc.setDrawColor(26, 86, 219); doc.setLineWidth(0.5);
  doc.line(140, y + 2, 210, y + 2); y += 8;

  doc.setFontSize(15); doc.setFont('helvetica', 'bold'); doc.setTextColor(26, 86, 219);
  doc.text('Total:', 165, y, { align: 'right' });
  doc.text('S/ ' + total.toFixed(2), 210, y, { align: 'right' });

  // Notas
  if (d.notes) {
    y += 16;
    doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.3);
    doc.line(20, y, 210, y);
    doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(148, 163, 184);
    doc.text(d.notes, 115, y + 7, { align: 'center', maxWidth: 170 });
  }

  return doc;
}

async function downloadPDF() {
  const d = getFormData();
  if (!d.name && !d.email) {
    alert('Completa al menos el nombre del cliente antes de descargar el PDF.');
    return;
  }
  const doc = await generatePDF(d);
  doc.save(d.invNum + '.pdf');
}

// ─── Agente IA ───
function goAgent() {
  const d = getFormData();
  if (!d.name || !d.email) {
    alert('Por favor completa el nombre y correo del cliente.');
    switchTab('form');
    return;
  }
  switchTab('agent');
}

function log(msg, type = '') {
  const box = document.getElementById('agent-log');
  const t = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const div = document.createElement('div');
  div.className = 'log-line ' + type;
  div.textContent = `[${t}] ${msg}`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function clearLog() {
  document.getElementById('agent-log').innerHTML = '<div class="log-line muted">Log limpiado.</div>';
}

function setStatus(text, state = '') {
  document.getElementById('agent-status').textContent = text;
  document.getElementById('agent-dot').className = 'dot ' + state;
}

// ─── Cargar agente.md y extraer system prompt ───
async function loadAgentConfig() {
  try {
    const res = await fetch('./agente.md');
    if (!res.ok) throw new Error('No se pudo leer agente.md');
    const md = await res.text();

    // Extraer modelo de "## Configuración del modelo"
    const modelMatch = md.match(/\*\*Modelo:\*\*\s*(.+)/);
    const maxTokMatch = md.match(/\*\*Max tokens:\*\*\s*(\d+)/);

    // Extraer instrucciones del sistema (sección "## Instrucciones del sistema")
    const sysMatch = md.match(/## Instrucciones del sistema\n+([\s\S]*?)(?=\n## )/);

    return {
      model:     modelMatch  ? modelMatch[1].trim()       : 'claude-sonnet-4-6',
      maxTokens: maxTokMatch ? parseInt(maxTokMatch[1])   : 800,
      systemPrompt: sysMatch ? sysMatch[1].trim()         : ''
    };
  } catch (e) {
    console.warn('agente.md no encontrado, usando config por defecto.', e);
    return {
      model: 'claude-sonnet-4-6',
      maxTokens: 800,
      systemPrompt: 'Eres un agente de facturación profesional. Responde en español, sin markdown.'
    };
  }
}

async function callClaude(d, pdfOk) {
  const apiKey = config.apiKey;
  if (!apiKey) return null;

  const sub   = d.items.reduce((a, i) => a + i.qty * i.price, 0);
  const total = (sub * (1 + d.taxRate / 100)).toFixed(2);

  // Leer definición del agente desde agente.md
  const agent = await loadAgentConfig();

  const userPrompt =
`Factura lista para enviar:
- Cliente: ${d.name}
- Email: ${d.email}
- Número: ${d.invNum}
- Empresa: ${d.company}
- Total: S/ ${total}
- Fecha: ${d.date}
- Ítems: ${d.items.map(i => `${i.desc} x${i.qty} a S/ ${i.price.toFixed(2)}`).join(', ')}
- PDF generado: ${pdfOk ? 'sí' : 'no'}

Redacta el correo siguiendo tus instrucciones.`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:      agent.model,
        max_tokens: agent.maxTokens,
        system:     agent.systemPrompt,
        messages:   [{ role: 'user', content: userPrompt }]
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.content?.[0]?.text || null;
  } catch {
    return null;
  }
}

async function sendEmail(d, pdfDoc, aiText) {
  const { serviceId, templateId, pubKey } = config;
  if (!serviceId || !templateId || !pubKey) return false;

  emailjs.init(pubKey);

  const sub   = d.items.reduce((a, i) => a + i.qty * i.price, 0);
  const tax   = sub * d.taxRate / 100;
  const total = sub + tax;

  // Construir HTML de la factura para el cuerpo del correo
  const itemRows = d.items.map(i =>
    `<tr><td style="padding:8px 0; border-bottom:1px solid #f1f5f9">${i.desc}</td><td style="text-align:center">${i.qty}</td><td style="text-align:right">S/ ${i.price.toFixed(2)}</td><td style="text-align:right; font-weight:600">S/ ${(i.qty*i.price).toFixed(2)}</td></tr>`
  ).join('');

  const invoiceHtml = `
<div style="font-family:sans-serif; max-width:600px; margin:0 auto; color:#1e293b">
  <div style="background:#1a56db; padding:24px 32px; border-radius:10px 10px 0 0">
    <h1 style="color:#fff; margin:0; font-size:26px">FACTURA ${d.invNum}</h1>
    <p style="color:#93c5fd; margin:4px 0 0">${d.company} — ${d.date}</p>
  </div>
  <div style="background:#fff; padding:24px 32px; border:1px solid #e2e8f0; border-top:none">
    <p style="color:#64748b; font-size:13px; margin:0 0 4px">FACTURADO A</p>
    <p style="font-weight:600; font-size:16px; margin:0">${d.name}</p>
    <p style="color:#64748b; margin:2px 0">${d.email}</p>
    ${d.addr ? `<p style="color:#64748b; margin:2px 0">${d.addr}</p>` : ''}
    <hr style="border:none; border-top:1px solid #e2e8f0; margin:20px 0">
    <table style="width:100%; border-collapse:collapse; font-size:14px">
      <thead><tr style="color:#94a3b8; font-size:11px; text-transform:uppercase">
        <th style="text-align:left; padding-bottom:8px">Descripción</th>
        <th style="text-align:center">Cant.</th>
        <th style="text-align:right">P. Unit.</th>
        <th style="text-align:right">Total</th>
      </tr></thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div style="text-align:right; margin-top:16px">
      <p style="color:#64748b">Subtotal: S/ ${sub.toFixed(2)}</p>
      <p style="color:#64748b">IGV (${d.taxRate}%): S/ ${tax.toFixed(2)}</p>
      <p style="font-size:20px; font-weight:700; color:#1a56db">Total: S/ ${total.toFixed(2)}</p>
    </div>
    ${d.notes ? `<p style="font-size:12px; color:#94a3b8; border-top:1px solid #e2e8f0; padding-top:16px; margin-top:8px">${d.notes}</p>` : ''}
    ${aiText ? `<hr style="border:none; border-top:1px solid #e2e8f0; margin:20px 0"><div style="white-space:pre-line; font-size:14px; color:#334155">${aiText}</div>` : ''}
  </div>
</div>`;

  await emailjs.send(serviceId, templateId, {
    to_name:        d.name,
    to_email:       d.email,
    invoice_number: d.invNum,
    company:        d.company,
    total:          'S/ ' + total.toFixed(2),
    date:           d.date,
    invoice_html:   invoiceHtml
  });

  return true;
}

async function runAgent() {
  const d = getFormData();
  if (!d.name || !d.email) {
    alert('Completa el nombre y correo del cliente.');
    switchTab('form');
    return;
  }

  const btn = document.getElementById('btn-run');
  btn.disabled = true;
  clearLog();

  // ── Paso 1: Validar ──
  setStatus('Validando datos...', 'running');
  log('Iniciando agente de facturación...', 'ok');
  await sleep(500);
  log(`Destinatario: ${d.name} <${d.email}>`, '');
  log(`Factura: ${d.invNum} | ${d.items.length} ítem(s)`, '');

  const sub   = d.items.reduce((a, i) => a + i.qty * i.price, 0);
  const total = sub * (1 + d.taxRate / 100);
  log(`Total: S/ ${total.toFixed(2)}`, '');
  await sleep(400);
  log('✔ Datos validados correctamente', 'ok');

  // ── Paso 2: Generar PDF ──
  await sleep(600);
  log('Generando PDF de la factura...', '');
  setStatus('Generando PDF...', 'running');
  let pdfDoc = null;
  try {
    pdfDoc = await generatePDF(d);
    log(`✔ PDF generado (${d.invNum}.pdf)`, 'ok');
  } catch (e) {
    log('✗ Error al generar PDF: ' + e.message, 'err');
  }

  // ── Paso 3: Cargar agente.md y consultar Claude ──
  await sleep(500);
  let aiText = null;
  if (config.apiKey) {
    log('Leyendo definición del agente desde agente.md...', 'ai');
    setStatus('Cargando agente...', 'running');
    const agent = await loadAgentConfig();
    log('✔ Agente cargado: ' + agent.model + ' | max_tokens: ' + agent.maxTokens, 'ok');
    await sleep(400);
    log('Consultando Claude para redactar el correo...', 'ai');
    setStatus('Agente Claude redactando correo...', 'running');
    aiText = await callClaude(d, !!pdfDoc);
    if (aiText) {
      log('', 'ai');
      aiText.split('\n').filter(l => l.trim()).forEach(l => log('AI › ' + l, 'ai'));
      log('', 'ai');
      log('✔ Claude redactó el correo exitosamente', 'ok');
    } else {
      log('⚠ No se pudo conectar con Claude. Continuando sin IA...', 'err');
    }
  } else {
    log('ℹ API key de Claude no configurada — modo simulado activado', '');
    await sleep(400);
    log('AI › (simulado) Leyendo agente.md...', 'ai');
    log('AI › (simulado) Asunto: Tu factura ' + d.invNum + ' de ' + d.company, 'ai');
    log('AI › (simulado) Estimado/a ' + d.name + ', adjunto su factura por S/ ' + total.toFixed(2), 'ai');
  }

  // ── Paso 4: Enviar correo ──
  await sleep(600);
  log('Enviando factura por correo a ' + d.email + '...', '');
  setStatus('Enviando correo...', 'running');

  if (config.serviceId && config.templateId && config.pubKey) {
    try {
      await sendEmail(d, pdfDoc, aiText);
      log('✔ Correo enviado exitosamente a ' + d.email, 'ok');
      setStatus('✔ Factura ' + d.invNum + ' enviada a ' + d.email, 'done');
      invoiceCounter++;
      document.getElementById('f-invnum').value = nextInvNum();

      // Descargar PDF también localmente
      if (pdfDoc) {
        log('ℹ Guardando copia local del PDF...', '');
        pdfDoc.save(d.invNum + '.pdf');
        log('✔ PDF guardado como ' + d.invNum + '.pdf', 'ok');
      }
    } catch (e) {
      log('✗ Error al enviar correo: ' + (e.text || e.message || 'Error desconocido'), 'err');
      log('ℹ Revisa la configuración de EmailJS en ⚙ Configuración', '');
      setStatus('✗ Error al enviar — revisa la configuración', 'error');
      // Descargar PDF de todas formas
      if (pdfDoc) {
        pdfDoc.save(d.invNum + '.pdf');
        log('ℹ PDF descargado localmente como alternativa', '');
      }
    }
  } else {
    log('⚠ EmailJS no configurado. Descargando PDF localmente...', '');
    if (pdfDoc) {
      pdfDoc.save(d.invNum + '.pdf');
      log('✔ PDF guardado como ' + d.invNum + '.pdf', 'ok');
    }
    setStatus('Simulación completada — configura EmailJS para envíos reales', '');
    log('', '');
    log('Para enviar correos reales:', '');
    log('  1. Ve a ⚙ Configuración', '');
    log('  2. Ingresa tus credenciales de EmailJS', '');
    log('  3. Vuelve a ejecutar el agente', '');
  }

  log('', '');
  log('═══ Agente finalizado ═══', 'ok');
  btn.disabled = false;
}

// ─── Configuración ───
function openConfig() {
  document.getElementById('modal-config').classList.add('open');
}

function closeConfig() {
  document.getElementById('modal-config').classList.remove('open');
}

function closeConfigOutside(e) {
  if (e.target === document.getElementById('modal-config')) closeConfig();
}

function saveConfig() {
  config.serviceId  = document.getElementById('cfg-service').value.trim();
  config.templateId = document.getElementById('cfg-template').value.trim();
  config.pubKey     = document.getElementById('cfg-pubkey').value.trim();
  config.apiKey     = document.getElementById('cfg-apikey').value.trim();
  localStorage.setItem('cfg_service',  config.serviceId);
  localStorage.setItem('cfg_template', config.templateId);
  localStorage.setItem('cfg_pubkey',   config.pubKey);
  localStorage.setItem('cfg_apikey',   config.apiKey);
  localStorage.setItem('company', document.getElementById('f-company').value.trim());
  closeConfig();
  alert('✔ Configuración guardada correctamente.');
}

// ─── Limpiar formulario ───
function clearForm() {
  if (!confirm('¿Limpiar todos los datos del formulario?')) return;
  ['f-name','f-email','f-addr','f-notes'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('f-tax').value = '18';
  document.getElementById('f-date').value = today();
  document.getElementById('f-invnum').value = nextInvNum();
  items = [];
  addItem(); addItem();
}

// ─── Utilidad ───
function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
