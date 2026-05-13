'use strict';
/* =========================================================
   UsabilityLab — Application
   ========================================================= */

/* ---- Router ---- */
const Router = {
  current: 'dashboard',
  navigate(view) {
    this.current = view;
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.view === view);
    });
    renderView(view);
    updateBadges();
  },
  init() {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        this.navigate(el.dataset.view);
      });
    });
    this.navigate('dashboard');
  }
};

/* ---- Toast ---- */
function toast(msg, type = 'info') {
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => {
    el.classList.add('removing');
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

/* ---- Modal ---- */
const Modal = {
  open(title, bodyHTML, { wide = false, extraWide = false } = {}) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHTML;
    const box = document.getElementById('modal-box');
    box.className = 'modal' + (extraWide ? ' modal-xl' : wide ? ' modal-lg' : '');
    document.getElementById('modal-overlay').classList.remove('hidden');
  },
  close() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }
};

document.getElementById('modal-close').addEventListener('click', () => Modal.close());
document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === document.getElementById('modal-overlay')) Modal.close();
});

/* ---- Badges ---- */
function updateBadges() {
  document.getElementById('nav-badge-plans').textContent = DB.plans.length;
  document.getElementById('nav-badge-participants').textContent = DB.participants.length;
  document.getElementById('nav-badge-sessions').textContent = DB.sessions.length;
}

/* ---- View Router ---- */
function renderView(view) {
  const views = {
    dashboard:    renderDashboard,
    plans:        renderPlans,
    participants: renderParticipants,
    sessions:     renderSessions,
    analysis:     renderAnalysis,
    reports:      renderReports
  };
  const fn = views[view];
  if (fn) fn();
}

/* =========================================================
   HELPERS
   ========================================================= */
function fmt(seconds) {
  const m = Math.floor(seconds / 60), s = seconds % 60;
  return `${m}:${s.toString().padStart(2,'0')}`;
}

function initials(name) {
  return (name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);
}

function severityBadge(sev) {
  const map = { critical:'severity-critical', high:'badge-red', medium:'badge-amber', low:'badge-green' };
  return `<span class="badge ${map[sev] || 'badge-gray'}">${sev}</span>`;
}

function statusBadge(status) {
  const map = {
    active:    '<span class="badge badge-green"><span class="status-dot dot-green"></span>Active</span>',
    draft:     '<span class="badge badge-gray"><span class="status-dot dot-gray"></span>Draft</span>',
    completed: '<span class="badge badge-blue"><span class="status-dot dot-blue"></span>Completed</span>',
    pending:   '<span class="badge badge-amber"><span class="status-dot dot-amber"></span>Pending</span>',
    running:   '<span class="badge badge-purple"><span class="status-dot dot-blue"></span>Running</span>'
  };
  return map[status] || `<span class="badge badge-gray">${status}</span>`;
}

function planOptions(selectedId = '') {
  return DB.plans.map(p =>
    `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${escHtml(p.title)}</option>`
  ).join('');
}

function participantOptions(selectedId = '') {
  return DB.participants.map(p =>
    `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${escHtml(p.name)}</option>`
  ).join('');
}

function escHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* =========================================================
   DASHBOARD
   ========================================================= */
function renderDashboard() {
  const stats = DB.getDashboardStats();
  const recentSessions = [...DB.sessions]
    .sort((a,b) => b.created > a.created ? 1 : -1)
    .slice(0, 5);

  const susG = stats.avgSus !== null ? susGrade(stats.avgSus) : null;

  document.getElementById('view-container').innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <div class="page-title">Dashboard</div>
        <div class="page-subtitle">Overview of your usability testing workspace</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="dash-new-plan">+ New Test Plan</button>
      </div>
    </div>
    <div class="page-body">

      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-icon blue">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clip-rule="evenodd"/></svg>
          </div>
          <div class="stat-label">Test Plans</div>
          <div class="stat-value">${stats.totalPlans}</div>
          <div class="stat-sub">Active studies</div>
        </div>
        <div class="stat-card green">
          <div class="stat-icon green">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg>
          </div>
          <div class="stat-label">Participants</div>
          <div class="stat-value">${stats.totalParticipants}</div>
          <div class="stat-sub">Recruited</div>
        </div>
        <div class="stat-card amber">
          <div class="stat-icon amber">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd"/></svg>
          </div>
          <div class="stat-label">Sessions</div>
          <div class="stat-value">${stats.totalSessions}</div>
          <div class="stat-sub">${stats.completedSessions} completed</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-icon purple">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/></svg>
          </div>
          <div class="stat-label">Avg SUS Score</div>
          <div class="stat-value">${stats.avgSus !== null ? stats.avgSus : '—'}</div>
          <div class="stat-sub">${susG ? susG.label : 'No data yet'}</div>
        </div>
        <div class="stat-card red">
          <div class="stat-icon red">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/></svg>
          </div>
          <div class="stat-label">Findings</div>
          <div class="stat-value">${DB.findings.length}</div>
          <div class="stat-sub">${DB.findings.filter(f=>f.severity==='critical').length} critical</div>
        </div>
      </div>

      <div class="two-col">
        <!-- Recent Sessions -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Recent Sessions</div>
              <div class="card-subtitle">Latest testing activity</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="dash-view-sessions">View all</button>
          </div>
          <div class="card-body" style="padding:0">
            ${recentSessions.length === 0
              ? `<div class="table-empty"><div class="table-empty-title">No sessions yet</div><div class="table-empty-sub">Start by running a session from a test plan.</div></div>`
              : `<table>
                  <thead><tr><th>Participant</th><th>Plan</th><th>Date</th><th>Status</th></tr></thead>
                  <tbody>${recentSessions.map(s => {
                    const p = DB.getParticipant(s.participantId);
                    const pl = DB.getPlan(s.planId);
                    return `<tr>
                      <td><div class="flex items-center gap-8"><div class="avatar avatar-sm">${initials(p?.name||'?')}</div><span>${escHtml(p?.name||'Unknown')}</span></div></td>
                      <td class="truncate">${escHtml(pl?.title||'—')}</td>
                      <td>${s.date||s.created}</td>
                      <td>${statusBadge(s.status)}</td>
                    </tr>`;
                  }).join('')}</tbody>
                </table>`
            }
          </div>
        </div>

        <!-- Recent Findings -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Top Findings</div>
              <div class="card-subtitle">Highest severity issues</div>
            </div>
            <button class="btn btn-secondary btn-sm" id="dash-view-analysis">View analysis</button>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:10px;padding:16px">
            ${DB.findings.length === 0
              ? `<div class="empty-state" style="padding:32px"><div class="empty-state-title">No findings yet</div><div class="empty-state-desc">Findings are added during or after sessions.</div></div>`
              : [...DB.findings].sort((a,b)=>{
                  const order={critical:0,high:1,medium:2,low:3};
                  return (order[a.severity]??4)-(order[b.severity]??4);
                }).slice(0,4).map(f => `
                  <div class="finding-card">
                    <div class="finding-header">
                      <div class="finding-title">${escHtml(f.title)}</div>
                      ${severityBadge(f.severity)}
                    </div>
                    <div class="finding-desc" style="font-size:12.5px">${escHtml(f.description?.slice(0,120))}${f.description?.length>120?'…':''}</div>
                  </div>
                `).join('')
            }
          </div>
        </div>
      </div>

      <!-- Plans summary -->
      ${DB.plans.length > 0 ? `
      <div class="card">
        <div class="card-header">
          <div class="card-title">Test Plans Overview</div>
          <button class="btn btn-secondary btn-sm" id="dash-view-plans">Manage plans</button>
        </div>
        <div class="card-body" style="padding:0">
          <table>
            <thead><tr><th>Plan</th><th>Product</th><th>Tasks</th><th>Sessions</th><th>Avg SUS</th><th>Completion</th><th>Status</th></tr></thead>
            <tbody>
              ${DB.plans.map(p => {
                const ses = DB.getSessionsForPlan(p.id);
                const sus = DB.getAvgSus(p.id);
                const cr  = DB.getPlanCompletionRate(p.id);
                return `<tr>
                  <td><span class="fw-600">${escHtml(p.title)}</span></td>
                  <td class="text-muted text-sm">${escHtml(p.product||'—')}</td>
                  <td>${p.tasks?.length||0}</td>
                  <td>${ses.length}</td>
                  <td>${sus !== null ? `<span class="fw-600 ${susGrade(sus).cls}">${sus}</span>` : '—'}</td>
                  <td>${cr !== null ? `${cr}%` : '—'}</td>
                  <td>${statusBadge(p.status)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}

    </div>`;

  document.getElementById('dash-new-plan')?.addEventListener('click', () => { Router.navigate('plans'); openPlanModal(); });
  document.getElementById('dash-view-sessions')?.addEventListener('click', () => Router.navigate('sessions'));
  document.getElementById('dash-view-analysis')?.addEventListener('click', () => Router.navigate('analysis'));
  document.getElementById('dash-view-plans')?.addEventListener('click', () => Router.navigate('plans'));
}

/* =========================================================
   TEST PLANS
   ========================================================= */
function renderPlans() {
  document.getElementById('view-container').innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <div class="page-title">Test Plans</div>
        <div class="page-subtitle">Create and manage usability test plans and scenarios</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="btn-new-plan">+ New Plan</button>
      </div>
    </div>
    <div class="page-body">
      ${DB.plans.length === 0
        ? `<div class="card"><div class="empty-state">
            <div class="empty-state-icon"><svg width="24" height="24" viewBox="0 0 20 20" fill="currentColor"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/><path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5z" clip-rule="evenodd"/></svg></div>
            <div class="empty-state-title">No test plans yet</div>
            <div class="empty-state-desc">A test plan defines your product, objectives, and the tasks participants will perform.</div>
            <button class="btn btn-primary mt-16" id="btn-empty-plan">Create your first plan</button>
          </div></div>`
        : `<div class="card">
            <div class="card-body" style="padding:0">
              <table>
                <thead>
                  <tr><th>Plan Name</th><th>Product</th><th>Tasks</th><th>Environment</th><th>Status</th><th>Created</th><th></th></tr>
                </thead>
                <tbody id="plans-tbody">
                  ${DB.plans.map(p => `
                    <tr>
                      <td><span class="fw-600" style="cursor:pointer;color:var(--primary)" data-plan-detail="${p.id}">${escHtml(p.title)}</span></td>
                      <td class="text-muted text-sm">${escHtml(p.product||'—')}</td>
                      <td>${p.tasks?.length||0} tasks</td>
                      <td class="text-sm">${escHtml(p.testEnvironment||'—')}</td>
                      <td>${statusBadge(p.status)}</td>
                      <td class="text-muted text-sm">${p.created}</td>
                      <td>
                        <div class="flex gap-8">
                          <button class="btn btn-secondary btn-sm" data-edit-plan="${p.id}">Edit</button>
                          <button class="btn btn-danger btn-sm" data-del-plan="${p.id}">Delete</button>
                        </div>
                      </td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`
      }
    </div>`;

  document.getElementById('btn-new-plan')?.addEventListener('click', openPlanModal);
  document.getElementById('btn-empty-plan')?.addEventListener('click', openPlanModal);

  document.querySelectorAll('[data-edit-plan]').forEach(btn =>
    btn.addEventListener('click', () => openPlanModal(btn.dataset.editPlan)));
  document.querySelectorAll('[data-del-plan]').forEach(btn =>
    btn.addEventListener('click', () => deletePlan(btn.dataset.delPlan)));
  document.querySelectorAll('[data-plan-detail]').forEach(el =>
    el.addEventListener('click', () => showPlanDetail(el.dataset.planDetail)));
}

function showPlanDetail(planId) {
  const plan = DB.getPlan(planId);
  if (!plan) return;
  Modal.open(`Plan: ${plan.title}`, `
    <div class="form-section">
      <div class="info-list">
        <div class="info-item"><span class="info-item-label">Product</span><span class="info-item-value">${escHtml(plan.product||'—')}</span></div>
        <div class="info-item"><span class="info-item-label">Status</span><span class="info-item-value">${statusBadge(plan.status)}</span></div>
        <div class="info-item"><span class="info-item-label">Environment</span><span class="info-item-value">${escHtml(plan.testEnvironment||'—')}</span></div>
        <div class="info-item"><span class="info-item-label">Target Profile</span><span class="info-item-value">${escHtml(plan.targetProfile||'—')}</span></div>
        <div class="info-item"><span class="info-item-label">Created</span><span class="info-item-value">${plan.created}</span></div>
      </div>
    </div>
    <div class="form-section-title">Objectives</div>
    <ul style="list-style:disc;padding-left:18px;display:flex;flex-direction:column;gap:5px">
      ${(plan.objectives||[]).map(o=>`<li style="font-size:13.5px;color:var(--text-2)">${escHtml(o)}</li>`).join('')}
    </ul>
    <div class="form-section-title" style="margin-top:12px">Tasks (${plan.tasks?.length||0})</div>
    <div style="display:flex;flex-direction:column;gap:10px">
      ${(plan.tasks||[]).map((t,i)=>`
        <div class="task-card" style="margin:0">
          <div class="task-card-number">Task ${i+1}</div>
          <div class="task-card-title">${escHtml(t.title)}</div>
          <div class="task-card-desc">${escHtml(t.description)}</div>
          ${t.successCriteria?`<div style="margin-top:8px;font-size:12.5px;color:var(--success)">✓ ${escHtml(t.successCriteria)}</div>`:''}
        </div>`).join('')}
    </div>
    ${plan.notes?`<div class="form-section-title" style="margin-top:4px">Notes</div><p style="font-size:13.5px;color:var(--text-2)">${escHtml(plan.notes)}</p>`:''}
  `, { wide: true });
}

function deletePlan(id) {
  if (!confirm('Delete this test plan and all associated sessions and findings?')) return;
  DB.deletePlan(id);
  toast('Plan deleted', 'info');
  renderPlans();
  updateBadges();
}

function openPlanModal(editId = null) {
  const plan = editId ? DB.getPlan(editId) : null;
  const v = (k, def='') => plan ? (plan[k] ?? def) : def;

  const objectivesHTML = (plan?.objectives?.length ? plan.objectives : [''])
    .map(o => dynamicItemHTML(escHtml(o))).join('');

  const tasksHTML = (plan?.tasks?.length ? plan.tasks : [{ title:'', description:'', successCriteria:'', maxTime:180 }])
    .map(t => taskItemHTML(t)).join('');

  Modal.open(plan ? 'Edit Test Plan' : 'New Test Plan', `
    <div class="form-section">
      <div class="form-section-title">Basic Information</div>
      <div class="form-row">
        <div class="form-group">
          <label>Plan Title <span class="required">*</span></label>
          <input class="form-input" id="plan-title" placeholder="e.g. Checkout Flow Usability Study" value="${v('title')}">
        </div>
        <div class="form-group">
          <label>Product / App</label>
          <input class="form-input" id="plan-product" placeholder="e.g. MyApp v2.0" value="${v('product')}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Test Environment</label>
          <select class="form-select" id="plan-env">
            ${['Remote moderated','Remote unmoderated','In-person lab','Field study'].map(e=>`<option ${v('testEnvironment')===e?'selected':''}>${e}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Status</label>
          <select class="form-select" id="plan-status">
            ${['active','draft','completed'].map(s=>`<option ${v('status','active')===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Target User Profile</label>
        <input class="form-input" id="plan-profile" placeholder="e.g. Adults 25–45 who shop online monthly" value="${v('targetProfile')}">
      </div>
    </div>

    <div class="form-section">
      <div class="form-section-title">Research Objectives</div>
      <div class="dynamic-list" id="objectives-list">${objectivesHTML}</div>
      <button class="btn-add-item" id="btn-add-objective">+ Add Objective</button>
    </div>

    <div class="form-section">
      <div class="form-section-title">Tasks</div>
      <div id="tasks-list" style="display:flex;flex-direction:column;gap:12px">${tasksHTML}</div>
      <button class="btn-add-item" id="btn-add-task">+ Add Task</button>
    </div>

    <div class="form-section">
      <div class="form-group">
        <label>Notes / Incentives</label>
        <textarea class="form-textarea" id="plan-notes" placeholder="Participant incentives, special instructions…">${v('notes')}</textarea>
      </div>
    </div>

    <div class="modal-footer">
      <button class="btn btn-secondary" id="plan-cancel">Cancel</button>
      <button class="btn btn-primary" id="plan-save">Save Plan</button>
    </div>
  `, { extraWide: true });

  document.getElementById('plan-cancel').addEventListener('click', Modal.close.bind(Modal));
  document.getElementById('btn-add-objective').addEventListener('click', () => {
    document.getElementById('objectives-list').insertAdjacentHTML('beforeend', dynamicItemHTML(''));
    bindRemoveButtons();
  });
  document.getElementById('btn-add-task').addEventListener('click', () => {
    document.getElementById('tasks-list').insertAdjacentHTML('beforeend', taskItemHTML());
    bindRemoveButtons();
  });
  bindRemoveButtons();
  document.getElementById('plan-save').addEventListener('click', () => savePlan(editId));
}

function dynamicItemHTML(val='') {
  return `<div class="dynamic-item">
    <input class="form-input" value="${val}" placeholder="Enter objective…">
    <button class="btn-remove-item" title="Remove">×</button>
  </div>`;
}

function taskItemHTML(t={}) {
  return `<div class="card" style="border-radius:var(--radius);padding:14px;border-color:var(--border)" data-task-item>
    <div class="form-row">
      <div class="form-group">
        <label>Task Title</label>
        <input class="form-input task-title" placeholder="What the participant must do" value="${escHtml(t.title||'')}">
      </div>
      <div class="form-group">
        <label>Max Time (seconds)</label>
        <input class="form-input task-maxtime" type="number" min="30" max="3600" value="${t.maxTime||180}">
      </div>
    </div>
    <div class="form-group">
      <label>Task Description / Scenario</label>
      <textarea class="form-textarea task-desc" placeholder="Describe the scenario and starting point…" style="min-height:60px">${escHtml(t.description||'')}</textarea>
    </div>
    <div class="form-group">
      <label>Success Criteria</label>
      <input class="form-input task-criteria" placeholder="How will you know the task is complete?" value="${escHtml(t.successCriteria||'')}">
    </div>
    <button class="btn-remove-item" style="margin-top:8px;width:auto;padding:4px 10px;font-size:12px" title="Remove task">Remove task ×</button>
  </div>`;
}

function bindRemoveButtons() {
  document.querySelectorAll('.btn-remove-item').forEach(btn => {
    btn.onclick = () => btn.closest('.dynamic-item, [data-task-item]')?.remove();
  });
}

function savePlan(editId) {
  const title = document.getElementById('plan-title').value.trim();
  if (!title) { toast('Plan title is required', 'error'); return; }

  const objectives = [...document.querySelectorAll('#objectives-list .dynamic-item input')]
    .map(i => i.value.trim()).filter(Boolean);

  const tasks = [...document.querySelectorAll('[data-task-item]')].map(el => ({
    id: 'task-' + uid(),
    title:           el.querySelector('.task-title').value.trim(),
    description:     el.querySelector('.task-desc').value.trim(),
    successCriteria: el.querySelector('.task-criteria').value.trim(),
    maxTime:         parseInt(el.querySelector('.task-maxtime').value) || 180
  })).filter(t => t.title);

  const data = {
    title,
    product:         document.getElementById('plan-product').value.trim(),
    testEnvironment: document.getElementById('plan-env').value,
    status:          document.getElementById('plan-status').value,
    targetProfile:   document.getElementById('plan-profile').value.trim(),
    notes:           document.getElementById('plan-notes').value.trim(),
    objectives, tasks
  };

  if (editId) { DB.updatePlan(editId, data); toast('Plan updated', 'success'); }
  else { DB.addPlan(data); toast('Plan created', 'success'); }
  Modal.close();
  renderPlans();
  updateBadges();
}

/* =========================================================
   PARTICIPANTS
   ========================================================= */
function renderParticipants() {
  document.getElementById('view-container').innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <div class="page-title">Participants</div>
        <div class="page-subtitle">Recruit and manage test participants</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="btn-new-participant">+ Recruit Participant</button>
      </div>
    </div>
    <div class="page-body">
      ${DB.participants.length === 0
        ? `<div class="card"><div class="empty-state">
            <div class="empty-state-icon"><svg width="24" height="24" viewBox="0 0 20 20" fill="currentColor"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg></div>
            <div class="empty-state-title">No participants yet</div>
            <div class="empty-state-desc">Recruit participants who match your target user profile.</div>
            <button class="btn btn-primary mt-16" id="btn-empty-participant">Recruit first participant</button>
          </div></div>`
        : `<div class="card">
            <div class="card-body" style="padding:0">
              <table>
                <thead><tr><th>Name</th><th>Age</th><th>Occupation</th><th>Tech Level</th><th>Shops Online</th><th>Device</th><th>Recruited</th><th></th></tr></thead>
                <tbody>
                  ${DB.participants.map(p => `
                    <tr>
                      <td>
                        <div class="flex items-center gap-8">
                          <div class="avatar avatar-sm">${initials(p.name)}</div>
                          <span class="fw-600">${escHtml(p.name)}</span>
                        </div>
                      </td>
                      <td>${escHtml(p.age||'—')}</td>
                      <td class="text-sm">${escHtml(p.occupation||'—')}</td>
                      <td>${techBadge(p.techProficiency)}</td>
                      <td class="text-sm">${escHtml(p.shopsOnline||'—')}</td>
                      <td class="text-sm">${escHtml(p.device||'—')}</td>
                      <td class="text-muted text-sm">${p.recruited||p.id?.slice(0,10)||'—'}</td>
                      <td>
                        <div class="flex gap-8">
                          <button class="btn btn-secondary btn-sm" data-edit-p="${p.id}">Edit</button>
                          <button class="btn btn-danger btn-sm" data-del-p="${p.id}">Delete</button>
                        </div>
                      </td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`
      }
    </div>`;

  document.getElementById('btn-new-participant')?.addEventListener('click', openParticipantModal);
  document.getElementById('btn-empty-participant')?.addEventListener('click', openParticipantModal);
  document.querySelectorAll('[data-edit-p]').forEach(b => b.addEventListener('click', () => openParticipantModal(b.dataset.editP)));
  document.querySelectorAll('[data-del-p]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Remove this participant?')) return;
    DB.deleteParticipant(b.dataset.delP);
    toast('Participant removed', 'info');
    renderParticipants();
    updateBadges();
  }));
}

function techBadge(level) {
  const map = { novice:'badge-amber', intermediate:'badge-blue', expert:'badge-purple' };
  return `<span class="badge ${map[level]||'badge-gray'}">${level||'—'}</span>`;
}

function openParticipantModal(editId = null) {
  const p = editId ? DB.getParticipant(editId) : null;
  const v = (k, def='') => p ? (p[k] ?? def) : def;

  Modal.open(p ? 'Edit Participant' : 'Recruit Participant', `
    <div class="form-section">
      <div class="form-row">
        <div class="form-group">
          <label>Full Name <span class="required">*</span></label>
          <input class="form-input" id="p-name" placeholder="Participant name or pseudonym" value="${v('name')}">
        </div>
        <div class="form-group">
          <label>Age Range</label>
          <select class="form-select" id="p-age">
            ${['18–24','25–34','35–44','45–54','55–64','65+'].map(a=>`<option ${v('age')===a?'selected':''}>${a}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Gender</label>
          <select class="form-select" id="p-gender">
            ${['Male','Female','Non-binary','Prefer not to say'].map(g=>`<option ${v('gender')===g?'selected':''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Occupation</label>
          <input class="form-input" id="p-occupation" placeholder="Job title or student" value="${v('occupation')}">
        </div>
      </div>
    </div>
    <div class="form-section">
      <div class="form-section-title">Digital Profile</div>
      <div class="form-row">
        <div class="form-group">
          <label>Tech Proficiency</label>
          <select class="form-select" id="p-tech">
            ${['novice','intermediate','expert'].map(t=>`<option ${v('techProficiency')===t?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Shops Online</label>
          <select class="form-select" id="p-shops">
            ${['daily','weekly','monthly','rarely','never'].map(s=>`<option ${v('shopsOnline')===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Primary Device</label>
          <input class="form-input" id="p-device" placeholder="e.g. MacBook Pro, iPhone 14" value="${v('device')}">
        </div>
        <div class="form-group">
          <label>Primary Browser</label>
          <input class="form-input" id="p-browser" placeholder="e.g. Chrome, Safari" value="${v('browser')}">
        </div>
      </div>
      <div class="form-group">
        <label>Screener Notes</label>
        <textarea class="form-textarea" id="p-notes" placeholder="Why this participant was selected, any relevant background…">${v('notes')}</textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="p-cancel">Cancel</button>
      <button class="btn btn-primary" id="p-save">Save</button>
    </div>
  `);

  document.getElementById('p-cancel').addEventListener('click', Modal.close.bind(Modal));
  document.getElementById('p-save').addEventListener('click', () => {
    const name = document.getElementById('p-name').value.trim();
    if (!name) { toast('Name is required', 'error'); return; }
    const data = {
      name, age: document.getElementById('p-age').value,
      gender: document.getElementById('p-gender').value,
      occupation: document.getElementById('p-occupation').value.trim(),
      techProficiency: document.getElementById('p-tech').value,
      shopsOnline: document.getElementById('p-shops').value,
      device: document.getElementById('p-device').value.trim(),
      browser: document.getElementById('p-browser').value.trim(),
      notes: document.getElementById('p-notes').value.trim()
    };
    if (editId) { DB.updateParticipant(editId, data); toast('Participant updated', 'success'); }
    else { DB.addParticipant(data); toast('Participant recruited', 'success'); }
    Modal.close();
    renderParticipants();
    updateBadges();
  });
}

/* =========================================================
   SESSIONS
   ========================================================= */
function renderSessions() {
  document.getElementById('view-container').innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <div class="page-title">Sessions</div>
        <div class="page-subtitle">Schedule, run, and record usability test sessions</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" id="btn-new-session">+ Schedule Session</button>
      </div>
    </div>
    <div class="page-body">
      <div class="card">
        <div class="card-body" style="padding:0">
          ${DB.sessions.length === 0
            ? `<div class="empty-state">
                <div class="empty-state-icon"><svg width="24" height="24" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clip-rule="evenodd"/></svg></div>
                <div class="empty-state-title">No sessions scheduled</div>
                <div class="empty-state-desc">Create a test plan and recruit participants first, then schedule sessions.</div>
              </div>`
            : `<table>
                <thead><tr><th>Participant</th><th>Plan</th><th>Date</th><th>Moderator</th><th>Tasks</th><th>SUS</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  ${DB.sessions.map(s => {
                    const p  = DB.getParticipant(s.participantId);
                    const pl = DB.getPlan(s.planId);
                    const sus = s.susScores?.length === 10 ? calcSus(s.susScores) : null;
                    const done = (s.tasks||[]).filter(t=>t.success).length;
                    const total = pl?.tasks?.length || 0;
                    return `<tr>
                      <td><div class="flex items-center gap-8"><div class="avatar avatar-sm">${initials(p?.name)}</div><span class="fw-600">${escHtml(p?.name||'Unknown')}</span></div></td>
                      <td class="text-sm">${escHtml(pl?.title||'—')}</td>
                      <td class="text-sm">${s.date||s.created}</td>
                      <td class="text-sm">${escHtml(s.moderator||'—')}</td>
                      <td class="text-sm">${done}/${total}</td>
                      <td>${sus !== null ? `<span class="fw-600 ${susGrade(sus).cls}">${sus}</span>` : '—'}</td>
                      <td>${statusBadge(s.status)}</td>
                      <td>
                        <div class="flex gap-8">
                          ${s.status !== 'completed' ? `<button class="btn btn-success btn-sm" data-run-session="${s.id}">▶ Run</button>` : `<button class="btn btn-secondary btn-sm" data-view-session="${s.id}">View</button>`}
                          <button class="btn btn-danger btn-sm" data-del-session="${s.id}">Delete</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>`
          }
        </div>
      </div>
    </div>`;

  document.getElementById('btn-new-session')?.addEventListener('click', openSessionModal);
  document.querySelectorAll('[data-run-session]').forEach(b =>
    b.addEventListener('click', () => openSessionRunner(b.dataset.runSession)));
  document.querySelectorAll('[data-view-session]').forEach(b =>
    b.addEventListener('click', () => viewCompletedSession(b.dataset.viewSession)));
  document.querySelectorAll('[data-del-session]').forEach(b =>
    b.addEventListener('click', () => {
      if (!confirm('Delete this session?')) return;
      DB.deleteSession(b.dataset.delSession);
      toast('Session deleted', 'info');
      renderSessions();
      updateBadges();
    }));
}

function openSessionModal() {
  if (!DB.plans.length) { toast('Create a test plan first', 'warning'); return; }
  if (!DB.participants.length) { toast('Recruit at least one participant first', 'warning'); return; }

  Modal.open('Schedule Session', `
    <div class="form-section">
      <div class="form-group">
        <label>Test Plan <span class="required">*</span></label>
        <select class="form-select" id="sess-plan"><option value="">Select a plan…</option>${planOptions()}</select>
      </div>
      <div class="form-group">
        <label>Participant <span class="required">*</span></label>
        <select class="form-select" id="sess-participant"><option value="">Select participant…</option>${participantOptions()}</select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Session Date</label>
          <input class="form-input" type="date" id="sess-date" value="${today()}">
        </div>
        <div class="form-group">
          <label>Moderator Name</label>
          <input class="form-input" id="sess-moderator" placeholder="Who will run the session?">
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="sess-cancel">Cancel</button>
      <button class="btn btn-primary" id="sess-save">Schedule</button>
    </div>
  `);

  document.getElementById('sess-cancel').addEventListener('click', Modal.close.bind(Modal));
  document.getElementById('sess-save').addEventListener('click', () => {
    const planId = document.getElementById('sess-plan').value;
    const participantId = document.getElementById('sess-participant').value;
    if (!planId || !participantId) { toast('Plan and participant are required', 'error'); return; }
    DB.addSession({
      planId, participantId,
      date: document.getElementById('sess-date').value,
      moderator: document.getElementById('sess-moderator').value.trim()
    });
    toast('Session scheduled', 'success');
    Modal.close();
    renderSessions();
    updateBadges();
  });
}

/* ---- Session Runner ---- */
let _runner = null; // active runner state

function openSessionRunner(sessionId) {
  const session  = DB.getSession(sessionId);
  const plan     = DB.getPlan(session?.planId);
  const participant = DB.getParticipant(session?.participantId);
  if (!session || !plan) { toast('Session or plan not found', 'error'); return; }

  _runner = {
    sessionId, plan, session, participant,
    taskIndex: 0,
    taskResults: [],
    timerInterval: null,
    elapsed: 0,
    running: false
  };

  renderRunnerStep();
}

function renderRunnerStep() {
  const r = _runner;
  const tasks = r.plan.tasks || [];
  const isIntro = r.taskIndex === -1;
  const isSus   = r.taskIndex === tasks.length;
  const isPost  = r.taskIndex === tasks.length + 1;

  const totalSteps = tasks.length + 3; // intro + tasks + sus + post
  const currentStep = r.taskIndex + 1; // intro=0, task0=1, …

  const progressHTML = buildProgressHTML(tasks.length, r.taskIndex);

  let bodyHTML = '';

  if (r.taskIndex === -2) {
    // Intro
    bodyHTML = `
      <div class="text-center" style="padding:24px 0">
        <div class="avatar avatar-lg" style="margin:0 auto 16px">${initials(r.participant?.name)}</div>
        <h2 style="font-size:20px;font-weight:700;margin-bottom:6px">${escHtml(r.participant?.name||'Participant')}</h2>
        <p style="color:var(--text-2);margin-bottom:24px">Plan: <strong>${escHtml(r.plan.title)}</strong></p>
        <p style="font-size:13.5px;color:var(--text-2);max-width:460px;margin:0 auto 28px">
          This session has <strong>${tasks.length} tasks</strong> followed by a short SUS questionnaire. You will time each task and record the outcome.
        </p>
        <button class="btn btn-primary btn-lg" id="runner-start">Begin Session ▶</button>
      </div>`;
  } else if (r.taskIndex >= 0 && r.taskIndex < tasks.length) {
    const task = tasks[r.taskIndex];
    bodyHTML = `
      ${progressHTML}
      <div class="task-card">
        <div class="task-card-number">Task ${r.taskIndex + 1} of ${tasks.length}</div>
        <div class="task-card-title">${escHtml(task.title)}</div>
        <div class="task-card-desc">${escHtml(task.description)}</div>
        ${task.successCriteria ? `<div style="margin-top:10px;font-size:12.5px;color:var(--success)">✓ Success: ${escHtml(task.successCriteria)}</div>` : ''}
        <div style="margin-top:8px;font-size:12px;color:var(--text-3)">Max time: ${fmt(task.maxTime||180)}</div>
      </div>
      <div class="timer-display stopped" id="timer-display">0:00</div>
      <div class="timer-controls">
        <button class="btn btn-primary" id="timer-start">▶ Start Timer</button>
        <button class="btn btn-secondary" id="timer-reset">↺ Reset</button>
      </div>
      <div class="form-group" style="max-width:200px;margin:0 auto 12px">
        <label>Errors counted</label>
        <input class="form-input" type="number" id="task-errors" value="0" min="0" style="text-align:center">
      </div>
      <div class="form-group" style="margin-bottom:0">
        <label>Observer Notes</label>
        <textarea class="form-textarea" id="task-obs-notes" placeholder="Verbal comments, confusions, behaviours noticed…" style="min-height:60px"></textarea>
      </div>
      <div style="margin-top:16px">
        <p style="text-align:center;font-size:13px;color:var(--text-2);margin-bottom:10px">Task Outcome</p>
        <div class="outcome-btns">
          <button class="outcome-btn success-btn" data-outcome="success"><span class="outcome-icon">✓</span>Success</button>
          <button class="outcome-btn partial-btn" data-outcome="partial"><span class="outcome-icon">◐</span>Partial</button>
          <button class="outcome-btn fail-btn" data-outcome="fail"><span class="outcome-icon">✕</span>Fail</button>
        </div>
      </div>`;
  } else if (isSus) {
    bodyHTML = `
      ${progressHTML}
      <div style="margin-bottom:16px">
        <div class="task-card-title" style="text-align:center;margin-bottom:4px">SUS Questionnaire</div>
        <p style="text-align:center;font-size:13px;color:var(--text-2)">Rate each statement: 1 = Strongly Disagree, 5 = Strongly Agree</p>
      </div>
      <div id="sus-form">${SUS_QUESTIONS.map((q, i) => `
        <div class="sus-question">
          <div class="sus-q-text">${i+1}. ${q}</div>
          <div class="sus-scale">
            ${[1,2,3,4,5].map(n=>`<div class="sus-option">
              <input type="radio" name="sus-${i}" id="sus-${i}-${n}" value="${n}">
              <label for="sus-${i}-${n}">${n}</label>
            </div>`).join('')}
          </div>
          <div class="sus-scale-labels"><span>Strongly Disagree</span><span>Strongly Agree</span></div>
        </div>`).join('')}
      </div>
      <div style="margin-top:20px;text-align:right">
        <button class="btn btn-primary" id="sus-submit">Continue →</button>
      </div>`;
  } else if (isPost) {
    bodyHTML = `
      ${progressHTML}
      <div class="task-card-title" style="text-align:center;margin-bottom:16px">Post-Session Debrief</div>
      <div class="form-group">
        <label>Overall Satisfaction (1–5)</label>
        <div class="flex items-center gap-12">
          <input type="range" class="form-range" id="satisfaction" min="1" max="5" step="1" value="3" style="flex:1">
          <span id="satisfaction-val" style="font-size:18px;font-weight:700;min-width:24px;text-align:center">3</span>
        </div>
        <div class="range-labels"><span>1 - Very Dissatisfied</span><span>5 - Very Satisfied</span></div>
      </div>
      <div class="form-group">
        <label>Participant's Closing Comments</label>
        <textarea class="form-textarea" id="post-comments" placeholder="What did the participant say about the overall experience?" style="min-height:80px"></textarea>
      </div>
      <div class="form-group">
        <label>Moderator's Summary Notes</label>
        <textarea class="form-textarea" id="post-moderator" placeholder="Key observations, surprising moments, follow-up questions…" style="min-height:80px"></textarea>
      </div>
      <div style="margin-top:20px;text-align:right">
        <button class="btn btn-success btn-lg" id="runner-finish">✓ Complete Session</button>
      </div>`;
  }

  Modal.open(`Session: ${escHtml(r.participant?.name||'Participant')}`, bodyHTML, { wide: true });

  // Bind events
  document.getElementById('runner-start')?.addEventListener('click', () => {
    _runner.taskIndex = 0;
    renderRunnerStep();
  });

  // Timer
  if (r.taskIndex >= 0 && r.taskIndex < tasks.length) {
    _runner.elapsed = 0;
    _runner.running = false;
    const display = () => {
      const el = document.getElementById('timer-display');
      if (el) { el.textContent = fmt(_runner.elapsed); el.className = `timer-display ${_runner.running ? 'running' : 'stopped'}`; }
    };

    document.getElementById('timer-start')?.addEventListener('click', e => {
      if (!_runner.running) {
        _runner.running = true;
        e.target.textContent = '⏸ Pause';
        _runner.timerInterval = setInterval(() => { _runner.elapsed++; display(); }, 1000);
      } else {
        _runner.running = false;
        e.target.textContent = '▶ Resume';
        clearInterval(_runner.timerInterval);
      }
    });

    document.getElementById('timer-reset')?.addEventListener('click', () => {
      clearInterval(_runner.timerInterval);
      _runner.running = false;
      _runner.elapsed = 0;
      const btn = document.getElementById('timer-start');
      if (btn) btn.textContent = '▶ Start Timer';
      display();
    });

    document.querySelectorAll('.outcome-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        clearInterval(_runner.timerInterval);
        _runner.running = false;

        const outcome = btn.dataset.outcome;
        _runner.taskResults.push({
          taskIndex: r.taskIndex,
          success: outcome,
          timeOnTask: _runner.elapsed,
          errors: parseInt(document.getElementById('task-errors')?.value||'0'),
          notes: document.getElementById('task-obs-notes')?.value.trim()||''
        });
        _runner.taskIndex++;
        renderRunnerStep();
      });
    });
  }

  // SUS submit
  document.getElementById('sus-submit')?.addEventListener('click', () => {
    const scores = SUS_QUESTIONS.map((_, i) => {
      const checked = document.querySelector(`input[name="sus-${i}"]:checked`);
      return checked ? parseInt(checked.value) : null;
    });
    if (scores.some(s => s === null)) { toast('Please answer all SUS questions', 'warning'); return; }
    _runner.susScores = scores;
    _runner.taskIndex++;
    renderRunnerStep();
  });

  // Satisfaction slider
  const satSlider = document.getElementById('satisfaction');
  satSlider?.addEventListener('input', () => {
    document.getElementById('satisfaction-val').textContent = satSlider.value;
  });

  // Finish
  document.getElementById('runner-finish')?.addEventListener('click', () => {
    DB.updateSession(_runner.sessionId, {
      status: 'completed',
      tasks: _runner.taskResults,
      susScores: _runner.susScores || [],
      satisfactionRating: parseInt(document.getElementById('satisfaction')?.value||'3'),
      postTestNotes: document.getElementById('post-comments')?.value.trim()||'',
      observerNotes: document.getElementById('post-moderator')?.value.trim()||''
    });
    toast('Session completed!', 'success');
    Modal.close();
    _runner = null;
    renderSessions();
  });
}

// Show completed session detail
function viewCompletedSession(sessionId) {
  const s = DB.getSession(sessionId);
  const plan = DB.getPlan(s?.planId);
  const p = DB.getParticipant(s?.participantId);
  if (!s) return;

  const sus = s.susScores?.length === 10 ? calcSus(s.susScores) : null;
  const susG = sus !== null ? susGrade(sus) : null;

  Modal.open(`Session Detail — ${escHtml(p?.name||'Unknown')}`, `
    <div class="two-col" style="gap:12px;margin-bottom:16px">
      <div class="info-list">
        <div class="info-item"><span class="info-item-label">Plan</span><span class="info-item-value">${escHtml(plan?.title||'—')}</span></div>
        <div class="info-item"><span class="info-item-label">Date</span><span class="info-item-value">${s.date||s.created}</span></div>
        <div class="info-item"><span class="info-item-label">Moderator</span><span class="info-item-value">${escHtml(s.moderator||'—')}</span></div>
      </div>
      <div class="info-list">
        <div class="info-item"><span class="info-item-label">Satisfaction</span><span class="info-item-value">${'★'.repeat(s.satisfactionRating||0)}${'☆'.repeat(5-(s.satisfactionRating||0))}</span></div>
        <div class="info-item"><span class="info-item-label">SUS Score</span><span class="info-item-value ${susG?.cls||''}">${sus !== null ? `${sus} (${susG?.label})` : '—'}</span></div>
      </div>
    </div>

    <div class="form-section-title">Task Results</div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Task</th><th>Outcome</th><th>Time</th><th>Errors</th><th>Notes</th></tr></thead>
        <tbody>
          ${(s.tasks||[]).map(t => {
            const task = plan?.tasks?.[t.taskIndex];
            const outMap = { success:'badge-green', partial:'badge-amber', fail:'badge-red' };
            return `<tr>
              <td>${t.taskIndex+1}</td>
              <td class="fw-600">${escHtml(task?.title||`Task ${t.taskIndex+1}`)}</td>
              <td><span class="badge ${outMap[t.success]||'badge-gray'}">${t.success||'—'}</span></td>
              <td>${fmt(t.timeOnTask||0)}</td>
              <td>${t.errors||0}</td>
              <td class="text-sm text-muted">${escHtml(t.notes||'—')}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>
    ${s.postTestNotes ? `<div class="form-section-title" style="margin-top:16px">Participant Comments</div><p style="font-size:13.5px;color:var(--text-2)">${escHtml(s.postTestNotes)}</p>` : ''}
    ${s.observerNotes ? `<div class="form-section-title" style="margin-top:8px">Observer Notes</div><p style="font-size:13.5px;color:var(--text-2)">${escHtml(s.observerNotes)}</p>` : ''}
  `, { wide: true });
}

const SUS_QUESTIONS = [
  'I think that I would like to use this system frequently.',
  'I found the system unnecessarily complex.',
  'I thought the system was easy to use.',
  'I think that I would need the support of a technical person to use this system.',
  'I found the various functions in this system were well integrated.',
  'I thought there was too much inconsistency in this system.',
  'I would imagine that most people would learn to use this system very quickly.',
  'I found the system very cumbersome to use.',
  'I felt very confident using the system.',
  'I needed to learn a lot of things before I could get going with this system.'
];

function buildProgressHTML(taskCount, currentIndex) {
  const steps = ['Intro', ...Array.from({length:taskCount},(_,i)=>`T${i+1}`), 'SUS', 'Debrief'];
  return `<div class="session-progress" style="margin-bottom:20px">
    ${steps.map((label, i) => {
      const isCompleted = i < currentIndex + 1;
      const isActive    = i === currentIndex + 1;
      return `<div class="progress-step ${isCompleted?'completed':''} ${isActive?'active':''}">
        <div class="step-circle">${isCompleted ? '✓' : i + 1}</div>
        <div class="step-label">${label}</div>
      </div>`;
    }).join('')}
  </div>`;
}

/* =========================================================
   ANALYSIS
   ========================================================= */
function renderAnalysis() {
  const completedPlans = DB.plans.filter(p =>
    DB.getSessionsForPlan(p.id).length > 0);

  document.getElementById('view-container').innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <div class="page-title">Analysis</div>
        <div class="page-subtitle">Metrics, findings, and usability insights</div>
      </div>
      <div class="page-actions">
        <select class="form-select" id="analysis-plan-select" style="min-width:220px">
          <option value="">— Select a plan —</option>
          ${DB.plans.map(p=>`<option value="${p.id}">${escHtml(p.title)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="page-body" id="analysis-body">
      ${DB.plans.length === 0
        ? `<div class="card"><div class="empty-state"><div class="empty-state-title">No plans to analyze</div><div class="empty-state-desc">Create test plans and run sessions to see analytics here.</div></div></div>`
        : `<div class="card"><div class="empty-state"><div class="empty-state-title">Select a plan above</div><div class="empty-state-desc">Choose a test plan to view its usability metrics and findings.</div></div></div>`
      }
    </div>`;

  document.getElementById('analysis-plan-select')?.addEventListener('change', e => {
    if (e.target.value) renderAnalysisForPlan(e.target.value);
  });

  // Auto-select first plan with data
  if (completedPlans.length > 0) {
    const sel = document.getElementById('analysis-plan-select');
    if (sel) { sel.value = completedPlans[0].id; renderAnalysisForPlan(completedPlans[0].id); }
  }
}

function renderAnalysisForPlan(planId) {
  const plan     = DB.getPlan(planId);
  const sessions = DB.getSessionsForPlan(planId);
  const metrics  = DB.getTaskMetrics(planId);
  const avgSus   = DB.getAvgSus(planId);
  const findings = DB.getFindingsForPlan(planId);

  if (!plan) return;

  const body = document.getElementById('analysis-body');
  if (!body) return;

  if (sessions.length === 0) {
    body.innerHTML = `<div class="card"><div class="empty-state"><div class="empty-state-title">No completed sessions yet</div><div class="empty-state-desc">Run sessions for "${escHtml(plan.title)}" to see analytics.</div></div></div>`;
    return;
  }

  const susG = avgSus !== null ? susGrade(avgSus) : null;
  const allTimes = sessions.flatMap(s => (s.tasks||[]).map(t => t.timeOnTask||0)).filter(t=>t>0);
  const avgTime  = allTimes.length ? Math.round(allTimes.reduce((a,b)=>a+b,0)/allTimes.length) : 0;
  const satisfactions = sessions.map(s=>s.satisfactionRating||0).filter(Boolean);
  const avgSat = satisfactions.length ? (satisfactions.reduce((a,b)=>a+b,0)/satisfactions.length).toFixed(1) : '—';

  body.innerHTML = `
    <!-- KPI row -->
    <div class="stats-grid">
      <div class="stat-card blue">
        <div class="stat-label">Participants</div>
        <div class="stat-value">${sessions.length}</div>
        <div class="stat-sub">Completed sessions</div>
      </div>
      <div class="stat-card ${avgSus!==null&&avgSus>=70?'green':avgSus!==null&&avgSus>=50?'amber':'red'}">
        <div class="stat-label">Avg SUS Score</div>
        <div class="stat-value">${avgSus ?? '—'}</div>
        <div class="stat-sub">${susG ? `${susG.grade} — ${susG.label}` : 'No data'}</div>
      </div>
      <div class="stat-card green">
        <div class="stat-label">Avg Task Time</div>
        <div class="stat-value">${fmt(avgTime)}</div>
        <div class="stat-sub">Per task</div>
      </div>
      <div class="stat-card purple">
        <div class="stat-label">Satisfaction</div>
        <div class="stat-value">${avgSat}</div>
        <div class="stat-sub">Out of 5</div>
      </div>
      <div class="stat-card red">
        <div class="stat-label">Findings</div>
        <div class="stat-value">${findings.length}</div>
        <div class="stat-sub">${findings.filter(f=>f.severity==='critical').length} critical, ${findings.filter(f=>f.severity==='high').length} high</div>
      </div>
    </div>

    <div class="two-col">
      <!-- Task Completion Chart -->
      <div class="card">
        <div class="card-header"><div class="card-title">Task Completion Rates</div></div>
        <div class="card-body">
          <div class="chart-container" style="min-height:220px"><canvas id="chart-completion"></canvas></div>
        </div>
      </div>

      <!-- SUS per participant -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">SUS Score Distribution</div>
            <div class="card-subtitle">Per participant</div>
          </div>
          ${avgSus !== null ? `<div class="sus-score-display" style="padding:0;gap:2px">
            <div class="sus-score-number ${susG?.cls}" style="font-size:36px">${avgSus}</div>
            <div class="sus-score-label text-muted">${susG?.label}</div>
          </div>` : ''}
        </div>
        <div class="card-body">
          <div class="chart-container" style="min-height:220px"><canvas id="chart-sus"></canvas></div>
        </div>
      </div>
    </div>

    <!-- Task details table -->
    <div class="card">
      <div class="card-header">
        <div class="card-title">Task-Level Metrics</div>
        <div class="card-subtitle">Across ${sessions.length} sessions</div>
      </div>
      <div class="card-body" style="padding:0">
        <table>
          <thead><tr><th>#</th><th>Task</th><th>Completion</th><th>Success</th><th>Partial</th><th>Fail</th><th>Avg Time</th><th>Avg Errors</th></tr></thead>
          <tbody>
            ${metrics.map(m => `
              <tr>
                <td>${m.idx+1}</td>
                <td class="fw-600">${escHtml(m.task?.title||'—')}</td>
                <td>
                  <div class="metric-bar-wrap" style="flex:unset;width:80px;display:inline-block;vertical-align:middle;margin-right:6px">
                    <div class="metric-bar ${m.completionRate>=70?'green':m.completionRate>=40?'':'red'}" style="width:${m.completionRate}%"></div>
                  </div>
                  <span class="fw-600">${m.completionRate}%</span>
                </td>
                <td><span class="badge badge-green">${m.success}</span></td>
                <td><span class="badge badge-amber">${m.partial}</span></td>
                <td><span class="badge badge-red">${m.fail}</span></td>
                <td>${fmt(m.avgTime)}</td>
                <td>${m.avgErr}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Findings -->
    <div class="card">
      <div class="card-header">
        <div class="card-title">Findings & Issues</div>
        <div class="card-subtitle">${findings.length} identified issues</div>
        <button class="btn btn-primary btn-sm" id="btn-add-finding">+ Add Finding</button>
      </div>
      <div class="card-body" style="display:flex;flex-direction:column;gap:12px;padding:16px">
        ${findings.length === 0
          ? `<div class="empty-state" style="padding:24px"><div class="empty-state-title">No findings yet</div><div class="empty-state-desc">Log issues discovered during sessions.</div></div>`
          : [...findings].sort((a,b)=>{const o={critical:0,high:1,medium:2,low:3};return (o[a.severity]??4)-(o[b.severity]??4);}).map(f=>`
            <div class="finding-card">
              <div class="finding-header">
                <div class="finding-title">${escHtml(f.title)}</div>
                <div class="flex gap-8">
                  ${severityBadge(f.severity)}
                  <span class="badge badge-gray">${escHtml(f.category||'general')}</span>
                  <button class="btn btn-danger btn-sm btn-icon" data-del-finding="${f.id}" title="Delete">×</button>
                </div>
              </div>
              <div class="finding-desc">${escHtml(f.description)}</div>
              ${f.affectedParticipants?.length ? `<div class="chip-list">${f.affectedParticipants.map(pid=>{const pp=DB.getParticipant(pid);return `<span class="chip">${escHtml(pp?.name||pid)}</span>`;}).join('')}</div>` : ''}
              ${f.recommendation ? `<div class="finding-rec">${escHtml(f.recommendation)}</div>` : ''}
            </div>`).join('')
        }
      </div>
    </div>`;

  // Charts
  setTimeout(() => {
    // Completion Chart
    const ctxC = document.getElementById('chart-completion');
    if (ctxC) {
      new Chart(ctxC, {
        type: 'bar',
        data: {
          labels: metrics.map((m,i)=>`T${i+1}`),
          datasets: [
            { label:'Success', data: metrics.map(m=>m.success), backgroundColor:'#10B981', borderRadius:4 },
            { label:'Partial', data: metrics.map(m=>m.partial), backgroundColor:'#F59E0B', borderRadius:4 },
            { label:'Fail',    data: metrics.map(m=>m.fail),    backgroundColor:'#EF4444', borderRadius:4 }
          ]
        },
        options: {
          responsive:true, maintainAspectRatio:false,
          scales: { x:{ stacked:true }, y:{ stacked:true, ticks:{stepSize:1} } },
          plugins: { legend:{ position:'bottom' } }
        }
      });
    }

    // SUS per participant
    const ctxS = document.getElementById('chart-sus');
    if (ctxS) {
      const susData = sessions
        .filter(s=>s.susScores?.length===10)
        .map(s => ({ name: DB.getParticipant(s.participantId)?.name||'?', score: calcSus(s.susScores) }));
      new Chart(ctxS, {
        type: 'bar',
        data: {
          labels: susData.map(d=>d.name),
          datasets:[{
            label:'SUS Score',
            data: susData.map(d=>d.score),
            backgroundColor: susData.map(d=>d.score>=70?'#10B981':d.score>=50?'#F59E0B':'#EF4444'),
            borderRadius:4
          }]
        },
        options: {
          responsive:true, maintainAspectRatio:false,
          scales:{ y:{ min:0, max:100, ticks:{ callback:v=>`${v}` } } },
          plugins:{ legend:{display:false}, annotation:{annotations:{line70:{type:'line',yMin:70,yMax:70,borderColor:'rgba(0,0,0,.2)',borderDash:[4,4]}}} }
        }
      });
    }
  }, 100);

  document.getElementById('btn-add-finding')?.addEventListener('click', () => openFindingModal(planId));
  document.querySelectorAll('[data-del-finding]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Delete this finding?')) return;
    DB.deleteFinding(b.dataset.delFinding);
    toast('Finding deleted', 'info');
    renderAnalysisForPlan(planId);
  }));
}

function openFindingModal(planId) {
  Modal.open('Add Finding', `
    <div class="form-group">
      <label>Title <span class="required">*</span></label>
      <input class="form-input" id="f-title" placeholder="Short descriptive title">
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Severity</label>
        <select class="form-select" id="f-severity">
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium" selected>Medium</option>
          <option value="low">Low</option>
        </select>
      </div>
      <div class="form-group">
        <label>Category</label>
        <select class="form-select" id="f-category">
          ${['navigation','interaction','content','visual','performance','other'].map(c=>`<option>${c}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-group">
      <label>Description</label>
      <textarea class="form-textarea" id="f-desc" placeholder="Describe the issue, when it occurred, and its impact…"></textarea>
    </div>
    <div class="form-group">
      <label>Recommendation</label>
      <textarea class="form-textarea" id="f-rec" placeholder="Suggested design improvement or fix…"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="f-cancel">Cancel</button>
      <button class="btn btn-primary" id="f-save">Add Finding</button>
    </div>
  `);

  document.getElementById('f-cancel').addEventListener('click', Modal.close.bind(Modal));
  document.getElementById('f-save').addEventListener('click', () => {
    const title = document.getElementById('f-title').value.trim();
    if (!title) { toast('Title is required', 'error'); return; }
    DB.addFinding({
      planId, title,
      severity: document.getElementById('f-severity').value,
      category: document.getElementById('f-category').value,
      description: document.getElementById('f-desc').value.trim(),
      recommendation: document.getElementById('f-rec').value.trim()
    });
    toast('Finding added', 'success');
    Modal.close();
    renderAnalysisForPlan(planId);
  });
}

/* =========================================================
   REPORTS
   ========================================================= */
function renderReports() {
  document.getElementById('view-container').innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <div class="page-title">Reports</div>
        <div class="page-subtitle">Generate and export usability test reports</div>
      </div>
      <div class="page-actions">
        <select class="form-select" id="report-plan-select" style="min-width:220px">
          <option value="">— Select a plan —</option>
          ${DB.plans.map(p=>`<option value="${p.id}">${escHtml(p.title)}</option>`).join('')}
        </select>
        <button class="btn btn-secondary" id="btn-print-report">🖨 Print / Export PDF</button>
      </div>
    </div>
    <div class="page-body" id="report-body">
      <div class="card"><div class="empty-state">
        <div class="empty-state-title">Select a plan to generate a report</div>
        <div class="empty-state-desc">A full usability test report will be generated with all metrics and recommendations.</div>
      </div></div>
    </div>`;

  document.getElementById('report-plan-select')?.addEventListener('change', e => {
    if (e.target.value) renderReportForPlan(e.target.value);
  });

  document.getElementById('btn-print-report')?.addEventListener('click', () => window.print());

  // Auto-select first plan with sessions
  const firstWithData = DB.plans.find(p => DB.getSessionsForPlan(p.id).length > 0);
  if (firstWithData) {
    const sel = document.getElementById('report-plan-select');
    if (sel) { sel.value = firstWithData.id; renderReportForPlan(firstWithData.id); }
  }
}

function renderReportForPlan(planId) {
  const plan     = DB.getPlan(planId);
  const sessions = DB.getSessionsForPlan(planId);
  const metrics  = DB.getTaskMetrics(planId);
  const avgSus   = DB.getAvgSus(planId);
  const findings = DB.getFindingsForPlan(planId);
  if (!plan) return;

  const susG = avgSus !== null ? susGrade(avgSus) : null;
  const completionRate = DB.getPlanCompletionRate(planId);
  const allTimes = sessions.flatMap(s=>(s.tasks||[]).map(t=>t.timeOnTask||0)).filter(t=>t>0);
  const avgTime  = allTimes.length ? Math.round(allTimes.reduce((a,b)=>a+b,0)/allTimes.length) : 0;
  const satisfactions = sessions.map(s=>s.satisfactionRating||0).filter(Boolean);
  const avgSat = satisfactions.length ? (satisfactions.reduce((a,b)=>a+b,0)/satisfactions.length).toFixed(1) : '—';

  const criticalFindings = findings.filter(f=>f.severity==='critical');
  const highFindings     = findings.filter(f=>f.severity==='high');
  const mediumFindings   = findings.filter(f=>f.severity==='medium');
  const lowFindings      = findings.filter(f=>f.severity==='low');

  const body = document.getElementById('report-body');
  body.innerHTML = `<div class="report-preview" id="printable-report">

    <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:28px;flex-wrap:wrap;gap:16px">
      <div>
        <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px">Usability Test Report</div>
        <h1>${escHtml(plan.title)}</h1>
        <div class="report-meta">
          <span>Product: <strong>${escHtml(plan.product||'—')}</strong></span>
          <span>Date: <strong>${today()}</strong></span>
          <span>Sessions: <strong>${sessions.length}</strong></span>
          <span>Environment: <strong>${escHtml(plan.testEnvironment||'—')}</strong></span>
        </div>
      </div>
      ${avgSus !== null ? `<div style="text-align:center;padding:16px 24px;background:var(--surface-2);border-radius:var(--radius-lg);border:1px solid var(--border)">
        <div style="font-size:11px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px">SUS Score</div>
        <div style="font-size:52px;font-weight:900;letter-spacing:-3px;line-height:1;${susG?.cls?`color:inherit`:''}" class="${susG?.cls||''}">${avgSus}</div>
        <div style="font-size:13px;font-weight:600;color:var(--text-2)">${susG?.grade} — ${susG?.label}</div>
      </div>` : ''}
    </div>

    <h2>Executive Summary</h2>
    <p>This report presents the findings from a usability study of <strong>${escHtml(plan.product||plan.title)}</strong> conducted with <strong>${sessions.length} participants</strong> matching the profile: <em>${escHtml(plan.targetProfile||'general users')}</em>. The study used a <strong>${escHtml(plan.testEnvironment||'moderated')}</strong> format with <strong>${plan.tasks?.length||0} standardized tasks</strong>.</p>
    <p>The overall System Usability Scale (SUS) score of <strong>${avgSus ?? 'N/A'}</strong> indicates a <strong>${susG?.label||'—'}</strong> usability level${avgSus !== null && avgSus < 68 ? ', which falls below the industry benchmark of 68 and requires immediate attention' : avgSus !== null && avgSus >= 80 ? ', above the industry benchmark of 68, indicating a well-designed product' : ', near the industry benchmark of 68'}. The average task completion rate of <strong>${completionRate ?? '—'}%</strong> and an average satisfaction rating of <strong>${avgSat}/5</strong> further contextualise the user experience.</p>
    <p>A total of <strong>${findings.length} usability findings</strong> were identified, including <strong>${criticalFindings.length} critical</strong> and <strong>${highFindings.length} high-priority</strong> issues that are recommended for immediate remediation.</p>

    <h2>Research Objectives</h2>
    <ul>${(plan.objectives||['No objectives defined']).map(o=>`<li>${escHtml(o)}</li>`).join('')}</ul>

    <h2>Methodology</h2>
    <h3>Participants</h3>
    <p>
      ${sessions.length} participants completed the study. The participant profile targeted: <em>${escHtml(plan.targetProfile||'general users')}</em>.
      Sessions were conducted via <strong>${escHtml(plan.testEnvironment||'moderated testing')}</strong>.
    </p>
    <table class="report-metric-table">
      <thead><tr><th>Participant</th><th>Age</th><th>Occupation</th><th>Tech Level</th><th>SUS</th><th>Satisfaction</th></tr></thead>
      <tbody>
        ${sessions.map(s=>{
          const pp=DB.getParticipant(s.participantId);
          const sc=s.susScores?.length===10?calcSus(s.susScores):null;
          return `<tr>
            <td>${escHtml(pp?.name||'—')}</td>
            <td>${escHtml(pp?.age||'—')}</td>
            <td>${escHtml(pp?.occupation||'—')}</td>
            <td>${escHtml(pp?.techProficiency||'—')}</td>
            <td>${sc??'—'}</td>
            <td>${s.satisfactionRating?`${s.satisfactionRating}/5`:'—'}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>

    <h3>Tasks</h3>
    <p>Participants were asked to complete ${plan.tasks?.length||0} predefined tasks without assistance. The moderator observed and recorded time-on-task, number of errors, and outcomes.</p>

    <h2>Key Metrics</h2>
    <table class="report-metric-table">
      <thead><tr><th>#</th><th>Task</th><th>Completion Rate</th><th>Success</th><th>Partial</th><th>Fail</th><th>Avg Time</th><th>Avg Errors</th></tr></thead>
      <tbody>
        ${metrics.map(m=>`<tr>
          <td>${m.idx+1}</td>
          <td>${escHtml(m.task?.title||'—')}</td>
          <td><strong>${m.completionRate}%</strong></td>
          <td>${m.success}</td>
          <td>${m.partial}</td>
          <td>${m.fail}</td>
          <td>${fmt(m.avgTime)}</td>
          <td>${m.avgErr}</td>
        </tr>`).join('')}
        <tr style="background:var(--surface-2);font-weight:700">
          <td colspan="2">Overall Average</td>
          <td>${completionRate ?? '—'}%</td>
          <td colspan="3">—</td>
          <td>${fmt(avgTime)}</td>
          <td>—</td>
        </tr>
      </tbody>
    </table>

    <h2>Findings & Recommendations</h2>
    <p>Issues are prioritised by severity: <strong>Critical</strong> (blocks task completion), <strong>High</strong> (significant friction), <strong>Medium</strong> (notable friction), <strong>Low</strong> (minor polish).</p>

    ${criticalFindings.length > 0 ? `<h3>Critical Issues</h3>${criticalFindings.map(f=>findingReportHTML(f)).join('')}` : ''}
    ${highFindings.length > 0 ? `<h3>High-Priority Issues</h3>${highFindings.map(f=>findingReportHTML(f)).join('')}` : ''}
    ${mediumFindings.length > 0 ? `<h3>Medium-Priority Issues</h3>${mediumFindings.map(f=>findingReportHTML(f)).join('')}` : ''}
    ${lowFindings.length > 0 ? `<h3>Low-Priority Issues</h3>${lowFindings.map(f=>findingReportHTML(f)).join('')}` : ''}
    ${findings.length === 0 ? `<p><em>No findings have been logged for this plan yet.</em></p>` : ''}

    <h2>Participant Verbatim Quotes</h2>
    ${sessions.filter(s=>s.postTestNotes).map(s=>{
      const pp=DB.getParticipant(s.participantId);
      return `<blockquote style="margin:0 0 12px;padding:12px 16px;border-left:3px solid var(--primary);background:var(--surface-2);border-radius:0 var(--radius) var(--radius) 0;font-style:italic;color:var(--text-2)">
        "${escHtml(s.postTestNotes)}"
        <div style="margin-top:6px;font-style:normal;font-size:12px;font-weight:600;color:var(--text-3)">— ${escHtml(pp?.name||'Participant')}, ${escHtml(pp?.occupation||'')}</div>
      </blockquote>`;
    }).join('')}
    ${!sessions.some(s=>s.postTestNotes)?`<p><em>No participant quotes recorded.</em></p>`:''}

    <h2>Design Improvement Recommendations</h2>
    <p>Based on the findings, the following prioritised actions are recommended:</p>
    <ul>
      ${[...criticalFindings,...highFindings,...mediumFindings,...lowFindings]
        .filter(f=>f.recommendation)
        .map((f,i)=>`<li><strong>${i+1}. [${f.severity.toUpperCase()}] ${escHtml(f.title)}:</strong> ${escHtml(f.recommendation)}</li>`)
        .join('')}
      ${findings.filter(f=>f.recommendation).length===0?'<li><em>Add findings with recommendations in the Analysis view.</em></li>':''}
    </ul>

    <h2>Conclusion</h2>
    <p>The usability study of <strong>${escHtml(plan.product||plan.title)}</strong> revealed a ${susG?.label||'moderate'} user experience (SUS: ${avgSus??'N/A'}) with an overall task completion rate of ${completionRate??'—'}%. ${avgSus !== null && avgSus < 68 ? 'The product requires significant usability improvements before release, particularly around the critical and high-severity issues identified.' : avgSus !== null && avgSus >= 80 ? 'The product demonstrates strong usability. Minor refinements from medium and low findings will further elevate the experience.' : 'There is clear opportunity to improve the experience by addressing the identified issues, especially those rated critical and high priority.'}</p>
    <p>The next recommended step is to address the ${criticalFindings.length + highFindings.length} critical and high-priority findings, then conduct a follow-up validation study with 5 additional participants to confirm improvements.</p>

    <div style="margin-top:40px;padding-top:20px;border-top:1px solid var(--border);font-size:12px;color:var(--text-3)">
      Generated by UsabilityLab on ${today()} · ${escHtml(plan.title)} · ${sessions.length} participants
    </div>
  </div>`;
}

function findingReportHTML(f) {
  return `<div style="margin:10px 0 16px;padding:14px;border:1px solid var(--border);border-radius:var(--radius);border-left:4px solid ${f.severity==='critical'?'#7f1d1d':f.severity==='high'?'#EF4444':f.severity==='medium'?'#F59E0B':'#10B981'}">
    <div style="font-weight:700;margin-bottom:6px">${escHtml(f.title)}</div>
    <p style="margin-bottom:8px">${escHtml(f.description)}</p>
    ${f.recommendation?`<p><strong>Recommendation:</strong> ${escHtml(f.recommendation)}</p>`:''}
    ${f.affectedParticipants?.length?`<p style="font-size:12px;color:var(--text-3)">Affected: ${f.affectedParticipants.map(pid=>DB.getParticipant(pid)?.name||pid).join(', ')}</p>`:''}
  </div>`;
}

/* =========================================================
   DEMO + INIT
   ========================================================= */
document.getElementById('btn-load-demo').addEventListener('click', () => {
  if (!confirm('Load demo data? This will replace any existing data.')) return;
  DB.loadDemoData();
  toast('Demo data loaded — 8 participants, 8 sessions, 6 findings', 'success');
  updateBadges();
  Router.navigate(Router.current);
});

// Boot
Router.init();
