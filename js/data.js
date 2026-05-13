/* =========================================================
   UsabilityLab — Data Layer
   LocalStorage-backed store with CRUD and analytics
   ========================================================= */

'use strict';

/* ---- Utility ---- */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

/* ---- SUS Score Calculator ---- */
function calcSus(scores) {
  // scores = array of 10 numbers, 1–5 each
  if (!scores || scores.length !== 10) return null;
  let sum = 0;
  scores.forEach((s, i) => {
    sum += (i % 2 === 0) ? (s - 1) : (5 - s);
  });
  return Math.round(sum * 2.5);
}

function susGrade(score) {
  if (score >= 90) return { grade: 'A+', label: 'Best Imaginable', cls: 'sus-grade-A' };
  if (score >= 80) return { grade: 'A',  label: 'Excellent',       cls: 'sus-grade-A' };
  if (score >= 70) return { grade: 'B',  label: 'Good',            cls: 'sus-grade-B' };
  if (score >= 60) return { grade: 'C',  label: 'Okay',            cls: 'sus-grade-C' };
  if (score >= 50) return { grade: 'D',  label: 'Poor',            cls: 'sus-grade-D' };
  return                   { grade: 'F',  label: 'Unacceptable',   cls: 'sus-grade-F' };
}

/* ---- DataStore ---- */
class DataStore {
  constructor() {
    this._load();
  }

  _load() {
    this.plans        = this._get('ul_plans',        []);
    this.participants = this._get('ul_participants',  []);
    this.sessions     = this._get('ul_sessions',     []);
    this.findings     = this._get('ul_findings',     []);
  }

  _get(key, def) {
    try { return JSON.parse(localStorage.getItem(key)) || def; }
    catch { return def; }
  }

  _save() {
    localStorage.setItem('ul_plans',        JSON.stringify(this.plans));
    localStorage.setItem('ul_participants', JSON.stringify(this.participants));
    localStorage.setItem('ul_sessions',     JSON.stringify(this.sessions));
    localStorage.setItem('ul_findings',     JSON.stringify(this.findings));
  }

  /* ---- PLANS ---- */
  addPlan(data) {
    const plan = { id: uid(), created: today(), status: 'active', ...data };
    this.plans.push(plan);
    this._save();
    return plan;
  }

  updatePlan(id, data) {
    const i = this.plans.findIndex(p => p.id === id);
    if (i === -1) return;
    this.plans[i] = { ...this.plans[i], ...data, updated: today() };
    this._save();
    return this.plans[i];
  }

  deletePlan(id) {
    this.plans = this.plans.filter(p => p.id !== id);
    this.sessions = this.sessions.filter(s => s.planId !== id);
    this.findings = this.findings.filter(f => f.planId !== id);
    this._save();
  }

  getPlan(id) { return this.plans.find(p => p.id === id); }

  /* ---- PARTICIPANTS ---- */
  addParticipant(data) {
    const p = { id: uid(), recruited: today(), ...data };
    this.participants.push(p);
    this._save();
    return p;
  }

  updateParticipant(id, data) {
    const i = this.participants.findIndex(p => p.id === id);
    if (i === -1) return;
    this.participants[i] = { ...this.participants[i], ...data };
    this._save();
    return this.participants[i];
  }

  deleteParticipant(id) {
    this.participants = this.participants.filter(p => p.id !== id);
    this._save();
  }

  getParticipant(id) { return this.participants.find(p => p.id === id); }

  /* ---- SESSIONS ---- */
  addSession(data) {
    const s = { id: uid(), created: today(), status: 'pending', tasks: [], ...data };
    this.sessions.push(s);
    this._save();
    return s;
  }

  updateSession(id, data) {
    const i = this.sessions.findIndex(s => s.id === id);
    if (i === -1) return;
    this.sessions[i] = { ...this.sessions[i], ...data };
    this._save();
    return this.sessions[i];
  }

  deleteSession(id) {
    this.sessions = this.sessions.filter(s => s.id !== id);
    this.findings = this.findings.filter(f => f.sessionId !== id);
    this._save();
  }

  getSession(id) { return this.sessions.find(s => s.id === id); }

  getSessionsForPlan(planId) {
    return this.sessions.filter(s => s.planId === planId && s.status === 'completed');
  }

  /* ---- FINDINGS ---- */
  addFinding(data) {
    const f = { id: uid(), created: today(), ...data };
    this.findings.push(f);
    this._save();
    return f;
  }

  updateFinding(id, data) {
    const i = this.findings.findIndex(f => f.id === id);
    if (i === -1) return;
    this.findings[i] = { ...this.findings[i], ...data };
    this._save();
    return this.findings[i];
  }

  deleteFinding(id) {
    this.findings = this.findings.filter(f => f.id !== id);
    this._save();
  }

  getFindingsForPlan(planId) {
    return this.findings.filter(f => f.planId === planId);
  }

  /* ---- ANALYTICS ---- */

  /** Per-task metrics across completed sessions for a plan */
  getTaskMetrics(planId) {
    const plan = this.getPlan(planId);
    if (!plan) return [];
    const sessions = this.getSessionsForPlan(planId);

    return (plan.tasks || []).map((task, idx) => {
      const taskResults = sessions
        .map(s => (s.tasks || []).find(t => t.taskIndex === idx))
        .filter(Boolean);

      const total   = taskResults.length;
      const success = taskResults.filter(t => t.success === 'success').length;
      const partial = taskResults.filter(t => t.success === 'partial').length;
      const fail    = taskResults.filter(t => t.success === 'fail').length;
      const times   = taskResults.filter(t => t.timeOnTask > 0).map(t => t.timeOnTask);
      const errors  = taskResults.map(t => t.errors || 0);
      const avgTime = times.length ? Math.round(times.reduce((a,b)=>a+b,0)/times.length) : 0;
      const avgErr  = errors.length ? +(errors.reduce((a,b)=>a+b,0)/errors.length).toFixed(1) : 0;
      const completionRate = total ? Math.round(((success + partial * 0.5) / total) * 100) : 0;

      return { task, idx, total, success, partial, fail, avgTime, avgErr, completionRate };
    });
  }

  /** Average SUS score across completed sessions */
  getAvgSus(planId) {
    const sessions = this.getSessionsForPlan(planId);
    const scores = sessions
      .filter(s => s.susScores && s.susScores.length === 10)
      .map(s => calcSus(s.susScores));
    if (!scores.length) return null;
    return Math.round(scores.reduce((a,b)=>a+b,0) / scores.length);
  }

  /** Overall plan-level completion rate */
  getPlanCompletionRate(planId) {
    const metrics = this.getTaskMetrics(planId);
    if (!metrics.length) return null;
    return Math.round(metrics.reduce((a,b)=>a+b.completionRate,0)/metrics.length);
  }

  /** Overall stats for dashboard */
  getDashboardStats() {
    const totalPlans    = this.plans.length;
    const totalParticipants = this.participants.length;
    const totalSessions = this.sessions.length;
    const completedSessions = this.sessions.filter(s=>s.status==='completed').length;

    const allSusScores = this.sessions
      .filter(s => s.status === 'completed' && s.susScores && s.susScores.length === 10)
      .map(s => calcSus(s.susScores));
    const avgSus = allSusScores.length
      ? Math.round(allSusScores.reduce((a,b)=>a+b,0) / allSusScores.length)
      : null;

    return { totalPlans, totalParticipants, totalSessions, completedSessions, avgSus };
  }

  /* ---- DEMO DATA ---- */
  loadDemoData() {
    // Clear existing
    this.plans = []; this.participants = []; this.sessions = []; this.findings = [];

    // Plan
    const plan = this.addPlan({
      id: 'demo-plan-1',
      title: 'E-Commerce Checkout Redesign',
      product: 'ShopEasy Web App v2.3',
      status: 'active',
      objectives: [
        'Evaluate the redesigned checkout flow for usability issues',
        'Measure task completion rates for key purchasing steps',
        'Identify pain points in the payment and address-entry forms',
        'Assess overall satisfaction with the shopping experience'
      ],
      tasks: [
        {
          id: 'task-1',
          title: 'Find and add a product to cart',
          description: 'Starting from the homepage, find "Blue Running Shoes" in size 10 and add them to your cart.',
          successCriteria: 'Product in cart within 3 minutes without assistance',
          maxTime: 180
        },
        {
          id: 'task-2',
          title: 'Apply a discount coupon',
          description: 'In your cart, apply the discount code "SAVE20" and verify the discount is applied.',
          successCriteria: 'Coupon applied and discount reflected correctly',
          maxTime: 120
        },
        {
          id: 'task-3',
          title: 'Complete the checkout process',
          description: 'Proceed to checkout, fill in your shipping details, select standard shipping, and complete your order.',
          successCriteria: 'Order confirmation page reached within 5 minutes',
          maxTime: 300
        },
        {
          id: 'task-4',
          title: 'Track your order',
          description: 'After placing the order, navigate to your order history and find the tracking information for your purchase.',
          successCriteria: 'Tracking page reached within 2 minutes',
          maxTime: 120
        },
        {
          id: 'task-5',
          title: 'Initiate a return',
          description: 'Return to your order history and begin the return process for your recent purchase.',
          successCriteria: 'Return form opened within 3 minutes',
          maxTime: 180
        }
      ],
      targetProfile: 'Adults 25–45 who shop online at least monthly',
      testEnvironment: 'Remote moderated via video call',
      notes: 'Participants receive a $25 gift card upon completion'
    });

    // Participants
    const ps = [
      { id:'demo-p-1', name:'Sarah M.',    age:'25–34', gender:'Female', occupation:'Marketing Manager',    techProficiency:'intermediate', shopsOnline:'weekly',   device:'Desktop (Windows)', browser:'Chrome',  recruited:'2026-05-05', notes:'Regular online shopper' },
      { id:'demo-p-2', name:'James K.',    age:'35–44', gender:'Male',   occupation:'Software Engineer',   techProficiency:'expert',       shopsOnline:'daily',    device:'MacBook Pro',       browser:'Safari',  recruited:'2026-05-05', notes:'Very tech-savvy, tends to skip instructions' },
      { id:'demo-p-3', name:'Elena R.',    age:'45–54', gender:'Female', occupation:'School Teacher',      techProficiency:'novice',       shopsOnline:'monthly',  device:'Desktop (Windows)', browser:'Edge',    recruited:'2026-05-06', notes:'Prefers phone shopping but recruited for web test' },
      { id:'demo-p-4', name:'Marcus W.',   age:'25–34', gender:'Male',   occupation:'Graphic Designer',    techProficiency:'intermediate', shopsOnline:'weekly',   device:'MacBook Air',       browser:'Chrome',  recruited:'2026-05-07', notes:'Very visually oriented, noticed UI inconsistencies' },
      { id:'demo-p-5', name:'Priya S.',    age:'18–24', gender:'Female', occupation:'University Student',  techProficiency:'expert',       shopsOnline:'weekly',   device:'Windows Laptop',    browser:'Firefox', recruited:'2026-05-07', notes:'Frequent online shopper, price-sensitive' },
      { id:'demo-p-6', name:'David L.',    age:'55–64', gender:'Male',   occupation:'Retired Accountant',  techProficiency:'novice',       shopsOnline:'rarely',   device:'Desktop (Windows)', browser:'IE',      recruited:'2026-05-08', notes:'Older user; encountered most friction' },
      { id:'demo-p-7', name:'Aisha T.',    age:'35–44', gender:'Female', occupation:'Nurse Practitioner',  techProficiency:'intermediate', shopsOnline:'monthly',  device:'iPad',              browser:'Safari',  recruited:'2026-05-09', notes:'Mobile-first mindset, desktop less comfortable' },
      { id:'demo-p-8', name:'Chen W.',     age:'25–34', gender:'Male',   occupation:'Financial Analyst',   techProficiency:'intermediate', shopsOnline:'weekly',   device:'Windows Laptop',    browser:'Chrome',  recruited:'2026-05-10', notes:'Careful reader, takes time before acting' },
    ].map(p => { this.participants.push(p); return p; });

    // Helper to build task result
    const taskResult = (idx, success, time, errors, notes) => ({
      taskIndex: idx, success, timeOnTask: time, errors, notes
    });

    // Sessions (8 completed)
    const sessionData = [
      {
        id:'demo-s-1', planId:'demo-plan-1', participantId:'demo-p-1', date:'2026-05-08', moderator:'Alex Johnson', status:'completed',
        tasks:[
          taskResult(0,'success', 78,  1, 'Used search bar directly, quick find'),
          taskResult(1,'success', 52,  0, 'Applied code with no issues'),
          taskResult(2,'success',165,  2, 'Hesitated on payment page, looked for PayPal'),
          taskResult(3,'success', 44,  0, 'Found order history easily'),
          taskResult(4,'partial',102,  1, 'Found return button but confused by multi-step form')
        ],
        susScores:[4,2,4,1,4,2,4,2,4,2],
        satisfactionRating:4,
        postTestNotes:'Overall positive. Checkout felt a bit long but manageable.',
        observerNotes:'Verbalized frustration with lack of PayPal at payment step.'
      },
      {
        id:'demo-s-2', planId:'demo-plan-1', participantId:'demo-p-2', date:'2026-05-08', moderator:'Alex Johnson', status:'completed',
        tasks:[
          taskResult(0,'success', 42,  0, 'Used search immediately, very fast'),
          taskResult(1,'success', 31,  0, 'No issues, expert user'),
          taskResult(2,'success',118,  1, 'Noticed missing address autofill, worked around it'),
          taskResult(3,'success', 28,  0, 'Expert navigation'),
          taskResult(4,'success', 67,  0, 'Completed return form confidently')
        ],
        susScores:[5,1,5,1,5,1,5,1,5,1],
        satisfactionRating:5,
        postTestNotes:'Smooth experience overall. Address autofill would be a nice addition.',
        observerNotes:'Power user; completed all tasks fastest of all participants.'
      },
      {
        id:'demo-s-3', planId:'demo-plan-1', participantId:'demo-p-3', date:'2026-05-09', moderator:'Morgan Lee', status:'completed',
        tasks:[
          taskResult(0,'partial',158,  3, 'Could not find search bar, browsed categories'),
          taskResult(1,'fail',   120,  4, 'Could not locate coupon field before timeout'),
          taskResult(2,'partial',285,  5, 'Needed to be prompted twice during checkout'),
          taskResult(3,'partial', 98,  2, 'Found order history but could not see tracking link'),
          taskResult(4,'fail',   180,  6, 'Could not complete return flow, gave up')
        ],
        susScores:[2,4,2,4,2,4,2,4,2,4],
        satisfactionRating:2,
        postTestNotes:'Very frustrating. Too many steps and the text is too small.',
        observerNotes:'Significant friction throughout. Struggled most with coupon and returns.'
      },
      {
        id:'demo-s-4', planId:'demo-plan-1', participantId:'demo-p-4', date:'2026-05-09', moderator:'Morgan Lee', status:'completed',
        tasks:[
          taskResult(0,'success', 65,  1, 'Noticed inconsistent button styles'),
          taskResult(1,'success', 58,  0, 'Applied coupon, noted coupon field was hard to spot'),
          taskResult(2,'success',188,  2, 'Commented on color contrast issues in form labels'),
          taskResult(3,'success', 51,  0, 'Quick navigation'),
          taskResult(4,'success', 89,  1, 'Completed but noted confusing icon usage')
        ],
        susScores:[4,2,4,2,4,2,4,2,4,2],
        satisfactionRating:4,
        postTestNotes:'Good functionality but visual design needs polish. Inconsistent icons.',
        observerNotes:'Designer perspective: flagged 6 UI inconsistencies verbally during session.'
      },
      {
        id:'demo-s-5', planId:'demo-plan-1', participantId:'demo-p-5', date:'2026-05-10', moderator:'Alex Johnson', status:'completed',
        tasks:[
          taskResult(0,'success', 55,  0, 'Fast, mobile-native behavior adapted to desktop'),
          taskResult(1,'success', 48,  0, 'Applied code quickly'),
          taskResult(2,'success',145,  1, 'Mentioned shipping options felt unclear'),
          taskResult(3,'success', 38,  0, 'Very fast navigation'),
          taskResult(4,'success', 72,  0, 'Completed return form without issues')
        ],
        susScores:[4,1,5,1,4,1,5,2,4,1],
        satisfactionRating:5,
        postTestNotes:'Really liked the new design. Shipping options could be clearer.',
        observerNotes:'Confident user, high satisfaction. Minor comment on shipping page layout.'
      },
      {
        id:'demo-s-6', planId:'demo-plan-1', participantId:'demo-p-6', date:'2026-05-10', moderator:'Morgan Lee', status:'completed',
        tasks:[
          taskResult(0,'partial',175,  4, 'Missed search bar, tried clicking product images'),
          taskResult(1,'fail',   120,  5, 'Could not find coupon field at all'),
          taskResult(2,'partial',295,  6, 'Completed with moderator indirect prompting'),
          taskResult(3,'fail',   120,  4, 'Could not locate order history in navigation'),
          taskResult(4,'fail',   180,  7, 'Unable to complete return process')
        ],
        susScores:[2,5,2,5,2,4,2,5,2,5],
        satisfactionRating:1,
        postTestNotes:'Very confusing. I would not use this again without help.',
        observerNotes:'Oldest participant, lowest digital literacy. Most severe usability issues surfaced.'
      },
      {
        id:'demo-s-7', planId:'demo-plan-1', participantId:'demo-p-7', date:'2026-05-12', moderator:'Alex Johnson', status:'completed',
        tasks:[
          taskResult(0,'success', 88,  1, 'Took time adjusting to desktop after mobile habit'),
          taskResult(1,'success', 72,  1, 'Applied coupon; coupon field not immediately visible'),
          taskResult(2,'partial',220,  3, 'Some friction entering address on desktop keyboard'),
          taskResult(3,'success', 62,  0, 'Found order tracking fine'),
          taskResult(4,'partial',118,  2, 'Partially completed return form')
        ],
        susScores:[3,3,4,2,3,3,4,2,3,3],
        satisfactionRating:3,
        postTestNotes:'Works fine but feels designed only for desktop. Mobile experience would be better.',
        observerNotes:'Clear mobile-desktop transition challenge. Mentioned mobile version 4 times.'
      },
      {
        id:'demo-s-8', planId:'demo-plan-1', participantId:'demo-p-8', date:'2026-05-12', moderator:'Morgan Lee', status:'completed',
        tasks:[
          taskResult(0,'success', 72,  0, 'Read product page thoroughly before adding'),
          taskResult(1,'success', 61,  0, 'Methodical approach, read all labels first'),
          taskResult(2,'success',198,  1, 'Careful checkout, re-read shipping options twice'),
          taskResult(3,'success', 55,  0, 'Systematic navigation to order history'),
          taskResult(4,'success', 95,  1, 'Completed return; one back-navigation error')
        ],
        susScores:[4,2,4,1,4,2,4,1,4,2],
        satisfactionRating:4,
        postTestNotes:'Solid experience. Would appreciate more confirmation messages at each step.',
        observerNotes:'Deliberate, analytical user. Requested more system feedback/confirmation messages.'
      }
    ];
    sessionData.forEach(s => this.sessions.push(s));

    // Findings
    const findings = [
      {
        id:'demo-f-1', planId:'demo-plan-1', sessionId:'demo-s-3',
        title:'Coupon field not discoverable',
        description:'5 of 8 participants could not locate the coupon/promo code field in the cart. The field is hidden behind a small "Have a code?" link with low contrast text.',
        severity:'critical',
        category:'navigation',
        affectedParticipants:['demo-p-3','demo-p-6','demo-p-7','demo-p-4','demo-p-1'],
        recommendation:'Display the coupon input field by default in the cart summary rather than hiding it behind a toggle link. Use prominent labeling and a clearly visible input box.',
        created:'2026-05-10'
      },
      {
        id:'demo-f-2', planId:'demo-plan-1', sessionId:'demo-s-6',
        title:'No address autofill / autocomplete',
        description:'All participants had to type their full address manually. 3 participants made typos that caused checkout errors. The lack of address autocomplete added significant friction.',
        severity:'high',
        category:'interaction',
        affectedParticipants:['demo-p-1','demo-p-2','demo-p-3','demo-p-4','demo-p-6','demo-p-7','demo-p-8'],
        recommendation:'Integrate Google Places or a similar address autocomplete API to reduce manual data entry. Validate address fields inline rather than on form submission.',
        created:'2026-05-10'
      },
      {
        id:'demo-f-3', planId:'demo-plan-1', sessionId:'demo-s-4',
        title:'Inconsistent iconography across checkout steps',
        description:'Participants with design awareness noted that different icons are used for the same actions across different pages (e.g., cart icon differs between header and checkout).',
        severity:'medium',
        category:'visual',
        affectedParticipants:['demo-p-4'],
        recommendation:'Audit all icons across the checkout flow and standardize to a single icon library (e.g., Heroicons). Create a component library entry for each reusable icon.',
        created:'2026-05-09'
      },
      {
        id:'demo-f-4', planId:'demo-plan-1', sessionId:'demo-s-6',
        title:'Returns flow requires too many steps',
        description:'The return initiation process requires 5 separate screens and a form with 8 mandatory fields. 3 participants abandoned the task before completion.',
        severity:'high',
        category:'interaction',
        affectedParticipants:['demo-p-3','demo-p-6','demo-p-7'],
        recommendation:'Streamline the returns flow to 3 screens maximum. Pre-populate order details automatically. Implement a progressive disclosure pattern where only essential fields are shown first.',
        created:'2026-05-12'
      },
      {
        id:'demo-f-5', planId:'demo-plan-1', sessionId:'demo-s-7',
        title:'Shipping options lack descriptive context',
        description:'The shipping selection page shows option names (Standard, Express, Priority) without estimated delivery dates. Participants could not make informed decisions.',
        severity:'medium',
        category:'content',
        affectedParticipants:['demo-p-5','demo-p-7','demo-p-8'],
        recommendation:'Display estimated delivery date range next to each shipping option (e.g., "Standard — arrives May 18–20"). Update dynamically based on user location.',
        created:'2026-05-12'
      },
      {
        id:'demo-f-6', planId:'demo-plan-1', sessionId:'demo-s-3',
        title:'Search bar not prominent for new users',
        description:'2 of the less tech-savvy participants (Elena, David) did not notice the search bar and attempted to browse via categories, significantly increasing task time.',
        severity:'medium',
        category:'navigation',
        affectedParticipants:['demo-p-3','demo-p-6'],
        recommendation:'Increase the visual prominence of the search bar. Add a placeholder text that says "Search products..." and consider adding a subtle animation or highlight on page load for first-time visitors.',
        created:'2026-05-09'
      }
    ];
    findings.forEach(f => this.findings.push(f));

    this._save();
  }
}

/* ---- Expose globally ---- */
const DB = new DataStore();
