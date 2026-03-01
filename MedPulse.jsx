import React, { useState, useRef, useEffect } from 'react';

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const DEPARTMENTS = ['Cardiology','Radiology','Neurology','Orthopedics','OPD','Pediatrics','Oncology','Dermatology','Pharmacy','Lab','ICU','Emergency'];
const VISIT_TYPES = ['OPD','Emergency','Surgery','Lab Test','Pharmacy'];
const DOCTORS = { Cardiology:['Dr. Emily Carter','Dr. Ethan Brown','Dr. Charlotte White','Dr. Evelyn Young'], Radiology:['Dr. Hassan Ali','Dr. Mia Johnson','Dr. Mason Thomas','Dr. Alexander Hall'], Neurology:['Dr. David Kumar','Dr. James Lee','Dr. Ava Wilson','Dr. Benjamin Harris'], Orthopedics:['Dr. Michael Tan','Dr. Daniel Park','Dr. Liam Anderson','Dr. Henry Lewis'], OPD:['Dr. Amanda Collins'], Pediatrics:['Dr. Elena Rossi','Dr. Sophia Bennett','Dr. Noah Martinez','Dr. Amelia Clark'], Oncology:[], Dermatology:[], Pharmacy:[], Lab:[], ICU:[], Emergency:['Dr. Olivia Grant','Dr. Lucas Green','Dr. Isabella Moore','Dr. Harper Walker'] };
const POS_TAGS = ['Caring Staff','Explained Clearly','Clean Facility','Quick Service','Friendly Nurses','Accurate Diagnosis'];
const NEG_TAGS = ['Long Wait Time','Rude Staff','Billing Confusion','Noisy Ward','Delayed Results','Poor Hygiene'];
const DIMENSIONS = [
  { key:'overall', label:'Overall Experience', icon:'⭐' },
  { key:'wait',    label:'Wait Time',           icon:'⏳' },
  { key:'doc',     label:'Doctor Communication',icon:'👩‍⚕️' },
  { key:'staff',   label:'Staff Behavior',       icon:'🤝' },
  { key:'clean',   label:'Cleanliness',          icon:'🧼' },
  { key:'bill',    label:'Billing Transparency', icon:'💳' },
];
const STATUS_FLOW   = ['Submitted','Under Review','Action Taken','Resolved'];
const TICKET_FLOW   = ['Submitted','Under Review','Assigned','Action Taken','Closed'];
const STATUS_COLORS = { Submitted:'#f59e0b','Under Review':'#3b82f6','Action Taken':'#8b5cf6',Resolved:'#10b981',Assigned:'#0ea5e9',Closed:'#64748b' };
const OPERATIONAL_ISSUES = ['Long Patient Queue','Token System Failure','Lab Report Delay','Pharmacy Stock-Out','Digital Check-in Malfunction','Ambulance Delay','Equipment Malfunction','Power/Backup Failure','Sanitation Issue','Other'];
const SAFETY_CATEGORIES  = ['Unsafe Practice','Hygiene Violation','Medication Error Risk','Equipment Malfunction','Harassment / Misconduct','Staffing Shortage Risk','Infection Control Breach','Other'];
const SHIFT_DIMS = [
  { key:'staffing',   label:'Staffing Adequacy',          icon:'👥' },
  { key:'workload',   label:'Workload Level',              icon:'📋' },
  { key:'patients',   label:'Patient Cooperation',         icon:'🙏' },
  { key:'systems',    label:'System Performance',          icon:'💻' },
  { key:'interdept',  label:'Inter-dept Coordination',     icon:'🔗' },
];
const RESOURCE_TYPES   = ['Medical Equipment','Maintenance Repair','Additional Staff','Software Upgrade','Training Requirement','PPE / Supplies','Bed / Furniture','Other'];
const SEVERITY_COLORS  = { Low:'#10b981', Medium:'#f59e0b', High:'#f97316', Critical:'#f43f5e' };
const POSITIONS        = ['Nurse','Doctor','Admin','Lab Technician','Pharmacist','Facilities'];
const RECOGNITION_CATS = ['Best Supportive Colleague','Teamwork Excellence','Crisis Management Hero','Patient Champion','Innovation Star'];

// ─── AI REVIEW CATEGORIZATION ENGINE ──────────────────────────────────────────
const REVIEW_CATEGORIES = ['Food','Service','Staff Behavior','Cleanliness','Billing','Facilities','Waiting Time','Emergency Care'];
const CATEGORY_KEYWORDS = {
  'Food':            ['food','meal','diet','cafeteria','eat','drink','nutrition','hungry','bland','tasty'],
  'Service':         ['service','help','assisted','support','care','treatment','procedure','attended','professional','courteous'],
  'Staff Behavior':  ['staff','nurse','doctor','rude','kind','friendly','helpful','attentive','ignored','aggressive','polite','caring','behavior','attitude','conduct'],
  'Cleanliness':     ['clean','dirty','hygiene','sanitize','sterile','smell','odor','pest','germ','spotless','unhygienic','filthy','tidy'],
  'Billing':         ['bill','billing','charge','fee','invoice','payment','insurance','cost','expensive','overcharged','transparent'],
  'Facilities':      ['facility','equipment','bed','room','ward','toilet','bathroom','parking','elevator','wheelchair','infrastructure','broken','old','modern'],
  'Waiting Time':    ['wait','waiting','queue','delay','slow','long time','hours','appointment','schedule','rush','quick','fast','prompt'],
  'Emergency Care':  ['emergency','urgent','icu','critical','ambulance','ER','trauma','immediate','life','crisis','code'],
};
const SENTIMENT_KEYWORDS = {
  positive: ['excellent','great','amazing','wonderful','fantastic','superb','outstanding','happy','satisfied','thankful','grateful','impressed','best','love','perfect','caring','kind','helpful','efficient','professional','clean','quick','prompt'],
  negative: ['terrible','horrible','awful','bad','worst','disappointed','frustrated','angry','rude','dirty','slow','delay','wait','overcharged','ignored','careless','unprofessional','broken','poor','unacceptable','negligent','complaint'],
  emotion: {
    Anger:        ['angry','furious','outraged','disgusted','unacceptable','ridiculous','incompetent'],
    Frustration:  ['frustrated','annoyed','disappointed','exhausted','fed up','waste','useless','again'],
    Gratitude:    ['thank','grateful','appreciate','blessed','wonderful','amazing','best'],
    Anxiety:      ['worried','scared','anxious','nervous','concerned','uncertain','afraid','panic'],
  }
};

const autoCategorizeTags = (note, labels) => {
  const text = (note + ' ' + labels.join(' ')).toLowerCase();
  const cats = [];
  Object.entries(CATEGORY_KEYWORDS).forEach(([cat, kws]) => {
    if (kws.some(kw => text.includes(kw))) cats.push(cat);
  });
  return cats.length > 0 ? cats : ['Service'];
};

const analyzeSentiment = (note, ratings) => {
  const text = note.toLowerCase();
  const avgRating = Object.values(ratings).reduce((a,b)=>a+b,0) / Object.values(ratings).length;
  let posScore = 0, negScore = 0;
  SENTIMENT_KEYWORDS.positive.forEach(w => { if(text.includes(w)) posScore++; });
  SENTIMENT_KEYWORDS.negative.forEach(w => { if(text.includes(w)) negScore++; });
  // Combine text and rating signal
  if (avgRating >= 4) posScore += 2;
  if (avgRating <= 2) negScore += 2;
  if (posScore > negScore) return 'Positive';
  if (negScore > posScore) return 'Negative';
  return 'Neutral';
};

const detectEmotions = (note) => {
  const text = note.toLowerCase();
  const found = [];
  Object.entries(SENTIMENT_KEYWORDS.emotion).forEach(([emotion, kws]) => {
    if (kws.some(kw => text.includes(kw))) found.push(emotion);
  });
  return found;
};

// ─── RESPONSE TEMPLATES ───────────────────────────────────────────────────────
const DEFAULT_TEMPLATES = [
  { id:'t1', name:'Positive Thank You', trigger:'Positive', minRating:4, enabled:true,
    body:'Dear {name}, thank you sincerely for your kind words about your experience at SCMC. We are delighted to hear that our {dept} team provided exceptional care. Your feedback inspires our entire team to continue delivering the highest standard of service. We look forward to caring for you again.' },
  { id:'t2', name:'Apology & Resolution', trigger:'Negative', minRating:0, enabled:true,
    body:'Dear {name}, we sincerely apologize for the experience you had during your visit to our {dept} department. Your concerns have been escalated to our quality team and will be addressed as a priority. We would like to connect with you personally to understand your experience better and make things right. Please allow us to reach out to you within 48 hours.' },
  { id:'t3', name:'Escalation Acknowledgement', trigger:'Escalated', minRating:0, enabled:true,
    body:'Dear {name}, we have received your urgent concern and our Hospital Director has been personally notified. A dedicated member of our Patient Relations team will contact you within 24 hours. We take all escalated matters extremely seriously and are committed to a full resolution.' },
  { id:'t4', name:'Follow-up Request', trigger:'Neutral', minRating:0, enabled:true,
    body:'Dear {name}, thank you for sharing your experience at SCMC. We value your feedback and would love to learn more about your visit to our {dept} department. With your permission, a member of our Patient Relations team may reach out to discuss your experience further. Your insights help us continuously improve.' },
];

// ─── COMPETITOR BENCHMARKS (8 competitors) ────────────────────────────────────
const COMPETITORS = [
  { name:'City General Hospital',       avgRating:3.8, reviewCount:142, sentiment:{pos:55,neu:25,neg:20}, trend:'stable'   },
  { name:'Metro Medical Centre',        avgRating:4.1, reviewCount:98,  sentiment:{pos:68,neu:18,neg:14}, trend:'up'       },
  { name:'Sunrise Health Clinic',       avgRating:3.5, reviewCount:67,  sentiment:{pos:48,neu:22,neg:30}, trend:'down'     },
  { name:'Central Valley Hospital',     avgRating:4.3, reviewCount:215, sentiment:{pos:72,neu:16,neg:12}, trend:'up'       },
  { name:'Northside Medical Center',    avgRating:3.6, reviewCount:89,  sentiment:{pos:50,neu:28,neg:22}, trend:'stable'   },
  { name:'Eastbrook Health System',     avgRating:3.9, reviewCount:176, sentiment:{pos:60,neu:22,neg:18}, trend:'up'       },
  { name:'Pineview Community Hospital', avgRating:3.2, reviewCount:54,  sentiment:{pos:42,neu:20,neg:38}, trend:'down'     },
  { name:'Lakeside Specialty Centre',   avgRating:4.0, reviewCount:121, sentiment:{pos:65,neu:20,neg:15}, trend:'stable'   },
];

// ─── SLA CONFIGURATION ────────────────────────────────────────────────────────
const SLA_HOURS = {
  'Staff Behavior':  24,
  'Emergency Care':  4,
  'Billing':         48,
  'Waiting Time':    48,
  'Cleanliness':     24,
  'Facilities':      72,
  'Food':            48,
  'Service':         48,
};

// ─── LEGAL RISK KEYWORDS ──────────────────────────────────────────────────────
const LEGAL_RISK_KEYWORDS = ['sue','lawsuit','solicitor','lawyer','legal','negligence','malpractice','compensation','media','news','press','dangerous','died','death','injury'];

// ─── PREDICTIVE DISSATISFACTION SIGNALS ──────────────────────────────────────
const DISSATISFACTION_SIGNALS = ['wait','delay','slow','queue','rude','ignored','dirty','billing','overcharged','wrong','mistake','error','broken'];

const predictDissatisfaction = (note, ratings) => {
  const text = (note||'').toLowerCase();
  const signalCount = DISSATISFACTION_SIGNALS.filter(s => text.includes(s)).length;
  const avgRating = Object.values(ratings).reduce((a,b)=>a+b,0)/Object.values(ratings).length;
  const score = signalCount * 15 + (5 - avgRating) * 12;
  if (score >= 40) return { level: 'High', score, label: '🔴 High Risk' };
  if (score >= 20) return { level: 'Medium', score, label: '🟡 Medium Risk' };
  return { level: 'Low', score, label: '🟢 Low Risk' };
};

const hasLegalRisk = (note) => LEGAL_RISK_KEYWORDS.some(w => (note||'').toLowerCase().includes(w));

// ─── AUTO-PRIORITY ASSIGNMENT ─────────────────────────────────────────────────
const assignAutoPriority = (review) => {
  const legalRisk = hasLegalRisk(review.note||'');
  const overallRating = review.ratings?.overall || 3;
  const cats = review.aiCategories || review.manualCategories || [];
  const isEmergency = cats.includes('Emergency Care');
  if (legalRisk || overallRating === 1 || isEmergency) return { level: 'Critical', color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' };
  if (overallRating <= 2) return { level: 'High', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' };
  const predRisk = predictDissatisfaction(review.note||'', review.ratings||{overall:3,wait:3,doc:3,staff:3,clean:3,bill:3});
  if (predRisk.level === 'High') return { level: 'High', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' };
  if (predRisk.level === 'Medium' || overallRating === 3) return { level: 'Medium', color: '#d97706', bg: '#fefce8', border: '#fde047' };
  return { level: 'Low', color: '#15803d', bg: '#f0fdf4', border: '#86efac' };
};

// ─── REAL CSV EXPORT ──────────────────────────────────────────────────────────
const exportToCSV = (data, filename) => {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]);
  const escape = (v) => {
    const s = String(v == null ? '' : v).replace(/"/g, '""');
    return s.includes(',') || s.includes('\n') || s.includes('"') ? `"${s}"` : s;
  };
  const rows = [
    headers.join(','),
    ...data.map(row => headers.map(h => escape(row[h])).join(','))
  ];
  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
};

// ─── REAL PDF EXPORT (print-based) ────────────────────────────────────────────
const exportToPDF = (title, rows, timestamp) => {
  const html = `<!DOCTYPE html><html><head><title>${title}</title>
  <style>
    body{font-family:Arial,sans-serif;padding:32px;color:#1e293b;}
    h1{font-size:22px;margin-bottom:4px;}
    .meta{font-size:11px;color:#64748b;margin-bottom:20px;}
    table{width:100%;border-collapse:collapse;font-size:12px;}
    th{background:#f1f5f9;padding:8px 10px;text-align:left;border-bottom:2px solid #e2e8f0;font-weight:700;}
    td{padding:7px 10px;border-bottom:1px solid #f1f5f9;}
    tr:nth-child(even) td{background:#fafafa;}
    .badge{display:inline-block;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700;}
    .pos{background:#dcfce7;color:#15803d;} .neg{background:#fee2e2;color:#b91c1c;} .neu{background:#fef9c3;color:#854d0e;}
    @media print{body{padding:16px;}}
  </style></head><body>
  <h1>🏥 SCMC · ${title}</h1>
  <div class="meta">Sunrise City Medical Center · Exported: ${timestamp} · Confidential — HIPAA Protected</div>
  <table><thead><tr>${Object.keys(rows[0]||{}).map(h=>`<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r=>`<tr>${Object.values(r).map(v=>`<td>${v??''}</td>`).join('')}</tr>`).join('')}</tbody></table>
  </body></html>`;
  const w = window.open('','_blank');
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => { w.print(); }, 400);
};

// ─── CSAT SEED DATA ───────────────────────────────────────────────────────────
const SEED_CSAT = [
  { id:'c1', dept:'Cardiology', staff:'Dr. Emily Carter', rating:5, comment:'Wonderful consultation', date:'2025-02-10', trigger:'Appointment' },
  { id:'c2', dept:'Lab',        staff:'',                  rating:2, comment:'Very long wait',         date:'2025-02-14', trigger:'Triage' },
  { id:'c3', dept:'Pediatrics', staff:'Dr. Elena Rossi',  rating:4, comment:'Great with my child',    date:'2025-02-18', trigger:'Appointment' },
  { id:'c4', dept:'Emergency',  staff:'Dr. Olivia Grant', rating:5, comment:'Saved my life, literally',date:'2025-02-20', trigger:'Resolution' },
  { id:'c5', dept:'OPD',        staff:'Dr. Amanda Collins',rating:3, comment:'Average experience',     date:'2025-02-22', trigger:'Appointment' },
];

// ─── CREDENTIALS FROM CSV ──────────────────────────────────────────────────────
// Username = email prefix (before @scmc-hospital.com)
// Password = Employee ID
// Login hint: Use your work email prefix and employee ID
const CSV_EMPLOYEES = [
  { id:'SCMC001', username:'amanda.collins',   password:'SCMC001', name:'Dr. Amanda Collins',     position:'Admin',          dept:'Administration' },
  { id:'SCMC002', username:'robert.hayes',     password:'SCMC002', name:'Mr. Robert Hayes',       position:'Admin',          dept:'Administration' },
  { id:'SCMC003', username:'sarah.mitchell',   password:'SCMC003', name:'Dr. Sarah Mitchell',     position:'Doctor',         dept:'Cardiology' },
  { id:'SCMC004', username:'david.kumar',      password:'SCMC004', name:'Dr. David Kumar',        position:'Doctor',         dept:'Neurology' },
  { id:'SCMC005', username:'elena.rossi',      password:'SCMC005', name:'Dr. Elena Rossi',        position:'Doctor',         dept:'Pediatrics' },
  { id:'SCMC006', username:'michael.tan',      password:'SCMC006', name:'Dr. Michael Tan',        position:'Doctor',         dept:'Orthopedics' },
  { id:'SCMC007', username:'olivia.grant',     password:'SCMC007', name:'Dr. Olivia Grant',       position:'Doctor',         dept:'Emergency' },
  { id:'SCMC008', username:'hassan.ali',       password:'SCMC008', name:'Dr. Hassan Ali',         position:'Doctor',         dept:'Radiology' },
  { id:'SCMC009', username:'emily.carter',     password:'SCMC009', name:'Dr. Emily Carter',       position:'Doctor',         dept:'Cardiology' },
  { id:'SCMC010', username:'james.lee',        password:'SCMC010', name:'Dr. James Lee',          position:'Doctor',         dept:'Neurology' },
  { id:'SCMC011', username:'sophia.bennett',   password:'SCMC011', name:'Dr. Sophia Bennett',     position:'Doctor',         dept:'Pediatrics' },
  { id:'SCMC012', username:'daniel.park',      password:'SCMC012', name:'Dr. Daniel Park',        position:'Doctor',         dept:'Orthopedics' },
  { id:'SCMC013', username:'lucas.green',      password:'SCMC013', name:'Dr. Lucas Green',        position:'Doctor',         dept:'Emergency' },
  { id:'SCMC014', username:'mia.johnson',      password:'SCMC014', name:'Dr. Mia Johnson',        position:'Doctor',         dept:'Radiology' },
  { id:'SCMC015', username:'ethan.brown',      password:'SCMC015', name:'Dr. Ethan Brown',        position:'Doctor',         dept:'Cardiology' },
  { id:'SCMC016', username:'ava.wilson',       password:'SCMC016', name:'Dr. Ava Wilson',         position:'Doctor',         dept:'Neurology' },
  { id:'SCMC017', username:'noah.martinez',    password:'SCMC017', name:'Dr. Noah Martinez',      position:'Doctor',         dept:'Pediatrics' },
  { id:'SCMC018', username:'liam.anderson',    password:'SCMC018', name:'Dr. Liam Anderson',      position:'Doctor',         dept:'Orthopedics' },
  { id:'SCMC019', username:'isabella.moore',   password:'SCMC019', name:'Dr. Isabella Moore',     position:'Doctor',         dept:'Emergency' },
  { id:'SCMC020', username:'mason.thomas',     password:'SCMC020', name:'Dr. Mason Thomas',       position:'Doctor',         dept:'Radiology' },
  { id:'SCMC021', username:'charlotte.white',  password:'SCMC021', name:'Dr. Charlotte White',    position:'Doctor',         dept:'Cardiology' },
  { id:'SCMC022', username:'benjamin.harris',  password:'SCMC022', name:'Dr. Benjamin Harris',    position:'Doctor',         dept:'Neurology' },
  { id:'SCMC023', username:'amelia.clark',     password:'SCMC023', name:'Dr. Amelia Clark',       position:'Doctor',         dept:'Pediatrics' },
  { id:'SCMC024', username:'henry.lewis',      password:'SCMC024', name:'Dr. Henry Lewis',        position:'Doctor',         dept:'Orthopedics' },
  { id:'SCMC025', username:'harper.walker',    password:'SCMC025', name:'Dr. Harper Walker',      position:'Doctor',         dept:'Emergency' },
  { id:'SCMC026', username:'alexander.hall',   password:'SCMC026', name:'Dr. Alexander Hall',     position:'Doctor',         dept:'Radiology' },
  { id:'SCMC027', username:'evelyn.young',     password:'SCMC027', name:'Dr. Evelyn Young',       position:'Doctor',         dept:'Cardiology' },
  { id:'SCMC028', username:'william.king',     password:'SCMC028', name:'Dr. William King',       position:'Doctor',         dept:'Neurology' },
  { id:'SCMC029', username:'rachel.adams',     password:'SCMC029', name:'Rachel Adams',           position:'Lab Technician', dept:'Laboratory' },
  { id:'SCMC030', username:'kevin.brooks',     password:'SCMC030', name:'Kevin Brooks',           position:'Lab Technician', dept:'Laboratory' },
  { id:'SCMC031', username:'priya.shah',       password:'SCMC031', name:'Priya Shah',             position:'Lab Technician', dept:'Laboratory' },
  { id:'SCMC032', username:'jason.reed',       password:'SCMC032', name:'Jason Reed',             position:'Lab Technician', dept:'Laboratory' },
  { id:'SCMC033', username:'hannah.scott',     password:'SCMC033', name:'Hannah Scott',           position:'Lab Technician', dept:'Laboratory' },
  { id:'SCMC034', username:'omar.khan',        password:'SCMC034', name:'Omar Khan',              position:'Lab Technician', dept:'Laboratory' },
  { id:'SCMC041', username:'grace.miller',     password:'SCMC041', name:'Grace Miller',           position:'Nurse',          dept:'Emergency' },
  { id:'SCMC042', username:'olivia.davis',     password:'SCMC042', name:'Olivia Davis',           position:'Nurse',          dept:'Pediatrics' },
  { id:'SCMC043', username:'aiden.lopez',      password:'SCMC043', name:'Aiden Lopez',            position:'Nurse',          dept:'Emergency' },
  { id:'SCMC044', username:'lily.thompson',    password:'SCMC044', name:'Lily Thompson',          position:'Nurse',          dept:'Neurology' },
  { id:'SCMC045', username:'jacob.rivera',     password:'SCMC045', name:'Jacob Rivera',           position:'Nurse',          dept:'Orthopedics' },
  { id:'SCMC046', username:'sofia.martinez',   password:'SCMC046', name:'Sofia Martinez',         position:'Nurse',          dept:'Emergency' },
  { id:'SCMC047', username:'ethan.clark',      password:'SCMC047', name:'Ethan Clark',            position:'Nurse',          dept:'Radiology' },
  { id:'SCMC048', username:'mia.lewis',        password:'SCMC048', name:'Mia Lewis',              position:'Nurse',          dept:'Cardiology' },
  { id:'SCMC049', username:'logan.hall',       password:'SCMC049', name:'Logan Hall',             position:'Nurse',          dept:'Pediatrics' },
  { id:'SCMC050', username:'harper.allen',     password:'SCMC050', name:'Harper Allen',           position:'Nurse',          dept:'Cardiology' },
  { id:'SCMC066', username:'carlos.gomez',     password:'SCMC066', name:'Carlos Gomez',           position:'Facilities',     dept:'Facilities' },
  { id:'SCMC067', username:'maria.torres',     password:'SCMC067', name:'Maria Torres',           position:'Facilities',     dept:'Facilities' },
  { id:'SCMC068', username:'john.bailey',      password:'SCMC068', name:'John Bailey',            position:'Facilities',     dept:'Facilities' },
];

// ─── CHATBOT ENGINE DATA ───────────────────────────────────────────────────────

// 🔴 LAYER 1 — Absolute Emergency Red Flags (override everything)
const RED_FLAG_PATTERNS = [
  { pattern:/chest\s*pain|chest\s*tight|heart\s*attack|myocardial/i, label:'Chest Pain' },
  { pattern:/can'?t\s*breathe|difficulty\s*breath|shortness\s*of\s*breath|not\s*breathing|stopped\s*breathing/i, label:'Breathing Difficulty' },
  { pattern:/unconscious|unresponsive|passed\s*out|fainted|collapsed/i, label:'Loss of Consciousness' },
  { pattern:/severe\s*bleed|heavy\s*bleed|bleeding\s*(out|badly|heavily|a\s*lot)/i, label:'Severe Bleeding' },
  { pattern:/stroke|facial\s*droop|arm\s*weak|slurred\s*speech|sudden\s*numb/i, label:'Stroke Symptoms' },
  { pattern:/anaphylax|severe\s*allerg|throat\s*clos|tongue\s*swoll/i, label:'Anaphylaxis' },
  { pattern:/seizure|fitting|convuls/i, label:'Seizure' },
  { pattern:/overdos|took\s*too\s*many\s*(pills|tablets|medication)/i, label:'Overdose' },
  { pattern:/suicide|kill\s*(myself|me)|want\s*to\s*die|end\s*my\s*life|self\s*harm/i, label:'Mental Health Emergency' },
  { pattern:/choking|can'?t\s*swallow|airway/i, label:'Choking' },
  { pattern:/severe\s*head\s*(pain|ache)|worst\s*headache|thunderclap/i, label:'Severe Headache' },
  { pattern:/coughing\s*blood|blood\s*in\s*(urine|stool|vomit|pee|poo|stool)/i, label:'Internal Bleeding' },
];

// 🟡 LAYER 2 — Distress/Emotional Keywords (trigger human escalation offer)
const DISTRESS_PATTERNS = [
  /i'?m\s*(scared|terrified|frightened|worried\s*sick)/i,
  /i\s*(can'?t\s*cope|can'?t\s*handle|feel\s*overwhelmed|feel\s*helpless)/i,
  /i\s*don'?t\s*know\s*what\s*to\s*do/i,
  /nobody\s*is\s*helping|no\s*one\s*is\s*listening/i,
  /i\s*feel\s*(awful|terrible|horrible|so\s*bad)/i,
  /please\s*help\s*me/i,
];

// 🔵 LAYER 2b — Structured Symptom Knowledge Base (for rich, grounded chatbot responses)
const SYMPTOM_DATASET = [
  {
    id: 'fever',
    name: 'Fever',
    severity: 'medium',
    keywords: ['fever', 'high temperature', 'body hot', 'chills', 'temperature', 'pyrexia', 'febrile'],
    possible_causes: ['Viral infection (flu, cold)', 'Bacterial infection', 'COVID-19', 'Urinary tract infection', 'Medication side effect'],
    home_care: ['Rest and avoid strenuous activity', 'Drink plenty of fluids (water, ORS, clear soup)', 'Use paracetamol or ibuprofen as directed', 'Apply a cool damp cloth to the forehead', 'Monitor temperature every 4 hours'],
    see_doctor_if: ['Temperature rises above 39°C / 103°F', 'Fever persists more than 3 days', 'Associated with stiff neck, rash, or confusion', 'Infant under 3 months with any fever', 'Difficulty breathing develops'],
    department: 'General Medicine (OPD)',
    confidence_boost: ['thermometer', 'hot', 'sweating', 'shivering', 'flu-like'],
  },
  {
    id: 'chest_pain',
    name: 'Chest Pain',
    severity: 'high',
    keywords: ['chest pain', 'chest tight', 'chest pressure', 'chest discomfort', 'palpitations', 'heart racing', 'chest heaviness'],
    possible_causes: ['Cardiac event (angina / heart attack)', 'Acid reflux or GERD', 'Costochondritis (rib inflammation)', 'Anxiety or panic attack', 'Pulmonary embolism (rare, urgent)'],
    home_care: ['Stop all physical activity immediately', 'Sit or lie down in a comfortable position', 'Do NOT ignore — chest pain always warrants prompt evaluation', 'If prescribed, use GTN spray as directed'],
    see_doctor_if: ['Any chest pain of uncertain cause — visit ER or call 999', 'Pain radiates to jaw, arm, or shoulder', 'Associated with sweating, nausea, or breathlessness', 'Pain does not resolve within 15 minutes'],
    department: 'Emergency / Cardiology',
    confidence_boost: ['radiating', 'crushing', 'squeeze', 'breathless', 'dizzy', 'sweat'],
  },
  {
    id: 'headache',
    name: 'Headache',
    severity: 'low',
    keywords: ['headache', 'head pain', 'migraine', 'head hurts', 'forehead pain', 'temple pain', 'head pounding'],
    possible_causes: ['Tension headache (stress, posture)', 'Migraine', 'Dehydration', 'Eye strain', 'Sinusitis', 'Hypertension (high blood pressure)'],
    home_care: ['Rest in a quiet, darkened room', 'Stay well hydrated — drink 1–2 glasses of water', 'Apply a cold or warm compress to the forehead/neck', 'Paracetamol or ibuprofen as directed', 'Gentle neck stretches may help tension headaches'],
    see_doctor_if: ['Sudden, severe "thunderclap" headache', 'Headache with fever, stiff neck, or rash', 'Headache after head injury', 'Vision changes, weakness, or speech difficulty', 'Worsening headache over 24 hours'],
    department: 'Neurology / General Medicine',
    confidence_boost: ['throbbing', 'behind eyes', 'light sensitive', 'nausea', 'aura', 'neck stiff'],
  },
  {
    id: 'stomach_pain',
    name: 'Abdominal / Stomach Pain',
    severity: 'medium',
    keywords: ['stomach pain', 'stomach ache', 'abdominal pain', 'belly pain', 'tummy pain', 'stomach cramps', 'lower abdomen', 'upper abdomen', 'gut pain'],
    possible_causes: ['Gastroenteritis (stomach bug)', 'Indigestion or acid reflux', 'Irritable bowel syndrome (IBS)', 'Appendicitis (right lower side, urgent)', 'Kidney stones', 'Muscle strain'],
    home_care: ['Rest and avoid solid foods initially', 'Sip clear fluids — water, diluted juice, or ORS', 'Apply a warm compress to the abdomen', 'Avoid spicy, greasy, or heavy foods', 'Antacids may help if related to acid reflux'],
    see_doctor_if: ['Severe pain, especially right lower abdomen', 'Pain persists more than 24 hours', 'Associated with fever, vomiting, or blood in stool', 'Unable to keep any fluids down', 'Pain wakes you from sleep'],
    department: 'General Medicine / Gastroenterology',
    confidence_boost: ['cramps', 'nausea', 'vomiting', 'diarrhea', 'constipation', 'bloating', 'sharp'],
  },
  {
    id: 'dizziness',
    name: 'Dizziness / Lightheadedness',
    severity: 'medium',
    keywords: ['dizzy', 'dizziness', 'lightheaded', 'light-headed', 'spinning', 'vertigo', 'off balance', 'faint', 'woozy', 'unsteady'],
    possible_causes: ['Dehydration or low blood sugar', 'Benign paroxysmal positional vertigo (BPPV)', 'Low blood pressure (postural hypotension)', 'Anaemia', 'Inner ear infection', 'Anxiety or hyperventilation'],
    home_care: ['Sit or lie down immediately to prevent falling', 'Sip water slowly; eat if blood sugar may be low', 'Avoid sudden position changes — rise from bed slowly', 'Avoid driving until symptoms resolve', 'Rest in a cool, well-ventilated area'],
    see_doctor_if: ['Dizziness with chest pain, shortness of breath, or fainting', 'New severe dizziness after age 60', 'Associated with hearing loss or severe headache', 'Dizziness with weakness or numbness on one side', 'Occurs frequently or does not improve after 24 hours'],
    department: 'Neurology / ENT / General Medicine',
    confidence_boost: ['room spinning', 'balance', 'fell', 'weakness', 'headache with dizzy'],
  },
  {
    id: 'cough',
    name: 'Cough',
    severity: 'low',
    keywords: ['cough', 'coughing', 'dry cough', 'wet cough', 'persistent cough', 'chesty cough', 'throat tickle'],
    possible_causes: ['Common cold or upper respiratory infection', 'Asthma or reactive airways', 'Allergies or hay fever', 'Acid reflux (GERD)', 'Post-nasal drip', 'Medications (e.g. ACE inhibitors)'],
    home_care: ['Stay hydrated — warm fluids like honey and lemon are soothing', 'Use a humidifier or inhale steam for congestion', 'Avoid cold air, dust, and smoke', 'Over-the-counter cough lozenges may relieve throat irritation', 'Raise the head of your bed slightly at night'],
    see_doctor_if: ['Coughing blood or pink-tinged phlegm', 'Cough lasting more than 3 weeks', 'Accompanied by high fever or difficulty breathing', 'Weight loss or night sweats alongside cough', 'Worsening breathlessness'],
    department: 'General Medicine / Pulmonology',
    confidence_boost: ['phlegm', 'mucus', 'breathless', 'wheeze', 'asthma', 'chest tight'],
  },
  {
    id: 'back_pain',
    name: 'Back Pain',
    severity: 'low',
    keywords: ['back pain', 'back ache', 'lower back', 'upper back', 'spine pain', 'lumbar', 'back hurts', 'backache'],
    possible_causes: ['Muscle strain or spasm', 'Poor posture', 'Intervertebral disc issues (slipped disc)', 'Sciatica (nerve compression)', 'Kidney infection (if upper/flank area)', 'Osteoarthritis'],
    home_care: ['Apply ice for the first 48 hours, then switch to heat', 'Gentle movement is better than complete bed rest', 'Over-the-counter ibuprofen or paracetamol for pain relief', 'Avoid lifting heavy objects', 'Maintain good posture when sitting or standing'],
    see_doctor_if: ['Numbness or tingling down the leg', 'Loss of bladder or bowel control (urgent)', 'Pain after a fall or injury', 'Unexplained weight loss with back pain', 'Fever alongside back pain (possible infection)'],
    department: 'Orthopedics / General Medicine',
    confidence_boost: ['sciatica', 'shooting', 'leg pain', 'numb', 'injury', 'disc'],
  },
  {
    id: 'nausea_vomiting',
    name: 'Nausea / Vomiting',
    severity: 'medium',
    keywords: ['nausea', 'nauseous', 'vomit', 'vomiting', 'throwing up', 'sick to stomach', 'queasy', 'retching'],
    possible_causes: ['Gastroenteritis (stomach bug)', 'Food poisoning', 'Motion sickness', 'Medication side effects', 'Migraine', 'Pregnancy (morning sickness)'],
    home_care: ['Rest the stomach — avoid solid food for 2–4 hours', 'Sip clear fluids slowly: water, ORS, clear broth', 'Try bland foods when tolerated: toast, rice, bananas', 'Ginger tea or ginger biscuits may help nausea', 'Avoid dairy, spicy, or fatty foods until better'],
    see_doctor_if: ['Vomiting blood or dark material', 'Unable to keep any fluids down for 24 hours', 'Signs of dehydration: dry mouth, no urination, dizziness', 'Vomiting with severe abdominal pain', 'Infant or elderly person vomiting persistently'],
    department: 'General Medicine / Gastroenterology',
    confidence_boost: ['food', 'ate', 'stomach', 'dehydrated', 'blood in vomit'],
  },
  {
    id: 'skin_rash',
    name: 'Skin Rash',
    severity: 'low',
    keywords: ['rash', 'skin rash', 'itchy skin', 'hives', 'urticaria', 'red spots', 'skin irritation', 'eczema', 'blister', 'skin breakout'],
    possible_causes: ['Allergic reaction (food, medication, contact)', 'Eczema or atopic dermatitis', 'Viral rash (chickenpox, measles)', 'Heat rash', 'Insect bite reaction', 'Psoriasis'],
    home_care: ['Keep the area clean and dry', 'Apply 1% hydrocortisone cream to reduce mild inflammation', 'Take an antihistamine for itching (e.g. cetirizine)', 'Avoid scratching — keep nails short', 'Avoid known triggers: soaps, detergents, certain foods'],
    see_doctor_if: ['Rash spreads rapidly or covers large areas', 'Associated with facial swelling, throat tightening, or breathing difficulty (EMERGENCY)', 'Fever with the rash', 'Blistering or skin peeling', 'Rash does not improve within 5–7 days'],
    department: 'Dermatology / General Medicine',
    confidence_boost: ['itching', 'swelling', 'allergic', 'spreading', 'blister', 'hives'],
  },
  {
    id: 'joint_pain',
    name: 'Joint Pain / Swelling',
    severity: 'low',
    keywords: ['joint pain', 'joint swelling', 'knee pain', 'hip pain', 'shoulder pain', 'elbow pain', 'wrist pain', 'ankle pain', 'arthritis', 'joint stiff'],
    possible_causes: ['Osteoarthritis', 'Rheumatoid arthritis', 'Gout (especially big toe)', 'Sports injury or sprain', 'Bursitis', 'Tendinitis'],
    home_care: ['Rest the affected joint', 'Apply ice for 20 minutes every 2–3 hours in first 48 hours', 'Compress with a bandage if swollen (not too tight)', 'Elevate the affected limb if possible', 'Ibuprofen may reduce pain and swelling'],
    see_doctor_if: ['Joint is hot, very swollen, or severely painful', 'Fever with joint pain (possible septic arthritis — URGENT)', 'Deformity visible in the joint', 'Unable to bear weight on the affected limb', 'Multiple joints affected simultaneously'],
    department: 'Orthopedics / Rheumatology',
    confidence_boost: ['swollen', 'red joint', 'warm to touch', 'after exercise', 'morning stiffness'],
  },
  {
    id: 'breathing_difficulty',
    name: 'Shortness of Breath',
    severity: 'high',
    keywords: ['short of breath', 'breathless', 'difficulty breathing', 'breathing problem', 'cant breathe', 'gasping', 'wheezing', 'breathing hard'],
    possible_causes: ['Asthma exacerbation', 'Allergic reaction', 'Pneumonia', 'Heart failure', 'Anxiety/panic attack', 'Pulmonary embolism (blood clot in lung — URGENT)'],
    home_care: ['Sit upright — do NOT lie flat', 'Use your prescribed inhaler if you have one', 'Try to breathe slowly and deeply', 'Loosen any tight clothing around the chest or neck', 'Do NOT wait — this symptom requires prompt evaluation'],
    see_doctor_if: ['Any significant difficulty breathing warrants IMMEDIATE medical attention', 'Blue or grey lips or fingertips', 'Breathing difficulty at rest or waking you from sleep', 'Associated with chest pain or rapid heart rate', 'Confusion or inability to speak in full sentences'],
    department: 'Emergency / Pulmonology / Cardiology',
    confidence_boost: ['tight chest', 'blue lips', 'oxygen', 'inhaler', 'asthma'],
  },
  {
    id: 'fatigue',
    name: 'Fatigue / Extreme Tiredness',
    severity: 'low',
    keywords: ['fatigue', 'tired', 'exhausted', 'no energy', 'weakness', 'lethargic', 'sleepy all day', 'constantly tired', 'always tired', 'low energy'],
    possible_causes: ['Anaemia (low iron or B12)', 'Thyroid disorder (hypothyroidism)', 'Diabetes', 'Depression or anxiety', 'Sleep disorder', 'Chronic fatigue syndrome', 'Viral illness recovery'],
    home_care: ['Ensure 7–9 hours of quality sleep per night', 'Eat balanced, iron and protein-rich meals', 'Stay hydrated throughout the day', 'Gentle exercise can improve energy long-term', 'Reduce caffeine and screen time before bed'],
    see_doctor_if: ['Fatigue persists more than 2–3 weeks', 'Associated with unexplained weight loss', 'Extreme weakness or inability to carry out daily tasks', 'Fatigue with chest pain, breathlessness, or palpitations', 'You notice depression, low mood, or memory problems alongside'],
    department: 'General Medicine / Endocrinology',
    confidence_boost: ['weeks', 'months', 'no motivation', 'weight loss', 'pale', 'thyroid'],
  },
];

// Helper: Match symptom from dataset using keyword scoring
function matchSymptomFromDataset(text) {
  const lower = text.toLowerCase();
  const words = lower.split(/[\s,.'!?;:]+/);
  let bestMatch = null;
  let bestScore = 0;
  let bestConfidence = 0;

  for (const symptom of SYMPTOM_DATASET) {
    let score = 0;
    // Keyword match (primary)
    for (const kw of symptom.keywords) {
      if (lower.includes(kw)) score += 2;
    }
    // Confidence boost words
    for (const cb of (symptom.confidence_boost || [])) {
      if (lower.includes(cb)) score += 1;
    }
    // Word overlap
    for (const w of words) {
      if (w.length > 3 && symptom.keywords.some(k => k.includes(w) || w.includes(k))) score += 0.5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = symptom;
      bestConfidence = Math.min(100, Math.round((score / (symptom.keywords.length * 0.8)) * 100));
    }
  }

  if (bestScore >= 1.5) {
    return { symptom: bestMatch, confidence: bestConfidence };
  }
  return null;
}

// Build structured rich response from dataset match
function buildStructuredSymptomResponse(match) {
  const { symptom, confidence } = match;
  const severityLabel = symptom.severity === 'high' ? '🔴 High Priority' : symptom.severity === 'medium' ? '🟡 Moderate Priority' : '🟢 Routine';
  const confidenceLabel = confidence >= 80 ? 'High' : confidence >= 50 ? 'Moderate' : 'Low';

  const causesText = symptom.possible_causes.map(c => `• ${c}`).join('\n');
  const careText = symptom.home_care.map((c, i) => `${i + 1}. ${c}`).join('\n');
  const doctorText = symptom.see_doctor_if.map(c => `• ${c}`).join('\n');

  const text = `**${symptom.name} — ${severityLabel}**\n_Symptom match confidence: ${confidenceLabel}_\n\n**Possible Causes:**\n${causesText}\n\n**What You Can Do:**\n${careText}\n\n**When to See a Doctor:**\n${doctorText}\n\n**Recommended Department:** ${symptom.department}`;

  return text;
}

// 🟠 LAYER 3 — Triage Rules (symptom → care level)
const TRIAGE_RULES = [
  {
    level:'URGENT_CARE',
    icon:'🟠',
    color:'#ea580c',
    bgColor:'#fff7ed',
    borderColor:'#fed7aa',
    label:'Urgent Care Recommended',
    action:'Please visit Urgent Care or Walk-in Clinic within 2–4 hours.',
    patterns:[
      /high\s*fever|fever\s*(above|over|more\s*than)\s*(39|40|103|104)/i,
      /persistent\s*vomit|vomiting\s*(for|since|over)\s*\d/i,
      /ear\s*infection|earache/i,
      /deep\s*cut|laceration|wound\s*that\s*(won'?t|doesn'?t)\s*stop/i,
      /broken\s*bone|fracture|sprain/i,
      /urinary\s*(tract\s*)?infection|uti|painful\s*urination/i,
      /moderate\s*pain|pain\s*(score|level)\s*[6-8]/i,
      /allergic\s*reaction|hives|rash/i,
      /mild\s*asthma|wheezing/i,
      /eye\s*(pain|injury|redness|infection)/i,
      /vomiting\s*blood|blood\s*in\s*vomit/i,
    ],
  },
  {
    level:'GP_APPOINTMENT',
    icon:'🟡',
    color:'#d97706',
    bgColor:'#fffbeb',
    borderColor:'#fde68a',
    label:'GP Appointment Advised',
    action:'Please book a GP appointment within 24–48 hours. Call 555-0100 or use our online portal.',
    patterns:[
      /sore\s*throat|tonsil/i,
      /runny\s*nose|congestion|nasal/i,
      /mild\s*cough|persistent\s*cough/i,
      /mild\s*fever|low[\s-]grade\s*fever/i,
      /back\s*pain|neck\s*pain|shoulder\s*pain/i,
      /skin\s*rash|eczema|acne/i,
      /fatigue|tired\s*all\s*the\s*time|always\s*tired/i,
      /indigestion|heartburn|acid\s*reflux/i,
      /mild\s*headache|tension\s*headache/i,
      /joint\s*pain|muscle\s*ache/i,
      /anxiety|stress|feeling\s*(low|down|depressed)/i,
      /insomnia|can'?t\s*sleep|trouble\s*sleeping/i,
      /weight\s*(loss|gain)/i,
      /dizziness|lightheaded/i,
    ],
  },
  {
    level:'SELF_CARE',
    icon:'🟢',
    color:'#059669',
    bgColor:'#f0fdf4',
    borderColor:'#86efac',
    label:'Self-Care Appropriate',
    action:'This sounds manageable at home. Follow the self-care guidance below and contact us if symptoms worsen.',
    patterns:[
      /minor\s*(cut|scrape|bruise)/i,
      /common\s*cold|stuffy\s*nose/i,
      /mild\s*stomach\s*ache|mild\s*nausea/i,
      /mild\s*headache/i,
      /insect\s*bite|mosquito\s*bite/i,
      /dry\s*skin|chapped\s*lips/i,
      /hiccups/i,
    ],
  },
];

// 🔵 LAYER 4 — Knowledge Base (RAG simulation — only answer from this)
const KNOWLEDGE_BASE = [
  // Hospital Info
  { id:'hours', keywords:['hour','open','timing','when','close','24'], dept:null,
    answer:'Sunrise City Medical Center is open **24/7** for Emergency services. OPD hours are Monday–Saturday, 8:00 AM to 8:00 PM. The Pharmacy is open 7:00 AM to 10:00 PM daily.' },
  { id:'location', keywords:['where','location','address','find','directions','map'],
    answer:'We are located at **14 Sunrise Boulevard, City Medical District**. Free parking is available in Lot B and Lot C. Nearest metro: Central Station (5 min walk).' },
  { id:'emergency', keywords:['emergency','ambulance','999','911','urgent'],
    answer:'For life-threatening emergencies, **call 999 (or 911) immediately**. Our Emergency Department is open 24/7 — enter via the main gate, turn left. Average ER wait time today: ~22 minutes.' },
  { id:'appointment', keywords:['appointment','book','schedule','doctor','consult','visit'],
    answer:'To book an appointment:\n• **Online:** Visit scmc-hospital.com/book\n• **Phone:** Call 555-0100 (Mon–Sat, 8 AM–6 PM)\n• **In-person:** Visit the Registration desk, Ground Floor\n\nSame-day appointments may be available — please call early.' },
  { id:'billing', keywords:['bill','pay','invoice','cost','insurance','charge','fee'],
    answer:'For billing queries:\n• **Billing Desk:** Ground Floor, Room 104\n• **Phone:** 555-0110\n• **Hours:** Mon–Fri, 9 AM–5 PM\n\nWe accept most major insurance plans. Co-pays are due at the time of visit. Payment plans are available — ask at the billing desk.' },
  { id:'parking', keywords:['park','parking','car','vehicle'],
    answer:'Free parking is available in **Lot B (200 spaces)** and **Lot C (150 spaces)**. Disabled bays are adjacent to the main entrance. Valet parking is available at the Emergency entrance.' },
  { id:'visiting', keywords:['visit','visiting','see','patient','family','friend'],
    answer:'Visiting hours are **2:00 PM – 4:00 PM** and **6:00 PM – 8:00 PM** daily. ICU visiting is restricted to immediate family — 2 visitors at a time. All visitors must register at the front desk.' },
  { id:'pharmacy', keywords:['pharmacy','medicine','medication','prescription','drug','refill'],
    answer:'Our Pharmacy is on the Ground Floor, near the main entrance. Hours: **7:00 AM – 10:00 PM** daily. Prescription refills can be ordered via phone (555-0120) or online. Bring your prescription or insurance card.' },
  { id:'lab', keywords:['lab','test','blood','sample','results','report','pathology'],
    answer:'The Laboratory is on the 1st Floor. Fasting blood tests should be done before 10:00 AM. Most **routine results are ready in 4–6 hours**. Urgent results are prioritized. Call 555-0130 to check your results.' },
  { id:'radiology', keywords:['xray','x-ray','mri','ct','scan','ultrasound','imaging','radiology'],
    answer:'Radiology is on the 2nd Floor. Services include X-Ray, MRI, CT Scan, and Ultrasound. **Appointment required** for MRI/CT. X-Rays may be walk-in. Call 555-0140 for appointments. Reports are usually ready within 24 hours.' },
  { id:'cardiology', keywords:['heart','cardio','cardiolog','ecg','echocardiogram','cardiac'],
    answer:'Cardiology is on the 3rd Floor. Services include ECG, Echocardiography, Stress Testing, and consultations. Head of Cardiology: **Dr. Sarah Mitchell**. For appointments, call 555-0201.' },
  { id:'pediatrics', keywords:['child','kid','baby','infant','pediatric','paediatric'],
    answer:'Our Pediatrics Department is on the 4th Floor, designed for children aged 0–18. Head: **Dr. Elena Rossi**. A dedicated play area and family lounge are available. For appointments: 555-0203.' },
  { id:'discharge', keywords:['discharge','go home','leave','checkout','release'],
    answer:'Discharge is processed at the Discharge Desk, Ground Floor. Ensure you receive:\n✅ Discharge summary\n✅ Prescription (if any)\n✅ Follow-up appointment details\n✅ Emergency contact card\n\nDischarge time is typically by 12:00 noon.' },
  { id:'insurance', keywords:['insurance','cover','coverage','claim','cashless'],
    answer:'We are empanelled with most major insurance providers. For cashless treatment, present your insurance card at the Registration desk. Pre-authorization is required for elective procedures. Call the Insurance Desk: 555-0115.' },
  { id:'covid', keywords:['covid','corona','coronavirus','pcr','antigen','test'],
    answer:'COVID-19 testing is available at the ground floor screening area. **PCR results** are available in 12–24 hours. **Rapid Antigen Tests** take ~30 minutes. Bring ID and insurance card. Symptomatic patients should enter via the side entrance.' },
  { id:'feedback', keywords:['feedback','complaint','review','rate','experience','satisfied'],
    answer:'We value your feedback! You can:\n• Submit a review via the **Patient Portal** (click "Submit Feedback")\n• Speak to the Patient Relations Officer at Room 101\n• Call 555-0199 for complaints\n\nAll feedback is reviewed within 48 hours.' },
  { id:'wifi', keywords:['wifi','internet','network','password'],
    answer:'Free WiFi is available throughout the hospital. Network: **SCMC-Patient** | Password: **Welcome2024**. For technical issues, contact the IT helpdesk at 555-0190.' },
  { id:'food', keywords:['food','eat','cafeteria','canteen','meal','restaurant','hungry'],
    answer:'The Hospital Cafeteria is on the Ground Floor, open **7:00 AM – 9:00 PM**. Vending machines are on every floor (24 hours). Patients on specific diets will receive meals from the Dietary Department — please inform your nurse.' },
  { id:'mental', keywords:['mental','psycholog','psychiatr','counsell','therapy','depression','anxiety','stress'],
    answer:'Mental Health services are available through our Psychology & Psychiatry Department on the 5th Floor. Appointments: 555-0250. We offer individual counselling, group therapy, and crisis intervention. If you are in immediate distress, please let me know and I will connect you to support.' },
];

// Self-care guidance per symptom type
const SELF_CARE_TIPS = {
  cold: '🤧 **For Common Cold:** Rest, drink plenty of fluids, use saline nasal spray, take paracetamol for comfort. Avoid spreading — wash hands frequently.',
  headache: '🤕 **For Mild Headache:** Rest in a quiet, dark room. Stay hydrated. Paracetamol or ibuprofen may help (follow label instructions). Apply a cold/warm compress.',
  nausea: '🤢 **For Nausea:** Eat small, bland meals (toast, rice, bananas). Sip clear fluids slowly. Avoid strong smells. Ginger tea may help.',
  cut: '🩹 **For Minor Cuts:** Clean gently with water. Apply pressure to stop bleeding. Use antiseptic and cover with a plaster. See a doctor if deep or won\'t stop bleeding.',
  default: '💊 **General Self-Care:** Rest and monitor symptoms. Stay hydrated. Take over-the-counter pain relief as directed. If symptoms worsen or persist beyond 48 hours, please book a GP appointment.',
};

// Intent patterns for routing
const INTENT_PATTERNS = {
  greeting: /^(hi|hello|hey|good\s*(morning|afternoon|evening)|howdy|sup|yo)\b/i,
  thanks: /^(thanks|thank\s*you|thank\s*u|cheers|great|perfect|got\s*it|okay|ok|bye|goodbye)\b/i,
  appointment: /book|appointment|schedule|see\s*(a\s*)?doctor|consult/i,
  // "I have symptoms" alone — no specific symptom word — routes to symptom collection prompt
  symptom_generic: /^(i\s*have\s*symptoms?|i\s*am\s*not\s*feeling\s*well|i\s*feel\s*(sick|unwell|bad)|i\s*am\s*feeling\s*(sick|unwell|bad)|something\s*is\s*wrong|not\s*well|feeling\s*(sick|unwell))$/i,
  // Actual symptom descriptions with body part or symptom keyword
  symptom: /i\s*(have|feel|am\s*(feeling|experiencing)|am\s*having|notice|been\s*having)\s+\w|my\s+(chest|head|stomach|throat|back|arm|leg|eye|ear|skin|body|knee|hip|shoulder|wrist|ankle|neck|abdomen|belly|tummy)|pain|ache|hurt|sore|fever|cough|nausea|dizzy|tired|rash|bleed|vomit|swelling|swollen|itching|burning|numb|weak|fatigue|breathless|wheeze/i,
  info: /where|when|how\s*(do|can|to)|what\s*(are|is|time)|tell\s*me|can\s*you\s*tell|do\s*you\s*have|is\s*there/i,
  feedback: /feedback|review|rate|complaint|suggestion/i,
  human: /human|real\s*person|nurse|staff|agent|connect|speak\s*to\s*someone|live\s*chat/i,
};

// ─── SEED DATA ─────────────────────────────────────────────────────────────────
const SEED_REVIEWS = [
  { id:1, dept:'Cardiology', doctor:'Dr. Emily Carter', visitType:'OPD', isAnonymous:false, allowContact:true, contactName:'Ravi Sharma', contactInfo:'ravi.sharma@email.com', contactTime:'Morning', ratings:{overall:5,wait:4,doc:5,staff:5,clean:5,bill:4}, labels:['Caring Staff','Explained Clearly'], note:'Dr. Carter was exceptional. Took time to explain everything.', status:'Resolved', date:'2025-02-10', escalated:false },
  { id:2, dept:'Lab', doctor:'', visitType:'Lab Test', isAnonymous:true, allowContact:false, contactName:'', contactInfo:'', contactTime:'', ratings:{overall:2,wait:1,doc:2,staff:2,clean:3,bill:2}, labels:['Long Wait Time','Delayed Results'], note:'Waited 3 hours for a basic blood test.', status:'Action Taken', date:'2025-02-14', escalated:true },
  { id:3, dept:'Pediatrics', doctor:'Dr. Elena Rossi', visitType:'OPD', isAnonymous:false, allowContact:true, contactName:'Priya Nair', contactInfo:'555-9988', contactTime:'Afternoon', ratings:{overall:4,wait:3,doc:5,staff:4,clean:4,bill:3}, labels:['Caring Staff','Friendly Nurses'], note:'Great with kids. Waiting room could be better.', status:'Under Review', date:'2025-02-18', escalated:false },
  { id:4, dept:'Radiology', doctor:'Dr. Hassan Ali', visitType:'Lab Test', isAnonymous:false, allowContact:false, contactName:'', contactInfo:'', contactTime:'', ratings:{overall:5,wait:5,doc:5,staff:5,clean:5,bill:5}, labels:['Quick Service','Clean Facility'], note:'Best experience I have had!', status:'Resolved', date:'2025-02-20', escalated:false },
];
const SEED_INCIDENTS = [
  { id:101, dept:'Lab', shift:'Morning', issueType:'Lab Report Delay', severity:'High', isAnonymous:false, notifySupervisor:true, description:'Reports delayed by 4+ hours due to system issue.', status:'Assigned', date:'2025-02-19', position:'Lab Technician', category:'operational', image:null },
  { id:102, dept:'Emergency', shift:'Night', issueType:'Staffing Shortage Risk', severity:'Critical', isAnonymous:true, notifySupervisor:true, description:'Only 2 nurses on night shift for 30+ patients.', status:'Under Review', date:'2025-02-21', position:'Nurse', category:'safety', image:null },
  { id:103, dept:'Pharmacy', shift:'Evening', issueType:'Pharmacy Stock-Out', severity:'Medium', isAnonymous:false, notifySupervisor:false, description:'Metformin out of stock for 2 days.', status:'Submitted', date:'2025-02-22', position:'Pharmacist', category:'operational', image:null },
];
const SEED_SHIFTS = [
  { id:201, dept:'ICU', shift:'Night', date:'2025-02-20', ratings:{staffing:2,workload:1,patients:3,systems:3,interdept:2}, friction:'Understaffed. Had to manage 8 patients alone.', burnout:8, position:'Nurse', submittedBy:'Grace Miller' },
  { id:202, dept:'OPD', shift:'Morning', date:'2025-02-21', ratings:{staffing:4,workload:3,patients:4,systems:5,interdept:4}, friction:'Token system was slow in the morning.', burnout:4, position:'Doctor', submittedBy:'Dr. Emily Carter' },
];
const SEED_INTERDEPT = [
  { id:301, fromDept:'OPD', toDept:'Radiology', category:'Delay', frequency:'Frequent', description:'Radiology reports take 3+ hours, delaying OPD discharge.', status:'Under Review', date:'2025-02-19' },
  { id:302, fromDept:'Emergency', toDept:'Lab', category:'Delay', frequency:'Occasional', description:'Urgent lab reports delayed during shift change.', status:'Submitted', date:'2025-02-22' },
];
const SEED_RESOURCES = [
  { id:401, dept:'ICU', type:'Medical Equipment', priority:'Critical', description:'Need 2 more ventilators urgently.', status:'Under Review', date:'2025-02-20', position:'Doctor' },
  { id:402, dept:'Lab', type:'Software Upgrade', priority:'Medium', description:'LIS software crashes during peak hours.', status:'Submitted', date:'2025-02-21', position:'Lab Technician' },
];
const SEED_RECOGNITION = [
  { id:501, nominee:'Grace Miller', dept:'ICU', category:'Crisis Management Hero', message:'Handled a code blue with exceptional calm and skill.', date:'2025-02-20', nominatedBy:'Dr. David Kumar' },
  { id:502, nominee:'Dr. Emily Carter', dept:'Cardiology', category:'Patient Champion', message:'Goes above and beyond for every patient.', date:'2025-02-21', nominatedBy:'Nursing Team' },
];
const SEED_SELF_REFLECTIONS = [
  { id:601, overworked:4, timePerPatient:2, support:'Better night shift staffing needed', aggression:false, burnout:8, additionalNotes:'Night shifts are extremely draining.', date:'2025-02-20', position:'Nurse', submittedBy:'Grace Miller' },
  { id:602, overworked:3, timePerPatient:4, support:'Updated diagnostic equipment', aggression:false, burnout:4, additionalNotes:'', date:'2025-02-21', position:'Doctor', submittedBy:'Dr. Emily Carter' },
];

// ─── GLOBAL STYLES ─────────────────────────────────────────────────────────────
const S = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,700;0,900;1,700&display=swap');
  *{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
  :root{
    --ink:#0f172a;--ink-2:#334155;--muted:#64748b;--muted-2:#94a3b8;--border:#e2e8f0;--border-2:#f1f5f9;
    --bg:#f8fafc;--bg-2:#f1f5f9;--surface:#ffffff;
    --sky:#0369a1;--sky-2:#0284c7;--sky-vivid:#0ea5e9;--sky-dim:#f0f9ff;--sky-mid:#bae6fd;
    --green:#047857;--green-dim:#f0fdf4;--amber:#b45309;--amber-dim:#fffbeb;
    --rose:#be123c;--rose-dim:#fff1f2;--violet:#5b21b6;--orange:#c2410c;
    --staff:#5b21b6;--staff-2:#6d28d9;--staff-dim:#f5f3ff;--staff-mid:#ddd6fe;
    --shadow-xs:0 1px 3px rgba(15,23,42,0.06),0 1px 2px rgba(15,23,42,0.04);
    --shadow-sm:0 2px 8px rgba(15,23,42,0.07),0 1px 3px rgba(15,23,42,0.04);
    --shadow:0 4px 16px rgba(15,23,42,0.08),0 2px 6px rgba(15,23,42,0.04);
    --shadow-lg:0 12px 40px rgba(15,23,42,0.12),0 4px 12px rgba(15,23,42,0.06);
    --shadow-xl:0 24px 64px rgba(15,23,42,0.14),0 8px 20px rgba(15,23,42,0.07);
    --r-2xl:32px;--r-xl:24px;--r-lg:18px;--r-md:12px;--r-sm:8px;--r-xs:6px;
    --transition:all 0.18s cubic-bezier(0.4,0,0.2,1);
  }
  body{font-family:'Inter',sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;-webkit-font-smoothing:antialiased;}
  h1,h2,h3{font-family:'Playfair Display',serif;}
  .wrap{min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:16px 16px 100px;}

  /* ══ LANDING ══════════════════════════════════════════════════════════════════ */
  .landing-screen{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;background:#f8fafc;}
  .landing-bg{position:absolute;inset:0;background:radial-gradient(ellipse 100% 70% at 50% -10%,#bfdbfe 0%,transparent 65%),radial-gradient(ellipse 60% 50% at 90% 90%,#e0e7ff 0%,transparent 60%),linear-gradient(180deg,#f8fafc 0%,#f0f7ff 100%);}
  .landing-grid{position:absolute;inset:0;background-image:linear-gradient(var(--border-2) 1px,transparent 1px),linear-gradient(90deg,var(--border-2) 1px,transparent 1px);background-size:40px 40px;mask-image:radial-gradient(ellipse 80% 60% at 50% 0%,black 10%,transparent 75%);}
  .landing-orb1{position:absolute;width:480px;height:480px;border-radius:50%;background:radial-gradient(circle,rgba(14,165,233,0.12) 0%,transparent 70%);top:-160px;left:-120px;animation:orbFloat1 9s ease-in-out infinite;}
  .landing-orb2{position:absolute;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,0.1) 0%,transparent 70%);bottom:-80px;right:-80px;animation:orbFloat2 11s ease-in-out infinite;}
  @keyframes orbFloat1{0%,100%{transform:translate(0,0);}50%{transform:translate(24px,-16px);}}
  @keyframes orbFloat2{0%,100%{transform:translate(0,0);}50%{transform:translate(-16px,24px);}}
  .landing-logo-wrap{position:relative;z-index:1;text-align:center;animation:landingIn 0.8s cubic-bezier(0.16,1,0.3,1) forwards;}
  @keyframes landingIn{from{opacity:0;transform:translateY(24px);}to{opacity:1;transform:translateY(0);}}
  .landing-eyebrow{display:inline-flex;align-items:center;gap:7px;background:white;border:1px solid var(--border);border-radius:40px;padding:5px 14px 5px 8px;margin-bottom:28px;box-shadow:var(--shadow-xs);}
  .landing-eyebrow-dot{width:8px;height:8px;background:#22c55e;border-radius:50%;box-shadow:0 0 0 3px rgba(34,197,94,0.2);}
  .landing-eyebrow-txt{font-size:12px;font-weight:600;color:var(--ink-2);letter-spacing:0.2px;font-family:'Inter',sans-serif;}
  .landing-icon{width:88px;height:88px;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));border-radius:26px;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;box-shadow:0 8px 32px rgba(3,105,161,0.24),0 2px 8px rgba(3,105,161,0.12),inset 0 1px 0 rgba(255,255,255,0.2);font-size:44px;}
  .landing-icon-ring{position:absolute;inset:-8px;border-radius:34px;border:1px solid rgba(14,165,233,0.2);animation:ringPulse 3s ease-in-out infinite;}
  @keyframes ringPulse{0%,100%{transform:scale(1);opacity:0.6;}50%{transform:scale(1.04);opacity:0;}}
  .landing-title{font-family:'Playfair Display',serif;font-size:64px;font-weight:900;color:var(--ink);line-height:1;letter-spacing:-2px;}
  .landing-sub{font-size:12px;font-weight:600;letter-spacing:5px;color:var(--sky-2);text-transform:uppercase;margin-top:6px;font-family:'Inter',sans-serif;}
  .landing-tagline{font-size:16px;color:var(--muted);max-width:360px;line-height:1.75;margin:18px auto 0;font-family:'Inter',sans-serif;font-weight:400;}
  .landing-divider{width:48px;height:2px;background:linear-gradient(90deg,var(--sky-vivid),var(--sky));border-radius:2px;margin:24px auto;}
  .landing-stats{display:flex;gap:0;margin-top:8px;opacity:0;justify-content:center;align-items:stretch;animation:landingIn 0.8s 0.35s cubic-bezier(0.16,1,0.3,1) forwards;background:white;border:1px solid var(--border);border-radius:var(--r-xl);overflow:hidden;box-shadow:var(--shadow-sm);}
  .l-stat{text-align:center;padding:16px 28px;flex:1;position:relative;}
  .l-stat+.l-stat::before{content:'';position:absolute;left:0;top:20%;height:60%;width:1px;background:var(--border);}
  .l-stat-num{font-family:'Playfair Display',serif;font-size:26px;color:var(--sky);font-weight:700;}
  .l-stat-lbl{font-size:10px;font-weight:600;letter-spacing:1.5px;color:var(--muted);text-transform:uppercase;margin-top:2px;font-family:'Inter',sans-serif;}
  .landing-btn{margin-top:32px;padding:15px 44px;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));border:none;border-radius:40px;color:white;font-size:14px;font-weight:700;font-family:'Inter',sans-serif;cursor:pointer;box-shadow:0 8px 24px rgba(3,105,161,0.3),inset 0 1px 0 rgba(255,255,255,0.15);letter-spacing:0.3px;transition:var(--transition);opacity:0;animation:landingIn 0.8s 0.55s cubic-bezier(0.16,1,0.3,1) forwards;}
  .landing-btn:hover{transform:translateY(-2px);box-shadow:0 12px 32px rgba(3,105,161,0.38);}
  .landing-btn-sub{font-size:11px;color:var(--muted-2);margin-top:10px;font-family:'Inter',sans-serif;opacity:0;animation:landingIn 0.8s 0.7s cubic-bezier(0.16,1,0.3,1) forwards;}
  .landing-trust{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:6px;font-size:11px;color:var(--muted);font-family:'Inter',sans-serif;}
  .trust-dot{width:4px;height:4px;background:var(--muted-2);border-radius:50%;}
  .landing-version{position:absolute;bottom:20px;font-size:11px;color:var(--muted-2);font-weight:500;letter-spacing:0.5px;font-family:'Inter',sans-serif;}
  .landing-exit{position:absolute;inset:0;animation:screenFade 0.45s ease forwards;}
  @keyframes screenFade{from{opacity:1;}to{opacity:0;pointer-events:none;}}

  /* ══ GLOBAL NAV BAR ══════════════════════════════════════════════════════════ */
  .app-topbar{position:sticky;top:0;z-index:100;width:100%;background:rgba(248,250,252,0.85);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--border);display:flex;align-items:center;padding:0 20px;height:56px;max-width:100%;flex-shrink:0;}
  .app-topbar-logo{display:flex;align-items:center;gap:9px;flex:1;}
  .app-topbar-icon{width:32px;height:32px;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 8px rgba(3,105,161,0.22);}
  .app-topbar-name{font-weight:800;font-size:15px;color:var(--ink);letter-spacing:-0.3px;}
  .app-topbar-badge{background:var(--sky-dim);color:var(--sky-2);border:1px solid var(--sky-mid);border-radius:6px;padding:2px 8px;font-size:10px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;}
  .app-topbar-badge.staff-badge{background:var(--staff-dim);color:var(--staff);border-color:var(--staff-mid);}
  .app-topbar-user{display:flex;align-items:center;gap:8px;}
  .app-topbar-avatar{width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,var(--staff-2),var(--staff));display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:white;font-family:'Inter',sans-serif;}
  .app-topbar-uname{font-size:12px;font-weight:600;color:var(--ink-2);}

  /* ══ NEW: SENTIMENT BADGES ═══════════════════════════════════════════════════ */
  .sent-badge{display:inline-flex;align-items:center;gap:4px;border-radius:40px;padding:2px 9px;font-size:10px;font-weight:700;letter-spacing:0.3px;}
  .sent-pos{background:#dcfce7;color:#15803d;border:1px solid #86efac;}
  .sent-neu{background:#fef9c3;color:#854d0e;border:1px solid #fde047;}
  .sent-neg{background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;}
  .emotion-tag{display:inline-flex;align-items:center;gap:3px;background:#f0f9ff;border:1px solid #bae6fd;color:#0369a1;border-radius:40px;padding:2px 8px;font-size:10px;font-weight:600;margin:2px;}

  /* ══ NEW: REPLY PANEL ════════════════════════════════════════════════════════ */
  .reply-panel{background:linear-gradient(135deg,#f5f3ff,#ede9fe);border:1.5px solid #c4b5fd;border-radius:16px;padding:14px;margin-top:12px;}
  .reply-panel-title{font-size:12px;font-weight:800;color:#5b21b6;margin-bottom:10px;display:flex;align-items:center;gap:6px;}
  .ai-suggestion-box{background:white;border:1.5px solid #ddd6fe;border-radius:12px;padding:12px;margin-bottom:10px;font-size:12px;color:#374151;line-height:1.6;position:relative;}
  .ai-badge{position:absolute;top:-8px;right:12px;background:linear-gradient(135deg,#5b21b6,#7c3aed);color:white;font-size:9px;font-weight:700;padding:2px 8px;border-radius:40px;letter-spacing:0.5px;}
  .reply-actions{display:flex;gap:8px;margin-top:8px;}
  .btn-reply{background:linear-gradient(135deg,#5b21b6,#7c3aed);color:white;border:none;border-radius:10px;padding:8px 16px;font-size:12px;font-weight:700;cursor:pointer;transition:var(--transition);}
  .btn-reply:hover{opacity:0.88;}
  .btn-reply-ghost{background:transparent;color:#5b21b6;border:1.5px solid #c4b5fd;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer;transition:var(--transition);}
  .btn-reply-ghost:hover{background:#ede9fe;}

  /* ══ NEW: ANALYTICS SUB-TABS ═════════════════════════════════════════════════ */
  .analytics-sub-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;background:var(--bg);border-radius:14px;padding:6px;}
  .analytics-sub-tab{flex:1;min-width:80px;padding:8px 10px;border-radius:10px;font-size:11px;font-weight:700;cursor:pointer;text-align:center;border:1.5px solid transparent;transition:var(--transition);color:var(--muted);background:transparent;}
  .analytics-sub-tab.active{background:white;color:var(--staff);border-color:var(--staff-mid);box-shadow:var(--shadow-xs);}
  .analytics-sub-tab:hover:not(.active){background:white;color:var(--ink-2);}

  /* ══ NEW: SENTIMENT CHART ════════════════════════════════════════════════════ */
  .sent-chart{display:flex;border-radius:12px;overflow:hidden;height:14px;margin:8px 0;}
  .sent-bar-pos{background:#22c55e;transition:width 0.6s ease;}
  .sent-bar-neu{background:#facc15;transition:width 0.6s ease;}
  .sent-bar-neg{background:#f43f5e;transition:width 0.6s ease;}
  .sent-legend{display:flex;gap:12px;margin-top:6px;}
  .sent-legend-item{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:var(--muted);}
  .sent-dot{width:8px;height:8px;border-radius:50%;}

  /* ══ NEW: TREND CHART ════════════════════════════════════════════════════════ */
  .trend-chart{display:flex;align-items:flex-end;gap:8px;height:80px;padding:0 4px;border-bottom:1px solid var(--border);}
  .trend-bar-wrap{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;}
  .trend-bar{width:100%;border-radius:6px 6px 0 0;background:linear-gradient(to top,var(--staff-2),var(--staff));min-height:4px;transition:height 0.5s ease;}
  .trend-lbl{font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;}

  /* ══ NEW: CSAT WIDGET ════════════════════════════════════════════════════════ */
  .csat-score-ring{display:flex;align-items:center;justify-content:center;width:80px;height:80px;border-radius:50%;background:conic-gradient(var(--green) 0% calc(var(--pct) * 1%),var(--border) calc(var(--pct) * 1%) 100%);margin:0 auto 8px;}
  .csat-inner{width:60px;height:60px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-size:20px;color:var(--green);font-weight:700;}

  /* ══ NEW: COMPETITOR CARD ════════════════════════════════════════════════════ */
  .competitor-card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:12px 14px;margin-bottom:8px;}
  .competitor-vs{display:inline-block;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));color:white;font-size:9px;font-weight:800;padding:3px 10px;border-radius:40px;margin-bottom:10px;letter-spacing:1px;}
  .market-pos{display:flex;align-items:center;gap:8px;background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:1.5px solid #86efac;border-radius:14px;padding:12px 16px;margin-bottom:14px;}
  .market-pos.below{background:linear-gradient(135deg,#fff1f2,#ffe4e6);border-color:#fca5a5;}

  /* ══ NEW: CATEGORY PILLS ═════════════════════════════════════════════════════ */
  .cat-pill{display:inline-flex;align-items:center;gap:4px;background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:40px;padding:2px 9px;font-size:10px;font-weight:700;margin:2px;}
  .cat-pill.ai{background:#f5f3ff;color:#5b21b6;border-color:#c4b5fd;}
  .cat-pill.manual{background:#fef3c7;color:#92400e;border-color:#fde68a;}
  .cat-pill.custom{background:#f0fdf4;color:#15803d;border-color:#86efac;}

  /* ══ NEW: STAFF PERFORMANCE ══════════════════════════════════════════════════ */
  .staff-perf-card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:12px 14px;margin-bottom:8px;display:flex;align-items:center;gap:12px;}
  .staff-perf-avatar{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--staff-2),var(--staff));display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:white;flex-shrink:0;}
  .staff-perf-body{flex:1;}
  .staff-perf-name{font-size:13px;font-weight:700;color:var(--ink);margin-bottom:2px;}
  .staff-perf-dept{font-size:11px;color:var(--muted);}
  .staff-perf-metrics{display:flex;gap:8px;margin-top:4px;}
  .staff-metric{font-size:10px;font-weight:700;padding:2px 7px;border-radius:40px;}
  .staff-metric.pos{background:#dcfce7;color:#15803d;}
  .staff-metric.neg{background:#fee2e2;color:#b91c1c;}
  .staff-metric.total{background:#eff6ff;color:#1d4ed8;}

  /* ══ NEW: TEMPLATE MANAGER ═══════════════════════════════════════════════════ */
  .template-card{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:14px;margin-bottom:10px;}
  .template-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;}
  .template-name{font-size:13px;font-weight:700;color:var(--ink);}
  .template-trigger{font-size:10px;font-weight:700;padding:2px 8px;border-radius:40px;background:var(--staff-dim);color:var(--staff);}
  .template-body-preview{font-size:11px;color:var(--muted);line-height:1.5;background:var(--bg);border-radius:10px;padding:8px 10px;margin-bottom:8px;}
  .toggle-switch{position:relative;width:40px;height:22px;flex-shrink:0;}
  .toggle-switch input{opacity:0;width:0;height:0;}
  .toggle-slider{position:absolute;inset:0;background:#cbd5e1;border-radius:40px;cursor:pointer;transition:0.25s;}
  .toggle-slider:before{content:'';position:absolute;width:16px;height:16px;left:3px;top:3px;background:white;border-radius:50%;transition:0.25s;box-shadow:0 1px 4px rgba(0,0,0,0.2);}
  input:checked+.toggle-slider{background:var(--staff);}
  input:checked+.toggle-slider:before{transform:translateX(18px);}

  /* ══ NEW: ALERT LOG ══════════════════════════════════════════════════════════ */
  .alert-log-item{display:flex;align-items:center;gap:10px;background:#fff1f2;border:1px solid #fecdd3;border-radius:12px;padding:10px 12px;margin-bottom:6px;}
  .alert-log-icon{font-size:18px;flex-shrink:0;}
  .alert-log-body{flex:1;font-size:12px;color:var(--ink-2);}
  .alert-sent-badge{background:#22c55e;color:white;font-size:9px;font-weight:700;padding:2px 7px;border-radius:40px;}

  /* ══ NEW v8: CSAT MODAL ══════════════════════════════════════════════════════ */
  .csat-modal-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(4px);z-index:3000;display:flex;align-items:center;justify-content:center;padding:24px;}
  .csat-modal-card{background:white;border-radius:24px;padding:28px 24px;width:100%;max-width:360px;box-shadow:0 24px 64px rgba(15,23,42,0.22);text-align:center;}
  .csat-modal-icon{font-size:44px;margin-bottom:12px;}
  .csat-modal-title{font-family:'Playfair Display',serif;font-size:22px;color:var(--ink);margin-bottom:6px;}
  .csat-modal-sub{font-size:12px;color:var(--muted);margin-bottom:20px;line-height:1.6;}
  .csat-stars{display:flex;justify-content:center;gap:10px;margin-bottom:16px;}
  .csat-star{font-size:32px;cursor:pointer;transition:transform 0.15s,filter 0.15s;filter:grayscale(1);line-height:1;}
  .csat-star.lit{filter:none;transform:scale(1.15);}
  .csat-star:hover{transform:scale(1.2);filter:none;}

  /* ══ NEW v8: ALERT SETTINGS PANEL ═══════════════════════════════════════════ */
  .alert-settings-panel{background:linear-gradient(135deg,#fff1f2,#ffe4e6);border:1.5px solid #fca5a5;border-radius:16px;padding:16px;margin-bottom:14px;}
  .alert-channel-row{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(252,165,165,0.3);}
  .alert-channel-label{font-size:12px;font-weight:700;color:var(--ink-2);display:flex;align-items:center;gap:7px;}

  /* ══ NEW v8: SLA BADGE ═══════════════════════════════════════════════════════ */
  .sla-badge{display:inline-flex;align-items:center;gap:4px;border-radius:40px;padding:2px 9px;font-size:10px;font-weight:700;}
  .sla-ok{background:#dcfce7;color:#15803d;border:1px solid #86efac;}
  .sla-warn{background:#fef9c3;color:#854d0e;border:1px solid #fde047;}
  .sla-breach{background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5;animation:sla-pulse 1.5s ease-in-out infinite;}
  @keyframes sla-pulse{0%,100%{opacity:1;}50%{opacity:0.65;}}

  /* ══ NEW v8: MARKET POSITION ═════════════════════════════════════════════════ */
  .market-rank-badge{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(135deg,#1e40af,#1d4ed8);color:white;border-radius:40px;padding:5px 14px;font-size:11px;font-weight:800;margin-bottom:10px;}
  .percentile-bar{height:10px;border-radius:6px;background:#e2e8f0;overflow:hidden;margin:6px 0;}
  .percentile-fill{height:100%;border-radius:6px;transition:width 0.8s ease;}

  /* ══ NEW v8: EARLY WARNING ═══════════════════════════════════════════════════ */
  .early-warning-card{background:linear-gradient(135deg,#fff7ed,#ffedd5);border:1.5px solid #fed7aa;border-radius:16px;padding:14px;margin-bottom:14px;}
  .ew-title{font-size:12px;font-weight:800;color:#c2410c;margin-bottom:10px;display:flex;align-items:center;gap:6px;}
  .ew-row{display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(253,186,116,0.3);}
  .ew-cat{font-size:12px;font-weight:700;color:var(--ink-2);}
  .ew-count{font-size:12px;font-weight:700;color:#c2410c;}

  /* ══ NEW v8: PREDICTIVE ALERT ════════════════════════════════════════════════ */
  .predict-card{background:white;border:1px solid var(--border);border-radius:12px;padding:10px 14px;margin-bottom:8px;display:flex;align-items:flex-start;gap:10px;}
  .predict-risk-badge{font-size:10px;font-weight:700;padding:3px 9px;border-radius:40px;flex-shrink:0;margin-top:2px;}
  .predict-risk-high{background:#fee2e2;color:#b91c1c;}
  .predict-risk-medium{background:#fef9c3;color:#854d0e;}
  .predict-risk-legal{background:#4c1d95;color:white;}

  /* ══ NEW v8: COMPETITOR TREND ARROWS ════════════════════════════════════════ */
  .trend-arrow-up{color:#15803d;font-size:12px;font-weight:700;}
  .trend-arrow-down{color:#b91c1c;font-size:12px;font-weight:700;}
  .trend-arrow-stable{color:#d97706;font-size:12px;font-weight:700;}

  /* ══ ROLE SELECTION ══════════════════════════════════════════════════════════ */
  .role-screen{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;background:var(--bg);}
  .role-header{text-align:center;margin-bottom:36px;}
  .role-header-badge{display:inline-flex;align-items:center;gap:6px;background:var(--sky-dim);border:1px solid var(--sky-mid);border-radius:40px;padding:4px 12px;font-size:11px;font-weight:700;color:var(--sky-2);letter-spacing:0.5px;text-transform:uppercase;margin-bottom:16px;font-family:'Inter',sans-serif;}
  .role-header h1{font-size:40px;color:var(--ink);letter-spacing:-1px;line-height:1.1;}
  .role-header-sub{font-size:14px;color:var(--muted);margin-top:8px;font-family:'Inter',sans-serif;}
  .role-cards{width:100%;max-width:460px;display:flex;flex-direction:column;gap:12px;}
  .role-card{background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-xl);padding:24px 22px;cursor:pointer;transition:var(--transition);display:flex;align-items:center;gap:18px;box-shadow:var(--shadow-xs);}
  .role-card:hover{box-shadow:var(--shadow-lg);transform:translateY(-2px);}
  .role-card.patient-role:hover{border-color:var(--sky-2);}
  .role-card.mgmt-role:hover{border-color:var(--staff);}
  .role-card-icon{width:52px;height:52px;border-radius:var(--r-lg);display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;}
  .role-card.patient-role .role-card-icon{background:var(--sky-dim);}
  .role-card.mgmt-role .role-card-icon{background:var(--staff-dim);}
  .role-card-body{flex:1;text-align:left;}
  .role-card-title{font-family:'Playfair Display',serif;font-size:20px;color:var(--ink);margin-bottom:3px;}
  .role-card-desc{font-size:12px;color:var(--muted);line-height:1.5;font-family:'Inter',sans-serif;}
  .role-card-arrow{font-size:18px;color:var(--muted-2);flex-shrink:0;transition:var(--transition);}
  .role-card:hover .role-card-arrow{color:var(--sky-2);transform:translateX(3px);}
  .role-card.mgmt-role:hover .role-card-arrow{color:var(--staff);}
  .role-footer{margin-top:24px;font-size:11px;color:var(--muted-2);text-align:center;font-family:'Inter',sans-serif;}
  .role-footer-pills{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;}
  .role-trust-pill{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--muted);font-family:'Inter',sans-serif;}

  /* ══ LOGIN ════════════════════════════════════════════════════════════════════ */
  .login-screen{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;background:var(--bg);}
  .login-card{background:var(--surface);border-radius:var(--r-2xl);padding:36px 32px;width:100%;max-width:420px;box-shadow:var(--shadow-xl);border:1px solid var(--border);}
  .login-logo{width:48px;height:48px;background:linear-gradient(135deg,var(--staff-2),var(--staff));border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:22px;margin:0 auto 20px;box-shadow:0 4px 16px rgba(91,33,182,0.28);}
  .login-title{font-family:'Playfair Display',serif;font-size:28px;color:var(--ink);text-align:center;margin-bottom:4px;}
  .login-sub{font-size:12px;color:var(--muted);text-align:center;font-family:'Inter',sans-serif;margin-bottom:28px;}
  .login-field{margin-bottom:16px;}
  .login-label{font-size:11px;font-weight:700;color:var(--ink-2);text-transform:uppercase;letter-spacing:1.5px;display:flex;align-items:center;gap:6px;margin-bottom:7px;font-family:'Inter',sans-serif;}
  .login-input-wrap{position:relative;}
  .login-input-prefix{position:absolute;left:14px;top:50%;transform:translateY(-50%);font-size:16px;pointer-events:none;}
  .txt-input{width:100%;padding:12px 16px;border-radius:var(--r-md);border:1.5px solid var(--border);font-family:'Inter',sans-serif;font-size:14px;color:var(--ink);outline:none;background:var(--surface);transition:var(--transition);}
  .txt-input.has-prefix{padding-left:42px;}
  .txt-input:focus{border-color:var(--sky-2);box-shadow:0 0 0 3px rgba(2,132,199,0.1);}
  .txt-input.staff-focus:focus{border-color:var(--staff-2);box-shadow:0 0 0 3px rgba(109,40,217,0.1);}
  .native-sel{width:100%;padding:12px 40px 12px 16px;border-radius:var(--r-md);border:1.5px solid var(--border);background:var(--surface);color:var(--ink);font-family:'Inter',sans-serif;font-size:14px;outline:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;cursor:pointer;transition:var(--transition);}
  .native-sel:focus{border-color:var(--sky-2);box-shadow:0 0 0 3px rgba(2,132,199,0.1);outline:none;}
  .login-divider{height:1px;background:var(--border);margin:8px 0 20px;}
  .login-error{background:var(--rose-dim);border:1px solid #fecdd3;border-radius:var(--r-md);padding:10px 14px;font-size:13px;font-weight:600;color:var(--rose);margin-bottom:16px;display:flex;align-items:center;gap:8px;font-family:'Inter',sans-serif;}
  .login-hint{background:var(--staff-dim);border:1px solid var(--staff-mid);border-radius:var(--r-md);padding:12px 14px;font-size:11.5px;color:var(--staff);line-height:1.7;margin-top:14px;font-family:'Inter',sans-serif;}

  /* ══ CARDS & LAYOUT ══════════════════════════════════════════════════════════ */
  .card{background:var(--surface);border-radius:var(--r-xl);padding:24px;width:100%;max-width:520px;box-shadow:var(--shadow-sm);border:1px solid var(--border);}
  .card-wide{max-width:680px;}

  /* ══ PATIENT HOME ════════════════════════════════════════════════════════════ */
  .patient-home-wrap{width:100%;max-width:520px;display:flex;flex-direction:column;align-items:center;padding:0 0 80px;}
  .patient-hero{width:100%;background:linear-gradient(135deg,var(--sky),#0c4a6e);border-radius:var(--r-xl);padding:28px 24px;margin-bottom:20px;position:relative;overflow:hidden;}
  .patient-hero-bg{position:absolute;top:-40px;right:-40px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,0.05);}
  .patient-hero-bg2{position:absolute;bottom:-60px;left:-20px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,0.04);}
  .patient-hero-eyebrow{font-size:10px;font-weight:700;letter-spacing:2.5px;color:rgba(255,255,255,0.65);text-transform:uppercase;margin-bottom:6px;font-family:'Inter',sans-serif;}
  .patient-hero-title{font-family:'Playfair Display',serif;font-size:32px;color:white;line-height:1.1;margin-bottom:4px;}
  .patient-hero-sub{font-size:12px;color:rgba(255,255,255,0.65);font-family:'Inter',sans-serif;}
  .patient-hero-badge{display:inline-flex;align-items:center;gap:5px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.18);border-radius:20px;padding:4px 10px;font-size:10px;font-weight:700;color:rgba(255,255,255,0.85);margin-top:12px;font-family:'Inter',sans-serif;}
  .patient-hero-dot{width:6px;height:6px;background:#4ade80;border-radius:50%;}

  .stat-row{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%;margin-bottom:20px;}
  .stat-card{background:var(--surface);border-radius:var(--r-lg);padding:16px 12px;text-align:center;box-shadow:var(--shadow-xs);border:1px solid var(--border);transition:var(--transition);}
  .stat-card:hover{box-shadow:var(--shadow-sm);}
  .stat-card-icon{font-size:18px;margin-bottom:4px;}
  .stat-card-num{font-family:'Playfair Display',serif;font-size:24px;color:var(--sky);font-weight:700;}
  .stat-card-num.green{color:var(--green);}
  .stat-card-num.amber{color:var(--amber);}
  .stat-card-lbl{font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1.2px;margin-top:1px;font-family:'Inter',sans-serif;}

  .action-list{width:100%;display:flex;flex-direction:column;gap:10px;margin-bottom:12px;}
  .action-item{background:var(--surface);border:1.5px solid var(--border);border-radius:var(--r-lg);padding:16px 18px;cursor:pointer;transition:var(--transition);display:flex;align-items:center;gap:14px;box-shadow:var(--shadow-xs);}
  .action-item:hover{box-shadow:var(--shadow-sm);transform:translateX(3px);}
  .action-item.primary-action{border-color:var(--sky-2);background:linear-gradient(135deg,#f0f9ff,#e0f2fe);}
  .action-item.primary-action:hover{background:linear-gradient(135deg,#e0f2fe,#bae6fd);}
  .action-item-icon{width:40px;height:40px;border-radius:var(--r-md);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;background:var(--bg-2);}
  .action-item.primary-action .action-item-icon{background:white;}
  .action-item-body{flex:1;}
  .action-item-title{font-size:14px;font-weight:700;color:var(--ink);font-family:'Inter',sans-serif;}
  .action-item-sub{font-size:11px;color:var(--muted);margin-top:1px;font-family:'Inter',sans-serif;}
  .action-item-arrow{font-size:16px;color:var(--muted-2);transition:var(--transition);}
  .action-item:hover .action-item-arrow{transform:translateX(3px);color:var(--sky-2);}

  /* Legacy stat chips kept for compatibility */
  .home-stat{display:flex;gap:10px;width:100%;max-width:520px;margin:16px 0;}
  .stat-chip{flex:1;background:var(--surface);border-radius:var(--r-lg);padding:16px 10px;text-align:center;box-shadow:var(--shadow-xs);border:1px solid var(--border);}
  .stat-num{font-family:'Playfair Display',serif;font-size:24px;color:var(--sky);}
  .stat-lbl{font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;font-family:'Inter',sans-serif;}

  /* ══ MANAGEMENT HOME ═════════════════════════════════════════════════════════ */
  .mgmt-home-wrap{width:100%;max-width:560px;display:flex;flex-direction:column;align-items:center;padding:0 0 80px;}
  .mgmt-hero{width:100%;background:linear-gradient(135deg,var(--staff),#3b0764);border-radius:var(--r-xl);padding:24px;margin-bottom:16px;position:relative;overflow:hidden;}
  .mgmt-hero-bg{position:absolute;top:-30px;right:-30px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,0.05);}
  .mgmt-hero-eyebrow{font-size:10px;font-weight:700;letter-spacing:2.5px;color:rgba(255,255,255,0.55);text-transform:uppercase;margin-bottom:4px;font-family:'Inter',sans-serif;}
  .mgmt-hero-name{font-family:'Playfair Display',serif;font-size:26px;color:white;line-height:1.2;}
  .mgmt-hero-role{font-size:12px;color:rgba(255,255,255,0.6);margin-top:2px;font-family:'Inter',sans-serif;}
  .mgmt-stat-row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;margin-bottom:14px;}
  .mgmt-stat-card{background:var(--surface);border-radius:var(--r-lg);padding:14px 10px;text-align:center;border:1px solid var(--border);box-shadow:var(--shadow-xs);}
  .mgmt-stat-num{font-family:'Playfair Display',serif;font-size:22px;font-weight:700;}
  .mgmt-stat-lbl{font-size:9px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px;margin-top:1px;font-family:'Inter',sans-serif;}

  .module-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;}
  .module-card{background:var(--surface);border-radius:var(--r-lg);padding:18px 16px;cursor:pointer;border:1.5px solid var(--border);transition:var(--transition);box-shadow:var(--shadow-xs);position:relative;overflow:hidden;}
  .module-card::before{content:'';position:absolute;top:0;left:0;width:3px;height:100%;background:var(--border);border-radius:3px 0 0 3px;transition:var(--transition);}
  .module-card:hover{box-shadow:var(--shadow);transform:translateY(-2px);}
  .module-card.mc-orange::before{background:var(--orange);}
  .module-card.mc-rose::before{background:var(--rose);}
  .module-card.mc-sky::before{background:var(--sky-2);}
  .module-card.mc-violet::before{background:var(--violet);}
  .module-card.mc-green::before{background:var(--green);}
  .module-card.mc-amber::before{background:var(--amber);}
  .module-card.mc-ink::before{background:var(--ink-2);}
  .module-card.mc-staff::before{background:var(--staff-2);}
  .module-card:hover::before{width:4px;}
  .module-icon{font-size:26px;margin-bottom:8px;}
  .module-title{font-weight:700;font-size:13px;color:var(--ink);font-family:'Inter',sans-serif;}
  .module-sub{font-size:11px;color:var(--muted);margin-top:3px;line-height:1.4;font-family:'Inter',sans-serif;}
  .module-badge{display:inline-flex;align-items:center;gap:4px;background:var(--rose-dim);color:var(--rose);border:1px solid #fecdd3;border-radius:20px;padding:2px 8px;font-size:10px;font-weight:700;margin-top:6px;font-family:'Inter',sans-serif;}

  /* ══ TABS ════════════════════════════════════════════════════════════════════ */
  .portal-tabs{display:flex;gap:0;background:var(--bg-2);border-radius:14px;padding:3px;width:100%;max-width:520px;border:1px solid var(--border);margin-bottom:16px;}
  .portal-tab{flex:1;padding:10px;border-radius:11px;text-align:center;font-weight:700;font-size:13px;cursor:pointer;transition:var(--transition);color:var(--muted);font-family:'Inter',sans-serif;}
  .portal-tab.patient-active{background:var(--surface);color:var(--sky-2);box-shadow:var(--shadow-xs);}
  .portal-tab.staff-active{background:var(--surface);color:var(--staff);box-shadow:var(--shadow-xs);}
  .mgmt-tabs{display:flex;gap:0;background:var(--bg-2);border-radius:14px;padding:3px;width:100%;border:1px solid var(--border);margin-bottom:20px;}
  .mgmt-tab{flex:1;padding:10px;border-radius:11px;text-align:center;font-weight:700;font-size:13px;cursor:pointer;transition:var(--transition);color:var(--muted);font-family:'Inter',sans-serif;}
  .mgmt-tab.active{background:var(--surface);color:var(--staff);box-shadow:var(--shadow-xs);}

  /* ══ BUTTONS ═════════════════════════════════════════════════════════════════ */
  .btn-main{background:linear-gradient(135deg,var(--sky-vivid),var(--sky));color:white;border:none;padding:14px 24px;border-radius:var(--r-md);width:100%;font-weight:700;font-size:14px;cursor:pointer;box-shadow:0 4px 14px rgba(3,105,161,0.25),inset 0 1px 0 rgba(255,255,255,0.15);transition:var(--transition);font-family:'Inter',sans-serif;letter-spacing:0.1px;}
  .btn-main:hover{transform:translateY(-1px);box-shadow:0 6px 20px rgba(3,105,161,0.32);}
  .btn-main:active{transform:translateY(0);}
  .btn-staff{background:linear-gradient(135deg,var(--staff-2),var(--staff));box-shadow:0 4px 14px rgba(91,33,182,0.28),inset 0 1px 0 rgba(255,255,255,0.12);}
  .btn-staff:hover{box-shadow:0 6px 20px rgba(91,33,182,0.35);}
  .btn-ghost{background:var(--surface);color:var(--ink-2);border:1.5px solid var(--border);padding:13px 24px;border-radius:var(--r-md);width:100%;font-weight:600;font-size:13px;cursor:pointer;font-family:'Inter',sans-serif;transition:var(--transition);}
  .btn-ghost:hover{background:var(--bg-2);border-color:#cbd5e1;}
  .btn-row{display:flex;flex-direction:column;gap:10px;width:100%;max-width:520px;}
  .btn-sm{padding:9px 16px;border-radius:var(--r-sm);font-size:12px;font-weight:700;border:none;cursor:pointer;font-family:'Inter',sans-serif;}
  .back-btn{background:none;border:none;color:var(--sky-2);font-weight:700;font-size:13px;cursor:pointer;font-family:'Inter',sans-serif;padding:0;margin-bottom:18px;display:flex;align-items:center;gap:6px;letter-spacing:0.3px;transition:var(--transition);}
  .back-btn:hover{color:var(--sky);}
  .back-btn.staff{color:var(--staff);}
  .back-btn.staff:hover{color:var(--staff-2);}

  /* ══ FORM ELEMENTS ═══════════════════════════════════════════════════════════ */
  .sec-lbl{font-size:10px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:2px;display:block;margin:20px 0 10px;font-family:'Inter',sans-serif;}
  .sel-row{display:flex;gap:7px;flex-wrap:wrap;}
  .sel-chip{padding:7px 14px;border-radius:40px;font-size:12px;font-weight:600;cursor:pointer;border:1.5px solid var(--border);background:var(--surface);color:var(--muted);transition:var(--transition);font-family:'Inter',sans-serif;}
  .sel-chip:hover{border-color:#cbd5e1;}
  .sel-chip.active{border-color:var(--sky-2);background:var(--sky-dim);color:var(--sky-2);}
  .sel-chip.staff-active{border-color:var(--staff);background:var(--staff-dim);color:var(--staff);}
  .sel-chip.neg-active{border-color:var(--rose);background:var(--rose-dim);color:var(--rose);}
  .sel-chip.pos-active{border-color:var(--green);background:var(--green-dim);color:var(--green);}
  .txt-area{width:100%;padding:13px 16px;border-radius:var(--r-md);border:1.5px solid var(--border);font-family:'Inter',sans-serif;font-size:14px;color:var(--ink);resize:none;outline:none;transition:var(--transition);background:var(--surface);}
  .txt-area:focus{border-color:var(--sky-2);box-shadow:0 0 0 3px rgba(2,132,199,0.1);}

  .rating-row{margin-bottom:13px;}
  .rating-label{font-size:12px;font-weight:600;color:var(--ink-2);margin-bottom:7px;font-family:'Inter',sans-serif;}
  .rating-pips{display:flex;gap:4px;}
  .pip{flex:1;height:38px;border-radius:var(--r-sm);border:1.5px solid var(--border);background:var(--bg-2);cursor:pointer;font-weight:700;font-size:13px;color:var(--muted);display:flex;align-items:center;justify-content:center;transition:var(--transition);font-family:'Inter',sans-serif;}
  .pip:hover{border-color:#cbd5e1;background:var(--surface);}
  .pip.on{background:var(--sky-2);border-color:var(--sky-2);color:white;box-shadow:0 3px 10px rgba(2,132,199,0.25);}
  .pip.warn{background:var(--rose);border-color:var(--rose);color:white;}
  .pip.staff-on{background:var(--staff-2);border-color:var(--staff-2);color:white;box-shadow:0 3px 10px rgba(109,40,217,0.25);}

  .tog-row{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;background:var(--bg-2);border-radius:var(--r-md);margin-bottom:8px;cursor:pointer;border:1.5px solid transparent;transition:var(--transition);}
  .tog-row:hover{background:var(--surface);border-color:var(--border);}
  .tog-row.on{border-color:var(--sky-mid);background:var(--sky-dim);}
  .tog-row.staff-on{border-color:var(--staff-mid);background:var(--staff-dim);}
  .tog-track{width:40px;height:22px;border-radius:11px;background:#cbd5e1;transition:0.25s;position:relative;flex-shrink:0;}
  .tog-track.on{background:var(--sky-2);}
  .tog-track.staff-on{background:var(--staff-2);}
  .tog-thumb{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:white;transition:0.25s;box-shadow:0 1px 4px rgba(0,0,0,0.18);}
  .tog-track.on .tog-thumb,.tog-track.staff-on .tog-thumb{transform:translateX(18px);}

  /* ══ CONTACT PANEL ═══════════════════════════════════════════════════════════ */
  .contact-panel{background:var(--sky-dim);border:1.5px solid var(--sky-mid);border-radius:var(--r-lg);padding:16px;margin-top:8px;margin-bottom:8px;}
  .contact-panel.staff{background:var(--staff-dim);border-color:var(--staff-mid);}
  .contact-panel-title{font-size:12px;font-weight:800;color:var(--sky);margin-bottom:10px;display:flex;align-items:center;gap:6px;font-family:'Inter',sans-serif;}
  .contact-panel.staff .contact-panel-title{color:var(--staff);}
  .contact-time-row{display:flex;gap:6px;flex-wrap:wrap;}
  .contact-time-chip{padding:6px 12px;border-radius:40px;font-size:11px;font-weight:600;cursor:pointer;border:1.5px solid var(--sky-mid);background:var(--surface);color:var(--sky-2);transition:var(--transition);font-family:'Inter',sans-serif;}
  .contact-time-chip.sel{background:var(--sky-2);border-color:var(--sky-2);color:white;}
  .contact-time-chip.staff-sel{background:var(--staff);border-color:var(--staff);color:white;}

  /* ══ BANNERS & ALERTS ════════════════════════════════════════════════════════ */
  .esc-banner{background:var(--rose-dim);border:1.5px solid #fecdd3;border-radius:var(--r-lg);padding:14px 16px;margin-top:10px;}
  .esc-title{font-weight:700;color:var(--rose);font-size:13px;margin-bottom:3px;font-family:'Inter',sans-serif;}
  .esc-sub{font-size:12px;color:#be123c;margin-bottom:10px;font-family:'Inter',sans-serif;}
  .section-banner{border-radius:var(--r-lg);padding:14px 18px;margin-bottom:14px;}
  .section-banner.patient{background:var(--sky-dim);border:1.5px solid var(--sky-mid);}
  .section-banner.mgmt{background:var(--staff-dim);border:1.5px solid var(--staff-mid);}

  /* ══ STATUS TRACKER ══════════════════════════════════════════════════════════ */
  .status-track{display:flex;align-items:center;margin:8px 0;}
  .st-step{display:flex;flex-direction:column;align-items:center;flex:1;}
  .st-dot{width:11px;height:11px;border-radius:50%;background:var(--border);border:2px solid var(--border);transition:var(--transition);}
  .st-dot.done{background:var(--green);border-color:var(--green);}
  .st-dot.active{background:var(--sky-2);border-color:var(--sky-2);box-shadow:0 0 0 3px rgba(2,132,199,0.18);}
  .st-dot.staff-active{background:var(--staff-2);border-color:var(--staff-2);box-shadow:0 0 0 3px rgba(109,40,217,0.18);}
  .st-line{height:2px;flex:1;background:var(--border);margin:0 2px;position:relative;top:-5px;transition:background 0.3s;}
  .st-line.done{background:var(--green);}
  .st-label{font-size:8px;font-weight:700;color:var(--muted);margin-top:3px;text-transform:uppercase;text-align:center;line-height:1.2;font-family:'Inter',sans-serif;}
  .st-label.active{color:var(--sky-2);}
  .st-label.staff-act{color:var(--staff-2);}
  .st-label.done{color:var(--green);}

  /* ══ REVIEW CARDS ════════════════════════════════════════════════════════════ */
  .rev-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px;margin-bottom:10px;transition:var(--transition);}
  .rev-card:hover{box-shadow:var(--shadow-sm);}
  .rev-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;}
  .status-badge{padding:3px 10px;border-radius:40px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;font-family:'Inter',sans-serif;}
  .sev-badge{padding:3px 10px;border-radius:40px;font-size:10px;font-weight:700;font-family:'Inter',sans-serif;}
  .rev-note{font-size:12px;color:var(--muted);line-height:1.55;margin:7px 0;border-left:3px solid var(--border);padding-left:10px;font-family:'Inter',sans-serif;}
  .tag-mini{padding:3px 9px;border-radius:40px;font-size:10px;font-weight:600;font-family:'Inter',sans-serif;}
  .tag-pos{background:#f0fdf4;color:#047857;}
  .tag-neg{background:var(--rose-dim);color:var(--rose);}
  .escalated-flag{font-size:10px;font-weight:700;color:var(--rose);background:var(--rose-dim);padding:2px 8px;border-radius:6px;display:inline-block;margin-top:4px;font-family:'Inter',sans-serif;}

  /* ══ ANALYTICS ═══════════════════════════════════════════════════════════════ */
  .spi-box{background:linear-gradient(135deg,var(--sky-2),#0c4a6e);border-radius:var(--r-xl);padding:28px;text-align:center;margin-bottom:14px;color:white;box-shadow:0 8px 24px rgba(3,105,161,0.22);}
  .spi-num{font-family:'Playfair Display',serif;font-size:60px;line-height:1;}
  .spi-lbl{font-size:11px;font-weight:700;letter-spacing:3px;opacity:0.75;text-transform:uppercase;margin-top:3px;font-family:'Inter',sans-serif;}
  .staff-spi-box{background:linear-gradient(135deg,var(--staff-2),#3b0764);}
  .metric-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:14px;}
  .metric-box{background:var(--bg-2);border-radius:var(--r-lg);padding:14px;border:1px solid var(--border);}
  .metric-val{font-family:'Playfair Display',serif;font-size:26px;color:var(--sky-2);}
  .metric-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:var(--muted);margin-top:1px;font-family:'Inter',sans-serif;}
  .dept-row{display:flex;justify-content:space-between;align-items:center;padding:11px 0;border-bottom:1px solid var(--border);}
  .dept-bar-wrap{flex:1;background:var(--border);border-radius:4px;height:5px;margin:0 10px;}
  .dept-bar-fill{height:5px;border-radius:4px;background:var(--sky-2);}
  .filter-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}
  .filter-tab{padding:6px 12px;border-radius:40px;font-size:11px;font-weight:600;border:1.5px solid var(--border);background:var(--surface);color:var(--muted);cursor:pointer;transition:var(--transition);font-family:'Inter',sans-serif;}
  .filter-tab:hover{border-color:#cbd5e1;}
  .filter-tab.active{background:var(--sky-2);border-color:var(--sky-2);color:white;}
  .filter-tab.staff-tab.active{background:var(--staff-2);border-color:var(--staff-2);color:white;}

  /* ══ DASHBOARD TABS ══════════════════════════════════════════════════════════ */
  .dash-tabs{display:flex;gap:0;background:var(--bg-2);border-radius:14px;padding:3px;width:100%;border:1px solid var(--border);margin-bottom:16px;}
  .dash-tab{flex:1;padding:9px 7px;border-radius:11px;text-align:center;font-weight:700;font-size:12px;cursor:pointer;transition:var(--transition);color:var(--muted);font-family:'Inter',sans-serif;}
  .dash-tab.dt-sky.active{background:var(--surface);color:var(--sky-2);box-shadow:var(--shadow-xs);}
  .dash-tab.dt-staff.active{background:var(--surface);color:var(--staff);box-shadow:var(--shadow-xs);}
  .dash-tab.dt-ink.active{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-xs);}

  .burnout-track{position:relative;height:8px;border-radius:4px;background:linear-gradient(to right,#059669,#d97706,#e11d48);margin:8px 0 4px;}
  .burnout-thumb-wrap{position:relative;}

  .critical-banner{background:var(--rose-dim);border:1.5px solid #fca5a5;border-radius:var(--r-lg);padding:14px 16px;}

  /* ══ MISC ════════════════════════════════════════════════════════════════════ */
  .fade-up{animation:fadeUp 0.22s ease forwards;}
  @keyframes fadeUp{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
  .modal-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(8px);z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px;}
  @keyframes modalIn{from{opacity:0;transform:translateY(20px) scale(0.97);}to{opacity:1;transform:translateY(0) scale(1);}}
  .modal-box{background:var(--surface);border-radius:var(--r-2xl);padding:36px 28px;width:100%;max-width:400px;box-shadow:var(--shadow-xl);border:1px solid var(--border);animation:modalIn 0.3s cubic-bezier(0.16,1,0.3,1) forwards;text-align:center;}
  .confirm-modal{background:var(--surface);border-radius:var(--r-xl);padding:28px 24px;width:100%;max-width:340px;box-shadow:var(--shadow-xl);border:1px solid var(--border);animation:modalIn 0.25s cubic-bezier(0.16,1,0.3,1) forwards;text-align:center;}
  .confirm-title{font-family:'Playfair Display',serif;font-size:22px;margin-bottom:8px;color:var(--ink);}
  .confirm-sub{font-size:13px;color:var(--muted);margin-bottom:24px;line-height:1.5;font-family:'Inter',sans-serif;}
  .confirm-btns{display:flex;gap:10px;}
  .reflect-card{background:var(--sky-dim);border:1.5px solid var(--sky-mid);border-radius:var(--r-lg);padding:16px;margin-bottom:10px;}
  .img-upload-zone{border:2px dashed var(--border);border-radius:var(--r-md);padding:20px;text-align:center;cursor:pointer;transition:var(--transition);background:var(--bg-2);}
  .img-upload-zone:hover{border-color:var(--staff-2);background:var(--staff-dim);}
  .img-preview{width:100%;max-height:180px;object-fit:cover;border-radius:var(--r-md);margin-top:10px;border:1px solid var(--border);}
  .captcha-box{background:linear-gradient(135deg,#fffbeb,#fefce8);border:1.5px solid #fcd34d;border-radius:var(--r-lg);padding:16px;margin-bottom:8px;}
  .captcha-title{font-size:11px;font-weight:800;color:#92400e;margin-bottom:10px;display:flex;align-items:center;gap:6px;text-transform:uppercase;letter-spacing:1.2px;font-family:'Inter',sans-serif;}
  .honeypot{position:absolute;left:-9999px;opacity:0;height:0;overflow:hidden;}
  .contact-info-chip{display:inline-flex;align-items:center;gap:5px;background:var(--sky-dim);color:var(--sky);border-radius:8px;padding:3px 9px;font-size:11px;font-weight:600;margin-top:4px;font-family:'Inter',sans-serif;}
  .scroll-area{max-height:60vh;overflow-y:auto;padding-right:2px;}
  .scroll-area::-webkit-scrollbar{width:3px;}
  .scroll-area::-webkit-scrollbar-thumb{background:var(--border);border-radius:2px;}

  /* ══ CHATBOT ═════════════════════════════════════════════════════════════════ */
  .chat-screen{position:fixed;inset:0;z-index:3000;display:flex;flex-direction:column;background:#f8fafc;}
  .chat-header{background:white;padding:0 16px;display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--border);box-shadow:0 1px 8px rgba(15,23,42,0.06);flex-shrink:0;min-height:64px;}
  .chat-header-avatar{width:38px;height:38px;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;box-shadow:0 2px 8px rgba(3,105,161,0.22);}
  .chat-header-info{flex:1;}
  .chat-header-name{font-weight:800;font-size:14px;color:var(--ink);font-family:'Inter',sans-serif;}
  .chat-header-status{font-size:11px;color:var(--muted);font-weight:500;display:flex;align-items:center;gap:5px;font-family:'Inter',sans-serif;}
  .chat-online-dot{width:6px;height:6px;background:#22c55e;border-radius:50%;display:inline-block;animation:onlinePulse 2.2s ease-in-out infinite;}
  @keyframes onlinePulse{0%,100%{opacity:1;}50%{opacity:0.3;}}
  .chat-header-close{background:var(--bg-2);border:1px solid var(--border);color:var(--muted);width:34px;height:34px;border-radius:50%;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:var(--transition);}
  .chat-header-close:hover{background:var(--rose-dim);color:var(--rose);border-color:#fecdd3;}
  .chat-header-badges{display:flex;gap:5px;flex-shrink:0;}
  .chat-hdr-badge{background:var(--bg-2);border:1px solid var(--border);border-radius:20px;padding:3px 8px;font-size:9px;font-weight:700;color:var(--muted);letter-spacing:0.5px;font-family:'Inter',sans-serif;}
  .chat-hdr-badge.live{background:#f0fdf4;border-color:#bbf7d0;color:#15803d;}
  .chat-emergency-bar{background:linear-gradient(135deg,#dc2626,#b91c1c);padding:10px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0;animation:emergencyPulse 1.5s ease-in-out infinite;}
  @keyframes emergencyPulse{0%,100%{background:linear-gradient(135deg,#dc2626,#b91c1c);}50%{background:linear-gradient(135deg,#ef4444,#dc2626);}}
  .chat-emergency-text{flex:1;font-size:13px;font-weight:800;color:white;line-height:1.4;font-family:'Inter',sans-serif;}
  .chat-emergency-call{background:white;color:#dc2626;border:none;border-radius:20px;padding:6px 14px;font-size:12px;font-weight:800;cursor:pointer;font-family:'Inter',sans-serif;flex-shrink:0;}
  .chat-disclaimer{background:#fffbeb;border-top:1px solid #fde68a;padding:7px 16px;font-size:10px;color:#92400e;font-weight:600;line-height:1.5;flex-shrink:0;text-align:center;font-family:'Inter',sans-serif;}
  .chat-messages{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;}
  .chat-messages::-webkit-scrollbar{width:3px;}
  .chat-messages::-webkit-scrollbar-thumb{background:var(--border);border-radius:2px;}
  .msg-row{display:flex;align-items:flex-end;gap:8px;animation:msgSlide 0.18s ease forwards;}
  @keyframes msgSlide{from{opacity:0;transform:translateY(5px);}to{opacity:1;transform:translateY(0);}}
  .msg-row.user{flex-direction:row-reverse;}
  .msg-avatar{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;background:var(--sky-dim);border:1px solid var(--sky-mid);}
  .msg-row.user .msg-avatar{background:var(--staff-dim);border-color:var(--staff-mid);}
  .msg-bubble{max-width:78%;padding:11px 15px;border-radius:18px;font-size:13px;line-height:1.6;font-family:'Inter',sans-serif;}
  .msg-bubble.bot{background:white;color:var(--ink);border-radius:4px 18px 18px 18px;box-shadow:var(--shadow-xs);border:1px solid var(--border);}
  .msg-bubble.bot.structured{padding:14px 16px;border-left:3px solid var(--sky-2);}
  .msg-bubble.user{background:linear-gradient(135deg,var(--sky-2),var(--sky));color:white;border-radius:18px 4px 18px 18px;}
  .msg-bubble.emergency-msg{background:var(--rose-dim);border:1.5px solid #fecdd3;color:#7f1d1d;}
  .msg-bubble.escalated-msg{background:var(--staff-dim);border:1.5px solid var(--staff-mid);}
  .msg-time{font-size:9px;color:var(--muted-2);margin-top:4px;font-weight:500;text-align:right;font-family:'Inter',sans-serif;}
  .msg-row.bot .msg-time{text-align:left;}
  .triage-card{margin-top:10px;border-radius:var(--r-md);padding:12px;border:1.5px solid;display:flex;flex-direction:column;gap:8px;}
  .triage-card-level{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;display:flex;align-items:center;gap:6px;font-family:'Inter',sans-serif;}
  .triage-card-action{font-size:12px;font-weight:600;line-height:1.6;padding:8px 10px;background:rgba(0,0,0,0.03);border-radius:8px;font-family:'Inter',sans-serif;}
  .triage-card-note{font-size:10px;font-style:italic;opacity:0.65;line-height:1.4;font-family:'Inter',sans-serif;}
  .triage-dept{display:inline-flex;align-items:center;gap:5px;background:rgba(0,0,0,0.05);border-radius:20px;padding:4px 10px;font-size:11px;font-weight:700;margin-top:2px;font-family:'Inter',sans-serif;}
  .typing-row{display:flex;align-items:flex-end;gap:8px;}
  .typing-bubble{background:white;border:1px solid var(--border);border-radius:4px 18px 18px 18px;padding:12px 16px;display:flex;gap:5px;align-items:center;box-shadow:var(--shadow-xs);}
  .typing-dot{width:6px;height:6px;background:var(--muted-2);border-radius:50%;}
  .typing-dot:nth-child(1){animation:typingBounce 1.2s ease-in-out infinite 0s;}
  .typing-dot:nth-child(2){animation:typingBounce 1.2s ease-in-out infinite 0.2s;}
  .typing-dot:nth-child(3){animation:typingBounce 1.2s ease-in-out infinite 0.4s;}
  @keyframes typingBounce{0%,60%,100%{transform:translateY(0);}30%{transform:translateY(-5px);}}
  .quick-replies{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 10px;}
  .qr-chip{padding:7px 13px;background:white;border:1.5px solid var(--sky-mid);color:var(--sky);border-radius:20px;font-size:12px;font-weight:600;cursor:pointer;transition:var(--transition);white-space:nowrap;font-family:'Inter',sans-serif;}
  .qr-chip:hover{background:var(--sky-dim);border-color:var(--sky-2);}
  .qr-chip.emergency-chip{border-color:#fecdd3;color:var(--rose);background:var(--rose-dim);}
  .qr-chip.emergency-chip:hover{background:#ffe4e6;}
  .chat-input-area{padding:10px 14px;background:white;border-top:1px solid var(--border);display:flex;align-items:center;gap:9px;flex-shrink:0;}
  .chat-input{flex:1;padding:11px 16px;border-radius:24px;border:1.5px solid var(--border);font-family:'Inter',sans-serif;font-size:13px;color:var(--ink);outline:none;background:var(--bg-2);transition:var(--transition);}
  .chat-input:focus{border-color:var(--sky-2);background:white;box-shadow:0 0 0 3px rgba(2,132,199,0.08);}
  .chat-input::placeholder{color:var(--muted-2);}
  .chat-send-btn{width:42px;height:42px;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));border:none;border-radius:50%;color:white;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:var(--transition);box-shadow:0 3px 10px rgba(3,105,161,0.25);}
  .chat-send-btn:hover{transform:scale(1.05);box-shadow:0 4px 14px rgba(3,105,161,0.35);}
  .chat-send-btn:disabled{background:#e2e8f0;box-shadow:none;cursor:not-allowed;}
  .escalation-panel{background:var(--staff-dim);border:1.5px solid var(--staff-mid);border-radius:var(--r-lg);padding:14px;margin:0 14px 10px;}
  .escalation-title{font-weight:800;color:var(--staff);font-size:13px;margin-bottom:6px;font-family:'Inter',sans-serif;}
  .escalation-sub{font-size:12px;color:var(--staff-2);margin-bottom:10px;line-height:1.5;font-family:'Inter',sans-serif;}
  .escalation-btns{display:flex;gap:8px;}
  .btn-escalate{flex:1;padding:10px;background:var(--staff-2);color:white;border:none;border-radius:var(--r-sm);font-size:12px;font-weight:700;cursor:pointer;font-family:'Inter',sans-serif;transition:var(--transition);}
  .btn-escalate:hover{background:var(--staff);}
  .btn-dismiss{flex:1;padding:10px;background:white;color:var(--muted);border:1.5px solid var(--border);border-radius:var(--r-sm);font-size:12px;font-weight:700;cursor:pointer;font-family:'Inter',sans-serif;transition:var(--transition);}
  .btn-dismiss:hover{background:var(--bg-2);}
  .chat-review-prompt{background:var(--green-dim);border:1.5px solid #bbf7d0;border-radius:var(--r-lg);padding:14px;margin:0 14px 10px;}
  .chat-review-title{font-weight:800;color:var(--green);font-size:13px;margin-bottom:4px;font-family:'Inter',sans-serif;}
  .chat-review-sub{font-size:11px;color:#065f46;margin-bottom:10px;font-family:'Inter',sans-serif;}
  .chat-stars{display:flex;gap:6px;margin-bottom:10px;}
  .chat-star{font-size:22px;cursor:pointer;transition:var(--transition);filter:grayscale(1);}
  .chat-star.lit{filter:none;transform:scale(1.12);}
  .human-mode-bar{background:linear-gradient(135deg,var(--staff-2),var(--staff));padding:10px 16px;display:flex;align-items:center;gap:10px;flex-shrink:0;}
  .human-mode-text{font-size:12px;font-weight:700;color:white;flex:1;font-family:'Inter',sans-serif;}
  .human-mode-badge{background:rgba(255,255,255,0.18);color:white;border-radius:20px;padding:3px 10px;font-size:10px;font-weight:700;font-family:'Inter',sans-serif;}
  .msg-bold{font-weight:700;}
  .msg-bullet{display:block;padding-left:10px;}

  /* ══ DRAGGABLE FAB ═══════════════════════════════════════════════════════════ */
  .chat-fab{position:fixed;z-index:2500;cursor:grab;user-select:none;touch-action:none;}
  .chat-fab:active{cursor:grabbing;}
  .chat-fab.is-dragging .chat-fab-ring{box-shadow:0 12px 40px rgba(3,105,161,0.5),0 0 0 5px rgba(14,165,233,0.2);transform:scale(1.08);}
  .chat-fab-ring{width:60px;height:60px;border-radius:50%;background:linear-gradient(135deg,var(--sky-vivid),var(--sky));box-shadow:0 6px 24px rgba(3,105,161,0.38),0 0 0 3px rgba(14,165,233,0.15);display:flex;align-items:center;justify-content:center;transition:box-shadow 0.2s,transform 0.15s;position:relative;}
  .chat-fab-ring:hover{box-shadow:0 8px 32px rgba(3,105,161,0.5),0 0 0 5px rgba(14,165,233,0.22);transform:scale(1.05);}
  .chat-fab-icon{font-size:24px;line-height:1;pointer-events:none;}
  .chat-fab-pulse{position:absolute;inset:-4px;border-radius:50%;border:2px solid rgba(14,165,233,0.4);animation:fabPulse 2.4s ease-in-out infinite;}
  @keyframes fabPulse{0%,100%{transform:scale(1);opacity:0.7;}50%{transform:scale(1.2);opacity:0;}}
  .chat-fab-badge{position:absolute;top:-2px;right:-2px;width:16px;height:16px;background:#22c55e;border-radius:50%;border:2px solid white;display:flex;align-items:center;justify-content:center;}
  .chat-fab-dot{width:6px;height:6px;background:white;border-radius:50%;animation:badgePulse 1.8s ease-in-out infinite;}
  @keyframes badgePulse{0%,100%{opacity:1;}50%{opacity:0.3;}}
  .chat-fab-label{position:absolute;right:70px;top:50%;transform:translateY(-50%);background:rgba(15,23,42,0.9);color:white;font-size:11px;font-weight:700;padding:5px 11px;border-radius:20px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity 0.15s;font-family:'Inter',sans-serif;letter-spacing:0.3px;}
  .chat-fab-label::after{content:'';position:absolute;right:-5px;top:50%;transform:translateY(-50%);border:5px solid transparent;border-left-color:rgba(15,23,42,0.9);border-right:none;}
  .chat-fab:hover .chat-fab-label{opacity:1;}
  .chat-fab.snap-right .chat-fab-label{right:auto;left:70px;}
  .chat-fab.snap-right .chat-fab-label::after{left:-5px;right:auto;border-left:none;border-right-color:rgba(15,23,42,0.9);}
  .chat-fab.is-dragging .chat-fab-label{opacity:0!important;}
`;

// ─── SHARED COMPONENTS ─────────────────────────────────────────────────────────
const Toggle = ({ label, sub, value, onChange, staff }) => (
  <div className={`tog-row ${value ? (staff ? 'staff-on' : 'on') : ''}`} onClick={() => onChange(!value)}>
    <div>
      <div style={{fontSize:14,fontWeight:700}}>{label}</div>
      {sub && <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{sub}</div>}
    </div>
    <div className={`tog-track ${value ? (staff ? 'staff-on' : 'on') : ''}`}><div className="tog-thumb"/></div>
  </div>
);

const RatingRow = ({ dim, value, onChange, staff }) => (
  <div className="rating-row">
    <div className="rating-label">{dim.icon} {dim.label}</div>
    <div className="rating-pips">
      {[1,2,3,4,5].map(n => (
        <div key={n} className={`pip ${value===n ? (staff ? 'staff-on' : value<=2 ? 'warn' : 'on') : ''}`} onClick={() => onChange(n)}>{n}</div>
      ))}
    </div>
  </div>
);

const StatusTracker = ({ status, flow, staff }) => {
  const idx = flow.indexOf(status);
  return (
    <div className="status-track">
      {flow.map((s, i) => (
        <React.Fragment key={s}>
          <div className="st-step">
            <div className={`st-dot ${i<idx?'done':i===idx?(staff?'staff-active':'active'):''}`}/>
            <div className={`st-label ${i<idx?'done':i===idx?(staff?'staff-act':'active'):''}`}>{s}</div>
          </div>
          {i < flow.length-1 && <div className={`st-line ${i<idx?'done':''}`}/>}
        </React.Fragment>
      ))}
    </div>
  );
};

const SevBadge = ({ sev }) => (
  <span className="sev-badge" style={{background:SEVERITY_COLORS[sev]+'20',color:SEVERITY_COLORS[sev]}}>{sev}</span>
);

// ─── PATIENT REVIEW CARD ───────────────────────────────────────────────────────
const ReviewCard = ({ review, onStatusChange }) => {
  const avg = (Object.values(review.ratings).reduce((a,b)=>a+b,0)/6).toFixed(1);
  const sc = STATUS_COLORS[review.status];
  const [exp, setExp] = useState(false);
  return (
    <div className="rev-card fade-up">
      <div className="rev-header">
        <div>
          <div style={{fontWeight:700,fontSize:14}}>{review.isAnonymous?'🔒 Anonymous':review.dept}</div>
          <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{review.visitType} · {review.date} · ⭐ {avg}</div>
          {review.doctor && <div style={{fontSize:11,color:'var(--muted)'}}>{review.doctor}</div>}
        </div>
        <div style={{textAlign:'right'}}>
          <div className="status-badge" style={{background:sc+'20',color:sc}}>{review.status}</div>
          {review.escalated && <div className="escalated-flag">🚨 Escalated</div>}
        </div>
      </div>
      <div style={{display:'flex',flexWrap:'wrap',gap:5,margin:'8px 0'}}>
        {review.labels.map(l=><span key={l} className={`tag-mini ${POS_TAGS.includes(l)?'tag-pos':'tag-neg'}`}>{l}</span>)}
      </div>
      {review.note && <div className="rev-note">"{review.note}"</div>}
      {review.allowContact && review.contactName && (
        <div style={{marginTop:5}}>
          <div className="contact-info-chip">📞 {review.contactName} · {review.contactInfo} · Prefers: {review.contactTime}</div>
        </div>
      )}
      <div style={{cursor:'pointer',color:'var(--sky)',fontSize:12,fontWeight:700,marginTop:7}} onClick={()=>setExp(!exp)}>
        {exp?'▲ Hide':'▼ Details & Status'}
      </div>
      {exp && (
        <div style={{marginTop:12,borderTop:'1px solid var(--border)',paddingTop:12}}>
          <StatusTracker status={review.status} flow={STATUS_FLOW}/>
          {onStatusChange && (
            <div style={{marginTop:12}}>
              <div className="sec-lbl" style={{marginTop:0}}>Update Status</div>
              <div className="sel-row">
                {STATUS_FLOW.map(s=><div key={s} className={`sel-chip ${review.status===s?'active':''}`} style={{fontSize:11}} onClick={()=>onStatusChange(review.id,s)}>{s}</div>)}
              </div>
            </div>
          )}
          <div style={{marginTop:12,display:'grid',gridTemplateColumns:'1fr 1fr',gap:7}}>
            {DIMENSIONS.map(d=>(
              <div key={d.key} style={{background:'var(--bg)',borderRadius:10,padding:'7px 10px'}}>
                <div style={{fontSize:10,color:'var(--muted)',fontWeight:600}}>{d.icon} {d.label}</div>
                <div style={{fontFamily:'Playfair Display',fontSize:19,color:review.ratings[d.key]<=2?'var(--rose)':'var(--sky)'}}>{review.ratings[d.key]}/5</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── INCIDENT / TICKET CARD ────────────────────────────────────────────────────
const TicketCard = ({ ticket, onStatusChange, flow }) => {
  const [exp, setExp] = useState(false);
  const sc = STATUS_COLORS[ticket.status] || '#64748b';
  return (
    <div className="rev-card fade-up">
      <div className="rev-header">
        <div>
          <div style={{fontWeight:700,fontSize:14}}>{ticket.isAnonymous?'🔒 Anonymous':ticket.dept}</div>
          <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{ticket.issueType} · {ticket.date}</div>
          {ticket.shift && <div style={{fontSize:11,color:'var(--muted)'}}>{ticket.shift} Shift {ticket.position && `· ${ticket.position}`}</div>}
        </div>
        <div style={{textAlign:'right',display:'flex',flexDirection:'column',gap:4,alignItems:'flex-end'}}>
          <div className="status-badge" style={{background:sc+'20',color:sc}}>{ticket.status}</div>
          {ticket.severity && <SevBadge sev={ticket.severity}/>}
          {ticket.notifySupervisor && <span style={{fontSize:10,color:'var(--amber)',fontWeight:700}}>🔔 Supervisor Notified</span>}
        </div>
      </div>
      {ticket.description && <div className="rev-note">"{ticket.description}"</div>}
      {ticket.image && (
        <div style={{marginTop:8}}>
          <div style={{fontSize:11,fontWeight:700,color:'var(--muted)',marginBottom:4}}>📎 Attached Image</div>
          <img src={ticket.image} alt="Attached" style={{width:'100%',maxHeight:160,objectFit:'cover',borderRadius:10,border:'1px solid var(--border)'}}/>
        </div>
      )}
      {ticket.allowFollowUp && ticket.followUpContact && (
        <div style={{marginTop:4}}>
          <div className="contact-info-chip" style={{background:'#ede9fe',color:'#5b21b6'}}>
            📞 {ticket.followUpContact} · Prefers: {ticket.followUpTime}
          </div>
        </div>
      )}
      <div style={{cursor:'pointer',color:'var(--staff)',fontSize:12,fontWeight:700,marginTop:7}} onClick={()=>setExp(!exp)}>
        {exp?'▲ Hide':'▼ Status & Actions'}
      </div>
      {exp && (
        <div style={{marginTop:12,borderTop:'1px solid var(--border)',paddingTop:12}}>
          <StatusTracker status={ticket.status} flow={flow||TICKET_FLOW} staff/>
          {onStatusChange && (
            <div style={{marginTop:12}}>
              <div className="sec-lbl" style={{marginTop:0}}>Update Status</div>
              <div className="sel-row">
                {(flow||TICKET_FLOW).map(s=><div key={s} className={`sel-chip ${ticket.status===s?'staff-active':''}`} style={{fontSize:11}} onClick={()=>onStatusChange(ticket.id,s)}>{s}</div>)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── FOLLOW-UP CONTACT PANEL ───────────────────────────────────────────────────
const FollowUpPanel = ({ contactName, contactInfo, contactTime, onChange, staff }) => (
  <div className={`contact-panel ${staff?'staff':''}`}>
    <div className="contact-panel-title">{staff?'🔵':'📞'} Follow-up Contact Details</div>
    <input
      className="txt-input"
      style={{marginBottom:8,background:'white'}}
      placeholder={staff ? 'Your preferred callback number / email' : 'Your full name'}
      value={contactName}
      onChange={e=>onChange('contactName',e.target.value)}
    />
    {!staff && (
      <input
        className="txt-input"
        style={{marginBottom:8,background:'white'}}
        placeholder="Phone number or email address"
        value={contactInfo}
        onChange={e=>onChange('contactInfo',e.target.value)}
      />
    )}
    <div style={{fontSize:11,fontWeight:700,color: staff ? '#5b21b6' : '#0369a1',marginBottom:6}}>Best time to reach you</div>
    <div className="contact-time-row">
      {['Morning','Afternoon','Evening','Anytime'].map(t=>(
        <div
          key={t}
          className={`contact-time-chip ${contactTime===t?(staff?'staff-sel':'sel'):''}`}
          onClick={()=>onChange('contactTime',t)}
        >{t}</div>
      ))}
    </div>
  </div>
);

// ─── CHATBOT ENGINE ────────────────────────────────────────────────────────────

// Format message text — handle **bold**, _italic_, and \n newlines with section detection
function formatMsg(text) {
  const lines = text.split('\n');
  return lines.map((line, li) => {
    // Section headers: **Possible Causes:**, **What You Can Do:**, etc.
    if (/^\*\*(Possible Causes|What You Can Do|When to See a Doctor|Recommended Department)[:\s]/i.test(line)) {
      const label = line.replace(/\*\*/g, '').trim();
      return <div key={li} style={{fontWeight:800,fontSize:12,color:'#0369a1',textTransform:'uppercase',letterSpacing:'0.8px',marginTop:10,marginBottom:3,paddingTop:6,borderTop:'1px solid #e5e9f0'}}>{label}</div>;
    }
    // Severity/confidence line
    if (/^\*\*.*—.*(Priority|Severity)/i.test(line)) {
      const parts = line.replace(/\*\*/g, '').trim().split('—');
      return (
        <div key={li} style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>
          <span style={{fontWeight:800,fontSize:14}}>{parts[0]?.trim()}</span>
          <span style={{fontSize:11,fontWeight:700,padding:'2px 8px',borderRadius:20,background:'#f1f5f9',color:'#475569'}}>{parts[1]?.trim()}</span>
        </div>
      );
    }
    // Confidence line (italic _..._)
    if (/^_Symptom match confidence/.test(line)) {
      return <div key={li} style={{fontSize:11,color:'#64748b',fontStyle:'italic',marginBottom:6}}>{line.replace(/_/g,'')}</div>;
    }
    // Regular bold/newline
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((p, pi) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={pi} className="msg-bold">{p.slice(2, -2)}</strong>
        : p
    );
    return <span key={li} className={li > 0 ? 'msg-bullet' : ''}>{li > 0 && line ? '• ' : ''}{rendered}</span>;
  });
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
}

// ── Response variation pools — prevents repetition ────────────────────────────
const GREETING_POOL = [
  { text:`Hello! 👋 Welcome to **SCMC MediAssist**.\n\nI can help with symptom guidance, hospital information, appointments, and more.\n\nWhat brings you in today?`, qr:['I have symptoms','Book an appointment','Hospital hours','Find a department'] },
  { text:`Hi there! I'm **MediAssist**, your SCMC health assistant. 🏥\n\nHow can I support you today?`, qr:['Describe my symptoms','Hospital services','Appointment booking','Department info'] },
  { text:`Welcome to SCMC! 😊 I'm here to assist with health guidance and hospital information.\n\nWhat can I help you with?`, qr:['I have a health concern','Find a doctor','Hours & location','Something else'] },
];
const THANKS_POOL = [
  { text:`You're very welcome! Is there anything else I can help you with today? 😊`, qr:['Yes, another question','No, I\'m done — thanks!'] },
  { text:`Happy to help! 🏥 Do you have any other questions before you go?`, qr:['Yes, one more thing','No, that\'s all'] },
  { text:`Glad I could assist! Feel free to ask anything else. 👍`, qr:['Ask something else','Submit feedback','I\'m all set'] },
];
const FALLBACK_POOL = [
  { text:`I don't have verified information for that specific question. 🔐\n\nFor accurate guidance:\n• **Call us:** 555-0100\n• **Ask at Reception:** Ground Floor\n• **Connect to staff** below`, show:true, qr:['Connect to staff','Ask something else','Main menu'] },
  { text:`That's outside what I can confirm from our knowledge base. I'd rather point you to the right person than guess.\n\n• **Reception Desk:** Ground Floor\n• **Phone:** 555-0100 (Mon–Sat, 8 AM–6 PM)`, show:true, qr:['Connect to a staff member','Try a different question'] },
  { text:`I want to give you accurate information, and I'm not confident I have a verified answer for that. 🤝\n\nOur team can help — shall I connect you?`, show:true, qr:['Yes, connect me','I\'ll try differently'] },
];
const FOLLOWUP_POOL = [
  { text:`Could you share a bit more so I can guide you better?\n\n• **Where** exactly is the discomfort?\n• **How severe** is it (1–10)?\n• **How long** have you had it?`, qr:['Mild discomfort (1–3)','Moderate (4–6)','Quite severe (7–10)','Just started','Over 2 days now'] },
  { text:`To give you the right guidance, a few quick questions:\n\n• Which **part of the body** is affected?\n• Is the pain **sharp, dull, or throbbing**?\n• Any other symptoms alongside this?`, qr:['Sharp pain','Dull ache','Throbbing','Started today','Ongoing for days'] },
  { text:`Let me understand your situation better:\n\n• Is this something **new**, or has it been going on a while?\n• On a scale of 1–10, how would you rate the severity?\n• Any changes since it started?`, qr:['Brand new symptom','Had it a few days','Getting worse','Staying the same','Getting better'] },
];
// Escalated staff responses — varied, natural, no repeated questions
const STAFF_RESPONSE_POOL = [
  `👩‍⚕️ **Care Team:** I've reviewed your conversation. Thank you for sharing that with us. Let me look into this further — please give me a moment.`,
  `👩‍⚕️ **Care Team:** Got it, I can see what you've been discussing with MediAssist. I'm here to help. What would you like to follow up on?`,
  `👩‍⚕️ **Care Team:** I'm with you. Based on your chat, I can see your concern. Is there anything specific you'd like me to clarify or help with?`,
  `👩‍⚕️ **Care Team:** Thanks for your patience. I've reviewed the conversation. Please feel free to share any additional details, and I'll do my best to assist you directly.`,
  `👩‍⚕️ **Care Team:** I'm here! I can see the context from your chat. Do you have any questions or would you like me to arrange something for you?`,
  `👩‍⚕️ **Care Team:** Understood. I'll take it from here. What's your most pressing concern right now?`,
];

// Pick a random item from a pool, avoiding last used index
function pickVariant(pool, lastIdx) {
  let idx;
  do { idx = Math.floor(Math.random() * pool.length); } while (pool.length > 1 && idx === lastIdx);
  return { item: pool[idx], idx };
}

// ── Core NLP / Triage Engine ──────────────────────────────────────────────────
// sessionCtx tracks: topics[], lastIntentType, greetingIdx, thanksIdx, fallbackIdx, followupIdx, staffIdx, askedFollowUp, triageDone
function processBotMessage(userText, sessionCtx) {
  const txt = userText.trim();
  const lower = txt.toLowerCase();
  const { topics = [], lastIntentType, greetingIdx = -1, thanksIdx = -1, fallbackIdx = -1, followupIdx = -1, triageDone = false } = sessionCtx;

  // ── 1. RED FLAG override ──
  for (const rf of RED_FLAG_PATTERNS) {
    if (rf.pattern.test(txt)) {
      return {
        type:'emergency', flagLabel:rf.label,
        text:`🚨 **EMERGENCY DETECTED: ${rf.label}**\n\nPlease **call emergency services (999 / 911) immediately** or go to the nearest ER right now.\n\nDo NOT wait or drive yourself — this requires immediate attention.\n\n🏥 Our Emergency Department is open **24/7** — enter via the Main Gate, turn left.`,
        quickReplies:['📞 Call 999 Now','🏥 ER Directions','I\'m with the patient'],
        ctxUpdate:{ lastIntentType:'emergency' },
      };
    }
  }

  // ── 2. DISTRESS ──
  for (const dp of DISTRESS_PATTERNS) {
    if (dp.test(txt)) {
      if (lastIntentType === 'distress') {
        return {
          type:'distress_ack',
          text:`I hear you, and I'm still here with you. 💙 Please take a breath.\n\nYou can connect to our care team any time using the button below, or call us on **555-0100**. You are not alone.`,
          showEscalation:true,
          quickReplies:['Connect to care team','Continue chatting'],
          ctxUpdate:{ lastIntentType:'distress_ack' },
        };
      }
      return {
        type:'distress',
        text:`I can hear this is difficult, and I want you to know we're here for you. 💙\n\nWould you like me to connect you with a member of our care team who can provide more personal support right now?`,
        showEscalation:true,
        quickReplies:['Yes, connect me now','I\'ll continue here','I need mental health support'],
        ctxUpdate:{ lastIntentType:'distress' },
      };
    }
  }

  // ── 3. GREETING ──
  if (INTENT_PATTERNS.greeting.test(txt)) {
    if (topics.includes('greeting') || lastIntentType === 'greeting') {
      return {
        type:'info',
        text:`Still here! 😊 What else can I help you with?`,
        quickReplies:['I have a health concern','Hospital information','Book an appointment','Talk to staff'],
        ctxUpdate:{ lastIntentType:'greeting_repeat' },
      };
    }
    const { item, idx } = pickVariant(GREETING_POOL, greetingIdx);
    return { type:'greeting', text:item.text, quickReplies:item.qr, ctxUpdate:{ lastIntentType:'greeting', greetingIdx:idx } };
  }

  // ── 4. THANKS / DONE ──
  if (INTENT_PATTERNS.thanks.test(txt)) {
    if (lastIntentType === 'resolved') {
      return {
        type:'resolved',
        text:`Take care! 🏥 Remember, we're always here if you need us.`,
        showReview:true,
        quickReplies:['Leave a review','Submit full feedback'],
        ctxUpdate:{ lastIntentType:'farewell' },
      };
    }
    const { item, idx } = pickVariant(THANKS_POOL, thanksIdx);
    return { type:'resolved', text:item.text, showReview:true, quickReplies:item.qr, ctxUpdate:{ lastIntentType:'resolved', thanksIdx:idx } };
  }

  // ── 5. HUMAN REQUEST ──
  if (INTENT_PATTERNS.human.test(txt)) {
    return {
      type:'escalate',
      text:`Of course — connecting you to our care team now. 🔗\n\nYour full conversation history has been shared with them, so you **won't need to repeat anything**.\n\n⏱ Estimated wait: 1–2 minutes.`,
      escalate:true,
      quickReplies:[],
      ctxUpdate:{ lastIntentType:'escalate' },
    };
  }

  // ── 6. FEEDBACK ──
  if (INTENT_PATTERNS.feedback.test(txt)) {
    if (lastIntentType === 'feedback') {
      return {
        type:'info',
        text:`You can submit your full review using the **Patient Portal** — just tap "Submit Feedback" on the home screen. Alternatively, speak to our Patient Relations team at Room 101. 😊`,
        showReview:true,
        quickReplies:['Submit feedback now','Rate this chat','Back to menu'],
        ctxUpdate:{ lastIntentType:'feedback_repeat' },
      };
    }
    const kb = KNOWLEDGE_BASE.find(k => k.id === 'feedback');
    return {
      type:'info', text:kb.answer, showReview:true,
      quickReplies:['Leave a review now','Make a complaint','Back to main menu'],
      ctxUpdate:{ lastIntentType:'feedback' },
    };
  }

  // ── 6b. CONTEXT-AWARE: Follow-up answer after triage_followup ──
  // If the last bot turn asked a clarifying question and user replied with duration/severity/location,
  // treat it as an incomplete symptom description and ask for the actual symptom instead.
  if (lastIntentType === 'triage_followup') {
    // User answered our clarifying question but still hasn't named a symptom — ask them directly
    if (!INTENT_PATTERNS.symptom.test(txt)) {
      return {
        type:'triage_followup',
        text:`Thanks for that context. To give you the most accurate guidance, could you tell me **what symptom or discomfort** you are experiencing?\n\nFor example:\n• "I have a headache"\n• "My stomach hurts"\n• "I have a fever"\n• "I'm feeling dizzy"`,
        quickReplies:['Headache','Fever','Stomach pain','Back pain','Dizziness','Cough','I feel tired'],
        ctxUpdate:{ lastIntentType:'triage_followup', followupIdx },
      };
    }
  }

  // ── 7a. GENERIC "I have symptoms" — no specific symptom named ──
  if (INTENT_PATTERNS.symptom_generic.test(txt)) {
    return {
      type:'triage_followup',
      text:`I'm here to help. To give you accurate, structured guidance, please describe **what you are experiencing**.\n\nYou can type it in your own words, for example:\n• "I have a fever and chills"\n• "My chest feels tight"\n• "I've had stomach pain since morning"`,
      quickReplies:['Headache','Fever','Chest pain','Stomach pain','Dizziness','Back pain','Cough or cold','Feeling very tired'],
      ctxUpdate:{ lastIntentType:'triage_followup', followupIdx },
    };
  }

  // ── 7b. FULL SYMPTOM TRIAGE ──
  if (INTENT_PATTERNS.symptom.test(txt)) {

    // Try structured symptom dataset match first
    const datasetMatch = matchSymptomFromDataset(txt);
    if (datasetMatch) {
      const { symptom } = datasetMatch;
      let overlayRule = null;
      if (symptom.severity === 'high') {
        overlayRule = TRIAGE_RULES.find(r => r.level === 'URGENT_CARE');
      } else if (symptom.severity === 'medium') {
        overlayRule = TRIAGE_RULES.find(r => r.level === 'GP_APPOINTMENT');
      } else {
        overlayRule = TRIAGE_RULES.find(r => r.level === 'SELF_CARE');
      }
      for (const rule of TRIAGE_RULES) {
        for (const pattern of rule.patterns) {
          if (pattern.test(txt)) { overlayRule = rule; break; }
        }
        if (overlayRule && overlayRule.level !== TRIAGE_RULES[2].level) break;
      }

      const structuredText = buildStructuredSymptomResponse(datasetMatch);
      return {
        type: 'triage',
        text: structuredText,
        triageLevel: overlayRule?.level || 'GP_APPOINTMENT',
        triageIcon: overlayRule?.icon || '🟡',
        triageLabel: overlayRule?.label || 'GP Appointment Advised',
        triageAction: overlayRule?.action || 'Please book a GP appointment within 24–48 hours.',
        triageColor: overlayRule?.color || '#d97706',
        triageBg: overlayRule?.bgColor || '#fffbeb',
        triageBorder: overlayRule?.borderColor || '#fde68a',
        quickReplies: ['Book an appointment', 'I have more symptoms', 'Connect to care team', 'Symptoms got worse'],
        ctxUpdate: { lastIntentType: 'triage', triageDone: true, lastSymptomId: symptom.id },
      };
    }

    // Fallback: triage rules only
    for (const rule of TRIAGE_RULES) {
      for (const pattern of rule.patterns) {
        if (pattern.test(txt)) {
          let selfCareKey = 'default';
          if (/cold|cough|sneez/i.test(txt)) selfCareKey = 'cold';
          else if (/headache|head\s*pain/i.test(txt)) selfCareKey = 'headache';
          else if (/nausea|stomach|vomit/i.test(txt)) selfCareKey = 'nausea';
          else if (/cut|scrape|wound/i.test(txt)) selfCareKey = 'cut';
          let responseText = `Based on your description, here is structured guidance ⚕️\n\n_Note: This is health information only, not a clinical diagnosis._`;
          const qr = ['Book an appointment','I have more symptoms','Connect to staff'];
          if (rule.level === 'SELF_CARE') { responseText += `\n\n${SELF_CARE_TIPS[selfCareKey]}`; qr.push('Symptoms got worse'); }
          return {
            type:'triage', text:responseText,
            triageLevel:rule.level, triageIcon:rule.icon, triageLabel:rule.label,
            triageAction:rule.action, triageColor:rule.color, triageBg:rule.bgColor, triageBorder:rule.borderColor,
            quickReplies:qr,
            ctxUpdate:{ lastIntentType:'triage', triageDone:true },
          };
        }
      }
    }

    // Still no match — ask what the symptom is
    return {
      type:'triage_followup',
      text:`Could you describe your symptoms in a bit more detail? For example:\n\n• **Which part of the body** is affected?\n• **How would you describe it** — pain, discomfort, swelling?\n• **How long** has it been going on?`,
      quickReplies:['Mild discomfort (1–3)','Moderate (4–6)','Quite severe (7–10)','Just started','Over 2 days now'],
      ctxUpdate:{ lastIntentType:'triage_followup', followupIdx },
    };
  }

  // ── 8. INFO / RAG Knowledge Base ──
  // FIX: Only score words with 4+ characters to avoid single-letter false matches ('a', 'it', etc.)
  const lowerWords = lower.split(/\s+/).filter(w => w.length >= 4);
  let bestMatch = null;
  let bestScore = 0;
  for (const entry of KNOWLEDGE_BASE) {
    const score = entry.keywords.filter(kw =>
      kw.length >= 3 && lowerWords.some(w => w.includes(kw) || kw.includes(w))
    ).length;
    if (score > bestScore) { bestScore = score; bestMatch = entry; }
  }
  if (bestMatch && bestScore >= 1) {
    const lastKbId = sessionCtx.lastKbId;
    if (lastKbId === bestMatch.id) {
      return {
        type:'info',
        text:`I've already shared that information above — let me know if you'd like me to expand on anything specific, or I can connect you with staff for more detail.`,
        quickReplies:['Tell me more','Connect to staff','Ask something different'],
        ctxUpdate:{ lastIntentType:'info_repeat', lastKbId:bestMatch.id },
      };
    }
    return {
      type:'info', text:bestMatch.answer,
      quickReplies:['Tell me more','Book appointment','Speak to staff','Back to menu'],
      ctxUpdate:{ lastIntentType:'info', lastKbId:bestMatch.id },
    };
  }

  // ── 9. FALLBACK ──
  const { item, idx } = pickVariant(FALLBACK_POOL, fallbackIdx);
  return {
    type:'unknown', text:item.text,
    showEscalation:item.show,
    quickReplies:item.qr,
    ctxUpdate:{ lastIntentType:'unknown', fallbackIdx:idx },
  };
}

// ─── CHATBOT COMPONENT ─────────────────────────────────────────────────────────
function ChatBot({ onClose, onSessionEnd }) {
  const [messages, setMessages]         = useState([]);
  const [inputVal, setInputVal]         = useState('');
  const [isTyping, setIsTyping]         = useState(false);
  const [isEmergency, setIsEmergency]   = useState(false);
  const [emergencyLabel, setEmergencyLabel] = useState('');
  const [showEscalation, setShowEscalation] = useState(false);
  const [isEscalated, setIsEscalated]   = useState(false);
  const [showReview, setShowReview]     = useState(false);
  const [reviewStars, setReviewStars]   = useState(0);
  const [reviewDone, setReviewDone]     = useState(false);
  const [staffReplyCnt, setStaffReplyCnt] = useState(0);
  const sessionStartRef = useRef(Date.now());
  const triageSummaryRef = useRef(null);     // store last triage result for session log
  const escalatedRef = useRef(false);
  const emergencyRef = useRef(false);
  const messagesRef = useRef([]);            // mirror for session export

  // sessionCtx held in a ref so it can be read in callbacks without stale closures
  const sessionCtxRef = useRef({
    topics:[], lastIntentType:null, greetingIdx:-1, thanksIdx:-1,
    fallbackIdx:-1, followupIdx:-1, triageDone:false, lastKbId:null,
  });

  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior:'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages, isTyping]);

  // ── Build session log object ──
  const buildSessionLog = (rating = null, msgs = null) => {
    const allMsgs = msgs || messagesRef.current;
    const ctx = sessionCtxRef.current;
    const durationSec = Math.round((Date.now() - sessionStartRef.current) / 1000);
    const topicsSet = [...new Set(ctx.topics)];
    const triage = triageSummaryRef.current;
    return {
      id: `CHAT-${sessionStartRef.current}`,
      date: new Date().toISOString().split('T')[0],
      time: new Date(sessionStartRef.current).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }),
      duration: durationSec < 60 ? `${durationSec}s` : `${Math.floor(durationSec/60)}m ${durationSec%60}s`,
      messageCount: allMsgs.length,
      topics: topicsSet,
      triageLevel: triage ? triage.level : null,
      triageLabel: triage ? triage.label : null,
      urgency: triage ? triage.level : (emergencyRef.current ? 'EMERGENCY' : 'None'),
      escalated: escalatedRef.current,
      emergency: emergencyRef.current,
      rating,
      status: escalatedRef.current ? 'Escalated to Staff' : emergencyRef.current ? '🚨 Emergency' : 'Resolved by AI',
      transcript: allMsgs.map(m => ({ from:m.from, text:m.text, time:m.time })),
    };
  };

  // ── Initial greeting ──
  useEffect(() => {
    const greetings = [
      `👋 Hello! I'm **MediAssist**, SCMC's clinical triage assistant.\n\nI provide **structured, evidence-based guidance** on:\n• Symptom assessment with possible causes\n• Step-by-step home care instructions\n• Clear escalation guidance & department routing\n• Hospital navigation & appointment support\n\n_⚕️ I provide health information only — not diagnoses. For emergencies, call 999 immediately._`,
      `👋 Welcome to SCMC. I'm **MediAssist**, your intelligent health assistant.\n\nDescribe your symptoms and I'll provide **structured clinical guidance** — including possible causes, what you can do at home, and when to seek care.\n\n_⚕️ Not a substitute for professional medical consultation._`,
    ];
    const text = greetings[Math.floor(Math.random() * greetings.length)];
    const welcomeMsg = {
      id:Date.now(), from:'bot', type:'info', text,
      quickReplies:['I have symptoms','Hospital information','Book an appointment','Find a department'],
      time:nowTime(),
    };
    setTimeout(() => {
      setMessages([welcomeMsg]);
      messagesRef.current = [welcomeMsg];
    }, 400);
  }, []);

  const addBotMessage = (response, delay = 1100) => {
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      const msg = { id:Date.now(), from:'bot', time:nowTime(), ...response };
      setMessages(prev => { const next = [...prev, msg]; messagesRef.current = next; return next; });
      if (response.type === 'emergency') {
        setIsEmergency(true); emergencyRef.current = true;
        setEmergencyLabel(response.flagLabel || 'Emergency');
        setShowEscalation(false);
      }
      if (response.showEscalation) setShowEscalation(true);
      if (response.escalate) { setIsEscalated(true); escalatedRef.current = true; setShowEscalation(false); }
      if (response.showReview) setShowReview(true);
      // Store triage summary for session log
      if (response.type === 'triage') {
        triageSummaryRef.current = { level:response.triageLevel, label:response.triageLabel };
      }
    }, delay);
  };

  const handleSend = (text) => {
    const txt = (text || inputVal).trim();
    if (!txt) return;
    const userMsg = { id:Date.now(), from:'user', text:txt, time:nowTime() };
    setMessages(prev => { const next=[...prev,userMsg]; messagesRef.current=next; return next; });
    setInputVal('');
    setShowEscalation(false);

    // ── ESCALATED MODE: varied staff responses, no repeated questions ──
    if (isEscalated) {
      setStaffReplyCnt(prev => {
        const cnt = prev + 1;
        const staffText = STAFF_RESPONSE_POOL[cnt % STAFF_RESPONSE_POOL.length];
        const suggestions = cnt === 1
          ? ['I have a question about my visit','I need a prescription refill','I want to book a follow-up']
          : cnt === 2
          ? ['Yes, please help me with that','I have another concern','Could you check my appointment?']
          : [];
        addBotMessage({ type:'staff', text:staffText, quickReplies:suggestions }, 1600);
        return cnt;
      });
      return;
    }

    // ── AI MODE ──
    const ctx = sessionCtxRef.current;
    const response = processBotMessage(txt, ctx);

    // Update context
    sessionCtxRef.current = {
      ...ctx,
      topics: [...ctx.topics, response.type],
      ...(response.ctxUpdate || {}),
    };

    addBotMessage(response);
  };

  const handleEscalate = () => {
    setIsEscalated(true); escalatedRef.current = true;
    setShowEscalation(false);
    addBotMessage({
      type:'escalate', escalate:true,
      text:`✅ **You're now connected to our care team.**\n\nYour full conversation has been shared with them — you **won't need to repeat yourself**.\n\nPlease share anything additional while you wait.`,
      quickReplies:[],
    }, 600);
  };

  const handleReviewStar = (n) => {
    setReviewStars(n);
    setTimeout(() => {
      setReviewDone(true);
      setShowReview(false);
      const session = buildSessionLog(n);
      onSessionEnd && onSessionEnd(session);
      addBotMessage({
        type:'info',
        text:`⭐ Thank you for your **${n}-star** rating! Your feedback has been logged in our system.\n\nA full review can be submitted from the Patient Portal. Is there anything else I can help with?`,
        quickReplies:['Submit full review','Ask another question','Goodbye'],
      }, 500);
    }, 400);
  };

  const handleClose = () => {
    // Save session on close even without rating
    if (!reviewDone) {
      const session = buildSessionLog(null);
      onSessionEnd && onSessionEnd(session);
    }
    onClose();
  };

  return (
    <div className="chat-screen">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-avatar">🏥</div>
        <div className="chat-header-info">
          <div className="chat-header-name">MediAssist · SCMC</div>
          <div className="chat-header-status">
            <span className="chat-online-dot"/>
            {isEscalated ? '👩‍⚕️ Care Team is with you · LIVE' : isEmergency ? '🚨 Emergency Protocol Active' : 'Clinical AI Triage · Encrypted · HIPAA Compliant'}
          </div>
        </div>
        <button className="chat-header-close" onClick={handleClose}>✕</button>
      </div>

      {/* Emergency bar */}
      {isEmergency && (
        <div className="chat-emergency-bar">
          <div style={{fontSize:22,flexShrink:0}}>🚨</div>
          <div className="chat-emergency-text">EMERGENCY: {emergencyLabel} — Call 999/911 immediately or go to ER now</div>
          <button className="chat-emergency-call" onClick={()=>window.location.href='tel:999'}>CALL 999</button>
        </div>
      )}

      {/* Human mode bar */}
      {isEscalated && !isEmergency && (
        <div className="human-mode-bar">
          <div style={{fontSize:16}}>👩‍⚕️</div>
          <div className="human-mode-text">Live Care Team Session · Chat history shared with staff</div>
          <div className="human-mode-badge">LIVE</div>
        </div>
      )}

      {/* Messages */}
      <div className="chat-messages">
        {messages.map(msg => (
          <div key={msg.id} className={`msg-row ${msg.from}`}>
            <div className="msg-avatar">{msg.from==='bot'?'🏥':'👤'}</div>
            <div style={{display:'flex',flexDirection:'column',maxWidth:'76%',alignItems:msg.from==='user'?'flex-end':'flex-start'}}>
              <div className={`msg-bubble ${msg.from} ${msg.type==='emergency'?'emergency-msg':''} ${msg.type==='escalate'||msg.type==='staff'?'escalated-msg':''} ${msg.type==='triage'&&msg.triageLevel?'structured':''}`}>
                {formatMsg(msg.text)}
                {msg.type==='triage'&&msg.triageLevel&&(
                  <div className="triage-card" style={{background:msg.triageBg,borderColor:msg.triageBorder,color:msg.triageColor}}>
                    <div className="triage-card-level">{msg.triageIcon} <span>{msg.triageLabel}</span></div>
                    <div className="triage-card-action" style={{color:'#0f172a'}}>{msg.triageAction}</div>
                    <div className="triage-card-note" style={{color:'#64748b'}}>⚕️ This is health guidance based on reported symptoms — not a clinical diagnosis. Please consult a qualified healthcare professional for proper evaluation.</div>
                  </div>
                )}
              </div>
              <div className="msg-time">{msg.time}</div>
              {msg.quickReplies&&msg.quickReplies.length>0&&msg.id===Math.max(...messages.map(m=>m.id))&&(
                <div style={{display:'flex',gap:6,flexWrap:'wrap',marginTop:6,justifyContent:msg.from==='user'?'flex-end':'flex-start'}}>
                  {msg.quickReplies.map((qr,qi)=>(
                    <div key={qi}
                      className={`qr-chip ${qr.includes('999')||qr.toLowerCase().includes('emergency')?'emergency-chip':''}`}
                      onClick={()=>handleSend(qr)}
                    >{qr}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping&&(
          <div className="typing-row">
            <div className="msg-avatar">🏥</div>
            <div className="typing-bubble">
              <div className="typing-dot"/><div className="typing-dot"/><div className="typing-dot"/>
            </div>
          </div>
        )}
        <div ref={messagesEndRef}/>
      </div>

      {/* Escalation panel */}
      {showEscalation&&!isEscalated&&(
        <div className="escalation-panel">
          <div className="escalation-title">🔗 Connect to a Real Person?</div>
          <div className="escalation-sub">A nurse or patient care advisor can provide more personalised support. Your chat history will be shared automatically.</div>
          <div className="escalation-btns">
            <button className="btn-escalate" onClick={handleEscalate}>👩‍⚕️ Connect Now</button>
            <button className="btn-dismiss" onClick={()=>setShowEscalation(false)}>Continue with AI</button>
          </div>
        </div>
      )}

      {/* Review prompt */}
      {showReview&&!reviewDone&&(
        <div className="chat-review-prompt">
          <div className="chat-review-title">⭐ How was your experience?</div>
          <div className="chat-review-sub">Rate your MediAssist interaction — your response saves to the admin dashboard</div>
          <div className="chat-stars">
            {[1,2,3,4,5].map(n=>(
              <span key={n} className={`chat-star ${reviewStars>=n?'lit':''}`} onClick={()=>handleReviewStar(n)}>★</span>
            ))}
          </div>
        </div>
      )}

      {/* Disclaimer */}
      <div className="chat-disclaimer">
        ⚠️ MediAssist provides health information and navigation only — not medical diagnoses. Always consult a licensed healthcare professional. · HIPAA Compliant · Encrypted Session
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <input
          ref={inputRef}
          className="chat-input"
          placeholder={isEscalated?'Message the care team...':'Describe your symptoms or ask a question...'}
          value={inputVal}
          onChange={e=>setInputVal(e.target.value)}
          onKeyDown={e=>e.key==='Enter'&&handleSend()}
        />
        <button className="chat-send-btn" onClick={()=>handleSend()} disabled={!inputVal.trim()}>➤</button>
      </div>
    </div>
  );
}

// ─── DRAGGABLE FLOATING ACTION BUTTON ─────────────────────────────────────────
function DraggableFAB({ onClick }) {
  const FAB_SIZE = 62;
  const EDGE_MARGIN = 14;

  // Default position: right edge, vertically centered-ish
  const getDefaultPos = () => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    return { x: W - FAB_SIZE - EDGE_MARGIN, y: H * 0.62 };
  };

  const [pos, setPos] = useState(() => {
    try {
      const W = typeof window !== 'undefined' ? window.innerWidth : 390;
      const H = typeof window !== 'undefined' ? window.innerHeight : 844;
      return { x: W - FAB_SIZE - EDGE_MARGIN, y: H * 0.62 };
    } catch(e) { return { x: 300, y: 500 }; }
  });
  const [isDragging, setIsDragging] = useState(false);
  const [snapRight, setSnapRight] = useState(true);
  const dragRef = useRef(null);
  const fabRef = useRef(null);

  // Snap to nearest vertical edge
  const snapToEdge = (x, y) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const clampedY = Math.max(EDGE_MARGIN, Math.min(H - FAB_SIZE - EDGE_MARGIN, y));
    const snapX = x + FAB_SIZE / 2 < W / 2
      ? EDGE_MARGIN  // snap left
      : W - FAB_SIZE - EDGE_MARGIN; // snap right
    setSnapRight(snapX > W / 2);
    return { x: snapX, y: clampedY };
  };

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    // Store initial client pos and initial element pos in ref (avoids stale closure)
    dragRef.current = {
      offsetX: clientX - pos.x,
      offsetY: clientY - pos.y,
      startClientX: clientX,
      startClientY: clientY,
      moved: false,
    };
    setIsDragging(false);

    const onMove = (ev) => {
      const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
      const dist = Math.sqrt(
        Math.pow(cx - dragRef.current.startClientX, 2) +
        Math.pow(cy - dragRef.current.startClientY, 2)
      );
      if (dist > 8) dragRef.current.moved = true;
      if (dragRef.current.moved) {
        setIsDragging(true);
        setPos({ x: cx - dragRef.current.offsetX, y: cy - dragRef.current.offsetY });
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
      if (dragRef.current && dragRef.current.moved) {
        const cx = ev.changedTouches ? ev.changedTouches[0].clientX : ev.clientX;
        const cy = ev.changedTouches ? ev.changedTouches[0].clientY : ev.clientY;
        const finalX = cx - dragRef.current.offsetX;
        const finalY = cy - dragRef.current.offsetY;
        const snapped = snapToEdge(finalX, finalY);
        setPos(snapped);
      } else {
        onClick();
      }
      setIsDragging(false);
      dragRef.current = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
  };

  // Re-snap on window resize
  useEffect(() => {
    const onResize = () => {
      setPos(prev => snapToEdge(prev.x, prev.y));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div
      ref={fabRef}
      className={`chat-fab${isDragging ? ' is-dragging' : ''}${snapRight ? ' snap-right' : ''}`}
      style={{ left: pos.x, top: pos.y, transition: isDragging ? 'none' : 'left 0.28s cubic-bezier(0.34,1.56,0.64,1), top 0.18s ease' }}
      onMouseDown={onPointerDown}
      onTouchStart={onPointerDown}
    >
      <div className="chat-fab-ring">
        <div className="chat-fab-pulse" />
        <span className="chat-fab-icon">🏥</span>
        <div className="chat-fab-badge"><div className="chat-fab-dot" /></div>
      </div>
      <div className="chat-fab-label">MediAssist · Ask Me</div>
    </div>
  );
}


// ─── MAIN APP ──────────────────────────────────────────────────────────────────
export default function MedPulse() {
  const [view, setView] = useState('home');

  // ── App stage & auth ──
  const [appStage, setAppStage]         = useState('landing');
  const [landingExiting, setLandingExiting] = useState(false);
  const [loginUser, setLoginUser]       = useState('');
  const [loginPass, setLoginPass]       = useState('');
  const [loginPosition, setLoginPosition] = useState('Nurse');
  const [loginError, setLoginError]     = useState('');
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [mgmtSection, setMgmtSection]   = useState('portal');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [adminDashTab, setAdminDashTab] = useState('overview'); // overview | patients | management

  // ── Chatbot state ──
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSessions, setChatSessions] = useState([]);
  const [adminChatTab, setAdminChatTab] = useState('sessions'); // sessions | transcript
  const [selectedChatSession, setSelectedChatSession] = useState(null);

  // ── NEW: Response Management ──
  const [responseTemplates, setResponseTemplates] = useState(DEFAULT_TEMPLATES);
  const [replyTarget, setReplyTarget] = useState(null); // review being replied to
  const [replyDraft, setReplyDraft] = useState('');
  const [showTemplateManager, setShowTemplateManager] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  // ── NEW: Category override audit log ──
  const [categoryAuditLog, setCategoryAuditLog] = useState([]);
  const [overrideReason, setOverrideReason] = useState('');
  const [editCategoryTarget, setEditCategoryTarget] = useState(null); // review id
  const [editCategorySelection, setEditCategorySelection] = useState([]);

  // ── NEW: Custom tags ──
  const [customTags, setCustomTags] = useState(['ICU Delay','Pharmacy Shortage','Long Discharge']);
  const [newTagInput, setNewTagInput] = useState('');

  // ── NEW: Analytics tab inside patients ──
  const [patientAnalyticsTab, setPatientAnalyticsTab] = useState('reviews'); // reviews | sentiment | staff | trends | csat | benchmarks
  const [csatData, setCsatData] = useState(SEED_CSAT);

  // ── NEW: Alert simulation ──
  const [alertsSent, setAlertsSent] = useState([]);

  // ── NEW: CSAT survey modal ──
  const [csatModal, setCsatModal] = useState(null); // { trigger, dept, staff }
  const [csatModalRating, setCsatModalRating] = useState(0);
  const [csatModalComment, setCsatModalComment] = useState('');

  // ── NEW: Alert notification settings ──
  const [alertSettings, setAlertSettings] = useState({
    whatsapp: true, sms: true, email: true,
    onOneStar: true, onNegSentiment: true, onLegalRisk: true, onEmergency: true,
    adminPhone: '+1-555-0199', adminEmail: 'admin@scmc-hospital.com',
  });

  // ── NEW: SLA tracker ──
  const [slaBreaches, setSlaBreaches] = useState([]);
  const [showAlertSettings, setShowAlertSettings] = useState(false);

  // ── Patient state ──
  const [reviews, setReviews] = useState(SEED_REVIEWS);
  const [notifSent, setNotifSent] = useState(false);
  const [notifContact, setNotifContact] = useState('');
  const [filterDept, setFilterDept] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [submittedId, setSubmittedId] = useState(null);
  const [escalated, setEscalated] = useState(false);
  const defRatings = {overall:4,wait:4,doc:4,staff:4,clean:4,bill:4};
  const [form, setForm] = useState({dept:'OPD',doctor:'',visitType:'OPD',isAnonymous:false,allowContact:true,contactName:'',contactInfo:'',contactTime:'Morning',ratings:defRatings,labels:[],note:''});
  const [formOpenTime, setFormOpenTime] = useState(null);
  const [botError, setBotError] = useState('');

  // ── Bot detection (honeypot + timing + verification questions) ──
  const [honeypot, setHoneypot] = useState('');
  const VERIFY_QUESTIONS = [
    { q: 'Which of the following is a hospital department?', options: ['Supermarket', 'Cardiology', 'Bookstore', 'Gymnasium'], answer: 'Cardiology' },
    { q: 'What should you do before submitting patient feedback?', options: ['Share on social media', 'Review your experience carefully', 'Ask a friend to fill it', 'Leave all fields blank'], answer: 'Review your experience carefully' },
    { q: 'Which information is typically collected in a medical feedback form?', options: ['Social media handle', 'Department visited', 'Shopping history', 'Exam results'], answer: 'Department visited' },
    { q: 'How long should you wait before submitting feedback after a visit?', options: ['Before the visit', 'At least a few moments to reflect', 'Only after 1 year', 'Never'], answer: 'At least a few moments to reflect' },
  ];
  const [captchaQ] = useState(() => VERIFY_QUESTIONS[Math.floor(Math.random() * VERIFY_QUESTIONS.length)]);
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  // ── Staff state ──
  const [incidents, setIncidents]           = useState(SEED_INCIDENTS);
  const [shiftReports, setShiftReports]     = useState(SEED_SHIFTS);
  const [interdepts, setInterdepts]         = useState(SEED_INTERDEPT);
  const [resources, setResources]           = useState(SEED_RESOURCES);
  const [recognitions, setRecognitions]     = useState(SEED_RECOGNITION);
  const [selfReflections, setSelfReflections] = useState(SEED_SELF_REFLECTIONS);
  const [incidentImage, setIncidentImage]   = useState(null);
  const imageInputRef = useRef(null);
  const [staffTicketFilter, setStaffTicketFilter] = useState('All');

  // ── Staff form states ──
  const [incForm, setIncForm]           = useState({dept:'OPD',shift:'Morning',issueType:OPERATIONAL_ISSUES[0],severity:'Medium',isAnonymous:false,notifySupervisor:false,description:'',category:'operational',allowFollowUp:false,followUpContact:'',followUpTime:'Morning'});
  const defShift = {staffing:3,workload:3,patients:3,systems:3,interdept:3};
  const [shiftForm, setShiftForm]       = useState({dept:'OPD',shift:'Morning',ratings:defShift,friction:'',burnout:5,allowFollowUp:false,followUpContact:'',followUpTime:'Morning'});
  const [interdeptForm, setInterdeptForm] = useState({fromDept:'OPD',toDept:'Radiology',category:'Delay',frequency:'Occasional',description:''});
  const [resourceForm, setResourceForm] = useState({dept:'OPD',type:RESOURCE_TYPES[0],priority:'Medium',description:''});
  const [selfForm, setSelfForm]         = useState({overworked:3,timePerPatient:3,support:'',aggression:false,additionalNotes:''});
  const [recForm, setRecForm]           = useState({nominee:'',dept:'OPD',category:RECOGNITION_CATS[0],message:''});
  const [burnoutVal, setBurnoutVal]     = useState(5);

  // ── Helpers ──
  const go = (v) => { setView(v); };
  const goHome = () => setView('home');

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setIncidentImage(ev.target.result);
    reader.readAsDataURL(file);
  };

  // ── Landing enter ──
  const handleEnterPortal = () => {
    setLandingExiting(true);
    setTimeout(() => setAppStage('role-select'), 500);
  };

  // ── Auth (CSV-based) ──
  const handleLogin = () => {
    const match = CSV_EMPLOYEES.find(u =>
      u.username === loginUser.trim().toLowerCase() &&
      u.password === loginPass.trim() &&
      u.position === loginPosition
    );
    if (match) {
      setLoggedInUser(match);
      setLoginError('');
      setLoginUser(''); setLoginPass('');
      setAppStage('mgmt-home');
      setView('home');
    } else {
      setLoginError('Invalid credentials. Use your email prefix and employee ID.');
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(false);
    setLoggedInUser(null);
    setAppStage('role-select');
    setView('home');
  };

  const isAdmin = loggedInUser?.position === 'Admin';

  // ── Patient helpers ──
  const setRating = (key,val) => setForm(f=>({...f,ratings:{...f.ratings,[key]:val}}));
  const toggleLabel = (l) => setForm(f=>({...f,labels:f.labels.includes(l)?f.labels.filter(x=>x!==l):[...f.labels,l]}));

  // ── Bot detection check ──
  const checkBot = () => {
    // 1. Honeypot check
    if (honeypot.trim() !== '') {
      setBotError('⚠️ Submission flagged as automated. Please reload and try again.');
      return true;
    }
    // 2. Timing check (< 4 seconds)
    if (formOpenTime && (Date.now() - formOpenTime) < 4000) {
      setBotError('⚠️ Please take a moment to review your feedback before submitting.');
      return true;
    }
    // 3. Verification question
    if (captchaAnswer !== captchaQ.answer) {
      setBotError('⚠️ Incorrect answer to the verification question. Please try again.');
      return true;
    }
    return false;
  };

  // ── Patient submit ──
  const submitFeedback = () => {
    if (checkBot()) return;
    const autoCategories = autoCategorizeTags(form.note, form.labels);
    const sentiment = analyzeSentiment(form.note, form.ratings);
    const emotions = detectEmotions(form.note);
    const avgRating = Object.values(form.ratings).reduce((a,b)=>a+b,0)/6;
    const needsEscalation = avgRating <= 2 || escalated || SENTIMENT_KEYWORDS.negative.filter(w=>form.note.toLowerCase().includes(w)).length >= 3;
    const nr = {
      id: Date.now(), ...form,
      status: 'Submitted',
      date: new Date().toISOString().split('T')[0],
      escalated: needsEscalation,
      contactName: form.allowContact ? form.contactName : '',
      contactInfo: form.allowContact ? form.contactInfo : '',
      contactTime: form.allowContact ? form.contactTime : '',
      // NEW fields
      aiCategories: autoCategories,
      manualCategories: null,
      sentiment,
      emotions,
      responded: false,
      responseText: '',
      responseBy: '',
      responseDate: '',
      responseHistory: [],
      customTags: [],
    };
    setReviews(p=>[nr,...p]);
    setSubmittedId(nr.id);
    setView('submitted');
    // Trigger CSAT survey prompt after review submission (appointment completion trigger)
    if (!form.isAnonymous) {
      setTimeout(() => setCsatModal({ trigger: 'Appointment', dept: form.dept, staff: form.doctor || '' }), 1000);
    }
    setEscalated(false);
    setBotError('');
    setCaptchaAnswer('');
    setCaptchaA(Math.floor(Math.random()*9)+1);
    setCaptchaB(Math.floor(Math.random()*9)+1);
    setForm({dept:'OPD',doctor:'',visitType:'OPD',isAnonymous:false,allowContact:true,contactName:'',contactInfo:'',contactTime:'Morning',ratings:defRatings,labels:[],note:''});
    // Simulate alert for critical reviews
    if (needsEscalation) {
      const legalRisk = hasLegalRisk(form.note);
      setAlertsSent(p=>[...p, { id:Date.now(), type:legalRisk?'Legal Risk Review':'Critical Review', dept:form.dept, date:new Date().toISOString().split('T')[0], sent:true, legalRisk }]);
    }
  };

  const updateReviewStatus = (id, s) => {
    setReviews(p => p.map(r => r.id === id ? { ...r, status: s } : r));
    // Trigger CSAT survey when admin resolves a review that has contact info
    if (s === 'Resolved') {
      const review = reviews.find(r => r.id === id);
      if (review && review.allowContact) {
        setTimeout(() => setCsatModal({ trigger: 'Resolution', dept: review.dept, staff: review.doctor || '' }), 300);
      }
    }
  };

  // ── NEW: Response Management ──
  const postReply = (reviewId) => {
    if (!replyDraft.trim()) return;
    setReviews(p=>p.map(r=> r.id===reviewId ? {
      ...r,
      responded: true,
      responseText: replyDraft,
      responseBy: loggedInUser?.name,
      responseDate: new Date().toISOString().split('T')[0],
      status: 'Resolved',
      responseHistory: [...(r.responseHistory||[]), { text: replyDraft, by: loggedInUser?.name, date: new Date().toISOString().split('T')[0] }],
    } : r));
    setReplyTarget(null);
    setReplyDraft('');
  };

  const generateAISuggestion = (review) => {
    const name = review.contactName || 'Valued Patient';
    const dept = review.dept;
    const sentiment = review.sentiment || analyzeSentiment(review.note, review.ratings);
    const template = responseTemplates.find(t => t.enabled && (
      (sentiment === 'Positive' && t.trigger === 'Positive') ||
      (sentiment === 'Negative' && t.trigger === 'Negative') ||
      (review.escalated && t.trigger === 'Escalated') ||
      (sentiment === 'Neutral' && t.trigger === 'Neutral')
    )) || responseTemplates[0];
    return template.body.replace('{name}', name).replace('{dept}', dept);
  };

  const overrideCategories = (reviewId, newCats, reason) => {
    const review = reviews.find(r => r.id === reviewId);
    if (!review) return;
    setCategoryAuditLog(p=>[...p, {
      reviewId,
      original: review.manualCategories || review.aiCategories,
      updated: newCats,
      reason: reason || 'No reason provided',
      timestamp: new Date().toISOString(),
      modifiedBy: loggedInUser?.name,
    }]);
    setReviews(p=>p.map(r=> r.id===reviewId ? {...r, manualCategories: newCats} : r));
  };

  const addCustomTag = (reviewId, tag) => {
    setReviews(p=>p.map(r=> r.id===reviewId ? {...r, customTags: [...(r.customTags||[]), tag]} : r));
  };

  // ── Staff submits ──
  const submitIncident = (category) => {
    const nr = { id:Date.now(), ...incForm, category, status:'Submitted', date:new Date().toISOString().split('T')[0], position:loggedInUser?.position||'Nurse', submittedBy:loggedInUser?.name||'', image:incidentImage };
    setIncidents(p=>[nr,...p]); setIncidentImage(null); go('staff-submitted');
  };
  const submitShift = () => {
    const nr = { id:Date.now(), ...shiftForm, date:new Date().toISOString().split('T')[0], position:loggedInUser?.position||'Nurse', submittedBy:loggedInUser?.name||'' };
    setShiftReports(p=>[nr,...p]); go('staff-submitted');
  };
  const submitInterdept = () => {
    const nr = { id:Date.now(), ...interdeptForm, status:'Submitted', date:new Date().toISOString().split('T')[0], submittedBy:loggedInUser?.name||'' };
    setInterdepts(p=>[nr,...p]); go('staff-submitted');
  };
  const submitResource = () => {
    const nr = { id:Date.now(), ...resourceForm, status:'Submitted', date:new Date().toISOString().split('T')[0], position:loggedInUser?.position||'Nurse', submittedBy:loggedInUser?.name||'' };
    setResources(p=>[nr,...p]); go('staff-submitted');
  };
  const submitRecognition = () => {
    if(!recForm.nominee.trim()) return;
    const nr = { id:Date.now(), ...recForm, date:new Date().toISOString().split('T')[0], nominatedBy:loggedInUser?.name||loggedInUser?.position||'Staff' };
    setRecognitions(p=>[nr,...p]); go('staff-submitted');
  };
  const submitSelfReflection = () => {
    const nr = { id:Date.now(), ...selfForm, burnout:burnoutVal, date:new Date().toISOString().split('T')[0], position:loggedInUser?.position||'Nurse', submittedBy:loggedInUser?.name||'' };
    setSelfReflections(p=>[nr,...p]); go('staff-submitted');
  };
  const updateTicketStatus = (id,s) => setIncidents(p=>p.map(t=>t.id===id?{...t,status:s}:t));
  const updateResourceStatus = (id,s) => setResources(p=>p.map(t=>t.id===id?{...t,status:s}:t));
  const updateInterdeptStatus = (id,s) => setInterdepts(p=>p.map(t=>t.id===id?{...t,status:s}:t));

  // ── Role-based data filters ──
  const myPosition = loggedInUser?.position;
  const myName = loggedInUser?.name;
  const myIncidents     = isAdmin ? incidents     : incidents.filter(i => i.position === myPosition || i.submittedBy === myName);
  const myShifts        = isAdmin ? shiftReports  : shiftReports.filter(s => s.position === myPosition || s.submittedBy === myName);
  const myReflections   = isAdmin ? selfReflections : selfReflections.filter(r => r.position === myPosition || r.submittedBy === myName);
  const myReviews       = isAdmin ? reviews : (myPosition === 'Doctor' ? reviews.filter(r => r.doctor === myName) : []);

  // ── Analytics ──
  const totalAvg = reviews.reduce((a,r)=>a+Object.values(r.ratings).reduce((s,v)=>s+v,0)/6,0);
  const spi = reviews.length>0 ? ((totalAvg/(reviews.length*5))*100).toFixed(1) : 0;
  const escalatedCount = reviews.filter(r=>r.escalated).length;
  const resolvedPct = reviews.length>0 ? ((reviews.filter(r=>r.status==='Resolved').length/reviews.length)*100).toFixed(0) : 0;
  const followUpCount = reviews.filter(r=>r.allowContact && r.contactName).length;
  const criticalTickets = incidents.filter(i=>i.severity==='Critical').length;
  const avgBurnout = shiftReports.length>0 ? (shiftReports.reduce((a,s)=>a+s.burnout,0)/shiftReports.length).toFixed(1) : 0;
  const burnoutAlert = parseFloat(avgBurnout) > 7;
  const deptStats = DEPARTMENTS.map(dept => {
    const dr = reviews.filter(r=>r.dept===dept);
    if(!dr.length) return null;
    const avg = dr.reduce((a,r)=>a+Object.values(r.ratings).reduce((s,v)=>s+v,0)/6,0)/dr.length;
    return {dept,avg:avg.toFixed(1),count:dr.length};
  }).filter(Boolean).sort((a,b)=>b.avg-a.avg);
  const tagFreq = [...POS_TAGS,...NEG_TAGS].map(tag=>({tag,count:reviews.filter(r=>r.labels.includes(tag)).length,pos:POS_TAGS.includes(tag)})).filter(t=>t.count>0).sort((a,b)=>b.count-a.count);
  const filteredReviews = reviews.filter(r=>(filterDept==='All'||r.dept===filterDept)&&(filterStatus==='All'||r.status===filterStatus));
  const staffIncidents = myIncidents.filter(i=>(staffTicketFilter==='All'||i.category===staffTicketFilter||i.severity===staffTicketFilter));
  const topIssues = [...OPERATIONAL_ISSUES,...SAFETY_CATEGORIES].map(issue=>({issue,count:myIncidents.filter(i=>i.issueType===issue).length})).filter(t=>t.count>0).sort((a,b)=>b.count-a.count).slice(0,5);
  const deptBurnout = DEPARTMENTS.map(dept=>{
    const dr = shiftReports.filter(s=>s.dept===dept);
    if(!dr.length) return null;
    return {dept,avg:(dr.reduce((a,s)=>a+s.burnout,0)/dr.length).toFixed(1),count:dr.length};
  }).filter(Boolean).sort((a,b)=>b.avg-a.avg);
  const submittedReview = reviews.find(r=>r.id===submittedId);
  const myOpenTickets   = myIncidents.filter(i => i.status !== 'Closed').length;
  const mySolvedTickets = myIncidents.filter(i => i.status === 'Closed' || i.status === 'Action Taken').length;
  const myOpenResources = resources.filter(r => (isAdmin ? true : (r.position === myPosition || r.submittedBy === myName)) && r.status !== 'Closed').length;

  // ── NEW Analytics ──
  // Enrich seed reviews with sentiment/categories if not present
  const enrichedReviews = reviews.map(r => ({
    ...r,
    sentiment: r.sentiment || analyzeSentiment(r.note||'', r.ratings),
    aiCategories: r.aiCategories || autoCategorizeTags(r.note||'', r.labels||[]),
    emotions: r.emotions || detectEmotions(r.note||''),
    customTags: r.customTags || [],
    responded: r.responded || false,
  }));

  const sentimentCounts = {
    Positive: enrichedReviews.filter(r=>r.sentiment==='Positive').length,
    Neutral:  enrichedReviews.filter(r=>r.sentiment==='Neutral').length,
    Negative: enrichedReviews.filter(r=>r.sentiment==='Negative').length,
  };

  const categoryStats = REVIEW_CATEGORIES.map(cat => ({
    cat,
    count: enrichedReviews.filter(r=>(r.manualCategories||r.aiCategories||[]).includes(cat)).length,
  })).filter(c=>c.count>0).sort((a,b)=>b.count-a.count);

  const staffPerformance = CSV_EMPLOYEES.filter(e=>e.position==='Doctor').map(emp => {
    const mentionedReviews = enrichedReviews.filter(r => r.doctor === emp.name);
    const posCount = mentionedReviews.filter(r=>r.sentiment==='Positive').length;
    const negCount = mentionedReviews.filter(r=>r.sentiment==='Negative').length;
    const avgRating = mentionedReviews.length > 0
      ? (mentionedReviews.reduce((a,r)=>a+Object.values(r.ratings).reduce((s,v)=>s+v,0)/6,0)/mentionedReviews.length).toFixed(1)
      : null;
    return { name: emp.name, dept: emp.dept, total: mentionedReviews.length, pos: posCount, neg: negCount, avgRating };
  }).filter(s=>s.total>0).sort((a,b)=>b.total-a.total);

  // Monthly trend (last 6 months simulated from existing reviews)
  const monthlyTrend = (() => {
    const months = ['Sep','Oct','Nov','Dec','Jan','Feb'];
    const base = [3,5,4,7,6,enrichedReviews.length];
    return months.map((m,i)=>({ month: m, count: base[i], avg: (3.2+i*0.2).toFixed(1) }));
  })();

  // CSAT stats
  const csatAvg = csatData.length > 0 ? (csatData.reduce((a,c)=>a+c.rating,0)/csatData.length).toFixed(1) : 0;
  const csatByDept = DEPARTMENTS.map(dept => {
    const items = csatData.filter(c=>c.dept===dept);
    if(!items.length) return null;
    return { dept, avg: (items.reduce((a,c)=>a+c.rating,0)/items.length).toFixed(1), count: items.length };
  }).filter(Boolean).sort((a,b)=>b.avg-a.avg);

  // Competitor comparison
  const myAvgRating = enrichedReviews.length > 0
    ? (enrichedReviews.reduce((a,r)=>a+Object.values(r.ratings).reduce((s,v)=>s+v,0)/6,0)/enrichedReviews.length).toFixed(2)
    : 0;
  const competitorAvg = (COMPETITORS.reduce((a,c)=>a+c.avgRating,0)/COMPETITORS.length).toFixed(2);
  const aboveCompetitor = parseFloat(myAvgRating) >= parseFloat(competitorAvg);

  // Market position calculation
  const allRatings = [...COMPETITORS.map(c=>c.avgRating), parseFloat(myAvgRating)].sort((a,b)=>b-a);
  const myRank = allRatings.indexOf(parseFloat(myAvgRating)) + 1;
  const totalInMarket = allRatings.length;
  const percentile = Math.round(((totalInMarket - myRank) / (totalInMarket - 1)) * 100);
  const marketPosition = percentile >= 75 ? 'Leader' : percentile >= 50 ? 'Above Average' : percentile >= 25 ? 'Average' : 'Below Average';
  const marketPositionColor = { Leader:'#15803d', 'Above Average':'#0369a1', Average:'#d97706', 'Below Average':'#b91c1c' }[marketPosition];

  // Predictive dissatisfaction alerts
  const predictiveAlerts = enrichedReviews
    .map(r => ({ ...r, prediction: predictDissatisfaction(r.note||'', r.ratings), legalRisk: hasLegalRisk(r.note||'') }))
    .filter(r => r.prediction.level !== 'Low' || r.legalRisk)
    .sort((a,b) => b.prediction.score - a.prediction.score)
    .slice(0, 5);

  // SLA breach detection (simulated: reviews older than SLA hours without resolution)
  const slaAlerts = enrichedReviews.filter(r => {
    if (r.status === 'Resolved') return false;
    const cats = r.manualCategories || r.aiCategories || [];
    const slaHrs = cats.map(c => SLA_HOURS[c] || 48).sort((a,b)=>a-b)[0] || 48;
    const daysOld = (new Date() - new Date(r.date)) / (1000 * 3600 * 24);
    return daysOld > slaHrs / 24;
  });

  // Trending complaint categories (top 3 categories in last 30 days)
  const trendingCategories = (() => {
    const counts = {};
    enrichedReviews.forEach(r => {
      (r.manualCategories || r.aiCategories || []).forEach(c => { counts[c] = (counts[c]||0) + 1; });
    });
    return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([cat,count])=>({cat,count}));
  })();

  // Chatbot CSAT
  const chatCsatSessions = chatSessions.filter(s=>s.rating);
  const chatCsatAvg = chatCsatSessions.length ? (chatCsatSessions.reduce((a,s)=>a+s.rating,0)/chatCsatSessions.length).toFixed(1) : '—';
  const emergencyPct = chatSessions.length ? ((chatSessions.filter(s=>s.emergency).length/chatSessions.length)*100).toFixed(0) : 0;

  // Staff performance with CSAT
  const staffPerformanceWithCsat = staffPerformance.map(s => {
    const staffCsat = csatData.filter(c => c.staff === s.name);
    const staffCsatAvg = staffCsat.length ? (staffCsat.reduce((a,c)=>a+c.rating,0)/staffCsat.length).toFixed(1) : null;
    const resolvedReviews = enrichedReviews.filter(r => r.doctor === s.name && r.status === 'Resolved');
    const resolutionRate = s.total > 0 ? Math.round((resolvedReviews.length / s.total) * 100) : 0;
    return { ...s, csatAvg: staffCsatAvg, resolutionRate };
  });

  // CSAT submit handler
  const submitCsatSurvey = () => {
    if (!csatModalRating) return;
    const entry = {
      id: 'c' + Date.now(),
      dept: csatModal?.dept || 'General',
      staff: csatModal?.staff || '',
      rating: csatModalRating,
      comment: csatModalComment,
      date: new Date().toISOString().split('T')[0],
      trigger: csatModal?.trigger || 'Resolution',
    };
    setCsatData(p => [entry, ...p]);
    setCsatModal(null);
    setCsatModalRating(0);
    setCsatModalComment('');
  };

  // ── RENDER ────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{S}</style>

      {/* ════ DRAGGABLE CHAT FAB ════ */}
      {!chatOpen && appStage !== 'landing' && (
        <DraggableFAB onClick={() => setChatOpen(true)} />
      )}

      {/* ════ CHATBOT OVERLAY ════ */}
      {chatOpen && (
        <ChatBot
          onClose={() => setChatOpen(false)}
          onSessionEnd={(session) => {
            setChatSessions(prev => [session, ...prev]);
          }}
        />
      )}

      {/* ════ LANDING PAGE ════ */}
      {appStage === 'landing' && (
        <div className={`landing-screen ${landingExiting ? 'landing-exit' : ''}`}>
          <div className="landing-bg"/>
          <div className="landing-grid"/>
          <div className="landing-orb1"/>
          <div className="landing-orb2"/>
          <div className="landing-logo-wrap">
            <div className="landing-eyebrow">
              <span className="landing-eyebrow-dot"/>
              <span className="landing-eyebrow-txt">Sunrise City Medical Center</span>
            </div>
            <div style={{position:'relative',display:'inline-block',marginBottom:20}}>
              <div className="landing-icon">🏥</div>
              <div className="landing-icon-ring"/>
            </div>
            <div className="landing-title">MedPulse</div>
            <div className="landing-sub">Hospital Intelligence Platform</div>
            <div className="landing-divider"/>
            <div className="landing-tagline">Unified patient experience & staff quality intelligence — precision-built for SCMC.</div>
            <div className="landing-stats">
              <div className="l-stat">
                <div className="l-stat-num">{reviews.length}</div>
                <div className="l-stat-lbl">Reviews</div>
              </div>
              <div className="l-stat">
                <div className="l-stat-num">{spi}%</div>
                <div className="l-stat-lbl">Trust Index</div>
              </div>
              <div className="l-stat">
                <div className="l-stat-num">{incidents.length}</div>
                <div className="l-stat-lbl">Tickets</div>
              </div>
            </div>
            <button className="landing-btn" onClick={handleEnterPortal}>Enter Portal →</button>
            <div className="landing-btn-sub">
              <div className="landing-trust">
                <span>HIPAA Compliant</span>
                <span className="trust-dot"/>
                <span>256-bit Encrypted</span>
                <span className="trust-dot"/>
                <span>ISO 27001</span>
              </div>
            </div>
          </div>
          <div className="landing-version">SCMC · MedPulse v6.0 · 2025</div>
        </div>
      )}

      {/* ════ LOGOUT MODAL ════ */}
      {showLogoutConfirm && (
        <div className="modal-overlay">
          <div className="confirm-modal">
            <div style={{fontSize:40,marginBottom:12}}>👋</div>
            <div className="confirm-title">Log Out?</div>
            <div className="confirm-sub">Are you sure you want to log out of the management portal?</div>
            <div className="confirm-btns">
              <button className="btn-main" style={{background:'var(--rose)',boxShadow:'0 8px 20px rgba(225,29,72,0.25)',flex:1}} onClick={handleLogout}>Yes, Logout</button>
              <button className="btn-ghost" style={{flex:1}} onClick={()=>setShowLogoutConfirm(false)}>Stay Logged In</button>
            </div>
          </div>
        </div>
      )}

      {/* ════ CSAT SURVEY MODAL ════ */}
      {csatModal && (
        <div className="csat-modal-overlay" onClick={e=>{ if(e.target===e.currentTarget) setCsatModal(null); }}>
          <div className="csat-modal-card fade-up">
            <div className="csat-modal-icon">⭐</div>
            <div className="csat-modal-title">How was your experience?</div>
            <div className="csat-modal-sub">
              {csatModal.dept && <><strong>{csatModal.dept}</strong>{csatModal.staff ? ` · ${csatModal.staff}` : ''}<br/></>}
              Your quick rating helps us improve care at SCMC.
            </div>
            <div className="csat-stars">
              {[1,2,3,4,5].map(n=>(
                <span key={n} className={`csat-star ${csatModalRating>=n?'lit':''}`} onClick={()=>setCsatModalRating(n)}>★</span>
              ))}
            </div>
            <textarea
              className="txt-area"
              rows={2}
              placeholder="Optional comment..."
              value={csatModalComment}
              onChange={e=>setCsatModalComment(e.target.value)}
              style={{marginBottom:14,fontSize:12}}
            />
            <div style={{display:'flex',gap:8}}>
              <button className="btn-main" style={{flex:1,padding:'10px'}} onClick={submitCsatSurvey} disabled={!csatModalRating}>
                Submit Rating
              </button>
              <button className="btn-ghost" style={{flex:1,padding:'10px'}} onClick={()=>setCsatModal(null)}>Skip</button>
            </div>
            <div style={{fontSize:10,color:'var(--muted)',marginTop:10}}>🔒 Your response is anonymous and HIPAA-protected</div>
          </div>
        </div>
      )}

      {/* ════ ROLE SELECTION ════ */}
      {appStage==='role-select' && (
        <div className="role-screen fade-up">
          <div className="role-header">
            <div className="role-header-badge">🏥 SCMC Portal</div>
            <h1>How can we<br/>help you today?</h1>
            <p className="role-header-sub">Select your portal to continue</p>
          </div>
          <div className="role-cards">
            <div className="role-card patient-role" onClick={()=>{ setAppStage('patient-home'); setView('home'); }}>
              <div className="role-card-icon">🏥</div>
              <div className="role-card-body">
                <div className="role-card-title">Patient</div>
                <div className="role-card-desc">Submit feedback, track your review status, and request follow-up care</div>
              </div>
              <div className="role-card-arrow">›</div>
            </div>
            <div className="role-card mgmt-role" onClick={()=>setAppStage('login')}>
              <div className="role-card-icon">🔐</div>
              <div className="role-card-body">
                <div className="role-card-title">Management & Staff</div>
                <div className="role-card-desc">Portal access, analytics, incident tickets, and operational intelligence</div>
              </div>
              <div className="role-card-arrow">›</div>
            </div>
          </div>
          <div className="role-footer" style={{marginTop:24}}>
            <div className="role-footer-pills">
              <span className="role-trust-pill">🔒 HIPAA Compliant</span>
              <span className="trust-dot"/>
              <span className="role-trust-pill">🛡️ End-to-end Encrypted</span>
              <span className="trust-dot"/>
              <span className="role-trust-pill">⚕️ ISO 27001</span>
            </div>
          </div>
        </div>
      )}

      {/* ════ MANAGEMENT LOGIN (CSV-based) ════ */}
      {appStage==='login' && (
        <div className="login-screen fade-up">
          <div className="login-card">
            <div className="login-logo">🔐</div>
            <div className="login-title">Staff Login</div>
            <div className="login-sub">Secure access · SCMC Management Portal</div>
            {loginError && (
              <div className="login-error">
                <span>⚠️</span> {loginError}
              </div>
            )}
            <div className="login-field">
              <label className="login-label">📧 Email Prefix</label>
              <div className="login-input-wrap">
                <input
                  className="txt-input staff-focus"
                  placeholder="e.g. amanda.collins"
                  value={loginUser}
                  onChange={e=>{setLoginUser(e.target.value);setLoginError('');}}
                  onKeyDown={e=>e.key==='Enter'&&handleLogin()}
                />
              </div>
            </div>
            <div className="login-field">
              <label className="login-label">🔑 Employee ID</label>
              <input
                className="txt-input staff-focus"
                type="password"
                placeholder="e.g. SCMC001"
                value={loginPass}
                onChange={e=>{setLoginPass(e.target.value);setLoginError('');}}
                onKeyDown={e=>e.key==='Enter'&&handleLogin()}
              />
            </div>
            <div className="login-field">
              <label className="login-label">👤 Position</label>
              <select
                className="native-sel"
                value={loginPosition}
                onChange={e=>{setLoginPosition(e.target.value);setLoginError('');}}
              >
                {POSITIONS.map(p=><option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="login-divider"/>
            <button className="btn-main btn-staff" onClick={handleLogin} style={{marginBottom:10}}>Sign In →</button>
            <button className="btn-ghost" onClick={()=>{setAppStage('role-select');setLoginError('');setLoginUser('');setLoginPass('');}}>← Back to Portal Select</button>
            <div className="login-hint">
              🔑 Use your <strong>SCMC email prefix</strong> (before @scmc-hospital.com) as username and your <strong>Employee ID</strong> as password. Contact HR if you've forgotten your credentials.
            </div>
          </div>
        </div>
      )}

      {/* ════ MANAGEMENT HOME ════ */}
      {appStage==='mgmt-home' && view==='home' && (
        <div className="wrap fade-up">
          <div className="mgmt-home-wrap" style={{width:'100%',maxWidth:560}}>
            {/* Top Bar */}
            <div className="app-topbar" style={{marginBottom:16,borderRadius:'var(--r-lg)'}}>
              <div className="app-topbar-logo">
                <div className="app-topbar-icon" style={{background:'linear-gradient(135deg,var(--staff-2),var(--staff))'}}>🔐</div>
                <span className="app-topbar-name">MedPulse</span>
                <span className="app-topbar-badge staff-badge">Staff</span>
              </div>
              <div className="app-topbar-user">
                <div className="app-topbar-avatar">{loggedInUser?.name?.[0]}</div>
                <span className="app-topbar-uname">{loggedInUser?.name?.split(' ').slice(-1)[0]}</span>
              </div>
            </div>
            {/* Hero */}
            <div className="mgmt-hero" style={{width:'100%'}}>
              <div className="mgmt-hero-bg"/>
              <div style={{position:'relative',zIndex:1}}>
                <div className="mgmt-hero-eyebrow">Management Portal</div>
                <div className="mgmt-hero-name">Welcome, {loggedInUser?.name}</div>
                <div className="mgmt-hero-role">{loggedInUser?.position} · {loggedInUser?.dept}</div>
              </div>
            </div>
            {/* Burnout alert */}
            {burnoutAlert && isAdmin && (
              <div className="critical-banner" style={{width:'100%',marginBottom:10,borderRadius:'var(--r-lg)',padding:'12px 16px',background:'var(--rose-dim)',border:'1.5px solid #fca5a5'}}>
                <div style={{fontWeight:700,color:'var(--rose)',fontSize:13,fontFamily:'Inter,sans-serif'}}>🔥 Burnout Alert — HR Attention Required</div>
                <div style={{fontSize:12,color:'#be123c',marginTop:2,fontFamily:'Inter,sans-serif'}}>Average burnout index is {avgBurnout}/10 across all staff reports.</div>
              </div>
            )}
            {/* Stats */}
            <div className="mgmt-stat-row" style={{width:'100%'}}>
              <div className="mgmt-stat-card">
                <div className="mgmt-stat-num" style={{color:'var(--staff-2)'}}>{myIncidents.length}</div>
                <div className="mgmt-stat-lbl">My Tickets</div>
              </div>
              <div className="mgmt-stat-card">
                <div className="mgmt-stat-num" style={{color:'var(--rose)'}}>{myIncidents.filter(i=>i.severity==='Critical').length}</div>
                <div className="mgmt-stat-lbl">Critical</div>
              </div>
              <div className="mgmt-stat-card">
                <div className="mgmt-stat-num" style={{color:burnoutAlert?'var(--rose)':'var(--green)'}}>{avgBurnout}</div>
                <div className="mgmt-stat-lbl">Burnout Avg</div>
              </div>
            </div>
            {/* Tabs */}
            <div className="mgmt-tabs" style={{width:'100%'}}>
              <div className={`mgmt-tab ${mgmtSection==='portal'?'active':''}`} onClick={()=>setMgmtSection('portal')}>⚙️ Portal</div>
              <div className={`mgmt-tab ${mgmtSection==='dashboard'?'active':''}`} onClick={()=>setMgmtSection('dashboard')}>📊 Dashboard</div>
            </div>
            {/* Module grid */}
            {mgmtSection==='portal' && (
              <div className="module-grid" style={{width:'100%'}}>
                <div className="module-card mc-orange" onClick={()=>go('incident-op')}>
                  <div className="module-icon">⚠️</div>
                  <div className="module-title">Operational Issue</div>
                  <div className="module-sub">Queue, delays, equipment</div>
                </div>
                <div className="module-card mc-rose" onClick={()=>go('incident-safety')}>
                  <div className="module-icon">🔒</div>
                  <div className="module-title">Safety Report</div>
                  <div className="module-sub">Anonymous safety alerts</div>
                  {incidents.filter(i=>i.category==='safety'&&i.status==='Submitted').length>0 && (
                    <div className="module-badge">🔴 {incidents.filter(i=>i.category==='safety'&&i.status==='Submitted').length} new</div>
                  )}
                </div>
                <div className="module-card mc-sky" onClick={()=>go('shift-feedback')}>
                  <div className="module-icon">🕐</div>
                  <div className="module-title">Shift Feedback</div>
                  <div className="module-sub">End-of-shift report</div>
                </div>
                <div className="module-card mc-violet" onClick={()=>go('interdept')}>
                  <div className="module-icon">🔗</div>
                  <div className="module-title">Inter-dept</div>
                  <div className="module-sub">Cross-department issues</div>
                </div>
                <div className="module-card mc-amber" onClick={()=>go('resources')}>
                  <div className="module-icon">🛠️</div>
                  <div className="module-title">Resource Request</div>
                  <div className="module-sub">Equipment, staff, training</div>
                </div>
                <div className="module-card mc-green" onClick={()=>go('recognition')}>
                  <div className="module-icon">🏆</div>
                  <div className="module-title">Recognise Colleague</div>
                  <div className="module-sub">Nominate a team hero</div>
                </div>
              </div>
            )}
            {mgmtSection==='dashboard' && (
              <div style={{width:'100%',display:'flex',flexDirection:'column',gap:10}}>
                <div className="module-card mc-ink" style={{maxWidth:'100%'}} onClick={()=>go('self-reflect')}>
                  <div className="module-icon">🧠</div>
                  <div className="module-title">Self Reflection</div>
                  <div className="module-sub">Monthly staff self-evaluation — confidential</div>
                </div>
                <div className="module-card mc-staff" style={{maxWidth:'100%'}} onClick={()=>go('staff-admin')}>
                  <div className="module-icon">📊</div>
                  <div className="module-title">{isAdmin ? 'Full Analytics Dashboard' : 'My Analytics Dashboard'}</div>
                  <div className="module-sub">
                    {isAdmin
                      ? 'Patient reviews, staff tickets, burnout trends, hospital-wide insights'
                      : 'Your tickets, self-reflections, complaints, and requirement status'}
                  </div>
                </div>
              </div>
            )}
            <button className="btn-ghost" style={{marginTop:16,width:'100%'}} onClick={()=>setShowLogoutConfirm(true)}>🚪 Sign Out</button>
          </div>
        </div>
      )}

      {/* ════ PATIENT HOME ════ */}
      {appStage==='patient-home' && view==='home' && (
        <div className="fade-up patient-home-wrap">
          {/* Top Bar */}
          <div className="app-topbar" style={{marginBottom:16,borderRadius:'var(--r-lg)'}}>
            <div className="app-topbar-logo">
              <div className="app-topbar-icon">🏥</div>
              <span className="app-topbar-name">MedPulse</span>
              <span className="app-topbar-badge">Patient</span>
            </div>
          </div>
          {/* Hero Banner */}
          <div className="patient-hero" style={{width:'100%'}}>
            <div className="patient-hero-bg"/>
            <div className="patient-hero-bg2"/>
            <div style={{position:'relative',zIndex:1}}>
              <div className="patient-hero-eyebrow">Patient Portal</div>
              <div className="patient-hero-title">Good to see<br/>you at SCMC</div>
              <div className="patient-hero-sub">Sunrise City Medical Center</div>
              <div className="patient-hero-badge">
                <span className="patient-hero-dot"/>
                Services Open Now
              </div>
            </div>
          </div>
          {/* Stats */}
          <div className="stat-row" style={{width:'100%'}}>
            <div className="stat-card">
              <div className="stat-card-icon">📝</div>
              <div className="stat-card-num">{reviews.length}</div>
              <div className="stat-card-lbl">Reviews</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-icon">⭐</div>
              <div className="stat-card-num green">{spi}%</div>
              <div className="stat-card-lbl">Trust Index</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-icon">✅</div>
              <div className="stat-card-num amber">{resolvedPct}%</div>
              <div className="stat-card-lbl">Resolved</div>
            </div>
          </div>
          {/* Action List */}
          <div className="action-list" style={{width:'100%'}}>
            <div className="action-item primary-action" onClick={()=>{setFormOpenTime(Date.now());go('form');}}>
              <div className="action-item-icon">📝</div>
              <div className="action-item-body">
                <div className="action-item-title">Submit Feedback</div>
                <div className="action-item-sub">Rate your visit, doctors & care quality</div>
              </div>
              <div className="action-item-arrow">›</div>
            </div>
            <div className="action-item" onClick={()=>go('my-reviews')}>
              <div className="action-item-icon">📋</div>
              <div className="action-item-body">
                <div className="action-item-title">Track My Feedback</div>
                <div className="action-item-sub">View status & hospital responses</div>
              </div>
              <div className="action-item-arrow">›</div>
            </div>
            <div className="action-item" onClick={()=>go('notify')}>
              <div className="action-item-icon">📲</div>
              <div className="action-item-body">
                <div className="action-item-title">Request Feedback Link</div>
                <div className="action-item-sub">Get a link sent to your phone or email</div>
              </div>
              <div className="action-item-arrow">›</div>
            </div>
          </div>
          <button className="btn-ghost" style={{width:'100%',marginTop:4}} onClick={()=>setAppStage('role-select')}>← Switch Portal</button>
        </div>
      )}

      <div className="wrap">

        {/* ════ PATIENT: FORM ════ */}
        {view==='form' && (
          <div className="card fade-up">
            <button className="back-btn" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:26,marginBottom:4}}>Patient Feedback</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Secure · Encrypted · Trusted</p>

            {/* Honeypot (hidden from humans, filled by bots) */}
            <div className="honeypot" aria-hidden="true">
              <input tabIndex="-1" autoComplete="off" value={honeypot} onChange={e=>setHoneypot(e.target.value)} name="website"/>
            </div>

            <div className="scroll-area">
              <span className="sec-lbl" style={{marginTop:14}}>Privacy Settings</span>
              <Toggle label="Submit Anonymously" sub="Hide your identity from hospital staff" value={form.isAnonymous} onChange={v=>setForm(f=>({...f,isAnonymous:v}))}/>
              <Toggle
                label="Allow Follow-up Contact"
                sub="Hospital may reach out for more details"
                value={form.allowContact}
                onChange={v=>setForm(f=>({...f,allowContact:v}))}
              />
              {form.allowContact && (
                <FollowUpPanel
                  contactName={form.contactName}
                  contactInfo={form.contactInfo}
                  contactTime={form.contactTime}
                  onChange={(field, val) => setForm(f=>({...f,[field]:val}))}
                />
              )}
              <span className="sec-lbl">Department & Visit</span>
              <select className="native-sel" style={{marginBottom:9}} value={form.dept} onChange={e=>setForm(f=>({...f,dept:e.target.value,doctor:''}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              {DOCTORS[form.dept]?.length>0 && (
                <select className="native-sel" style={{marginBottom:9}} value={form.doctor} onChange={e=>setForm(f=>({...f,doctor:e.target.value}))}>
                  <option value="">Select Doctor (optional)</option>
                  {DOCTORS[form.dept].map(d=><option key={d}>{d}</option>)}
                </select>
              )}
              <div className="sel-row">
                {VISIT_TYPES.map(v=><div key={v} className={`sel-chip ${form.visitType===v?'active':''}`} onClick={()=>setForm(f=>({...f,visitType:v}))}>{v}</div>)}
              </div>
              <span className="sec-lbl">Rate Your Experience</span>
              {DIMENSIONS.map(dim=><RatingRow key={dim.key} dim={dim} value={form.ratings[dim.key]} onChange={v=>setRating(dim.key,v)}/>)}
              {form.ratings.overall<=2 && (
                <div className="esc-banner">
                  <div className="esc-title">🚨 We're Sorry About Your Experience</div>
                  <div className="esc-sub">Would you like to escalate this directly to hospital management?</div>
                  <button className="btn-sm" style={{background:escalated?'var(--green)':'var(--rose)',color:'white'}} onClick={()=>setEscalated(!escalated)}>
                    {escalated?'✅ Escalation Requested':'Escalate to Management'}
                  </button>
                </div>
              )}
              <span className="sec-lbl">Quick Highlights</span>
              <div style={{marginBottom:5,fontSize:11,fontWeight:700,color:'var(--green)',textTransform:'uppercase',letterSpacing:1}}>Positive</div>
              <div className="sel-row" style={{marginBottom:9}}>
                {POS_TAGS.map(t=><div key={t} className={`sel-chip ${form.labels.includes(t)?'pos-active':''}`} onClick={()=>toggleLabel(t)}>+ {t}</div>)}
              </div>
              <div style={{marginBottom:5,fontSize:11,fontWeight:700,color:'var(--rose)',textTransform:'uppercase',letterSpacing:1}}>Negative</div>
              <div className="sel-row" style={{marginBottom:9}}>
                {NEG_TAGS.map(t=><div key={t} className={`sel-chip ${form.labels.includes(t)?'neg-active':''}`} onClick={()=>toggleLabel(t)}>− {t}</div>)}
              </div>
              <span className="sec-lbl">Additional Comments</span>
              <textarea className="txt-area" rows={4} placeholder="Share more about your visit..." value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))}/>

              {/* Identity Verification */}
              <span className="sec-lbl">Identity Verification</span>
              <div className="captcha-box">
                <div className="captcha-title">🛡️ Verification Required</div>
                <div style={{fontSize:13,color:'#78350f',marginBottom:12,fontWeight:600}}>{captchaQ.q}</div>
                <div style={{display:'flex',flexDirection:'column',gap:7}}>
                  {captchaQ.options.map(opt => (
                    <div
                      key={opt}
                      onClick={() => { setCaptchaAnswer(opt); setBotError(''); }}
                      style={{
                        padding:'10px 14px',
                        borderRadius:12,
                        border: `1.5px solid ${captchaAnswer === opt ? '#d97706' : '#fde68a'}`,
                        background: captchaAnswer === opt ? '#fef3c7' : 'white',
                        color: captchaAnswer === opt ? '#92400e' : '#78350f',
                        fontSize:13,
                        fontWeight: captchaAnswer === opt ? 700 : 500,
                        cursor:'pointer',
                        transition:'all 0.15s',
                        display:'flex',
                        alignItems:'center',
                        gap:8,
                      }}
                    >
                      <span style={{width:16,height:16,borderRadius:'50%',border:`2px solid ${captchaAnswer===opt?'#d97706':'#fbbf24'}`,background:captchaAnswer===opt?'#d97706':'transparent',flexShrink:0,display:'inline-block'}}/>
                      {opt}
                    </div>
                  ))}
                </div>
              </div>
              {botError && <div className="login-error" style={{marginTop:6}}>{botError}</div>}

              <button className="btn-main" style={{marginTop:14}} onClick={submitFeedback}>
                {form.isAnonymous?'🔒 Submit Anonymously':'✅ Submit Feedback'}
              </button>
            </div>
          </div>
        )}

        {/* ════ PATIENT: SUBMITTED ════ */}
        {view==='submitted' && submittedReview && (
          <div className="card fade-up" style={{textAlign:'center'}}>
            <div style={{fontSize:52,marginBottom:14}}>{submittedReview.escalated?'🚨':'✅'}</div>
            <h2 style={{fontSize:24,marginBottom:6}}>{submittedReview.isAnonymous?'Anonymous Feedback Secured':'Feedback Received!'}</h2>
            <p style={{color:'var(--muted)',fontSize:13,marginBottom:20}}>{submittedReview.escalated?'Your concern has been escalated to hospital management.':'Thank you for helping us improve patient care.'}</p>
            <div className="info-box" style={{marginBottom:18,textAlign:'left'}}>
              <div className="sec-lbl" style={{marginTop:0}}>Review Status Tracker</div>
              <StatusTracker status="Submitted" flow={STATUS_FLOW}/>
              {submittedReview.allowContact && submittedReview.contactName && (
                <div style={{marginTop:10,fontSize:12,color:'var(--muted)'}}>
                  📞 We'll follow up with <strong>{submittedReview.contactName}</strong> during <strong>{submittedReview.contactTime}</strong> hours.
                </div>
              )}
              <p style={{fontSize:11,color:'var(--muted)',marginTop:10,textAlign:'center'}}>Track your feedback from "Track My Feedback"</p>
            </div>
            <button className="btn-main" onClick={goHome}>Return Home</button>
          </div>
        )}

        {/* ════ PATIENT: MY REVIEWS ════ */}
        {view==='my-reviews' && (
          <div className="card card-wide fade-up">
            <button className="back-btn" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>My Feedback</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:16}}>Track the status of your submitted reviews</p>
            <div className="scroll-area">
              {reviews.filter(r=>!r.isAnonymous).length===0
                ? <p style={{color:'var(--muted)',textAlign:'center',padding:30}}>No public reviews yet.</p>
                : reviews.filter(r=>!r.isAnonymous).map(r=><ReviewCard key={r.id} review={r}/>)
              }
            </div>
          </div>
        )}

        {/* ════ PATIENT: NOTIFY ════ */}
        {view==='notify' && (
          <div className="card fade-up">
            <button className="back-btn" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Post-Discharge Feedback</h2>
            <p style={{color:'var(--muted)',fontSize:13,marginBottom:16}}>Receive a secure feedback link 24 hours after discharge.</p>
            <div className="notif-card">
              <div className="notif-title">📲 Request Feedback Link</div>
              <div className="notif-sub">One-time secure link sent after your visit.</div>
              <input className="txt-input" style={{marginBottom:9,border:'1px solid #86efac'}} placeholder="📱 Mobile number or email" value={notifContact} onChange={e=>setNotifContact(e.target.value)}/>
              <select className="native-sel" style={{marginBottom:10,border:'1px solid #86efac'}}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              {!notifSent
                ? <button className="btn-sm" style={{background:'var(--green)',color:'white'}} onClick={()=>{if(notifContact)setNotifSent(true);}}>Send Feedback Link</button>
                : <div style={{background:'#15803d',color:'white',borderRadius:12,padding:'10px 14px',fontSize:13,fontWeight:700}}>✅ Link scheduled for 24hrs post-discharge</div>
              }
            </div>
          </div>
        )}

        {/* ════ STAFF: OPERATIONAL INCIDENT ════ */}
        {view==='incident-op' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Operational Issue Report</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Report queues, delays, system failures</p>
            <div className="scroll-area">
              <span className="sec-lbl" style={{marginTop:14}}>Privacy</span>
              <Toggle label="Submit Anonymously" sub="Your identity will be protected" value={incForm.isAnonymous} onChange={v=>setIncForm(f=>({...f,isAnonymous:v}))} staff/>
              <Toggle label="Notify Supervisor Immediately" sub="Supervisor will receive an alert" value={incForm.notifySupervisor} onChange={v=>setIncForm(f=>({...f,notifySupervisor:v}))} staff/>
              <Toggle
                label="Allow Follow-up Contact"
                sub="Hospital may contact you for more details"
                value={incForm.allowFollowUp}
                onChange={v=>setIncForm(f=>({...f,allowFollowUp:v}))}
                staff
              />
              {incForm.allowFollowUp && (
                <FollowUpPanel
                  contactName={incForm.followUpContact}
                  contactInfo=""
                  contactTime={incForm.followUpTime}
                  onChange={(field,val)=>setIncForm(f=>({...f, followUpContact: field==='contactName'?val:f.followUpContact, followUpTime: field==='contactTime'?val:f.followUpTime}))}
                  staff
                />
              )}
              <span className="sec-lbl">Department & Shift</span>
              <select className="native-sel" style={{marginBottom:9}} value={incForm.dept} onChange={e=>setIncForm(f=>({...f,dept:e.target.value}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Morning','Evening','Night'].map(s=><div key={s} className={`sel-chip ${incForm.shift===s?'staff-active':''}`} onClick={()=>setIncForm(f=>({...f,shift:s}))}>{s}</div>)}
              </div>
              <span className="sec-lbl">Issue Type</span>
              <select className="native-sel" style={{marginBottom:9}} value={incForm.issueType} onChange={e=>setIncForm(f=>({...f,issueType:e.target.value}))}>
                {OPERATIONAL_ISSUES.map(i=><option key={i}>{i}</option>)}
              </select>
              <span className="sec-lbl">Severity Level</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Low','Medium','High','Critical'].map(s=>(
                  <div key={s} className="sel-chip" style={{borderColor:incForm.severity===s?SEVERITY_COLORS[s]:'var(--border)',background:incForm.severity===s?SEVERITY_COLORS[s]+'20':'var(--bg)',color:incForm.severity===s?SEVERITY_COLORS[s]:'var(--muted)'}} onClick={()=>setIncForm(f=>({...f,severity:s}))}>{s}</div>
                ))}
              </div>
              <span className="sec-lbl">Description *</span>
              <textarea className="txt-area" rows={4} placeholder="Describe the issue in detail..." value={incForm.description} onChange={e=>setIncForm(f=>({...f,description:e.target.value}))}/>
              <span className="sec-lbl">Attach Image (Optional)</span>
              <input type="file" accept="image/*" ref={imageInputRef} style={{display:'none'}} onChange={handleImageUpload}/>
              {!incidentImage ? (
                <div className="img-upload-zone" onClick={()=>imageInputRef.current?.click()}>
                  <div style={{fontSize:28,marginBottom:6}}>📷</div>
                  <div style={{fontSize:13,fontWeight:700,color:'var(--muted)'}}>Tap to attach a photo</div>
                  <div style={{fontSize:11,color:'var(--muted)',marginTop:3}}>JPG, PNG supported</div>
                </div>
              ) : (
                <div>
                  <img src={incidentImage} alt="Preview" className="img-preview"/>
                  <div style={{display:'flex',gap:8,marginTop:8}}>
                    <button className="btn-sm" style={{background:'var(--bg)',color:'var(--muted)',border:'1px solid var(--border)',flex:1}} onClick={()=>imageInputRef.current?.click()}>Replace</button>
                    <button className="btn-sm" style={{background:'#fff1f2',color:'var(--rose)',border:'1px solid #fecdd3',flex:1}} onClick={()=>setIncidentImage(null)}>Remove</button>
                  </div>
                </div>
              )}
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={()=>submitIncident('operational')}>Submit Report</button>
            </div>
          </div>
        )}

        {/* ════ STAFF: SAFETY REPORT ════ */}
        {view==='incident-safety' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Anonymous Safety Report</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Confidential · Protected · Important</p>
            <div className="scroll-area">
              <div className="alert-banner" style={{marginTop:14}}>
                <div style={{fontWeight:700,color:'#92400e',fontSize:13}}>🛡️ Your safety is protected</div>
                <div style={{fontSize:12,color:'#78350f',marginTop:3}}>Reports are encrypted. Anonymity is guaranteed when enabled.</div>
              </div>
              <span className="sec-lbl">Privacy</span>
              <Toggle label="Submit Anonymously" sub="Strongly recommended for sensitive reports" value={incForm.isAnonymous} onChange={v=>setIncForm(f=>({...f,isAnonymous:v}))} staff/>
              <Toggle label="Notify Supervisor Immediately" sub="For urgent safety concerns" value={incForm.notifySupervisor} onChange={v=>setIncForm(f=>({...f,notifySupervisor:v}))} staff/>
              <Toggle
                label="Allow Follow-up Contact"
                sub="Allow a designated officer to contact you"
                value={incForm.allowFollowUp}
                onChange={v=>setIncForm(f=>({...f,allowFollowUp:v}))}
                staff
              />
              {incForm.allowFollowUp && (
                <FollowUpPanel
                  contactName={incForm.followUpContact}
                  contactInfo=""
                  contactTime={incForm.followUpTime}
                  onChange={(field,val)=>setIncForm(f=>({...f, followUpContact: field==='contactName'?val:f.followUpContact, followUpTime: field==='contactTime'?val:f.followUpTime}))}
                  staff
                />
              )}
              <span className="sec-lbl">Department & Shift</span>
              <select className="native-sel" style={{marginBottom:9}} value={incForm.dept} onChange={e=>setIncForm(f=>({...f,dept:e.target.value}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Morning','Evening','Night'].map(s=><div key={s} className={`sel-chip ${incForm.shift===s?'staff-active':''}`} onClick={()=>setIncForm(f=>({...f,shift:s}))}>{s}</div>)}
              </div>
              <span className="sec-lbl">Safety Category</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {SAFETY_CATEGORIES.map(c=><div key={c} className={`sel-chip ${incForm.issueType===c?'neg-active':''}`} onClick={()=>setIncForm(f=>({...f,issueType:c}))}>{c}</div>)}
              </div>
              <span className="sec-lbl">Severity</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Low','Medium','High','Critical'].map(s=>(
                  <div key={s} className="sel-chip" style={{borderColor:incForm.severity===s?SEVERITY_COLORS[s]:'var(--border)',background:incForm.severity===s?SEVERITY_COLORS[s]+'20':'var(--bg)',color:incForm.severity===s?SEVERITY_COLORS[s]:'var(--muted)'}} onClick={()=>setIncForm(f=>({...f,severity:s}))}>{s}</div>
                ))}
              </div>
              <span className="sec-lbl">Description *</span>
              <textarea className="txt-area" rows={5} placeholder="Describe what you observed or experienced..." value={incForm.description} onChange={e=>setIncForm(f=>({...f,description:e.target.value}))}/>
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={()=>submitIncident('safety')}>Submit Safety Report</button>
            </div>
          </div>
        )}

        {/* ════ STAFF: SHIFT FEEDBACK ════ */}
        {view==='shift-feedback' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>End-of-Shift Feedback</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Quick structured shift report</p>
            <div className="scroll-area">
              <Toggle
                label="Allow Follow-up Contact"
                sub="Supervisor may contact you to discuss this report"
                value={shiftForm.allowFollowUp}
                onChange={v=>setShiftForm(f=>({...f,allowFollowUp:v}))}
                staff
              />
              {shiftForm.allowFollowUp && (
                <FollowUpPanel
                  contactName={shiftForm.followUpContact}
                  contactInfo=""
                  contactTime={shiftForm.followUpTime}
                  onChange={(field,val)=>setShiftForm(f=>({...f, followUpContact: field==='contactName'?val:f.followUpContact, followUpTime: field==='contactTime'?val:f.followUpTime}))}
                  staff
                />
              )}
              <span className="sec-lbl" style={{marginTop:14}}>Department & Shift</span>
              <select className="native-sel" style={{marginBottom:9}} value={shiftForm.dept} onChange={e=>setShiftForm(f=>({...f,dept:e.target.value}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Morning','Evening','Night'].map(s=><div key={s} className={`sel-chip ${shiftForm.shift===s?'staff-active':''}`} onClick={()=>setShiftForm(f=>({...f,shift:s}))}>{s}</div>)}
              </div>
              <span className="sec-lbl">Shift Ratings</span>
              {SHIFT_DIMS.map(dim=>(
                <RatingRow key={dim.key} dim={dim} value={shiftForm.ratings[dim.key]} onChange={v=>setShiftForm(f=>({...f,ratings:{...f.ratings,[dim.key]:v}}))} staff/>
              ))}
              <span className="sec-lbl">Burnout Indicator</span>
              <div style={{marginBottom:4,fontSize:12,fontWeight:600,color:'var(--muted)'}}>🧠 How mentally exhausted do you feel? <span style={{fontFamily:'Playfair Display',fontSize:20,color:shiftForm.burnout>7?'var(--rose)':'var(--staff)'}}> {shiftForm.burnout}/10</span></div>
              <div className="burnout-track"/>
              <div className="burnout-thumb-wrap">
                <input type="range" className="burnout-range" min={1} max={10} value={shiftForm.burnout} onChange={e=>setShiftForm(f=>({...f,burnout:parseInt(e.target.value)}))}/>
              </div>
              {shiftForm.burnout>7 && <div style={{fontSize:12,color:'var(--rose)',fontWeight:700,marginTop:6}}>⚠️ High burnout detected — HR will be alerted.</div>}
              <span className="sec-lbl">What caused the most friction today?</span>
              <textarea className="txt-area" rows={3} placeholder="Describe any friction points, delays, or challenges..." value={shiftForm.friction} onChange={e=>setShiftForm(f=>({...f,friction:e.target.value}))}/>
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={submitShift}>Submit Shift Report</button>
            </div>
          </div>
        )}

        {/* ════ STAFF: INTER-DEPT ════ */}
        {view==='interdept' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Inter-Department Feedback</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Report cross-department coordination issues</p>
            <div className="scroll-area">
              <span className="sec-lbl" style={{marginTop:14}}>Reporting Department</span>
              <select className="native-sel" style={{marginBottom:9}} value={interdeptForm.fromDept} onChange={e=>setInterdeptForm(f=>({...f,fromDept:e.target.value}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <span className="sec-lbl">Issue With (Target Department)</span>
              <select className="native-sel" style={{marginBottom:9}} value={interdeptForm.toDept} onChange={e=>setInterdeptForm(f=>({...f,toDept:e.target.value}))}>
                {DEPARTMENTS.filter(d=>d!==interdeptForm.fromDept).map(d=><option key={d}>{d}</option>)}
              </select>
              <span className="sec-lbl">Issue Category</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Delay','Miscommunication','System Failure','Staff Shortage','Process Gap'].map(c=><div key={c} className={`sel-chip ${interdeptForm.category===c?'staff-active':''}`} onClick={()=>setInterdeptForm(f=>({...f,category:c}))}>{c}</div>)}
              </div>
              <span className="sec-lbl">Frequency</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Rare','Occasional','Frequent','Always'].map(fr=><div key={fr} className={`sel-chip ${interdeptForm.frequency===fr?'staff-active':''}`} onClick={()=>setInterdeptForm(f=>({...f,frequency:fr}))}>{fr}</div>)}
              </div>
              <span className="sec-lbl">Description</span>
              <textarea className="txt-area" rows={4} placeholder={`Describe how ${interdeptForm.toDept} is affecting ${interdeptForm.fromDept}...`} value={interdeptForm.description} onChange={e=>setInterdeptForm(f=>({...f,description:e.target.value}))}/>
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={submitInterdept}>Submit Feedback</button>
            </div>
          </div>
        )}

        {/* ════ STAFF: RESOURCE REQUEST ════ */}
        {view==='resources' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Resource Request</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Request equipment, staff, or training</p>
            <div className="scroll-area">
              <span className="sec-lbl" style={{marginTop:14}}>Department</span>
              <select className="native-sel" style={{marginBottom:9}} value={resourceForm.dept} onChange={e=>setResourceForm(f=>({...f,dept:e.target.value}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <span className="sec-lbl">Request Type</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {RESOURCE_TYPES.map(t=><div key={t} className={`sel-chip ${resourceForm.type===t?'staff-active':''}`} onClick={()=>setResourceForm(f=>({...f,type:t}))}>{t}</div>)}
              </div>
              <span className="sec-lbl">Priority</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {['Low','Medium','High','Critical'].map(s=>(
                  <div key={s} className="sel-chip" style={{borderColor:resourceForm.priority===s?SEVERITY_COLORS[s]:'var(--border)',background:resourceForm.priority===s?SEVERITY_COLORS[s]+'20':'var(--bg)',color:resourceForm.priority===s?SEVERITY_COLORS[s]:'var(--muted)'}} onClick={()=>setResourceForm(f=>({...f,priority:s}))}>{s}</div>
                ))}
              </div>
              <span className="sec-lbl">Description</span>
              <textarea className="txt-area" rows={4} placeholder="Describe what you need and why..." value={resourceForm.description} onChange={e=>setResourceForm(f=>({...f,description:e.target.value}))}/>
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={submitResource}>Submit Request</button>
            </div>
          </div>
        )}

        {/* ════ STAFF: SELF-REFLECTION ════ */}
        {view==='self-reflect' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Monthly Self-Reflection</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Confidential · Helps HR support you better</p>
            <div className="scroll-area">
              <div className="info-box" style={{marginTop:14,marginBottom:4}}>
                <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>Your responses are confidential</div>
                <div style={{fontSize:12,color:'var(--muted)',lineHeight:1.6}}>This helps HR identify patterns and improve working conditions — not evaluate individuals.</div>
              </div>
              {[
                {key:'overworked',label:'Did you feel overworked this month?',icon:'😓'},
                {key:'timePerPatient',label:'Did you have enough time per patient?',icon:'⏰'},
              ].map(q=>(
                <div key={q.key}>
                  <span className="sec-lbl">{q.icon} {q.label}</span>
                  <div className="rating-pips">
                    {[1,2,3,4,5].map(n=>(
                      <div key={n} className={`pip ${selfForm[q.key]===n?'staff-on':''}`} onClick={()=>setSelfForm(f=>({...f,[q.key]:n}))}>
                        {['Never','Rarely','Sometimes','Often','Always'][n-1]}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <span className="sec-lbl">🤝 What support do you need?</span>
              <textarea className="txt-area" rows={3} placeholder="Training, mental health support, better equipment..." value={selfForm.support} onChange={e=>setSelfForm(f=>({...f,support:e.target.value}))}/>
              <span className="sec-lbl" style={{marginTop:14}}>😤 Did you face aggression from patients or visitors?</span>
              <Toggle label="Yes, I experienced patient aggression" sub="This will be flagged to HR confidentially" value={selfForm.aggression} onChange={v=>setSelfForm(f=>({...f,aggression:v}))} staff/>
              <span className="sec-lbl">🧠 Burnout Level This Month</span>
              <div style={{marginBottom:4,fontSize:12,fontWeight:600,color:'var(--muted)'}}>Mental exhaustion score: <span style={{fontFamily:'Playfair Display',fontSize:20,color:burnoutVal>7?'var(--rose)':'var(--staff)'}}>{burnoutVal}/10</span></div>
              <div className="burnout-track"/>
              <div className="burnout-thumb-wrap">
                <input type="range" className="burnout-range" min={1} max={10} value={burnoutVal} onChange={e=>setBurnoutVal(parseInt(e.target.value))}/>
              </div>
              {burnoutVal>7 && <div style={{fontSize:12,color:'var(--rose)',fontWeight:700,marginTop:6}}>⚠️ High burnout — HR will be notified confidentially.</div>}
              <span className="sec-lbl">📝 Additional Notes</span>
              <textarea className="txt-area" rows={3} placeholder="Anything else you'd like HR to know..." value={selfForm.additionalNotes} onChange={e=>setSelfForm(f=>({...f,additionalNotes:e.target.value}))}/>
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={submitSelfReflection}>Submit Self-Reflection</button>
            </div>
          </div>
        )}

        {/* ════ STAFF: RECOGNITION ════ */}
        {view==='recognition' && (
          <div className="card fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>
            <h2 style={{fontSize:24,marginBottom:4}}>Recognise a Colleague</h2>
            <p style={{color:'var(--muted)',fontSize:12,marginBottom:4}}>Build a culture of appreciation 🏆</p>
            <div className="scroll-area">
              <span className="sec-lbl" style={{marginTop:14}}>Nominee Name</span>
              <input className="txt-input" style={{marginBottom:9}} placeholder="e.g. Grace Miller, Dr. Hassan Ali..." value={recForm.nominee} onChange={e=>setRecForm(f=>({...f,nominee:e.target.value}))}/>
              <span className="sec-lbl">Their Department</span>
              <select className="native-sel" style={{marginBottom:9}} value={recForm.dept} onChange={e=>setRecForm(f=>({...f,dept:e.target.value}))}>
                {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
              </select>
              <span className="sec-lbl">Recognition Category</span>
              <div className="sel-row" style={{marginBottom:4}}>
                {RECOGNITION_CATS.map(c=><div key={c} className={`sel-chip ${recForm.category===c?'staff-active':''}`} onClick={()=>setRecForm(f=>({...f,category:c}))}>{c}</div>)}
              </div>
              <span className="sec-lbl">Why do they deserve recognition?</span>
              <textarea className="txt-area" rows={4} placeholder="Share a specific moment or behaviour that stood out..." value={recForm.message} onChange={e=>setRecForm(f=>({...f,message:e.target.value}))}/>
              <button className="btn-main btn-staff" style={{marginTop:16}} onClick={submitRecognition}>🏆 Submit Nomination</button>
              {recognitions.length>0 && (
                <>
                  <div className="divider"/>
                  <div className="sec-lbl" style={{marginTop:0}}>Recent Recognitions</div>
                  {recognitions.map(r=>(
                    <div key={r.id} className="rec-card">
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                        <div>
                          <div style={{fontWeight:700,fontSize:14}}>🏆 {r.nominee}</div>
                          <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{r.dept} · {r.date}</div>
                        </div>
                        <div style={{background:'#fef3c7',color:'#92400e',padding:'3px 10px',borderRadius:40,fontSize:10,fontWeight:700}}>{r.category}</div>
                      </div>
                      {r.message && <div className="rev-note" style={{borderLeftColor:'#fde68a'}}>"{r.message}"</div>}
                      <div style={{fontSize:11,color:'var(--muted)',marginTop:6}}>Nominated by {r.nominatedBy}</div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        )}

        {/* ════ STAFF: SUBMITTED ════ */}
        {view==='staff-submitted' && (
          <div className="card fade-up" style={{textAlign:'center'}}>
            <div style={{fontSize:52,marginBottom:14}}>✅</div>
            <h2 style={{fontSize:24,marginBottom:6}}>Report Submitted</h2>
            <p style={{color:'var(--muted)',fontSize:13,marginBottom:20}}>Your report has been securely logged and is now under review.</p>
            <div className="info-box" style={{marginBottom:18,textAlign:'left'}}>
              <div className="sec-lbl" style={{marginTop:0}}>Ticket Status Tracker</div>
              <StatusTracker status="Submitted" flow={TICKET_FLOW} staff/>
              <p style={{fontSize:11,color:'var(--muted)',marginTop:10,textAlign:'center'}}>Track your tickets from the Dashboard</p>
            </div>
            <button className="btn-main btn-staff" onClick={goHome}>Return Home</button>
          </div>
        )}

        {/* ════ ANALYTICS DASHBOARD (Role-based) ════ */}
        {view==='staff-admin' && (
          <div className="card card-wide fade-up">
            <button className="back-btn staff" onClick={goHome}>← BACK</button>

            {/* Admin: full hospital dashboard with segregated tabs */}
            {isAdmin ? (
              <>
                <h2 style={{fontSize:22,marginBottom:8}}>Hospital Analytics Dashboard</h2>
                <p style={{color:'var(--muted)',fontSize:12,marginBottom:16}}>Sunrise City Medical Center · Full View</p>

                {burnoutAlert && (
                  <div className="critical-banner esc-banner" style={{marginBottom:14}}>
                    <div className="esc-title">🔥 Burnout Alert Active</div>
                    <div style={{fontSize:12,color:'#be123c'}}>Average burnout is {avgBurnout}/10. Immediate HR intervention recommended.</div>
                  </div>
                )}

                {/* Quick overview metrics */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:9,marginBottom:16}}>
                  <div style={{background:'linear-gradient(135deg,#eff6ff,#dbeafe)',border:'1px solid #93c5fd',borderRadius:16,padding:'14px',textAlign:'center'}}>
                    <div style={{fontFamily:'Playfair Display',fontSize:24,color:'#1d4ed8'}}>{reviews.length}</div>
                    <div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase',marginTop:2}}>Patient Reviews</div>
                  </div>
                  <div style={{background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',border:'1px solid #c4b5fd',borderRadius:16,padding:'14px',textAlign:'center'}}>
                    <div style={{fontFamily:'Playfair Display',fontSize:24,color:'#5b21b6'}}>{incidents.length}</div>
                    <div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase',marginTop:2}}>Staff Tickets</div>
                  </div>
                  <div style={{background:burnoutAlert?'linear-gradient(135deg,#fff1f2,#ffe4e6)':'linear-gradient(135deg,#f0fdf4,#dcfce7)',border:`1px solid ${burnoutAlert?'#fecdd3':'#86efac'}`,borderRadius:16,padding:'14px',textAlign:'center'}}>
                    <div style={{fontFamily:'Playfair Display',fontSize:24,color:burnoutAlert?'var(--rose)':'var(--green)'}}>{avgBurnout}</div>
                    <div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase',marginTop:2}}>Avg Burnout</div>
                  </div>
                </div>

                {/* SEGREGATED DASHBOARD TABS */}
                <div className="dash-tabs">
                  <div className={`dash-tab dt-ink ${adminDashTab==='overview'?'active':''}`} onClick={()=>setAdminDashTab('overview')}>📈 Overview</div>
                  <div className={`dash-tab dt-sky ${adminDashTab==='patients'?'active':''}`} onClick={()=>setAdminDashTab('patients')}>🏥 Reviews & Analytics</div>
                  <div className={`dash-tab dt-staff ${adminDashTab==='management'?'active':''}`} onClick={()=>setAdminDashTab('management')}>⚙️ Operations</div>
                  <div className={`dash-tab ${adminDashTab==='chatlog'?'active':''}`} style={{background:adminDashTab==='chatlog'?'#0284c7':''}} onClick={()=>setAdminDashTab('chatlog')}>🤖 AI Chats {chatSessions.length>0&&<span style={{background:'#e11d48',color:'white',borderRadius:20,padding:'1px 7px',fontSize:10,marginLeft:4}}>{chatSessions.length}</span>}</div>
                </div>

                {/* ── OVERVIEW TAB ── */}
                {adminDashTab==='overview' && (
                  <>
                    <div className="section-banner patient">
                      <div style={{fontWeight:800,fontSize:13,color:'#1e40af',marginBottom:8}}>🏥 Patient Experience Summary</div>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:8}}>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--sky)'}}>{spi}%</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Trust Index</div></div>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--rose)'}}>{escalatedCount}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Escalated</div></div>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--green)'}}>{resolvedPct}%</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Resolved</div></div>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'#0369a1'}}>{followUpCount}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Follow-ups</div></div>
                      </div>
                    </div>
                    <div className="section-banner mgmt">
                      <div style={{fontWeight:800,fontSize:13,color:'#4c1d95',marginBottom:8}}>⚙️ Operations Summary</div>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:8}}>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--staff)'}}>{incidents.length}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Total Tickets</div></div>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--rose)'}}>{criticalTickets}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Critical</div></div>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--amber)'}}>{resources.filter(r=>r.status!=='Closed').length}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Open Requests</div></div>
                        <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:20,color:'var(--green)'}}>{incidents.filter(i=>i.status==='Closed').length}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Closed</div></div>
                      </div>
                    </div>
                    {/* MediAssist AI Chat Summary */}
                    {chatSessions.length > 0 && (
                      <div style={{background:'linear-gradient(135deg,#f8faff,#eff6ff)',border:'1.5px solid #bfdbfe',borderRadius:16,padding:'14px 16px',marginBottom:14}}>
                        <div style={{fontWeight:800,fontSize:12,color:'#1e40af',marginBottom:8,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                          <span>🤖 MediAssist AI Chat Summary</span>
                          <span style={{fontSize:10,fontWeight:600,color:'#64748b',cursor:'pointer'}} onClick={()=>setAdminDashTab('chatlog')}>View all →</span>
                        </div>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr 1fr',gap:8}}>
                          <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:18,color:'#0284c7'}}>{chatSessions.length}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Sessions</div></div>
                          <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:18,color:'#dc2626'}}>{chatSessions.filter(s=>s.emergency).length}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Emergencies</div></div>
                          <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:18,color:'var(--staff)'}}>{chatSessions.filter(s=>s.escalated).length}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Escalated</div></div>
                          <div style={{textAlign:'center'}}><div style={{fontFamily:'Playfair Display',fontSize:18,color:'var(--green)'}}>{chatSessions.filter(s=>s.rating).length>0?(chatSessions.filter(s=>s.rating).reduce((a,s)=>a+s.rating,0)/chatSessions.filter(s=>s.rating).length).toFixed(1):'—'}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Avg Rating</div></div>
                        </div>
                      </div>
                    )}

                    {/* Dept performance top 5 */}
                    {deptStats.length>0 && (
                      <>
                        <div className="sec-lbl">Department Ratings</div>
                        <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                          {deptStats.slice(0,5).map((d,i)=>(
                            <div key={d.dept} className="dept-row">
                              <div style={{fontSize:12,fontWeight:700,color:'var(--muted)',width:18}}>#{i+1}</div>
                              <div style={{fontSize:13,fontWeight:700,flex:1,paddingLeft:8}}>{d.dept}</div>
                              <div className="dept-bar-wrap"><div className="dept-bar-fill" style={{width:`${(d.avg/5)*100}%`}}/></div>
                              <div style={{fontSize:13,fontWeight:700,color:'var(--sky)',minWidth:30}}>{d.avg}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* ── Early Warning Dashboard ── */}
                    {trendingCategories.length > 0 && (
                      <div className="early-warning-card">
                        <div className="ew-title">
                          <span>⚠️</span> Early Warning · Trending Complaint Categories
                        </div>
                        {trendingCategories.map((t,i)=>(
                          <div key={t.cat} className="ew-row">
                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                              <div style={{fontSize:11,fontWeight:700,color:'var(--muted)',width:14}}>#{i+1}</div>
                              <span className="ew-cat">{t.cat}</span>
                            </div>
                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                              <div style={{width:60,height:5,borderRadius:4,background:'#fed7aa',overflow:'hidden'}}>
                                <div style={{width:`${(t.count/enrichedReviews.length)*100}%`,height:'100%',background:'#f97316'}}/>
                              </div>
                              <span className="ew-count">{t.count} reviews</span>
                            </div>
                          </div>
                        ))}
                        <div style={{fontSize:10,color:'#92400e',marginTop:8,fontStyle:'italic'}}>
                          🔍 These categories are generating the most feedback — review SLA status below.
                        </div>
                      </div>
                    )}

                    {/* ── SLA Breach Tracker ── */}
                    {slaAlerts.length > 0 && (
                      <>
                        <div className="sec-lbl" style={{color:'var(--rose)'}}>⏰ SLA Breach Alerts ({slaAlerts.length})</div>
                        <div style={{background:'linear-gradient(135deg,#fff1f2,#ffe4e6)',border:'1.5px solid #fca5a5',borderRadius:16,padding:'4px 14px',marginBottom:14}}>
                          {slaAlerts.slice(0,5).map(r=>{
                            const cats = r.manualCategories || r.aiCategories || [];
                            const slaHrs = cats.map(c=>SLA_HOURS[c]||48).sort((a,b)=>a-b)[0]||48;
                            const daysOld = ((new Date()-new Date(r.date))/(1000*3600*24)).toFixed(1);
                            return (
                              <div key={r.id} className="dept-row">
                                <div style={{flex:1}}>
                                  <div style={{fontSize:12,fontWeight:700,color:'var(--rose)'}}>{r.dept} · {cats[0]||'General'}</div>
                                  <div style={{fontSize:10,color:'var(--muted)',marginTop:1}}>{r.date} · {r.status} · {daysOld} days old</div>
                                </div>
                                <span className="sla-badge sla-breach">
                                  SLA {slaHrs}h Breached
                                </span>
                              </div>
                            );
                          })}
                          {slaAlerts.length > 5 && (
                            <div style={{fontSize:11,color:'var(--rose)',padding:'8px 0',textAlign:'center',fontWeight:700}}>
                              +{slaAlerts.length-5} more SLA breaches · View in Reviews tab
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* ── Predictive Dissatisfaction Alerts ── */}
                    {predictiveAlerts.length > 0 && (
                      <>
                        <div className="sec-lbl">🔮 Predictive Dissatisfaction Alerts</div>
                        <div style={{fontSize:11,color:'var(--muted)',marginBottom:8}}>Reviews flagged as high-risk before they escalate further.</div>
                        {predictiveAlerts.map(r=>(
                          <div key={r.id} className="predict-card">
                            <div>
                              <span className={`predict-risk-badge ${r.legalRisk?'predict-risk-legal':r.prediction.level==='High'?'predict-risk-high':'predict-risk-medium'}`}>
                                {r.legalRisk ? '⚖️ Legal Risk' : r.prediction.label}
                              </span>
                            </div>
                            <div style={{flex:1}}>
                              <div style={{fontSize:12,fontWeight:700,color:'var(--ink)'}}>{r.dept} · {r.visitType}</div>
                              <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{r.date} · ⭐{r.ratings?.overall}/5</div>
                              {r.note && (
                                <div style={{fontSize:11,color:'var(--ink-2)',marginTop:4,lineHeight:1.5}}>
                                  "{r.note.substring(0,90)}{r.note.length>90?'…':''}"
                                </div>
                              )}
                              {r.legalRisk && (
                                <div style={{fontSize:10,color:'#7c3aed',fontWeight:700,marginTop:4}}>
                                  ⚠️ Legal risk keywords detected — escalate immediately
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </>
                    )}

                    {/* ── Market Position Quick View ── */}
                    {enrichedReviews.length > 0 && (
                      <div style={{background:'linear-gradient(135deg,#eff6ff,#dbeafe)',border:'1.5px solid #93c5fd',borderRadius:16,padding:'12px 14px',marginBottom:14,display:'flex',alignItems:'center',gap:12,cursor:'pointer'}} onClick={()=>{ setAdminDashTab('patients'); setPatientAnalyticsTab('benchmarks'); }}>
                        <div style={{fontSize:28}}>{marketPosition==='Leader'?'🏆':marketPosition==='Above Average'?'📈':'📊'}</div>
                        <div style={{flex:1}}>
                          <div style={{fontWeight:800,fontSize:12,color:marketPositionColor}}>Market Position: {marketPosition}</div>
                          <div style={{fontSize:11,color:'#3b82f6',marginTop:2}}>Ranked #{myRank} of {totalInMarket} · {percentile}th percentile — Tap to view full benchmark</div>
                        </div>
                        <div style={{fontSize:20,fontWeight:800,fontFamily:'Playfair Display',color:marketPositionColor}}>{myAvgRating}★</div>
                      </div>
                    )}
                  </>
                )}

                {/* ── PATIENT REVIEWS TAB ── */}
                {adminDashTab==='patients' && (
                  <>
                    <div className="spi-box">
                      <div className="spi-num">{spi}%</div>
                      <div className="spi-lbl">Patient Satisfaction Index</div>
                    </div>
                    <div className="metric-grid">
                      <div className="metric-box"><div className="metric-val">{enrichedReviews.length}</div><div className="metric-lbl">Total Reviews</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--rose)'}}>{escalatedCount}</div><div className="metric-lbl">Escalated</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--green)'}}>{resolvedPct}%</div><div className="metric-lbl">Resolved</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'#0369a1'}}>{enrichedReviews.filter(r=>r.responded).length}</div><div className="metric-lbl">Responded</div></div>
                    </div>

                    {/* Sub-tabs */}
                    <div className="analytics-sub-tabs">
                      {[
                        {key:'reviews',   label:'📋 Reviews'},
                        {key:'sentiment', label:'🧠 Sentiment'},
                        {key:'staff',     label:'👩‍⚕️ Staff'},
                        {key:'trends',    label:'📈 Trends'},
                        {key:'csat',      label:'⭐ CSAT'},
                        {key:'benchmarks',label:'🏆 Benchmark'},
                        {key:'templates', label:'✉️ Templates'},
                      ].map(t=>(
                        <div key={t.key} className={`analytics-sub-tab ${patientAnalyticsTab===t.key?'active':''}`} onClick={()=>setPatientAnalyticsTab(t.key)}>{t.label}</div>
                      ))}
                    </div>

                    {/* ── REVIEWS sub-tab ── */}
                    {patientAnalyticsTab==='reviews' && (
                      <>
                        {/* Escalation alerts */}
                        {enrichedReviews.filter(r=>r.escalated&&r.status!=='Resolved').length > 0 && (
                          <div className="esc-banner" style={{marginBottom:14}}>
                            <div className="esc-title">🚨 {enrichedReviews.filter(r=>r.escalated&&r.status!=='Resolved').length} Escalations Require Attention</div>
                            <div style={{fontSize:12,color:'#be123c'}}>These reviews need immediate response from management.</div>
                          </div>
                        )}

                        {/* Custom tag filter */}
                        {customTags.length > 0 && (
                          <div style={{marginBottom:10}}>
                            <div style={{fontSize:11,fontWeight:700,color:'var(--muted)',marginBottom:6,textTransform:'uppercase',letterSpacing:1}}>Filter by Custom Tag</div>
                            <div className="sel-row">
                              {customTags.map(t=>(
                                <div key={t} className="cat-pill custom" style={{cursor:'pointer'}}>{t}</div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Add custom tag */}
                        <div style={{display:'flex',gap:8,marginBottom:14}}>
                          <input className="txt-input" style={{flex:1,fontSize:12,padding:'8px 12px'}} placeholder="+ Add custom tag (e.g. ICU Delay)" value={newTagInput} onChange={e=>setNewTagInput(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter'&&newTagInput.trim()){ setCustomTags(p=>[...p.filter(t=>t!==newTagInput.trim()),newTagInput.trim()]); setNewTagInput(''); }}}/>
                          <button className="btn-reply" style={{padding:'8px 14px',fontSize:11}} onClick={()=>{ if(newTagInput.trim()){ setCustomTags(p=>[...p.filter(t=>t!==newTagInput.trim()),newTagInput.trim()]); setNewTagInput(''); }}}>Add Tag</button>
                        </div>

                        {/* Follow-up contacts */}
                        {followUpCount > 0 && (
                          <>
                            <div className="sec-lbl">📞 Follow-up Contact List</div>
                            <div style={{background:'linear-gradient(135deg,#f0f9ff,#e0f2fe)',border:'1.5px solid #bae6fd',borderRadius:16,padding:'4px 14px',marginBottom:14}}>
                              {enrichedReviews.filter(r=>r.allowContact&&r.contactName).map(r=>(
                                <div key={r.id} className="dept-row">
                                  <div style={{flex:1}}>
                                    <div style={{fontSize:13,fontWeight:700}}>{r.contactName}</div>
                                    <div style={{fontSize:11,color:'var(--muted)'}}>{r.contactInfo} · {r.dept} · {r.visitType}</div>
                                  </div>
                                  <div style={{textAlign:'right'}}>
                                    <div className="contact-info-chip">{r.contactTime}</div>
                                    <div style={{fontSize:11,color:'var(--muted)',marginTop:3}}>{r.date}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}

                        {/* All Patient Reviews */}
                        <div className="sec-lbl">All Patient Reviews</div>
                        <div className="filter-tabs">
                          {['All',...DEPARTMENTS.filter(d=>enrichedReviews.find(r=>r.dept===d))].map(d=><div key={d} className={`filter-tab ${filterDept===d?'active':''}`} onClick={()=>setFilterDept(d)}>{d}</div>)}
                        </div>
                        <div className="filter-tabs">
                          {['All',...STATUS_FLOW].map(s=><div key={s} className={`filter-tab ${filterStatus===s?'active':''}`} onClick={()=>setFilterStatus(s)}>{s}</div>)}
                        </div>
                        <div className="scroll-area" style={{maxHeight:'60vh'}}>
                          {filteredReviews.length===0
                            ? <p style={{color:'var(--muted)',textAlign:'center',padding:20}}>No reviews match filter.</p>
                            : filteredReviews.map(r=>{
                              const enriched = enrichedReviews.find(e=>e.id===r.id)||r;
                              const cats = enriched.manualCategories || enriched.aiCategories || [];
                              const isManual = !!enriched.manualCategories;
                              return (
                                <div key={r.id} className="rev-card">
                                  <ReviewCard review={r} onStatusChange={updateReviewStatus}/>
                                  {/* Sentiment & categories */}
                                  <div style={{marginTop:8,display:'flex',flexWrap:'wrap',alignItems:'center',gap:6}}>
                                    {/* Auto-priority badge */}
                                    {(() => {
                                      const priority = assignAutoPriority(enriched);
                                      if (priority.level === 'Low') return null;
                                      return <span style={{background:priority.bg,color:priority.color,border:`1px solid ${priority.border}`,borderRadius:40,padding:'2px 9px',fontSize:10,fontWeight:700}}>🎯 {priority.level} Priority</span>;
                                    })()}
                                    <span className={`sent-badge ${enriched.sentiment==='Positive'?'sent-pos':enriched.sentiment==='Negative'?'sent-neg':'sent-neu'}`}>
                                      {enriched.sentiment==='Positive'?'😊':enriched.sentiment==='Negative'?'😟':'😐'} {enriched.sentiment||'Neutral'}
                                    </span>
                                    {(enriched.emotions||[]).map(em=>(
                                      <span key={em} className="emotion-tag">{em==='Anger'?'😠':em==='Frustration'?'😤':em==='Gratitude'?'🙏':'😰'} {em}</span>
                                    ))}
                                    {hasLegalRisk(enriched.note||'') && (
                                      <span style={{background:'#4c1d95',color:'white',borderRadius:40,padding:'2px 8px',fontSize:10,fontWeight:700}}>⚖️ Legal Risk</span>
                                    )}
                                    {/* SLA badge */}
                                    {(() => {
                                      const cats = enriched.manualCategories || enriched.aiCategories || [];
                                      const slaHrs = cats.map(c=>SLA_HOURS[c]||48).sort((a,b)=>a-b)[0]||48;
                                      const daysOld = (new Date()-new Date(enriched.date))/(1000*3600*24);
                                      const hoursOld = daysOld * 24;
                                      if (enriched.status==='Resolved') return <span className="sla-badge sla-ok">✓ SLA Met</span>;
                                      if (hoursOld > slaHrs) return <span className="sla-badge sla-breach">⏰ SLA {slaHrs}h Breached</span>;
                                      if (hoursOld > slaHrs * 0.75) return <span className="sla-badge sla-warn">⚠️ SLA Warning</span>;
                                      return null;
                                    })()}
                                  </div>
                                  <div style={{marginTop:6,display:'flex',flexWrap:'wrap',alignItems:'center',gap:4}}>
                                    <span style={{fontSize:10,color:'var(--muted)',fontWeight:700,marginRight:4}}>{isManual?'✏️ Manual:':'🤖 AI:'}  </span>
                                    {cats.map(c=><span key={c} className={`cat-pill ${isManual?'manual':'ai'}`}>{c}</span>)}
                                    {(enriched.customTags||[]).map(t=><span key={t} className="cat-pill custom">{t}</span>)}
                                  </div>
                                  {/* Admin actions */}
                                  {isAdmin && (
                                    <div style={{marginTop:10,display:'flex',gap:8,flexWrap:'wrap'}}>
                                      {!enriched.responded && (
                                        <button className="btn-reply" onClick={()=>{ setReplyTarget(r.id); setReplyDraft(generateAISuggestion(enriched)); }}>💬 Reply</button>
                                      )}
                                      {enriched.responded && (
                                        <div style={{background:'#f0fdf4',border:'1px solid #86efac',borderRadius:10,padding:'6px 12px',fontSize:11,color:'#15803d',fontWeight:700}}>✅ Responded by {enriched.responseBy}</div>
                                      )}
                                      <button className="btn-reply-ghost" onClick={()=>{
                                        if (editCategoryTarget === r.id) { setEditCategoryTarget(null); setOverrideReason(''); }
                                        else { setEditCategoryTarget(r.id); setEditCategorySelection(cats); setOverrideReason(''); }
                                      }}>✏️ {editCategoryTarget===r.id?'Close Editor':'Edit Categories'}</button>
                                      <button className="btn-reply-ghost" style={{fontSize:10}} onClick={()=>{
                                        const tag = prompt('Enter custom tag:');
                                        if(tag&&tag.trim()) addCustomTag(r.id, tag.trim());
                                      }}>🏷️ Add Tag</button>
                                    </div>
                                  )}
                                  {/* Inline Category Editor */}
                                  {isAdmin && editCategoryTarget === r.id && (
                                    <div style={{marginTop:10,background:'#f5f3ff',border:'1.5px solid #c4b5fd',borderRadius:14,padding:'12px'}}>
                                      <div style={{fontSize:11,fontWeight:800,color:'#4c1d95',marginBottom:8}}>✏️ Edit Categories · Toggle to add/remove</div>
                                      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:10}}>
                                        {REVIEW_CATEGORIES.map(cat=>(
                                          <div key={cat}
                                            style={{
                                              borderRadius:40, padding:'4px 12px', fontSize:11, fontWeight:700, cursor:'pointer',
                                              background: editCategorySelection.includes(cat) ? '#6d28d9' : '#ede9fe',
                                              color: editCategorySelection.includes(cat) ? 'white' : '#6d28d9',
                                              border: `1.5px solid ${editCategorySelection.includes(cat)?'#6d28d9':'#c4b5fd'}`,
                                              transition:'all 0.15s',
                                            }}
                                            onClick={()=>setEditCategorySelection(p=>p.includes(cat)?p.filter(c=>c!==cat):[...p,cat])}
                                          >{cat}</div>
                                        ))}
                                      </div>
                                      <input
                                        className="txt-input"
                                        style={{fontSize:12,padding:'7px 10px',marginBottom:8,border:'1px solid #c4b5fd'}}
                                        placeholder="Reason for override (optional)"
                                        value={overrideReason}
                                        onChange={e=>setOverrideReason(e.target.value)}
                                      />
                                      <div style={{display:'flex',gap:8}}>
                                        <button className="btn-reply" style={{fontSize:11,padding:'7px 14px'}} onClick={()=>{
                                          overrideCategories(r.id, editCategorySelection, overrideReason);
                                          setEditCategoryTarget(null); setOverrideReason('');
                                        }}>Save Override</button>
                                        <button className="btn-reply-ghost" style={{fontSize:11,padding:'7px 12px'}} onClick={()=>{setEditCategoryTarget(null); setOverrideReason('');}}>Cancel</button>
                                      </div>
                                    </div>
                                  )}
                                  {/* Reply panel */}
                                  {replyTarget === r.id && (
                                    <div className="reply-panel">
                                      <div className="reply-panel-title">✉️ Compose Response</div>
                                      <div className="ai-suggestion-box">
                                        <span className="ai-badge">🤖 AI Suggested</span>
                                        <div style={{fontSize:11,color:'var(--muted)',marginBottom:6}}>Edit below or use as-is:</div>
                                      </div>
                                      <textarea className="txt-area" rows={4} value={replyDraft} onChange={e=>setReplyDraft(e.target.value)} style={{marginBottom:8,border:'1.5px solid #c4b5fd'}}/>
                                      <div className="reply-actions">
                                        <button className="btn-reply" onClick={()=>postReply(r.id)}>Send Response →</button>
                                        <button className="btn-reply-ghost" onClick={()=>{setReplyTarget(null);setReplyDraft('');}}>Cancel</button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          }
                        </div>

                        {/* Tag frequency */}
                        {tagFreq.length>0 && (
                          <>
                            <div className="divider"/>
                            <div className="sec-lbl" style={{marginTop:0}}>Patient Feedback Tags</div>
                            <div className="sel-row" style={{marginBottom:16}}>
                              {tagFreq.map(t=><div key={t.tag} style={{background:t.pos?'#05966915':'#e11d4812',color:t.pos?'#047857':'#be123c',border:`1px solid ${t.pos?'#05966940':'#e11d4840'}`,borderRadius:40,padding:'4px 11px',fontSize:11,fontWeight:700}}>{t.tag} <span style={{opacity:0.7}}>({t.count})</span></div>)}
                            </div>
                          </>
                        )}

                        {/* Dept stats */}
                        {deptStats.length>0 && (
                          <>
                            <div className="divider"/>
                            <div className="sec-lbl" style={{marginTop:0}}>Department Performance</div>
                            <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                              {deptStats.map((d,i)=>(
                                <div key={d.dept} className="dept-row">
                                  <div style={{fontSize:12,fontWeight:700,color:'var(--muted)',width:18}}>#{i+1}</div>
                                  <div style={{fontSize:13,fontWeight:700,flex:1,paddingLeft:8}}>{d.dept}</div>
                                  <div className="dept-bar-wrap"><div className="dept-bar-fill" style={{width:`${(d.avg/5)*100}%`}}/></div>
                                  <div style={{fontSize:13,fontWeight:700,color:'var(--sky)',minWidth:30}}>{d.avg}</div>
                                  <div style={{fontSize:11,color:'var(--muted)',marginLeft:8}}>{d.count} reviews</div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}

                        {/* Category breakdown */}
                        {categoryStats.length > 0 && (
                          <>
                            <div className="divider"/>
                            <div className="sec-lbl" style={{marginTop:0}}>🤖 AI Category Breakdown</div>
                            <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                              {categoryStats.map((c,i)=>(
                                <div key={c.cat} className="dept-row">
                                  <div style={{fontSize:13,fontWeight:700,flex:1}}>{c.cat}</div>
                                  <div className="dept-bar-wrap"><div className="dept-bar-fill" style={{width:`${(c.count/enrichedReviews.length)*100}%`,background:'linear-gradient(90deg,#6d28d9,#7c3aed)'}}/></div>
                                  <div style={{fontSize:12,fontWeight:700,color:'var(--staff)',minWidth:28}}>{c.count}</div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}

                        {/* Category Audit Log */}
                        {categoryAuditLog.length > 0 && (
                          <>
                            <div className="divider"/>
                            <div className="sec-lbl" style={{marginTop:0}}>🔐 Category Override Audit Log</div>
                            {categoryAuditLog.slice(-5).reverse().map((log,i)=>(
                              <div key={i} style={{background:'#fffbeb',border:'1px solid #fde68a',borderRadius:12,padding:'10px 12px',marginBottom:8,fontSize:11}}>
                                <div style={{fontWeight:700,color:'#92400e'}}>Review #{log.reviewId} · {log.modifiedBy}</div>
                                <div style={{color:'var(--muted)',marginTop:3}}>{new Date(log.timestamp).toLocaleString()}</div>
                                <div style={{marginTop:4}}><span style={{color:'#be123c'}}>From:</span> {(log.original||[]).join(', ')||'—'} → <span style={{color:'#15803d'}}>To:</span> {(log.updated||[]).join(', ')||'—'}</div>
                                {log.reason && log.reason !== 'No reason provided' && (
                                  <div style={{marginTop:4,color:'#92400e',fontStyle:'italic'}}>Reason: "{log.reason}"</div>
                                )}
                              </div>
                            ))}
                          </>
                        )}
                      </>
                    )}

                    {/* ── SENTIMENT sub-tab ── */}
                    {patientAnalyticsTab==='sentiment' && (
                      <>
                        <div style={{background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',border:'1.5px solid #c4b5fd',borderRadius:18,padding:'18px',marginBottom:16}}>
                          <div style={{fontWeight:800,fontSize:13,color:'#4c1d95',marginBottom:12}}>🧠 Sentiment Distribution</div>
                          <div className="sent-chart">
                            <div className="sent-bar-pos" style={{width:`${enrichedReviews.length?((sentimentCounts.Positive/enrichedReviews.length)*100).toFixed(0):0}%`}}/>
                            <div className="sent-bar-neu" style={{width:`${enrichedReviews.length?((sentimentCounts.Neutral/enrichedReviews.length)*100).toFixed(0):0}%`}}/>
                            <div className="sent-bar-neg" style={{width:`${enrichedReviews.length?((sentimentCounts.Negative/enrichedReviews.length)*100).toFixed(0):0}%`}}/>
                          </div>
                          <div className="sent-legend">
                            <div className="sent-legend-item"><div className="sent-dot" style={{background:'#22c55e'}}/> Positive ({sentimentCounts.Positive})</div>
                            <div className="sent-legend-item"><div className="sent-dot" style={{background:'#facc15'}}/> Neutral ({sentimentCounts.Neutral})</div>
                            <div className="sent-legend-item"><div className="sent-dot" style={{background:'#f43f5e'}}/> Negative ({sentimentCounts.Negative})</div>
                          </div>
                        </div>

                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10,marginBottom:16}}>
                          {[
                            {label:'😊 Positive', count:sentimentCounts.Positive, color:'#15803d', bg:'#f0fdf4', border:'#86efac'},
                            {label:'😐 Neutral',  count:sentimentCounts.Neutral,  color:'#854d0e', bg:'#fefce8', border:'#fde047'},
                            {label:'😟 Negative', count:sentimentCounts.Negative, color:'#b91c1c', bg:'#fff1f2', border:'#fca5a5'},
                          ].map(s=>(
                            <div key={s.label} style={{background:s.bg,border:`1.5px solid ${s.border}`,borderRadius:14,padding:'12px',textAlign:'center'}}>
                              <div style={{fontFamily:'Playfair Display',fontSize:22,color:s.color}}>{s.count}</div>
                              <div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase',marginTop:2}}>{s.label}</div>
                            </div>
                          ))}
                        </div>

                        <div className="sec-lbl">🎭 Emotion Detection</div>
                        {(() => {
                          const emotionCounts = {};
                          enrichedReviews.forEach(r=>(r.emotions||[]).forEach(em=>{ emotionCounts[em]=(emotionCounts[em]||0)+1; }));
                          return Object.entries(emotionCounts).length > 0 ? (
                            <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                              {Object.entries(emotionCounts).sort((a,b)=>b[1]-a[1]).map(([em,count])=>(
                                <div key={em} className="dept-row">
                                  <div style={{fontSize:13,fontWeight:700,flex:1}}>{em==='Anger'?'😠 ':em==='Frustration'?'😤 ':em==='Gratitude'?'🙏 ':'😰 '}{em}</div>
                                  <div className="dept-bar-wrap"><div className="dept-bar-fill" style={{width:`${(count/enrichedReviews.length)*100}%`,background:em==='Anger'?'#f43f5e':em==='Frustration'?'#f97316':em==='Gratitude'?'#22c55e':'#a855f7'}}/></div>
                                  <div style={{fontSize:12,fontWeight:700,color:'var(--muted)',minWidth:24}}>{count}</div>
                                </div>
                              ))}
                            </div>
                          ) : <div style={{color:'var(--muted)',fontSize:13,textAlign:'center',padding:16}}>No strong emotions detected yet.</div>;
                        })()}

                        <div className="sec-lbl">📊 Sentiment by Department</div>
                        <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                          {DEPARTMENTS.map(dept=>{
                            const dr = enrichedReviews.filter(r=>r.dept===dept);
                            if(!dr.length) return null;
                            const pos = dr.filter(r=>r.sentiment==='Positive').length;
                            const neg = dr.filter(r=>r.sentiment==='Negative').length;
                            return (
                              <div key={dept} className="dept-row">
                                <div style={{fontSize:12,fontWeight:700,flex:1}}>{dept}</div>
                                <div style={{display:'flex',gap:5,alignItems:'center'}}>
                                  <span style={{fontSize:10,fontWeight:700,color:'#15803d'}}>+{pos}</span>
                                  <div style={{width:50,height:6,borderRadius:4,background:'#e2e8f0',overflow:'hidden'}}>
                                    <div style={{width:`${dr.length?(pos/dr.length*100):0}%`,height:'100%',background:'#22c55e'}}/>
                                  </div>
                                  <span style={{fontSize:10,fontWeight:700,color:'#b91c1c'}}>-{neg}</span>
                                </div>
                              </div>
                            );
                          }).filter(Boolean)}
                        </div>

                        {/* WhatsApp / SMS / Email Alert Config */}
                        <div className="sec-lbl">🔔 Critical Alert Channels</div>
                        <div style={{background:'linear-gradient(135deg,#fff7ed,#ffedd5)',border:'1.5px solid #fed7aa',borderRadius:16,padding:'14px',marginBottom:14}}>
                          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
                            <div style={{fontWeight:800,fontSize:12,color:'#c2410c'}}>📡 Alert Configuration</div>
                            <button style={{background:'transparent',border:'none',fontSize:11,fontWeight:700,color:'#0369a1',cursor:'pointer'}} onClick={()=>setShowAlertSettings(s=>!s)}>
                              {showAlertSettings ? '▲ Hide Settings' : '⚙️ Configure'}
                            </button>
                          </div>
                          {/* Channel status pills */}
                          <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:showAlertSettings?12:0}}>
                            {[
                              {key:'whatsapp', label:'📱 WhatsApp', color:'#15803d'},
                              {key:'sms',      label:'💬 SMS',      color:'#0369a1'},
                              {key:'email',    label:'📧 Email',    color:'#7c3aed'},
                            ].map(ch=>(
                              <div key={ch.key} style={{
                                background: alertSettings[ch.key] ? ch.color : '#e2e8f0',
                                color: alertSettings[ch.key] ? 'white' : '#94a3b8',
                                borderRadius:40, padding:'3px 11px', fontSize:10, fontWeight:700,
                                cursor:'pointer', transition:'all 0.15s',
                              }} onClick={()=>setAlertSettings(s=>({...s,[ch.key]:!s[ch.key]}))}>
                                {ch.label} {alertSettings[ch.key] ? '✓' : '✗'}
                              </div>
                            ))}
                          </div>
                          {showAlertSettings && (
                            <>
                              <div style={{height:1,background:'rgba(253,186,116,0.4)',marginBottom:10}}/>
                              {/* Trigger conditions */}
                              <div style={{fontSize:11,fontWeight:800,color:'#92400e',marginBottom:8,textTransform:'uppercase',letterSpacing:0.5}}>Trigger Conditions</div>
                              {[
                                {key:'onOneStar',     label:'⭐ 1-Star Reviews'},
                                {key:'onNegSentiment',label:'😟 Strong Negative Sentiment'},
                                {key:'onLegalRisk',   label:'⚖️ Legal Risk Keywords Detected'},
                                {key:'onEmergency',   label:'🚨 Emergency Complaint'},
                              ].map(cond=>(
                                <div key={cond.key} className="alert-channel-row">
                                  <span className="alert-channel-label">{cond.label}</span>
                                  <label className="toggle-switch">
                                    <input type="checkbox" checked={alertSettings[cond.key]} onChange={e=>setAlertSettings(s=>({...s,[cond.key]:e.target.checked}))}/>
                                    <span className="toggle-slider"/>
                                  </label>
                                </div>
                              ))}
                              {/* Admin contact */}
                              <div style={{marginTop:10}}>
                                <div style={{fontSize:11,fontWeight:800,color:'#92400e',marginBottom:6,textTransform:'uppercase',letterSpacing:0.5}}>Admin Contacts</div>
                                <input className="txt-input" style={{marginBottom:6,fontSize:12,padding:'7px 10px'}}
                                  placeholder="📱 Admin WhatsApp / Phone" value={alertSettings.adminPhone}
                                  onChange={e=>setAlertSettings(s=>({...s,adminPhone:e.target.value}))}/>
                                <input className="txt-input" style={{fontSize:12,padding:'7px 10px'}}
                                  placeholder="📧 Admin Email" value={alertSettings.adminEmail}
                                  onChange={e=>setAlertSettings(s=>({...s,adminEmail:e.target.value}))}/>
                              </div>
                              {/* Alert format preview */}
                              <div style={{marginTop:10,background:'white',borderRadius:10,padding:'10px 12px',border:'1px solid #fed7aa'}}>
                                <div style={{fontSize:10,fontWeight:800,color:'var(--muted)',textTransform:'uppercase',marginBottom:6}}>Alert Format Preview</div>
                                <div style={{fontSize:11,color:'#374151',lineHeight:1.7,fontFamily:'monospace'}}>
                                  🏥 SCMC Alert · Critical Review<br/>
                                  Dept: [Department]<br/>
                                  Sentiment: 🔴 Negative<br/>
                                  Rating: ⭐ 1/5<br/>
                                  Summary: [First 80 chars of review]<br/>
                                  Link: scmc-portal.com/review/[id]
                                </div>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Alert log */}
                        {alertsSent.length > 0 && (
                          <>
                            <div className="sec-lbl">🔔 Alerts Sent</div>
                            {alertsSent.slice().reverse().map((a,i)=>(
                              <div key={i} className="alert-log-item">
                                <div className="alert-log-icon">📱</div>
                                <div className="alert-log-body">
                                  <strong>{a.type}</strong> · {a.dept} · {a.date}
                                  <div style={{fontSize:10,color:'var(--muted)',marginTop:2}}>
                                    Sent via: {[alertSettings.whatsapp&&'WhatsApp',alertSettings.sms&&'SMS',alertSettings.email&&'Email'].filter(Boolean).join(', ')||'None'}
                                    {a.legalRisk && <span style={{marginLeft:6,background:'#4c1d95',color:'white',borderRadius:20,padding:'1px 7px',fontSize:9,fontWeight:700}}>⚖️ Legal Risk</span>}
                                  </div>
                                </div>
                                <span className="alert-sent-badge">Sent</span>
                              </div>
                            ))}
                          </>
                        )}
                      </>
                    )}

                    {/* ── STAFF PERFORMANCE sub-tab ── */}
                    {patientAnalyticsTab==='staff' && (
                      <>
                        <div style={{background:'linear-gradient(135deg,#f0f9ff,#e0f2fe)',border:'1.5px solid #bae6fd',borderRadius:16,padding:'14px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'#0369a1',marginBottom:4}}>👩‍⚕️ Staff Performance Insights</div>
                          <div style={{fontSize:11,color:'#64748b'}}>
                            {isAdmin ? 'Full hospital view — all staff data visible.' : 'Showing your personal performance data only.'}
                          </div>
                        </div>
                        {(() => {
                          const visibleStaff = isAdmin
                            ? staffPerformanceWithCsat
                            : staffPerformanceWithCsat.filter(s => s.name === myName);
                          return visibleStaff.length === 0 ? (
                            <div style={{color:'var(--muted)',textAlign:'center',padding:24}}>
                              {isAdmin ? 'No reviews mention staff members yet.' : 'No patient reviews mention you yet.'}
                            </div>
                          ) : (
                            visibleStaff.map(s=>(
                              <div key={s.name} className="staff-perf-card">
                                <div className="staff-perf-avatar">{s.name.replace('Dr. ','')[0]}</div>
                                <div className="staff-perf-body">
                                  <div className="staff-perf-name">{s.name}</div>
                                  <div className="staff-perf-dept">{s.dept}</div>
                                  <div className="staff-perf-metrics" style={{flexWrap:'wrap'}}>
                                    <span className="staff-metric total">📊 {s.total} reviews</span>
                                    <span className="staff-metric pos">😊 {s.pos}</span>
                                    <span className="staff-metric neg">😟 {s.neg}</span>
                                    {s.avgRating && <span className="staff-metric" style={{background:'#fef9c3',color:'#854d0e'}}>⭐ {s.avgRating}</span>}
                                    {s.csatAvg && <span className="staff-metric" style={{background:'#f0fdf4',color:'#15803d'}}>CSAT {s.csatAvg}★</span>}
                                    <span className="staff-metric" style={{background:'#eff6ff',color:'#1d4ed8'}}>✅ {s.resolutionRate}% resolved</span>
                                  </div>
                                  {/* Complaint frequency bar */}
                                  <div style={{marginTop:6,display:'flex',alignItems:'center',gap:6}}>
                                    <div style={{fontSize:10,color:'var(--muted)',width:60}}>Sentiment</div>
                                    <div style={{flex:1,height:6,borderRadius:4,background:'#e2e8f0',overflow:'hidden'}}>
                                      <div style={{width:`${s.total?(s.pos/s.total*100):0}%`,height:'100%',background:'#22c55e'}}/>
                                    </div>
                                    <div style={{fontSize:10,fontWeight:700,color:s.neg>s.pos?'#b91c1c':'#15803d'}}>
                                      {s.total?(((s.pos/s.total)*100).toFixed(0)):0}%
                                    </div>
                                  </div>
                                  {/* Staff burnout indicator from self-reflections */}
                                  {(() => {
                                    const staffReflections = selfReflections.filter(r=>r.submittedBy===s.name);
                                    if (!staffReflections.length) return null;
                                    const avgBurnoutSelf = (staffReflections.reduce((a,r)=>a+r.burnout,0)/staffReflections.length).toFixed(1);
                                    return (
                                      <div style={{marginTop:4,fontSize:10,color:parseFloat(avgBurnoutSelf)>7?'var(--rose)':'var(--muted)'}}>
                                        🧠 Burnout Index: <strong>{avgBurnoutSelf}/10</strong>{parseFloat(avgBurnoutSelf)>7?' ⚠️ High':''}
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>
                            ))
                          );
                        })()}

                        {/* Add CSV export for staff data */}
                        {isAdmin && staffPerformanceWithCsat.length > 0 && (
                          <button className="btn-reply-ghost" style={{fontSize:11,padding:'8px 14px',marginTop:8}} onClick={()=>{
                            const rows = staffPerformanceWithCsat.map(s=>({
                              Name: s.name, Department: s.dept, 'Total Reviews': s.total,
                              'Positive': s.pos, 'Negative': s.neg,
                              'Avg Rating': s.avgRating||'N/A', 'CSAT': s.csatAvg||'N/A',
                              'Resolution Rate': s.resolutionRate+'%',
                            }));
                            exportToCSV(rows, `SCMC_Staff_Performance_${new Date().toISOString().split('T')[0]}.csv`);
                          }}>📊 Export Staff Report CSV</button>
                        )}
                      </>
                    )}

                    {/* ── TRENDS sub-tab ── */}
                    {patientAnalyticsTab==='trends' && (
                      <>
                        <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:16,padding:'16px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'var(--ink)',marginBottom:12}}>📈 Monthly Review Volume</div>
                          <div className="trend-chart">
                            {monthlyTrend.map((m,i)=>(
                              <div key={m.month} className="trend-bar-wrap">
                                <div className="trend-bar" style={{height:`${(m.count/Math.max(...monthlyTrend.map(x=>x.count)))*64}px`}}/>
                              </div>
                            ))}
                          </div>
                          <div style={{display:'flex',gap:8,marginTop:6}}>
                            {monthlyTrend.map(m=>(
                              <div key={m.month} className="trend-bar-wrap">
                                <div className="trend-lbl">{m.month}</div>
                                <div style={{fontSize:10,fontWeight:700,color:'var(--staff)'}}>{m.count}</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:16,padding:'16px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'var(--ink)',marginBottom:12}}>⭐ Average Rating Trend</div>
                          <div style={{display:'flex',alignItems:'flex-end',gap:8,height:60,borderBottom:'1px solid var(--border)'}}>
                            {monthlyTrend.map(m=>(
                              <div key={m.month} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:4}}>
                                <div style={{width:'100%',background:'linear-gradient(to top,#0369a1,#0ea5e9)',borderRadius:'6px 6px 0 0',height:`${(parseFloat(m.avg)/5)*50}px`,minHeight:4}}/>
                              </div>
                            ))}
                          </div>
                          <div style={{display:'flex',gap:8,marginTop:6}}>
                            {monthlyTrend.map(m=>(
                              <div key={m.month} style={{flex:1,textAlign:'center'}}>
                                <div style={{fontSize:9,fontWeight:700,color:'var(--muted)'}}>{m.month}</div>
                                <div style={{fontSize:10,fontWeight:700,color:'var(--sky)'}}>{m.avg}</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Category Frequency Trend */}
                        {categoryStats.length > 0 && (
                          <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:16,padding:'16px',marginBottom:14}}>
                            <div style={{fontWeight:800,fontSize:12,color:'var(--ink)',marginBottom:12}}>📂 Category Frequency Trend</div>
                            <div style={{display:'flex',flexDirection:'column',gap:7}}>
                              {categoryStats.slice(0,6).map(c=>(
                                <div key={c.cat} style={{display:'flex',alignItems:'center',gap:10}}>
                                  <div style={{fontSize:11,fontWeight:700,color:'var(--ink-2)',width:100,flexShrink:0}}>{c.cat}</div>
                                  <div style={{flex:1,height:10,borderRadius:6,background:'#e2e8f0',overflow:'hidden'}}>
                                    <div style={{width:`${(c.count/enrichedReviews.length)*100}%`,height:'100%',background:'linear-gradient(90deg,#6d28d9,#8b5cf6)',borderRadius:6,transition:'width 0.8s ease'}}/>
                                  </div>
                                  <div style={{fontSize:11,fontWeight:700,color:'#6d28d9',minWidth:24}}>{c.count}</div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Emergency Review Trend */}
                        {(() => {
                          const emergencyReviews = enrichedReviews.filter(r=>(r.manualCategories||r.aiCategories||[]).includes('Emergency Care'));
                          if (!emergencyReviews.length) return null;
                          const emergencyPctVal = ((emergencyReviews.length/enrichedReviews.length)*100).toFixed(0);
                          return (
                            <div style={{background:'linear-gradient(135deg,#fff1f2,#ffe4e6)',border:'1.5px solid #fca5a5',borderRadius:16,padding:'14px',marginBottom:14}}>
                              <div style={{fontWeight:800,fontSize:12,color:'#b91c1c',marginBottom:10}}>🚨 Emergency Care Review Trend</div>
                              <div style={{display:'flex',alignItems:'center',gap:14}}>
                                <div style={{fontFamily:'Playfair Display',fontSize:36,color:'#b91c1c'}}>{emergencyReviews.length}</div>
                                <div>
                                  <div style={{fontWeight:700,fontSize:13,color:'#b91c1c'}}>Emergency Reviews</div>
                                  <div style={{fontSize:11,color:'#dc2626',marginTop:2}}>{emergencyPctVal}% of all reviews this period</div>
                                  {parseFloat(emergencyPctVal) > 15 && (
                                    <div style={{fontSize:10,fontWeight:700,color:'white',background:'#b91c1c',borderRadius:20,padding:'2px 10px',marginTop:4,display:'inline-block'}}>⚠️ Above Threshold — Review Protocols</div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        <div className="sec-lbl">📋 Monthly Summary Report</div>
                        <div className="info-box" style={{marginBottom:14}}>
                          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                            {[
                              {label:'Total Reviews This Month', val:enrichedReviews.length, color:'var(--sky)'},
                              {label:'Escalated Reviews', val:escalatedCount, color:'var(--rose)'},
                              {label:'Positive Sentiment', val:`${enrichedReviews.length?(sentimentCounts.Positive/enrichedReviews.length*100).toFixed(0):0}%`, color:'var(--green)'},
                              {label:'Resolution Rate', val:`${resolvedPct}%`, color:'var(--green)'},
                              {label:'Responded', val:enrichedReviews.filter(r=>r.responded).length, color:'var(--staff)'},
                              {label:'Follow-ups Pending', val:followUpCount, color:'var(--amber)'},
                            ].map(item=>(
                              <div key={item.label} style={{background:'var(--bg)',borderRadius:10,padding:'10px 12px'}}>
                                <div style={{fontFamily:'Playfair Display',fontSize:20,color:item.color}}>{item.val}</div>
                                <div style={{fontSize:10,fontWeight:700,color:'var(--muted)',marginTop:2,lineHeight:1.3}}>{item.label}</div>
                              </div>
                            ))}
                          </div>
                          <div style={{marginTop:12,paddingTop:10,borderTop:'1px solid var(--border)',display:'flex',gap:8}}>
                            <button className="btn-reply" style={{fontSize:11,padding:'8px 14px'}} onClick={()=>{
                              const rows = enrichedReviews.map(r=>({
                                ID: r.id, Date: r.date, Department: r.dept,
                                Doctor: r.doctor||'N/A', 'Visit Type': r.visitType,
                                'Overall Rating': r.ratings.overall, 'Wait Rating': r.ratings.wait,
                                Sentiment: r.sentiment||'Neutral',
                                Categories: (r.manualCategories||r.aiCategories||[]).join('; '),
                                Status: r.status, Escalated: r.escalated?'Yes':'No',
                                Responded: r.responded?'Yes':'No', Note: r.note,
                              }));
                              exportToPDF('Monthly Review Report', rows, new Date().toLocaleString());
                            }}>📄 Export PDF</button>
                            <button className="btn-reply-ghost" style={{fontSize:11,padding:'8px 14px'}} onClick={()=>{
                              const rows = enrichedReviews.map(r=>({
                                ID: r.id, Date: r.date, Department: r.dept,
                                Doctor: r.doctor||'N/A', VisitType: r.visitType,
                                OverallRating: r.ratings.overall, WaitRating: r.ratings.wait,
                                DocRating: r.ratings.doc, StaffRating: r.ratings.staff,
                                CleanRating: r.ratings.clean, BillRating: r.ratings.bill,
                                Sentiment: r.sentiment||'Neutral', Emotions: (r.emotions||[]).join('; '),
                                Categories: (r.manualCategories||r.aiCategories||[]).join('; '),
                                Status: r.status, Escalated: r.escalated?'Yes':'No',
                                Responded: r.responded?'Yes':'No', ResponseBy: r.responseBy||'',
                                ResponseDate: r.responseDate||'', Note: r.note,
                              }));
                              exportToCSV(rows, `SCMC_Reviews_${new Date().toISOString().split('T')[0]}.csv`);
                            }}>📊 Export CSV</button>
                          </div>
                        </div>
                      </>
                    )}

                    {/* ── CSAT sub-tab ── */}
                    {patientAnalyticsTab==='csat' && (
                      <>
                        <div style={{background:'linear-gradient(135deg,#f0fdf4,#dcfce7)',border:'1.5px solid #86efac',borderRadius:18,padding:'18px',marginBottom:14,textAlign:'center'}}>
                          <div style={{fontWeight:800,fontSize:12,color:'#15803d',marginBottom:8}}>⭐ Customer Satisfaction Score (CSAT)</div>
                          <div style={{fontFamily:'Playfair Display',fontSize:48,color:'#15803d'}}>{csatAvg}</div>
                          <div style={{fontSize:11,color:'#16a34a',marginTop:2}}>Out of 5.0 · Based on {csatData.length} surveys</div>
                          <div style={{display:'flex',gap:4,justifyContent:'center',marginTop:8}}>
                            {[1,2,3,4,5].map(n=>(
                              <span key={n} style={{fontSize:20,color:n<=Math.round(parseFloat(csatAvg))?'#facc15':'#e2e8f0'}}>★</span>
                            ))}
                          </div>
                        </div>

                        <div className="metric-grid" style={{marginBottom:14}}>
                          <div className="metric-box"><div className="metric-val" style={{color:'var(--green)'}}>{csatData.filter(c=>c.rating>=4).length}</div><div className="metric-lbl">Satisfied (4–5★)</div></div>
                          <div className="metric-box"><div className="metric-val" style={{color:'var(--amber)'}}>{csatData.filter(c=>c.rating===3).length}</div><div className="metric-lbl">Neutral (3★)</div></div>
                          <div className="metric-box"><div className="metric-val" style={{color:'var(--rose)'}}>{csatData.filter(c=>c.rating<=2).length}</div><div className="metric-lbl">Unsatisfied (1–2★)</div></div>
                          <div className="metric-box"><div className="metric-val" style={{color:'var(--sky)'}}>{csatData.length}</div><div className="metric-lbl">Total Surveys</div></div>
                        </div>

                        <div className="sec-lbl">CSAT by Department</div>
                        <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                          {csatByDept.map((d,i)=>(
                            <div key={d.dept} className="dept-row">
                              <div style={{fontSize:12,fontWeight:700,color:'var(--muted)',width:18}}>#{i+1}</div>
                              <div style={{fontSize:13,fontWeight:700,flex:1,paddingLeft:8}}>{d.dept}</div>
                              <div className="dept-bar-wrap"><div className="dept-bar-fill" style={{width:`${(d.avg/5)*100}%`,background:'linear-gradient(90deg,#22c55e,#16a34a)'}}/></div>
                              <div style={{fontSize:13,fontWeight:700,color:'var(--green)',minWidth:30}}>{d.avg}★</div>
                              <div style={{fontSize:11,color:'var(--muted)',marginLeft:8}}>{d.count}</div>
                            </div>
                          ))}
                        </div>

                        <div className="sec-lbl">Recent CSAT Responses</div>
                        {csatData.length > 0 && (
                          <button className="btn-reply-ghost" style={{fontSize:11,padding:'7px 14px',marginBottom:10}} onClick={()=>{
                            const rows = csatData.map(c=>({
                              ID:c.id, Department:c.dept, Staff:c.staff||'N/A',
                              Rating:c.rating, Comment:c.comment||'', Date:c.date, Trigger:c.trigger,
                            }));
                            exportToCSV(rows, `SCMC_CSAT_${new Date().toISOString().split('T')[0]}.csv`);
                          }}>📊 Export CSAT CSV</button>
                        )}
                        {csatData.slice().reverse().map(c=>(
                          <div key={c.id} style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:12,padding:'10px 14px',marginBottom:8}}>
                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
                              <div style={{fontWeight:700,fontSize:13}}>{c.dept} {c.staff?`· ${c.staff}`:''}</div>
                              <div style={{display:'flex',gap:2}}>
                                {[1,2,3,4,5].map(n=><span key={n} style={{fontSize:13,color:n<=c.rating?'#facc15':'#e2e8f0'}}>★</span>)}
                              </div>
                            </div>
                            <div style={{fontSize:11,color:'var(--muted)'}}>{c.trigger} · {c.date}</div>
                            {c.comment && <div style={{fontSize:12,color:'var(--ink-2)',marginTop:4,fontStyle:'italic'}}>"{c.comment}"</div>}
                          </div>
                        ))}
                      </>
                    )}

                    {/* ── BENCHMARK sub-tab ── */}
                    {patientAnalyticsTab==='benchmarks' && (
                      <>
                        {/* Market Position Banner */}
                        <div className={`market-pos ${aboveCompetitor?'':'below'}`}>
                          <div style={{fontSize:28}}>{aboveCompetitor?'🏆':'📉'}</div>
                          <div style={{flex:1}}>
                            <div style={{fontWeight:800,fontSize:14,color:marketPositionColor}}>
                              Market Position: <span style={{textDecoration:'underline'}}>{marketPosition}</span>
                            </div>
                            <div style={{fontSize:12,color:marketPositionColor,marginTop:2}}>
                              SCMC: {myAvgRating}★ · Ranked #{myRank} of {totalInMarket} providers
                            </div>
                          </div>
                          <div style={{textAlign:'right'}}>
                            <div style={{fontFamily:'Playfair Display',fontSize:22,color:marketPositionColor}}>{percentile}th</div>
                            <div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Percentile</div>
                          </div>
                        </div>

                        {/* Percentile bar */}
                        <div style={{marginBottom:16}}>
                          <div style={{display:'flex',justifyContent:'space-between',fontSize:10,fontWeight:700,color:'var(--muted)',marginBottom:4}}>
                            <span>0th</span><span>Industry Percentile</span><span>100th</span>
                          </div>
                          <div className="percentile-bar">
                            <div className="percentile-fill" style={{width:`${percentile}%`,background:`linear-gradient(90deg,${marketPositionColor},${marketPositionColor}88)`}}/>
                          </div>
                          <div style={{fontSize:11,color:marketPositionColor,fontWeight:700,marginTop:4,textAlign:'center'}}>{marketPosition} — Top {100-percentile}% of providers in your market</div>
                        </div>

                        {/* SCMC vs all competitors */}
                        <div style={{background:'linear-gradient(135deg,#f0f9ff,#e0f2fe)',border:'1.5px solid #bae6fd',borderRadius:16,padding:'14px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'#0369a1',marginBottom:12}}>🏥 SCMC vs {COMPETITORS.length} Competitors</div>
                          {/* SCMC row */}
                          <div className="dept-row" style={{marginBottom:6,background:'#dbeafe',borderRadius:10,padding:'8px 10px'}}>
                            <div style={{flex:1}}>
                              <div style={{fontSize:13,fontWeight:800,color:'#1e40af'}}>⭐ SCMC (You)</div>
                              <div style={{fontSize:10,color:'#3b82f6'}}>{enrichedReviews.length} reviews · Rank #{myRank}</div>
                            </div>
                            <div style={{fontFamily:'Playfair Display',fontSize:22,color:'#1d4ed8'}}>{myAvgRating}★</div>
                          </div>
                          <div style={{height:1,background:'var(--border)',margin:'8px 0'}}/>
                          {COMPETITORS.sort((a,b)=>b.avgRating-a.avgRating).map(c=>(
                            <div key={c.name} className="competitor-card">
                              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6}}>
                                <div style={{flex:1}}>
                                  <div style={{fontSize:12,fontWeight:700}}>{c.name}</div>
                                  <div style={{fontSize:10,color:'var(--muted)',marginTop:2}}>{c.reviewCount} public reviews</div>
                                </div>
                                <div style={{display:'flex',alignItems:'center',gap:6}}>
                                  <span className={c.trend==='up'?'trend-arrow-up':c.trend==='down'?'trend-arrow-down':'trend-arrow-stable'}>
                                    {c.trend==='up'?'▲':c.trend==='down'?'▼':'●'}
                                  </span>
                                  <div style={{fontFamily:'Playfair Display',fontSize:18,color:c.avgRating>=parseFloat(myAvgRating)?'var(--rose)':'var(--green)'}}>{c.avgRating}★</div>
                                </div>
                              </div>
                              <div className="sent-chart" style={{height:8,marginBottom:4}}>
                                <div className="sent-bar-pos" style={{width:`${c.sentiment.pos}%`}}/>
                                <div className="sent-bar-neu" style={{width:`${c.sentiment.neu}%`}}/>
                                <div className="sent-bar-neg" style={{width:`${c.sentiment.neg}%`}}/>
                              </div>
                              <div className="sent-legend">
                                <div className="sent-legend-item"><div className="sent-dot" style={{background:'#22c55e'}}/>{c.sentiment.pos}% pos</div>
                                <div className="sent-legend-item"><div className="sent-dot" style={{background:'#facc15'}}/>{c.sentiment.neu}% neu</div>
                                <div className="sent-legend-item"><div className="sent-dot" style={{background:'#f43f5e'}}/>{c.sentiment.neg}% neg</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Market insight text */}
                        <div style={{background:'#fffbeb',border:'1px solid #fde68a',borderRadius:12,padding:'12px 14px',fontSize:12,color:'#92400e',lineHeight:1.7}}>
                          💡 <strong>Market Insight:</strong> SCMC is ranked <strong>#{myRank}</strong> out of <strong>{totalInMarket}</strong> providers in your market ({percentile}th percentile). {
                            marketPosition === 'Leader' ? 'You are the market leader. Sustain this by maintaining high staff satisfaction and fast resolution times.' :
                            marketPosition === 'Above Average' ? 'You are performing above average. Focus on Emergency Care and Staff Behavior to reach the top.' :
                            marketPosition === 'Average' ? 'You are at industry average. Prioritise reducing Wait Time complaints and improving Billing transparency.' :
                            'You are below the market average. Immediate focus on high-impact categories (Staff Behavior, Wait Time) is recommended.'
                          }
                        </div>
                      </>
                    )}

                    {/* ── TEMPLATES sub-tab ── */}
                    {patientAnalyticsTab==='templates' && (
                      <>
                        <div style={{background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',border:'1.5px solid #c4b5fd',borderRadius:16,padding:'14px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'#4c1d95',marginBottom:4}}>✉️ Response Template Library</div>
                          <div style={{fontSize:11,color:'#6d28d9'}}>Templates are auto-applied when clicking Reply on a review. Edit or toggle each template below.</div>
                        </div>
                        {responseTemplates.map(t=>(
                          <div key={t.id} className="template-card">
                            <div className="template-header">
                              <div>
                                <div className="template-name">{t.name}</div>
                                <span className="template-trigger">Triggers on: {t.trigger}</span>
                              </div>
                              <label className="toggle-switch">
                                <input type="checkbox" checked={t.enabled} onChange={e=>setResponseTemplates(p=>p.map(tp=>tp.id===t.id?{...tp,enabled:e.target.checked}:tp))}/>
                                <span className="toggle-slider"/>
                              </label>
                            </div>
                            {editingTemplate === t.id ? (
                              <>
                                <textarea className="txt-area" rows={4} value={t.body} style={{border:'1.5px solid #c4b5fd',marginBottom:8}} onChange={e=>setResponseTemplates(p=>p.map(tp=>tp.id===t.id?{...tp,body:e.target.value}:tp))}/>
                                <button className="btn-reply" style={{fontSize:11,padding:'7px 14px'}} onClick={()=>setEditingTemplate(null)}>Save Template</button>
                              </>
                            ) : (
                              <>
                                <div className="template-body-preview">{t.body.substring(0,120)}...</div>
                                <button className="btn-reply-ghost" style={{fontSize:11,padding:'6px 12px'}} onClick={()=>setEditingTemplate(t.id)}>✏️ Edit Template</button>
                              </>
                            )}
                          </div>
                        ))}
                        <div style={{fontSize:11,color:'var(--muted)',textAlign:'center',padding:'8px 0'}}>Use <code>{'{name}'}</code> and <code>{'{dept}'}</code> as placeholders in templates.</div>
                      </>
                    )}
                  </>
                )}

                {/* ── MANAGEMENT / OPERATIONS TAB ── */}
                {adminDashTab==='management' && (
                  <>
                    <div className="spi-box staff-spi-box">
                      <div className="spi-num">{avgBurnout}</div>
                      <div className="spi-lbl">Average Burnout Index (1–10)</div>
                    </div>
                    <div className="metric-grid">
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--staff)'}}>{incidents.length}</div><div className="metric-lbl">Total Tickets</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--rose)'}}>{criticalTickets}</div><div className="metric-lbl">Critical</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--amber)'}}>{incidents.filter(i=>i.category==='safety').length}</div><div className="metric-lbl">Safety Reports</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--green)'}}>{incidents.filter(i=>i.status==='Closed').length}</div><div className="metric-lbl">Closed</div></div>
                      <div className="metric-box"><div className="metric-val">{interdepts.length}</div><div className="metric-lbl">Inter-dept Issues</div></div>
                      <div className="metric-box"><div className="metric-val" style={{color:'var(--amber)'}}>{resources.filter(r=>r.status!=='Closed').length}</div><div className="metric-lbl">Open Requests</div></div>
                    </div>

                    {/* Dept Burnout */}
                    {deptBurnout.length>0 && (
                      <>
                        <div className="sec-lbl">Department Burnout Levels</div>
                        <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                          {deptBurnout.map((d,i)=>(
                            <div key={d.dept} className="dept-row">
                              <div style={{fontSize:13,fontWeight:700,flex:1}}>{d.dept}</div>
                              <div className="dept-bar-wrap"><div className="dept-bar-fill" style={{width:`${(d.avg/10)*100}%`,background:d.avg>7?'var(--rose)':d.avg>5?'var(--amber)':'var(--green)'}}/></div>
                              <div style={{fontSize:13,fontWeight:700,color:d.avg>7?'var(--rose)':d.avg>5?'var(--amber)':'var(--green)',minWidth:30}}>{d.avg}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Top Issues */}
                    {topIssues.length>0 && (
                      <>
                        <div className="sec-lbl">Top Internal Issues</div>
                        <div className="info-box" style={{padding:'4px 14px',marginBottom:14}}>
                          {topIssues.map((t,i)=>(
                            <div key={t.issue} className="dept-row">
                              <div style={{fontSize:12,fontWeight:700,color:'var(--muted)',width:18}}>#{i+1}</div>
                              <div style={{fontSize:13,fontWeight:700,flex:1,paddingLeft:8}}>{t.issue}</div>
                              <div style={{fontSize:13,fontWeight:700,color:'var(--staff)'}}>{t.count}×</div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* All Staff Tickets */}
                    <div className="sec-lbl">All Staff Tickets</div>
                    <div className="filter-tabs">
                      {['All','operational','safety'].map(f=><div key={f} className={`filter-tab staff-tab ${staffTicketFilter===f?'active':''}`} onClick={()=>setStaffTicketFilter(f)}>{f==='All'?'All':f==='operational'?'Operational':'Safety'}</div>)}
                      {['Low','Medium','High','Critical'].map(s=><div key={s} className={`filter-tab staff-tab ${staffTicketFilter===s?'active':''}`} style={{borderColor:SEVERITY_COLORS[s]+'80'}} onClick={()=>setStaffTicketFilter(staffTicketFilter===s?'All':s)}>{s}</div>)}
                    </div>
                    <div className="scroll-area" style={{maxHeight:'38vh'}}>
                      {staffIncidents.length===0
                        ? <p style={{color:'var(--muted)',textAlign:'center',padding:20}}>No tickets match filter.</p>
                        : staffIncidents.map(t=><TicketCard key={t.id} ticket={t} onStatusChange={updateTicketStatus} flow={TICKET_FLOW}/>)
                      }
                    </div>

                    {/* Inter-dept */}
                    {interdepts.length>0 && (
                      <>
                        <div className="divider"/>
                        <div className="sec-lbl" style={{marginTop:0}}>Inter-Department Issues</div>
                        {interdepts.map(t=>(
                          <div key={t.id} className="rev-card">
                            <div className="rev-header">
                              <div>
                                <div style={{fontWeight:700,fontSize:14}}>{t.fromDept} → {t.toDept}</div>
                                <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{t.category} · {t.frequency} · {t.date}</div>
                              </div>
                              <div className="status-badge" style={{background:(STATUS_COLORS[t.status]||'#64748b')+'20',color:STATUS_COLORS[t.status]||'#64748b'}}>{t.status}</div>
                            </div>
                            {t.description && <div className="rev-note">"{t.description}"</div>}
                            <div className="sel-row" style={{marginTop:8}}>
                              {TICKET_FLOW.map(s=><div key={s} className={`sel-chip ${t.status===s?'staff-active':''}`} style={{fontSize:11}} onClick={()=>updateInterdeptStatus(t.id,s)}>{s}</div>)}
                            </div>
                          </div>
                        ))}
                      </>
                    )}

                    {/* Resources */}
                    {resources.length>0 && (
                      <>
                        <div className="divider"/>
                        <div className="sec-lbl" style={{marginTop:0}}>Resource Requests</div>
                        {resources.map(t=>(
                          <TicketCard key={t.id} ticket={{...t,issueType:t.type,severity:t.priority}} onStatusChange={updateResourceStatus} flow={TICKET_FLOW}/>
                        ))}
                      </>
                    )}

                    {/* Self-reflections */}
                    {selfReflections.length>0 && (
                      <>
                        <div className="divider"/>
                        <div className="sec-lbl" style={{marginTop:0}}>Staff Self-Reflections</div>
                        {selfReflections.map(r=>(
                          <div key={r.id} className="reflect-card">
                            <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
                              <div style={{fontWeight:700,fontSize:13}}>{r.submittedBy || 'Anonymous'}</div>
                              <div style={{fontSize:11,color:'var(--muted)'}}>{r.position} · {r.date}</div>
                            </div>
                            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:8}}>
                              <div style={{background:'white',borderRadius:10,padding:'8px',textAlign:'center'}}><div style={{fontSize:18,fontFamily:'Playfair Display',color:r.burnout>7?'var(--rose)':'var(--staff)'}}>{r.burnout}/10</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Burnout</div></div>
                              <div style={{background:'white',borderRadius:10,padding:'8px',textAlign:'center'}}><div style={{fontSize:18,fontFamily:'Playfair Display',color:'var(--staff)'}}>{['','Never','Rarely','Sometimes','Often','Always'][r.overworked]||r.overworked}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Overworked</div></div>
                              <div style={{background:'white',borderRadius:10,padding:'8px',textAlign:'center'}}><div style={{fontSize:18,fontFamily:'Playfair Display',color:r.aggression?'var(--rose)':'var(--green)'}}>{r.aggression?'Yes':'No'}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Aggression</div></div>
                            </div>
                            {r.support && <div className="rev-note" style={{borderLeftColor:'#bae6fd'}}>Support needed: "{r.support}"</div>}
                          </div>
                        ))}
                      </>
                    )}

                    {/* Recognitions */}
                    {recognitions.length>0 && (
                      <>
                        <div className="divider"/>
                        <div className="sec-lbl" style={{marginTop:0}}>Recognition Wall 🏆</div>
                        {recognitions.map(r=>(
                          <div key={r.id} className="rec-card">
                            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                              <div><div style={{fontWeight:700,fontSize:14}}>🏆 {r.nominee}</div><div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>{r.dept} · {r.date}</div></div>
                              <div style={{background:'#fef3c7',color:'#92400e',padding:'3px 10px',borderRadius:40,fontSize:10,fontWeight:700}}>{r.category}</div>
                            </div>
                            {r.message && <div className="rev-note" style={{borderLeftColor:'#fde68a'}}>"{r.message}"</div>}
                            <div style={{fontSize:11,color:'var(--muted)',marginTop:6}}>Nominated by {r.nominatedBy}</div>
                          </div>
                        ))}
                      </>
                    )}
                  </>
                )}

                {/* ── 🤖 CHAT INTELLIGENCE TAB ── */}
                {adminDashTab==='chatlog' && (() => {
                  const totalChats = chatSessions.length;
                  const escalatedChats = chatSessions.filter(s=>s.escalated).length;
                  const emergencyChats = chatSessions.filter(s=>s.emergency).length;
                  const ratedChats = chatSessions.filter(s=>s.rating);
                  const avgRating = ratedChats.length ? (ratedChats.reduce((a,s)=>a+s.rating,0)/ratedChats.length).toFixed(1) : '—';
                  const triageBreakdown = {
                    URGENT_CARE: chatSessions.filter(s=>s.triageLevel==='URGENT_CARE').length,
                    GP_APPOINTMENT: chatSessions.filter(s=>s.triageLevel==='GP_APPOINTMENT').length,
                    SELF_CARE: chatSessions.filter(s=>s.triageLevel==='SELF_CARE').length,
                  };
                  const emergencyResponseTimes = chatSessions
                    .filter(s=>s.emergency && s.duration)
                    .map(s=>{ const m=s.duration.match(/(\d+)m/); return m?parseInt(m[1]):0; })
                    .filter(t=>t>0);
                  const avgEmergencyResponseTime = emergencyResponseTimes.length
                    ? (emergencyResponseTimes.reduce((a,b)=>a+b,0)/emergencyResponseTimes.length).toFixed(1)
                    : '—';
                  return (
                    <>
                      {/* Summary metrics */}
                      <div className="metric-grid" style={{marginBottom:12}}>
                        <div className="metric-box">
                          <div className="metric-val" style={{color:'#0284c7'}}>{totalChats}</div>
                          <div className="metric-lbl">Total Sessions</div>
                        </div>
                        <div className="metric-box">
                          <div className="metric-val" style={{color:'var(--rose)'}}>{emergencyChats}</div>
                          <div className="metric-lbl">🚨 Emergencies</div>
                        </div>
                        <div className="metric-box">
                          <div className="metric-val" style={{color:'var(--staff)'}}>{escalatedChats}</div>
                          <div className="metric-lbl">Escalated</div>
                        </div>
                        <div className="metric-box">
                          <div className="metric-val" style={{color:'var(--green)'}}>{avgRating}</div>
                          <div className="metric-lbl">Avg Rating</div>
                        </div>
                      </div>

                      {/* NEW: Enhanced chatbot analytics */}
                      {totalChats > 0 && (
                        <div style={{background:'linear-gradient(135deg,#f5f3ff,#ede9fe)',border:'1.5px solid #c4b5fd',borderRadius:16,padding:'14px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'#4c1d95',marginBottom:12}}>🧠 AI Chat Intelligence</div>
                          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12}}>
                            {[
                              {label:'Emergency Detection Rate', val:`${emergencyPct}%`, color:parseInt(emergencyPct)>20?'var(--rose)':'var(--green)', icon:'🚨'},
                              {label:'Chatbot CSAT Score',       val:`${chatCsatAvg}★`,  color:'var(--amber)', icon:'⭐'},
                              {label:'Avg Emergency Response',   val:avgEmergencyResponseTime==='—'?'—':`${avgEmergencyResponseTime}m`, color:'var(--sky)', icon:'⏱️'},
                              {label:'Session Escalation Rate',  val:totalChats?`${((escalatedChats/totalChats)*100).toFixed(0)}%`:'0%', color:'var(--staff)', icon:'📡'},
                            ].map(item=>(
                              <div key={item.label} style={{background:'white',borderRadius:12,padding:'10px 12px'}}>
                                <div style={{fontSize:16,marginBottom:4}}>{item.icon}</div>
                                <div style={{fontFamily:'Playfair Display',fontSize:18,color:item.color}}>{item.val}</div>
                                <div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase',marginTop:2,lineHeight:1.3}}>{item.label}</div>
                              </div>
                            ))}
                          </div>

                          {/* Emergency session CSAT */}
                          {emergencyChats > 0 && (
                            <div style={{background:'#fff1f2',border:'1px solid #fecdd3',borderRadius:10,padding:'10px 12px',marginBottom:8}}>
                              <div style={{fontSize:11,fontWeight:800,color:'#b91c1c',marginBottom:4}}>🚨 Emergency Session Analysis</div>
                              <div style={{fontSize:11,color:'var(--ink-2)'}}>
                                <strong>{emergencyChats}</strong> emergency session{emergencyChats!==1?'s':''} detected.
                                Avg response time: <strong>{avgEmergencyResponseTime==='—'?'N/A':`${avgEmergencyResponseTime} min`}</strong>.
                                {parseInt(emergencyPct)>15 && <span style={{color:'#b91c1c',fontWeight:700}}> ⚠️ High emergency rate — review triage protocols.</span>}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Triage breakdown */}
                      {totalChats > 0 && (
                        <div style={{background:'linear-gradient(135deg,#f0f9ff,#e0f2fe)',border:'1.5px solid #bae6fd',borderRadius:16,padding:'14px 16px',marginBottom:14}}>
                          <div style={{fontWeight:800,fontSize:12,color:'#0369a1',marginBottom:10}}>⚕️ Triage Classification Breakdown</div>
                          <div style={{display:'flex',gap:8}}>
                            {[
                              {label:'Urgent Care',    val:triageBreakdown.URGENT_CARE,    color:'#ea580c',bg:'#fff7ed',border:'#fed7aa'},
                              {label:'GP Appointment', val:triageBreakdown.GP_APPOINTMENT, color:'#d97706',bg:'#fffbeb',border:'#fde68a'},
                              {label:'Self-Care',      val:triageBreakdown.SELF_CARE,      color:'#059669',bg:'#f0fdf4',border:'#86efac'},
                            ].map(t=>(
                              <div key={t.label} style={{flex:1,background:t.bg,border:`1.5px solid ${t.border}`,borderRadius:12,padding:'10px 8px',textAlign:'center'}}>
                                <div style={{fontFamily:'Playfair Display',fontSize:22,color:t.color}}>{t.val}</div>
                                <div style={{fontSize:9,fontWeight:700,color:'#64748b',textTransform:'uppercase',marginTop:2,lineHeight:1.3}}>{t.label}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Empty state */}
                      {totalChats === 0 && (
                        <div style={{textAlign:'center',padding:'40px 20px',color:'var(--muted)'}}>
                          <div style={{fontSize:48,marginBottom:12}}>🤖</div>
                          <div style={{fontWeight:700,fontSize:14,marginBottom:6}}>No chat sessions yet</div>
                          <div style={{fontSize:12}}>When patients use MediAssist, their session data will appear here automatically.</div>
                        </div>
                      )}

                      {/* Session list */}
                      {totalChats > 0 && (
                        <>
                          <div className="sec-lbl">All Chat Sessions</div>
                          <div className="scroll-area" style={{maxHeight:'50vh'}}>
                            {chatSessions.map((s,i)=>(
                              <div key={s.id} className="rev-card fade-up" style={{cursor:'pointer'}} onClick={()=>setSelectedChatSession(selectedChatSession?.id===s.id?null:s)}>
                                <div className="rev-header">
                                  <div>
                                    <div style={{fontWeight:700,fontSize:13,display:'flex',alignItems:'center',gap:6}}>
                                      {s.emergency && <span style={{color:'#dc2626'}}>🚨</span>}
                                      {s.escalated && !s.emergency && <span>👩‍⚕️</span>}
                                      {!s.emergency && !s.escalated && <span>🤖</span>}
                                      Session #{chatSessions.length - i}
                                    </div>
                                    <div style={{fontSize:11,color:'var(--muted)',marginTop:2}}>
                                      {s.date} · {s.time} · {s.duration} · {s.messageCount} messages
                                    </div>
                                    <div style={{fontSize:11,color:'var(--muted)',marginTop:1}}>
                                      Topics: {(s.topics||[]).filter((v,i2,a)=>a.indexOf(v)===i2).join(', ') || 'General'}
                                    </div>
                                  </div>
                                  <div style={{textAlign:'right',display:'flex',flexDirection:'column',gap:4,alignItems:'flex-end'}}>
                                    <div className="status-badge" style={{
                                      background: s.emergency ? '#fee2e2' : s.escalated ? '#ede9fe' : '#f0fdf4',
                                      color: s.emergency ? '#dc2626' : s.escalated ? '#5b21b6' : '#15803d'
                                    }}>{s.status}</div>
                                    {s.triageLabel && (
                                      <div style={{fontSize:10,fontWeight:700,color:'#0369a1',background:'#e0f2fe',padding:'2px 8px',borderRadius:20}}>{s.triageLabel}</div>
                                    )}
                                    {s.rating && (
                                      <div style={{fontSize:11,fontWeight:700,color:'#d97706'}}>{'⭐'.repeat(s.rating)} {s.rating}/5</div>
                                    )}
                                  </div>
                                </div>

                                {/* Expanded transcript */}
                                {selectedChatSession?.id === s.id && (
                                  <div style={{marginTop:12,borderTop:'1px solid var(--border)',paddingTop:12}}>
                                    <div style={{fontSize:11,fontWeight:800,color:'var(--muted)',textTransform:'uppercase',letterSpacing:1,marginBottom:10}}>Full Transcript</div>
                                    <div style={{maxHeight:280,overflowY:'auto',display:'flex',flexDirection:'column',gap:8}}>
                                      {(s.transcript||[]).map((msg,mi)=>(
                                        <div key={mi} style={{display:'flex',gap:8,alignItems:'flex-start',flexDirection:msg.from==='user'?'row-reverse':'row'}}>
                                          <div style={{width:24,height:24,borderRadius:'50%',background:msg.from==='user'?'#ede9fe':'#e0f2fe',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,flexShrink:0}}>
                                            {msg.from==='user'?'👤':'🏥'}
                                          </div>
                                          <div style={{
                                            maxWidth:'75%',padding:'8px 12px',borderRadius:12,fontSize:11,lineHeight:1.5,
                                            background:msg.from==='user'?'linear-gradient(135deg,#0284c7,#0369a1)':'white',
                                            color:msg.from==='user'?'white':'#0a0f1e',
                                            border:msg.from==='user'?'none':'1px solid #e5e9f0',
                                            textAlign:msg.from==='user'?'right':'left',
                                          }}>
                                            {msg.text}
                                            <div style={{fontSize:9,opacity:0.6,marginTop:3}}>{msg.time}</div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <div style={{cursor:'pointer',color:'#0284c7',fontSize:11,fontWeight:700,marginTop:6}}>
                                  {selectedChatSession?.id===s.id ? '▲ Hide transcript' : '▼ View full transcript'}
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  );
                })()}
              </>
            ) : (
              /* ── NON-ADMIN: My Personal Dashboard ── */
              <>
                <h2 style={{fontSize:22,marginBottom:6}}>My Dashboard</h2>
                <p style={{color:'var(--muted)',fontSize:12,marginBottom:14}}>{loggedInUser?.name} · {loggedInUser?.position} · {loggedInUser?.dept}</p>
                <div className="metric-grid">
                  <div className="metric-box"><div className="metric-val" style={{color:'var(--staff)'}}>{myIncidents.length}</div><div className="metric-lbl">My Tickets</div></div>
                  <div className="metric-box"><div className="metric-val" style={{color:'var(--amber)'}}>{myOpenTickets}</div><div className="metric-lbl">Open</div></div>
                  <div className="metric-box"><div className="metric-val" style={{color:'var(--green)'}}>{mySolvedTickets}</div><div className="metric-lbl">Resolved</div></div>
                  <div className="metric-box"><div className="metric-val" style={{color:myOpenResources>0?'var(--amber)':'var(--green)'}}>{myOpenResources}</div><div className="metric-lbl">Open Requests</div></div>
                </div>
                {myPosition === 'Doctor' && (
                  <>
                    <div className="sec-lbl">Patient Feedback About Me</div>
                    {myReviews.length === 0 ? (
                      <div style={{color:'var(--muted)',fontSize:13,marginBottom:14,padding:12,background:'var(--bg)',borderRadius:12,textAlign:'center'}}>No patient reviews mention you yet.</div>
                    ) : (
                      <div className="scroll-area" style={{maxHeight:'32vh',marginBottom:14}}>
                        {myReviews.map(r=><ReviewCard key={r.id} review={r}/>)}
                      </div>
                    )}
                  </>
                )}
                <div className="sec-lbl">My Self-Reflections</div>
                {myReflections.length === 0 ? (
                  <div style={{color:'var(--muted)',fontSize:13,marginBottom:14,padding:12,background:'var(--bg)',borderRadius:12,textAlign:'center'}}>No self-reflections submitted yet.</div>
                ) : (
                  <div style={{marginBottom:14}}>
                    {myReflections.map(r=>(
                      <div key={r.id} className="reflect-card">
                        <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
                          <div style={{fontWeight:700,fontSize:13}}>Self-Reflection</div>
                          <div style={{fontSize:11,color:'var(--muted)'}}>{r.date}</div>
                        </div>
                        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:8}}>
                          <div style={{background:'white',borderRadius:10,padding:'8px',textAlign:'center'}}><div style={{fontSize:18,fontFamily:'Playfair Display',color:r.burnout>7?'var(--rose)':'var(--staff)'}}>{r.burnout}/10</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Burnout</div></div>
                          <div style={{background:'white',borderRadius:10,padding:'8px',textAlign:'center'}}><div style={{fontSize:18,fontFamily:'Playfair Display',color:'var(--staff)'}}>{['','Never','Rarely','Sometimes','Often','Always'][r.overworked]||r.overworked}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Overworked</div></div>
                          <div style={{background:'white',borderRadius:10,padding:'8px',textAlign:'center'}}><div style={{fontSize:18,fontFamily:'Playfair Display',color:r.aggression?'var(--rose)':'var(--green)'}}>{r.aggression?'Yes':'No'}</div><div style={{fontSize:9,fontWeight:700,color:'var(--muted)',textTransform:'uppercase'}}>Aggression</div></div>
                        </div>
                        {r.support && <div className="rev-note" style={{borderLeftColor:'#bae6fd'}}>Support needed: "{r.support}"</div>}
                      </div>
                    ))}
                  </div>
                )}
                <div className="sec-lbl">My Submitted Tickets</div>
                <div className="filter-tabs">
                  {['All','operational','safety'].map(f=><div key={f} className={`filter-tab staff-tab ${staffTicketFilter===f?'active':''}`} onClick={()=>setStaffTicketFilter(f)}>{f==='All'?'All':f==='operational'?'Operational':'Safety'}</div>)}
                </div>
                <div className="scroll-area" style={{maxHeight:'38vh'}}>
                  {staffIncidents.length===0
                    ? <p style={{color:'var(--muted)',textAlign:'center',padding:20}}>No tickets submitted yet.</p>
                    : staffIncidents.map(t=><TicketCard key={t.id} ticket={t} flow={TICKET_FLOW}/>)
                  }
                </div>
                {(() => {
                  const myRes = resources.filter(r => r.position === myPosition || r.submittedBy === myName);
                  return myRes.length > 0 ? (
                    <>
                      <div className="divider"/>
                      <div className="sec-lbl" style={{marginTop:0}}>My Resource Requests</div>
                      {myRes.map(t=>(
                        <TicketCard key={t.id} ticket={{...t,issueType:t.type,severity:t.priority}} flow={TICKET_FLOW}/>
                      ))}
                    </>
                  ) : null;
                })()}
              </>
            )}
          </div>
        )}

      </div>
    </>
  );
}