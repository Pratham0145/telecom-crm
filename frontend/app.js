/* ============================================================================
   HARBOR CRM — single-file frontend app (vanilla JS, no build step).
   Every "module" below (customers, leads, opportunities, sales, tasks,
   products, campaigns, team...) is driven by ENTITY_DEFS + a generic
   list/kanban/form renderer, so adding a new module is just adding an
   entry to ENTITY_DEFS.

   MOCK BACKEND: the `api` object at the bottom is the only place that
   talks to "the server". Every method maps 1:1 to a REST endpoint —
   see server.js for the real Express implementation of the same contract.
   ============================================================================ */

/* ---------------------------------------------------------------------- */
/* ICONS                                                                   */
/* ---------------------------------------------------------------------- */
const ICONS = {
  dashboard:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  users:'<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><circle cx="17.5" cy="8.5" r="2.6"/><path d="M15 14.2c2.7.3 5 2.6 5 5.8"/>',
  contact:'<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>',
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h2l2.6 12.4A2 2 0 0 0 8.5 17h9.1a2 2 0 0 0 1.9-1.4L21.5 8H6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M3 10h18"/>',
  check:'<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  note:'<path d="M5 3h11l3 3v15H5Z"/><path d="M16 3v3h3"/><path d="M8 12h8"/><path d="M8 16h5"/>',
  doc:'<path d="M6 2h9l4 4v16H6Z"/><path d="M15 2v4h4"/>',
  ticket:'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z"/>',
  box:'<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
  chart:'<path d="M4 20V10"/><path d="M11 20V4"/><path d="M18 20v-7"/>',
  trend:'<path d="M4 17 10 11 14 15 20 7"/><path d="M15 7h5v5"/>',
  megaphone:'<path d="M3 11v2a2 2 0 0 0 2 2h1l3 5V4l-3 5H5a2 2 0 0 0-2 2Z"/><path d="M11 8.5 21 5v14l-10-3.5"/>',
  team:'<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M10 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/>',
  bot:'<rect x="4" y="8" width="16" height="12" rx="3"/><circle cx="9" cy="14" r="1.3"/><circle cx="15" cy="14" r="1.3"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1.2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.6 1Z"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  message:'<path d="M4 4h16v12H8l-4 4Z"/>',
  send:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
  x:'<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
  chevron:'<path d="M9 6l6 6-6 6"/>',
  zap:'<path d="M13 2 4 14h6l-1 8 9-12h-6Z"/>',
  arrowUp:'<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  circle:'<circle cx="12" cy="12" r="8"/>',
  plus:'<path d="M12 5v14"/><path d="M5 12h14"/>',
  trash:'<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  sparkles:'<path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="M5.6 5.6l2.8 2.8"/><path d="M15.6 15.6l2.8 2.8"/><path d="M18.4 5.6l-2.8 2.8"/><path d="M8.4 15.6l-2.8 2.8"/>',
};
function icon(name, size=15, color="currentColor", strokeWidth=2){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||""}</svg>`;
}
function esc(s){ return (s===undefined||s===null?"":String(s)).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function uid(prefix){ return `${prefix}-${Math.random().toString(36).slice(2,7)}${(Date.now()%1000)}`; }
function fmtMoney(n){ return "₹" + Number(n||0).toLocaleString("en-IN"); }
function timeAgo(ts){
  const s = Math.floor((Date.now()-ts)/1000);
  if(s<60) return "just now";
  if(s<3600) return `${Math.floor(s/60)}m ago`;
  if(s<86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

/* ---------------------------------------------------------------------- */
/* ENTITY DEFINITIONS — generic CRUD/kanban modules                       */
/* ---------------------------------------------------------------------- */
const ENTITY_DEFS = {
  customers: {
    label:"Customers", icon:"users",
    fields:[
      {key:"name",label:"Name",required:true},
      {key:"company",label:"Company"},
      {key:"email",label:"Email"},
      {key:"phone",label:"Phone"},
      {key:"city",label:"City"},
      {key:"industry",label:"Industry"},
      {key:"status",label:"Status",type:"select",options:["Active","Inactive"]},
      {key:"owner",label:"Owner"},
      {key:"source",label:"Source"},
    ],
    columns:["name","company","email","phone","status","owner"],
    seed:[
      {name:"Priya Raman",company:"Zenith Retail",email:"priya@zenithretail.in",phone:"+91 98765 11122",city:"Chennai",industry:"Retail",status:"Active",owner:"Meera",source:"Referral"},
      {name:"Arun Kumar",company:"Coastline Logistics",email:"arun@coastline.in",phone:"+91 98765 22233",city:"Chennai",industry:"Logistics",status:"Active",owner:"Meera",source:"Website"},
      {name:"Divya Shankar",company:"Bluewave Foods",email:"divya@bluewave.in",phone:"+91 98765 33344",city:"Bengaluru",industry:"F&B",status:"Active",owner:"Karthik",source:"Cold Call"},
      {name:"Rahul Nair",company:"Nair Textiles",email:"rahul@nairtex.in",phone:"+91 98765 44455",city:"Coimbatore",industry:"Manufacturing",status:"Inactive",owner:"Karthik",source:"Event"},
    ],
  },
  contacts: {
    label:"Contacts", icon:"contact",
    fields:[
      {key:"name",label:"Name",required:true},
      {key:"designation",label:"Designation"},
      {key:"customer",label:"Company / Customer"},
      {key:"email",label:"Email"},
      {key:"phone",label:"Phone"},
      {key:"whatsapp",label:"WhatsApp"},
      {key:"birthday",label:"Birthday",type:"date"},
    ],
    columns:["name","designation","customer","email","phone"],
    seed:[
      {name:"S. Priya Raman",designation:"Procurement Head",customer:"Zenith Retail",email:"priya@zenithretail.in",phone:"+91 98765 11122",whatsapp:"+91 98765 11122",birthday:"1988-04-12"},
      {name:"Arjun Iyer",designation:"Ops Manager",customer:"Coastline Logistics",email:"arjun@coastline.in",phone:"+91 98765 55566",whatsapp:"",birthday:"1990-11-02"},
    ],
  },
  leads: {
    label:"Leads", icon:"target", kanban:true, stageField:"stage",
    stages:["New","Contacted","Qualified","Proposal Sent","Negotiation","Won","Lost"],
    fields:[
      {key:"name",label:"Lead Name",required:true},
      {key:"company",label:"Company"},
      {key:"contactPerson",label:"Contact Person"},
      {key:"email",label:"Email"},
      {key:"phone",label:"Phone"},
      {key:"source",label:"Source"},
      {key:"priority",label:"Priority",type:"select",options:["Low","Medium","High"]},
      {key:"score",label:"Score",type:"number"},
      {key:"assignedTo",label:"Assigned To"},
      {key:"stage",label:"Stage",type:"select",options:null},
    ],
    seed:[
      {name:"Vantage Pharma — bulk order",company:"Vantage Pharma",contactPerson:"Nidhi Rao",email:"nidhi@vantage.in",phone:"+91 90000 11111",source:"Website",priority:"High",score:82,assignedTo:"Meera",stage:"Qualified"},
      {name:"Coral Hotels — POS refresh",company:"Coral Hotels",contactPerson:"Feroze Khan",email:"feroze@coralhotels.in",phone:"+91 90000 22222",source:"Referral",priority:"Medium",score:64,assignedTo:"Karthik",stage:"New"},
      {name:"Sundar Motors — fleet CRM",company:"Sundar Motors",contactPerson:"Sundar Pillai",email:"sundar@sundarmotors.in",phone:"+91 90000 33333",source:"Event",priority:"High",score:75,assignedTo:"Meera",stage:"Proposal Sent"},
      {name:"GreenLeaf Organics",company:"GreenLeaf",contactPerson:"Anita Rao",email:"anita@greenleaf.in",phone:"+91 90000 44444",source:"Cold Call",priority:"Low",score:38,assignedTo:"Karthik",stage:"Contacted"},
    ],
  },
  opportunities: {
    label:"Opportunities", icon:"briefcase", kanban:true, stageField:"stage",
    stages:["New","Qualified","Proposal","Negotiation","Won","Lost"],
    fields:[
      {key:"name",label:"Opportunity",required:true},
      {key:"customer",label:"Customer"},
      {key:"amount",label:"Expected Revenue",type:"number"},
      {key:"probability",label:"Probability %",type:"number"},
      {key:"closeDate",label:"Closing Date",type:"date"},
      {key:"products",label:"Products Interested"},
      {key:"competitors",label:"Competitors"},
      {key:"stage",label:"Stage",type:"select",options:null},
    ],
    seed:[
      {name:"Zenith Retail — annual license",customer:"Zenith Retail",amount:480000,probability:70,closeDate:"2026-09-15",products:"CRM Pro, Add-on: Campaigns",competitors:"LocalCRM",stage:"Negotiation"},
      {name:"Coastline — fleet module",customer:"Coastline Logistics",amount:260000,probability:40,closeDate:"2026-10-01",products:"Fleet Tracker",competitors:"—",stage:"Proposal"},
      {name:"Bluewave — support add-on",customer:"Bluewave Foods",amount:120000,probability:85,closeDate:"2026-08-20",products:"Support Suite",competitors:"—",stage:"Won"},
    ],
  },
  quotes: {
    label:"Quotes", icon:"doc",
    fields:[
      {key:"customer",label:"Customer",required:true},
      {key:"amount",label:"Amount",type:"number"},
      {key:"validTill",label:"Valid Till",type:"date"},
      {key:"status",label:"Status",type:"select",options:["Draft","Sent","Accepted","Rejected"]},
    ],
    columns:["customer","amount","validTill","status"],
    seed:[{customer:"Zenith Retail",amount:480000,validTill:"2026-08-30",status:"Sent"},{customer:"Coastline Logistics",amount:260000,validTill:"2026-09-05",status:"Draft"}],
  },
  orders: {
    label:"Orders", icon:"cart",
    fields:[
      {key:"customer",label:"Customer",required:true},
      {key:"amount",label:"Amount",type:"number"},
      {key:"orderDate",label:"Order Date",type:"date"},
      {key:"status",label:"Status",type:"select",options:["Processing","Shipped","Delivered","Cancelled"]},
    ],
    columns:["customer","amount","orderDate","status"],
    seed:[{customer:"Bluewave Foods",amount:120000,orderDate:"2026-07-10",status:"Delivered"}],
  },
  invoices: {
    label:"Invoices", icon:"doc",
    fields:[
      {key:"customer",label:"Customer",required:true},
      {key:"amount",label:"Amount",type:"number"},
      {key:"dueDate",label:"Due Date",type:"date"},
      {key:"status",label:"Status",type:"select",options:["Paid","Unpaid","Overdue"]},
    ],
    columns:["customer","amount","dueDate","status"],
    seed:[{customer:"Bluewave Foods",amount:120000,dueDate:"2026-07-25",status:"Paid"},{customer:"Zenith Retail",amount:150000,dueDate:"2026-07-28",status:"Overdue"}],
  },
  tasks: {
    label:"Tasks", icon:"check",
    fields:[
      {key:"title",label:"Task",required:true},
      {key:"owner",label:"Owner"},
      {key:"priority",label:"Priority",type:"select",options:["Low","Medium","High"]},
      {key:"dueDate",label:"Due Date",type:"date"},
      {key:"status",label:"Status",type:"select",options:["Pending","In Progress","Done"]},
    ],
    columns:["title","owner","priority","dueDate","status"],
    seed:[
      {title:"Call Priya Raman re: license renewal",owner:"Meera",priority:"High",dueDate:"2026-08-05",status:"Pending"},
      {title:"Send proposal to Sundar Motors",owner:"Meera",priority:"High",dueDate:"2026-08-06",status:"In Progress"},
      {title:"Payment reminder — Zenith Retail invoice",owner:"Karthik",priority:"Medium",dueDate:"2026-08-07",status:"Pending"},
      {title:"Schedule demo — Coral Hotels",owner:"Karthik",priority:"Medium",dueDate:"2026-08-08",status:"Pending"},
    ],
  },
  notes: {
    label:"Notes", icon:"note",
    fields:[
      {key:"customer",label:"Customer",required:true},
      {key:"text",label:"Note",type:"textarea",required:true},
    ],
    columns:["customer","text"],
    seed:[
      {customer:"Zenith Retail",text:"Requested custom pricing for 200+ seats. Interested in Premium Plan. Call again next Tuesday."},
      {customer:"Coastline Logistics",text:"Wants fleet module demo before committing to proposal."},
    ],
  },
  documents: {
    label:"Documents", icon:"doc",
    fields:[
      {key:"name",label:"File name",required:true},
      {key:"category",label:"Category",type:"select",options:["Contract","Agreement","Invoice","ID Proof","Purchase Order","Image","Other"]},
      {key:"relatedTo",label:"Related customer"},
      {key:"date",label:"Date",type:"date"},
    ],
    columns:["name","category","relatedTo","date"],
    seed:[
      {name:"Zenith_Retail_MSA.pdf",category:"Contract",relatedTo:"Zenith Retail",date:"2026-06-01"},
      {name:"Coastline_PO_2291.pdf",category:"Purchase Order",relatedTo:"Coastline Logistics",date:"2026-07-12"},
    ],
  },
  products: {
    label:"Products", icon:"box",
    fields:[
      {key:"name",label:"Product Name",required:true},
      {key:"sku",label:"SKU"},
      {key:"category",label:"Category"},
      {key:"price",label:"Price",type:"number"},
      {key:"stock",label:"Stock",type:"number"},
      {key:"description",label:"Description",type:"textarea"},
    ],
    columns:["name","sku","category","price","stock"],
    seed:[
      {name:"CRM Pro (annual)",sku:"CRM-PRO-A",category:"Software",price:480000,stock:999,description:"Full CRM suite, annual license."},
      {name:"Support Suite add-on",sku:"SUP-ADDON",category:"Software",price:120000,stock:999,description:"Ticketing + live chat module."},
      {name:"Fleet Tracker",sku:"FLEET-01",category:"Hardware+SaaS",price:260000,stock:40,description:"GPS fleet tracking module."},
    ],
  },
  campaigns: {
    label:"Campaigns", icon:"megaphone",
    fields:[
      {key:"name",label:"Campaign",required:true},
      {key:"channel",label:"Channel",type:"select",options:["Email","SMS","WhatsApp","Push"]},
      {key:"status",label:"Status",type:"select",options:["Draft","Scheduled","Running","Completed"]},
      {key:"sent",label:"Sent",type:"number"},
      {key:"opened",label:"Opened",type:"number"},
      {key:"clicked",label:"Clicked",type:"number"},
      {key:"converted",label:"Converted",type:"number"},
    ],
    columns:["name","channel","status","sent","opened","clicked","converted"],
    seed:[
      {name:"Monsoon Renewal Offer",channel:"Email",status:"Completed",sent:1200,opened:540,clicked:190,converted:38},
      {name:"New Feature: Campaigns Module",channel:"WhatsApp",status:"Running",sent:800,opened:610,clicked:220,converted:41},
    ],
  },
  team: {
    label:"Team", icon:"team",
    fields:[
      {key:"name",label:"Name",required:true},
      {key:"department",label:"Department"},
      {key:"role",label:"Role"},
      {key:"manager",label:"Manager"},
      {key:"target",label:"Target",type:"number"},
      {key:"achieved",label:"Achieved",type:"number"},
    ],
    columns:["name","department","role","manager","target","achieved"],
    seed:[
      {name:"Meera Krishnan",department:"Sales",role:"Senior Sales Rep",manager:"Ganesh V",target:1500000,achieved:1180000},
      {name:"Karthik S",department:"Sales",role:"Sales Rep",manager:"Ganesh V",target:1000000,achieved:640000},
      {name:"Lakshmi P",department:"Support",role:"Support Agent",manager:"Ganesh V",target:0,achieved:0},
    ],
  },
};

/* ---------------------------------------------------------------------- */
/* TICKETS (Support) — kept as its own module: has status workflow + chat */
/* ---------------------------------------------------------------------- */
let TICKET_SEQ = 1042, MSG_SEQ = 1;
const support = {
  tickets: [
    { id:"TCK-1039", subject:"Invoice PDF won't download", customer:"Priya Raman", status:"open", priority:"medium", category:"Billing", createdAt:Date.now()-86400000*2, updatedAt:Date.now()-3600000 },
    { id:"TCK-1040", subject:"Login stuck on OTP screen", customer:"Arun Kumar", status:"pending", priority:"high", category:"Account", createdAt:Date.now()-86400000, updatedAt:Date.now()-1800000 },
    { id:"TCK-1041", subject:"Refund not credited", customer:"Divya Shankar", status:"resolved", priority:"low", category:"Billing", createdAt:Date.now()-86400000*4, updatedAt:Date.now()-86400000 },
  ],
  messages: {
    "TCK-1039": [
      { id: MSG_SEQ++, from:"customer", text:"The invoice link just spins forever.", at: Date.now()-7200000 },
      { id: MSG_SEQ++, from:"agent", text:"Looking into it — can you tell me your browser?", at: Date.now()-7000000 },
    ],
    "TCK-1040": [{ id: MSG_SEQ++, from:"customer", text:"OTP screen never accepts the code.", at: Date.now()-3600000 }],
    "TCK-1041": [],
  },
};
const STATUS_META = {
  open:{ label:"Open", color:"var(--signal)", icon:"circle" },
  pending:{ label:"Pending", color:"var(--alert)", icon:"clock" },
  resolved:{ label:"Resolved", color:"var(--success)", icon:"check" },
};
function badge(status){ const m=STATUS_META[status]||STATUS_META.open; return `<span class="badge" style="color:${m.color};background:${m.color}14;border:1px solid ${m.color}33">${icon(m.icon,10,m.color,2.5)} ${m.label}</span>`; }

/* ---------------------------------------------------------------------- */
/* BACKEND CONNECTION (FastAPI on :8000)                                   */
/* ---------------------------------------------------------------------- */
const API_BASE = window.API_BASE || "http://localhost:8000";
const DEMO_MODE = window.DEMO_MODE === true;
async function http(method, path, body){
  const r = await fetch(API_BASE + path, {
    method, headers:{ "Content-Type":"application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if(!r.ok) throw new Error(`${method} ${path} -> ${r.status}`);
  return r.json();
}
function pushToast(title, body){
  const id = Math.random().toString(36).slice(2);
  state.toasts.push({ id, title, body });
  setTimeout(()=>{ state.toasts = state.toasts.filter(x=>x.id!==id); render(); }, 4500);
  render();
}
async function loadTickets(){
  try{
    const r = await http("GET", "/api/tickets");
    support.tickets = r.tickets || [];
    if(!support.tickets.some(t=>t.id===state.activeTicketId)){
      state.activeTicketId = support.tickets[0] ? support.tickets[0].id : null;
    }
    render();
  }catch(e){ console.error("loadTickets failed", e); }
}
function connectEvents(){
  if(typeof EventSource === "undefined") return;
  const es = new EventSource(API_BASE + "/api/events/stream");
  es.onmessage = async (e)=>{
    let ev; try{ ev = JSON.parse(e.data); }catch{ return; }
    if(ev.type === "connected") return;
    await loadTickets();          // fetch first so the ticket exists before the UI jumps to it
    onEvent(ev);
  };
  es.onerror = ()=> console.warn("Event stream dropped, retrying...");
}

/* ---------------------------------------------------------------------- */
/* MOCK API (only the generic CRM modules are still mocked)                */
/* ---------------------------------------------------------------------- */
const delay = (ms=180) => new Promise(r=>setTimeout(r, ms));
const api = {
  // Generic entity endpoints: POST/GET /api/:type , PUT /api/:type/:id , DELETE /api/:type/:id
  async listRecords(type){ await delay(100); return { ok:true, records: DB[type] }; },
  async createRecord(type, data){ await delay(); const rec = { id: uid(type.slice(0,3)), ...data }; DB[type].unshift(rec); return { ok:true, record: rec }; },
  async updateRecord(type, id, patch){ await delay(); const r = DB[type].find(x=>x.id===id); if(!r) return {ok:false}; Object.assign(r, patch); return { ok:true, record:r }; },
  async deleteRecord(type, id){ await delay(); DB[type] = DB[type].filter(x=>x.id!==id); return { ok:true }; },

  // Ticket endpoints (support module) — POST /api/tickets, GET /api/tickets, GET /api/tickets/:id,
  // PUT /api/tickets/:id/status
  async createTicket({ subject, customer, priority="medium", category="General" }){
    return http("POST", "/api/tickets", { subject, customer, priority, category });
  },
  async updateTicketStatus(id, status){
    return http("PUT", `/api/tickets/${encodeURIComponent(id)}/status`, { status });
  },
  async sendMessage(ticketId, text, from="agent"){ await delay(140); const msg = { id: MSG_SEQ++, from, text, at: Date.now() }; (support.messages[ticketId] ||= []).push(msg); return { ok:true, message: msg }; },

  // POST /api/events — backend webhook (delivered to browser over SSE in prod)
  async pushEvent(event){ await delay(70); onEvent(event); return { ok:true }; },
};

/* Seed DB from ENTITY_DEFS */
const DB = {};
Object.entries(ENTITY_DEFS).forEach(([type, def])=>{
  DB[type] = def.seed.map(rec => ({ id: uid(type.slice(0,3)), ...rec }));
});

/* ============================================================================
   STATE
   ============================================================================ */
const state = {
  page: "dashboard",
  activeTicketId: support.tickets[1].id,
  chatOpen: false,
  notifOpen: false,
  toasts: [],
  eventLog: [],
  highlightTicketId: null,
  formOpen: {},          // { [entityType]: bool }
  bot: loadBot(),
  aiMessages: [
    { from:"bot", text:"Hi, I'm your CRM AI Assistant. Ask me to summarize a customer, draft a follow-up email, forecast this month's sales, or check sentiment on a conversation." },
  ],
};

const NAV = [
  { group:null, items:[["dashboard","Dashboard","dashboard"]] },
  { group:"Customers", items:[["customers","All Customers","users"],["contacts","Contacts","contact"]] },
  { group:"Pipeline", items:[["leads","Leads","target"],["opportunities","Opportunities","briefcase"]] },
  { group:"Sales", items:[["quotes","Quotes","doc"],["orders","Orders","cart"],["invoices","Invoices","doc"]] },
  { group:"Work", items:[["calendar","Calendar","calendar"],["tasks","Tasks","check"],["notes","Notes","note"],["documents","Documents","doc"]] },
  { group:"Service", items:[["support","Support Tickets","ticket"],["activities","Activities","phone"]] },
  { group:"Catalog & Growth", items:[["products","Products","box"],["campaigns","Campaigns","megaphone"]] },
  { group:"Insights", items:[["reports","Reports","chart"],["analytics","Analytics","trend"]] },
  { group:"Org", items:[["team","Team","team"],["ai","AI Assistant","bot"],["settings","Settings","gear"]] },
];

/* ============================================================================
   RENDER ROOT
   ============================================================================ */
function render(){
  const app = document.getElementById("app");
  const keep = {};   // keep half-typed text + focus across re-renders
  ["chat-draft","ai-draft"].forEach(id=>{ const n=document.getElementById(id); if(n) keep[id]={ v:n.value, focus:document.activeElement===n }; });
  app.innerHTML = `
    ${renderSidebar()}
    <div class="main-wrap">
      ${renderTopbar()}
      <div class="main">${renderPage()}</div>
    </div>
    ${renderChat()}
    <div class="toast-wrap">${state.toasts.map(renderToast).join("")}</div>
  `;
  Object.entries(keep).forEach(([id,k])=>{
    const n = document.getElementById(id);
    if(n){ n.value = k.v; if(k.focus){ n.focus(); try{ n.setSelectionRange(k.v.length,k.v.length); }catch{} } }
  });
  scrollChatToBottom(); scrollAIToBottom();
}

function renderSidebar(){
  return `
  <div class="sidebar">
    <div class="brand"><div class="brand-mark">H</div><span class="brand-name">Harbor CRM</span></div>
    ${NAV.map(group => `
      ${group.group ? `<div class="nav-group-label">${group.group}</div>` : ""}
      ${group.items.map(([id,label,ic])=>`
        <button class="nav-item ${state.page===id?'active':''}" data-action="nav" data-page="${id}">
          ${icon(ic,15,"currentColor",2.1)} ${label}
          ${id==="support" && support.tickets.filter(t=>t.status!=="resolved").length>0 ? `<span class="nav-pulse">${support.tickets.filter(t=>t.status!=="resolved").length}</span>`:""}
        </button>`).join("")}
    `).join("")}
    <div class="sidebar-foot">Signed in as <strong style="color:#C7CCD3">Agent Meera</strong></div>
  </div>`;
}

function renderTopbar(){
  const title = pageTitle(state.page);
  return `
  <div class="topbar">
    <div class="topbar-title">${title}</div>
    <div class="topbar-right">
      <div style="position:relative;">
        <button class="bell-btn" data-action="toggle-notif">${icon("bell",18)}${state.eventLog.length>0?`<span class="bell-dot"></span>`:""}</button>
        ${state.notifOpen ? renderNotifPanel() : ""}
      </div>
      <div class="avatar">AM</div>
    </div>
  </div>`;
}
function pageTitle(p){
  for(const g of NAV) for(const [id,label] of g.items) if(id===p) return label;
  return "";
}
function renderNotifPanel(){
  return `
  <div class="notif-panel">
    ${state.eventLog.length===0 ? `<div class="empty">No notifications yet.</div>` : state.eventLog.slice(0,10).map(e=>`
      <div class="notif-item">
        <div style="font-weight:700;">${esc(e.title)}</div>
        <div style="color:var(--muted);margin-top:2px;">${esc(e.body||"")}</div>
        <div style="color:var(--muted);font-size:10.5px;margin-top:3px;">${timeAgo(e.at)}</div>
      </div>`).join("")}
  </div>`;
}

/* ============================================================================
   PAGE ROUTER
   ============================================================================ */
function renderPage(){
  const p = state.page;
  if(p==="dashboard") return renderDashboard();
  if(p==="calendar") return renderCalendar();
  if(p==="reports") return renderReports();
  if(p==="analytics") return renderAnalytics();
  if(p==="ai") return renderAI();
  if(p==="settings") return renderSettings();
  if(p==="activities") return renderActivities();
  if(p==="support") return renderSupportList();
  if(p==="ticketDetail") return renderTicketDetail();
  if(ENTITY_DEFS[p]) return renderEntityPage(p);
  return `<div class="page"><p>Not found.</p></div>`;
}

/* ---------------------------------------------------------------------- */
/* DASHBOARD                                                               */
/* ---------------------------------------------------------------------- */
function renderDashboard(){
  const custActive = DB.customers.filter(c=>c.status==="Active").length;
  const leadsCount = DB.leads.length;
  const wonOpps = DB.opportunities.filter(o=>o.stage==="Won");
  const lostOpps = DB.opportunities.filter(o=>o.stage==="Lost");
  const revenue = wonOpps.reduce((s,o)=>s+Number(o.amount||0),0);
  const pendingTasks = DB.tasks.filter(t=>t.status!=="Done").length;

  const stats = [
    ["Total Customers", DB.customers.length, "var(--signal)"],
    ["Active Customers", custActive, "var(--success)"],
    ["Leads", leadsCount, "var(--violet)"],
    ["Opportunities", DB.opportunities.length, "var(--alert)"],
    ["Deals Won", wonOpps.length, "var(--success)"],
    ["Deals Lost", lostOpps.length, "var(--muted)"],
    ["Revenue", fmtMoney(revenue), "var(--signal)"],
    ["Pending Tasks", pendingTasks, "var(--alert)"],
  ];

  const funnel = ENTITY_DEFS.leads.stages.slice(0,6).map(s => ({ stage:s, count: DB.leads.filter(l=>l.stage===s).length }));
  const maxFunnel = Math.max(1, ...funnel.map(f=>f.count));

  const recentTickets = support.tickets.slice(0,3);

  return `
  <div class="page">
    <div class="stat-grid">
      ${stats.map(([label,val,color])=>`
        <div class="card stat-card"><div class="stat-label">${label}</div><div class="stat-value" style="color:${color}">${val}</div></div>`).join("")}
    </div>

    ${DEMO_MODE ? `
    <div class="section-head"><h2>${icon("zap",13,"var(--alert)")} Simulate a backend event</h2></div>
    <div class="card" style="padding:16px 18px;">
      <p style="font-size:12px;color:var(--muted);margin:0 0 12px;line-height:1.5;">
        Your backend calls <code style="background:var(--paper);padding:1px 5px;border-radius:4px;">POST /api/events</code> whenever something happens; it's delivered to the browser over SSE and the UI jumps to what needs attention.
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="demo-btn" data-action="demo-event" data-type="new_ticket">${icon("zap",11,"var(--alert)")} New ticket</button>
        <button class="demo-btn" data-action="demo-event" data-type="new_message">${icon("zap",11,"var(--alert)")} Customer replied</button>
        <button class="demo-btn" data-action="demo-event" data-type="sla_breach">${icon("zap",11,"var(--alert)")} SLA breach</button>
        <button class="demo-btn" data-action="demo-event" data-type="lead_assigned">${icon("zap",11,"var(--alert)")} Lead assigned to you</button>
        <button class="demo-btn" data-action="demo-event" data-type="invoice_overdue">${icon("zap",11,"var(--alert)")} Invoice overdue</button>
      </div>
    </div>` : ""}

    <div class="section-head"><h2>Lead conversion funnel</h2></div>
    <div class="card" style="padding:16px 18px;">
      ${funnel.map(f=>`
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
          <div style="width:110px;font-size:11.5px;color:var(--muted);flex-shrink:0;">${f.stage}</div>
          <div style="flex:1;background:var(--paper);border-radius:6px;overflow:hidden;height:16px;">
            <div style="width:${(f.count/maxFunnel*100)||0}%;background:var(--violet);height:100%;"></div>
          </div>
          <div style="width:22px;text-align:right;font-size:11.5px;font-weight:700;">${f.count}</div>
        </div>`).join("")}
    </div>

    <div class="section-head">
      <h2>Recent support activity</h2>
      <button class="link-btn" data-action="nav" data-page="support">View all ${icon("chevron",12)}</button>
    </div>
    <div class="card">
      ${recentTickets.map(t=>`
        <div class="row" data-action="open-ticket" data-id="${t.id}">
          <div style="flex:1;min-width:0;">
            <div class="row-title">${esc(t.subject)}</div>
            <div class="row-sub">${t.id} · ${esc(t.customer)}</div>
          </div>
          ${badge(t.status)}
        </div>`).join("")}
    </div>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* GENERIC ENTITY PAGE (list + kanban + form)                              */
/* ---------------------------------------------------------------------- */
function renderEntityPage(type){
  const def = ENTITY_DEFS[type];
  const records = DB[type];
  const open = !!state.formOpen[type];

  return `
  <div class="page">
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <div>
        <h1 class="page-title">${def.label}</h1>
        <p class="page-sub">${records.length} total · POST /api/${type} to create, DELETE /api/${type}/:id to remove</p>
      </div>
      <button class="btn btn-dark" data-action="toggle-form" data-type="${type}">${icon("plus",13,"#fff")} ${open?"Cancel":"New "+def.label.replace(/s$/,"")}</button>
    </div>

    ${open ? renderForm(type) : ""}

    ${def.kanban ? renderKanban(type) : renderTable(type)}
  </div>`;
}

function renderForm(type){
  const def = ENTITY_DEFS[type];
  return `
  <div class="card" style="margin-top:14px;">
    <div class="form-grid">
      ${def.fields.map(f=>`
        <div class="field">
          <span class="field-label">${f.label}${f.required?" *":""}</span>
          ${renderFieldInput(type, f)}
        </div>`).join("")}
      <div class="form-actions">
        <button class="btn btn-ghost" data-action="toggle-form" data-type="${type}">Cancel</button>
        <button class="btn btn-signal" data-action="save-record" data-type="${type}">Save</button>
      </div>
    </div>
  </div>`;
}
function renderFieldInput(type, f){
  const id = `fld-${type}-${f.key}`;
  if(f.type==="select"){
    const opts = f.options || ENTITY_DEFS[type].stages || [];
    return `<select id="${id}">${opts.map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join("")}</select>`;
  }
  if(f.type==="textarea") return `<textarea id="${id}"></textarea>`;
  return `<input id="${id}" type="${f.type==='number'?'number':(f.type==='date'?'date':'text')}" />`;
}

function renderTable(type){
  const def = ENTITY_DEFS[type];
  const records = DB[type];
  const cols = def.columns;
  if(records.length===0) return `<div class="card empty" style="margin-top:16px;">No ${def.label.toLowerCase()} yet. Click "New" to add one.</div>`;
  return `
  <div class="card" style="margin-top:16px;overflow-x:auto;">
    <table class="dtable">
      <thead><tr>${cols.map(c=>`<th>${labelFor(def,c)}</th>`).join("")}<th></th></tr></thead>
      <tbody>
        ${records.map(r=>`
          <tr>
            ${cols.map(c=>`<td>${renderCell(def,c,r[c])}</td>`).join("")}
            <td style="text-align:right;"><button class="icon-btn" data-action="delete-record" data-type="${type}" data-id="${r.id}">${icon("trash",14)}</button></td>
          </tr>`).join("")}
      </tbody>
    </table>
  </div>`;
}
function labelFor(def,key){ const f = def.fields.find(x=>x.key===key); return f?f.label:key; }
function renderCell(def,key,val){
  const f = def.fields.find(x=>x.key===key);
  if(f && f.type==="number" && /amount|price|target|achieved/i.test(key)) return fmtMoney(val);
  if(f && key==="status") return statusPill(val);
  return esc(val);
}
function statusPill(val){
  const map = { Active:"var(--success)", Inactive:"var(--muted)", Paid:"var(--success)", Unpaid:"var(--alert)", Overdue:"var(--alert)",
    Delivered:"var(--success)", Processing:"var(--signal)", Shipped:"var(--violet)", Cancelled:"var(--muted)",
    Done:"var(--success)", Pending:"var(--alert)", "In Progress":"var(--signal)", Draft:"var(--muted)", Sent:"var(--signal)",
    Accepted:"var(--success)", Rejected:"var(--alert)", Running:"var(--signal)", Scheduled:"var(--violet)", Completed:"var(--success)" };
  const color = map[val] || "var(--muted)";
  return `<span class="badge" style="color:${color};background:${color}14;border:1px solid ${color}33">${esc(val)}</span>`;
}

function renderKanban(type){
  const def = ENTITY_DEFS[type];
  const records = DB[type];
  return `
  <div class="kanban">
    ${def.stages.map(stage=>{
      const items = records.filter(r=>r[def.stageField]===stage);
      return `
      <div class="kanban-col">
        <div class="kanban-col-head"><span>${stage}</span><span class="kanban-count">${items.length}</span></div>
        ${items.map(r=>`
          <div class="kanban-card">
            <div class="kanban-card-title">${esc(r.name)}</div>
            <div class="kanban-card-meta">${esc(r.company||r.customer||"")}${r.amount?` · ${fmtMoney(r.amount)}`:""}</div>
            <div class="kanban-move">
              ${def.stages.filter(s=>s!==stage).map(s=>`<button data-action="move-stage" data-type="${type}" data-id="${r.id}" data-stage="${esc(s)}">${s}</button>`).join("")}
            </div>
          </div>`).join("") || `<div style="font-size:11px;color:var(--muted);padding:6px 2px;">Empty</div>`}
      </div>`;
    }).join("")}
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* SUPPORT (tickets + detail)                                              */
/* ---------------------------------------------------------------------- */
function renderSupportList(){
  const open = !!state.formOpen["support"];
  return `
  <div class="page">
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <div>
        <h1 class="page-title">Support Tickets</h1>
        <p class="page-sub">${support.tickets.length} total · POST /api/tickets to create</p>
      </div>
      <button class="btn btn-dark" data-action="toggle-form" data-type="support">${icon("plus",13,"#fff")} ${open?"Cancel":"New Ticket"}</button>
    </div>
    ${open ? `
    <div class="card" style="margin-top:14px;">
      <div class="form-grid cols2">
        <div class="field"><span class="field-label">Subject *</span><input id="fld-support-subject" /></div>
        <div class="field"><span class="field-label">Customer *</span><input id="fld-support-customer" /></div>
        <div class="field"><span class="field-label">Category</span>
          <select id="fld-support-category"><option>Billing</option><option>Account</option><option>Technical</option><option>General</option></select></div>
        <div class="field"><span class="field-label">Priority</span>
          <select id="fld-support-priority"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option></select></div>
        <div class="form-actions"><button class="btn btn-ghost" data-action="toggle-form" data-type="support">Cancel</button><button class="btn btn-signal" data-action="create-ticket">Save</button></div>
      </div>
    </div>` : ""}
    <div class="card" style="margin-top:16px;overflow-x:auto;">
      <table class="dtable">
        <thead><tr><th>ID</th><th>Subject</th><th>Customer</th><th>Category</th><th>Status</th><th>Priority</th><th>Updated</th></tr></thead>
        <tbody>
        ${support.tickets.map(t=>`
          <tr class="clickable" data-action="open-ticket" data-id="${t.id}">
            <td style="font-family:var(--font-mono);color:var(--muted);">${t.id}</td>
            <td style="font-weight:600;">${esc(t.subject)}</td>
            <td>${esc(t.customer)}</td>
            <td>${esc(t.category||"")}</td>
            <td>${badge(t.status)}</td>
            <td>${esc(t.priority)}</td>
            <td style="color:var(--muted);">${timeAgo(t.updatedAt)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>
  </div>`;
}
function renderTicketDetail(){
  const t = support.tickets.find(x=>x.id===state.activeTicketId);
  if(!t) return `<div class="page"><p>No ticket selected.</p></div>`;
  const hl = state.highlightTicketId===t.id;
  return `
  <div class="page" style="max-width:760px;">
    <button class="link-btn" style="color:var(--muted);margin-bottom:10px;" data-action="nav" data-page="support">&larr; Back to tickets</button>
    <div class="card ${hl?'highlight':''}" style="padding:20px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div>
          <div style="font-family:var(--font-mono);font-size:12px;color:var(--muted);">${t.id}</div>
          <h1 style="font-family:var(--font-display);font-size:19px;font-weight:700;margin:3px 0;">${esc(t.subject)}</h1>
          <div style="font-size:12px;color:var(--muted);">${esc(t.customer)} · ${esc(t.category||"")} · updated ${timeAgo(t.updatedAt)}</div>
        </div>
        ${badge(t.status)}
      </div>
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap;">
        ${Object.keys(STATUS_META).map(s=>`
          <button class="btn btn-sm" data-action="set-status" data-id="${t.id}" data-status="${s}"
            style="border:1px solid ${t.status===s?'transparent':'var(--line)'};background:${t.status===s?STATUS_META[s].color:'var(--surface)'};color:${t.status===s?'#fff':'var(--ink)'};${t.status===s?'cursor:default;':''}"
            ${t.status===s?'disabled':''}>Mark ${STATUS_META[s].label}</button>`).join("")}
      </div>
      ${(t.location||t.landmark||t.source||(t.troubleshooting_log&&t.troubleshooting_log.length)) ? `
      <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:12px;font-size:12.5px;line-height:1.7;">
        ${t.source ? `<div><b>Source:</b> ${esc(t.source)}</div>` : ""}
        ${t.location ? `<div><b>Location:</b> ${esc(t.location)}</div>` : ""}
        ${t.landmark ? `<div><b>Landmark:</b> ${esc(t.landmark)}</div>` : ""}
        ${(t.troubleshooting_log||[]).length ? `<div><b>Steps already tried:</b> ${t.troubleshooting_log.map(x=>esc(x)).join(" → ")}</div>` : ""}
      </div>` : ""}
    </div>
    <p style="font-size:11.5px;color:var(--muted);margin-top:12px;line-height:1.6;">
      Status changes call <code style="background:var(--surface);border:1px solid var(--line);padding:1px 5px;border-radius:4px;">PUT /api/tickets/${t.id}/status</code>. Reply from the chat widget bottom-right.
    </p>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* ACTIVITIES / COMMUNICATIONS TIMELINE                                    */
/* ---------------------------------------------------------------------- */
function renderActivities(){
  const items = [
    { icon:"phone", title:"Call completed with Priya Raman", meta:"Meera · 20m", at: Date.now()-3600000 },
    { icon:"message", title:"Email sent — renewal reminder to Zenith Retail", meta:"System", at: Date.now()-7200000 },
    { icon:"calendar", title:"Meeting scheduled with Sundar Motors", meta:"Meera", at: Date.now()-9000000 },
    { icon:"chart", title:"Demo given to Coral Hotels", meta:"Karthik", at: Date.now()-18000000 },
    { icon:"doc", title:"Proposal shared with Vantage Pharma", meta:"Meera", at: Date.now()-40000000 },
    { icon:"cart", title:"Payment received — Bluewave Foods invoice", meta:"Finance", at: Date.now()-86400000 },
  ];
  return `
  <div class="page" style="max-width:700px;">
    <h1 class="page-title">Activities & Communications</h1>
    <p class="page-sub">Calls, emails, meetings and messages across every channel.</p>
    <div class="timeline">
      ${items.map(i=>`
        <div class="tl-item">
          <div class="tl-dot"></div>
          <div class="tl-title">${esc(i.title)}</div>
          <div class="tl-meta">${esc(i.meta)} · ${timeAgo(i.at)}</div>
        </div>`).join("")}
    </div>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* CALENDAR                                                                 */
/* ---------------------------------------------------------------------- */
function renderCalendar(){
  const now = new Date();
  const year = now.getFullYear(), month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const monthName = now.toLocaleString("default",{month:"long"});

  const eventsByDay = {};
  DB.tasks.forEach(t=>{
    if(!t.dueDate) return;
    const d = new Date(t.dueDate);
    if(d.getFullYear()===year && d.getMonth()===month) (eventsByDay[d.getDate()] ||= []).push({label:t.title, type:"task"});
  });
  if(DEMO_MODE) [["Demo — Coral Hotels",6,"meeting"],["Follow-up — Vantage Pharma",12,"meeting"],["Renewal call — Zenith",18,"meeting"]].forEach(([label,day,type])=>{
    if(day<=daysInMonth) (eventsByDay[day] ||= []).push({label,type});
  });
  const hasEvents = Object.keys(eventsByDay).length > 0;

  const cells = [];
  for(let i=0;i<startWeekday;i++) cells.push(null);
  for(let d=1; d<=daysInMonth; d++) cells.push(d);

  return `
  <div class="page">
    <h1 class="page-title">Calendar — ${monthName} ${year}</h1>
    <p class="page-sub">Meetings, calls, follow-ups and task due dates.</p>
    ${hasEvents ? "" : `<p style="font-size:12px;color:var(--muted)">No scheduled events this month.</p>`}
    <div class="cal-grid">
      ${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>`<div class="cal-dow">${d}</div>`).join("")}
      ${cells.map(d=>{
        if(d===null) return `<div></div>`;
        const isToday = d===now.getDate();
        const evts = eventsByDay[d]||[];
        return `<div class="cal-cell ${isToday?'today':''}">
          <div class="cal-daynum">${d}</div>
          ${evts.slice(0,3).map(e=>`<div class="cal-evt ${e.type}">${esc(e.label)}</div>`).join("")}
        </div>`;
      }).join("")}
    </div>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* REPORTS (charts via inline SVG, no libraries)                           */
/* ---------------------------------------------------------------------- */
function renderReports(){
  const months = ["Feb","Mar","Apr","May","Jun","Jul"];
  const revData = [320000,410000,380000,460000,520000,610000];
  const maxRev = Math.max(...revData);

  const sourceCounts = {};
  DB.leads.forEach(l=>{ sourceCounts[l.source] = (sourceCounts[l.source]||0)+1; });
  const pieColors = ["var(--signal)","var(--alert)","var(--violet)","var(--success)","#B08900"];
  const pieData = Object.entries(sourceCounts);
  const pieTotal = pieData.reduce((s,[,v])=>s+v,0) || 1;

  let cumulative = 0;
  const pieSlices = pieData.map(([label,val],i)=>{
    const frac = val/pieTotal;
    const start = cumulative/pieTotal*360;
    cumulative += val;
    const end = cumulative/pieTotal*360;
    return { label, val, color: pieColors[i%pieColors.length], start, end };
  });
  function arcPath(cx,cy,r,startDeg,endDeg){
    if(endDeg-startDeg >= 360) return `M${cx},${cy-r} A${r},${r} 0 1 1 ${cx-0.01},${cy-r} A${r},${r} 0 1 1 ${cx},${cy-r}`;
    const toXY = (deg)=>{ const rad=(deg-90)*Math.PI/180; return [cx+r*Math.cos(rad), cy+r*Math.sin(rad)]; };
    const [x1,y1] = toXY(startDeg), [x2,y2] = toXY(endDeg);
    const large = endDeg-startDeg > 180 ? 1 : 0;
    return `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`;
  }

  return `
  <div class="page">
    <h1 class="page-title">Reports</h1>
    <p class="page-sub">Sales, revenue, and lead performance.</p>

    <div class="section-head"><h2>Monthly revenue</h2></div>
    <div class="card" style="padding:20px;">
      <svg width="100%" height="180" viewBox="0 0 480 180" preserveAspectRatio="xMinYMin meet">
        ${revData.map((v,i)=>{
          const barW=54, gap=26, x = 20 + i*(barW+gap);
          const h = (v/maxRev)*130;
          return `<rect x="${x}" y="${150-h}" width="${barW}" height="${h}" rx="5" fill="var(--signal)" opacity="0.9"/>
                  <text x="${x+barW/2}" y="168" font-size="10" text-anchor="middle" fill="var(--muted)" font-family="Inter">${months[i]}</text>`;
        }).join("")}
      </svg>
    </div>

    <div class="section-head"><h2>Lead source breakdown</h2></div>
    <div class="card" style="padding:20px;display:flex;gap:24px;align-items:center;flex-wrap:wrap;">
      <svg width="150" height="150" viewBox="0 0 150 150">
        ${pieSlices.map(s=>`<path d="${arcPath(75,75,70,s.start,s.end)}" fill="${s.color}"/>`).join("")}
        <circle cx="75" cy="75" r="38" fill="var(--surface)"/>
      </svg>
      <div>
        ${pieSlices.length ? pieSlices.map(s=>`
          <div style="display:flex;align-items:center;gap:7px;font-size:12px;margin-bottom:5px;">
            <span class="dot" style="background:${s.color}"></span> ${esc(s.label)} <span style="color:var(--muted)">(${s.val})</span>
          </div>`).join("") : `<div style="font-size:12px;color:var(--muted)">No lead-source data available.</div>`}
      </div>
    </div>

    <div class="section-head"><h2>Top sales reps</h2></div>
    <div class="card">
      ${DB.team.filter(m=>m.department==="Sales").sort((a,b)=>b.achieved-a.achieved).map(m=>`
        <div class="row" style="cursor:default;">
          <div style="flex:1;">
            <div class="row-title">${esc(m.name)}</div>
            <div class="row-sub">${fmtMoney(m.achieved)} of ${fmtMoney(m.target)} target</div>
          </div>
          <div style="width:120px;background:var(--paper);border-radius:6px;height:8px;overflow:hidden;">
            <div style="width:${Math.min(100,(m.achieved/(m.target||1))*100)}%;height:100%;background:var(--success);"></div>
          </div>
        </div>`).join("")}
    </div>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* ANALYTICS (KPIs)                                                         */
/* ---------------------------------------------------------------------- */
function renderAnalytics(){
  const won = DB.opportunities.filter(o=>o.stage==="Won");
  const totalOpps = DB.opportunities.length || 1;
  const kpis = [
    ["Customer Acquisition Cost", fmtMoney(18500), "avg. spend per new customer this quarter"],
    ["Customer Lifetime Value", fmtMoney(940000), "avg. revenue per customer, 3yr horizon"],
    ["Retention Rate", "91%", "customers retained YoY"],
    ["Churn Rate", "9%", "customers lost YoY"],
    ["Conversion Rate", `${Math.round(won.length/totalOpps*100)}%`, "opportunities won vs total"],
    ["Avg Deal Size", fmtMoney(won.length ? won.reduce((s,o)=>s+Number(o.amount||0),0)/won.length : 0), "average value of won deals"],
  ];
  return `
  <div class="page">
    <h1 class="page-title">Analytics</h1>
    <p class="page-sub">Key performance indicators across the funnel.</p>
    <div class="kpi-grid">
      ${kpis.map(([label,val,note])=>`
        <div class="card kpi-card"><div class="kpi-label">${label}</div><div class="kpi-value">${val}</div><div class="kpi-note">${note}</div></div>`).join("")}
    </div>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* AI ASSISTANT (mock — swap generateAIReply for a real API call)          */
/* ---------------------------------------------------------------------- */
function generateAIReply(text){
  const t = text.toLowerCase();
  if(t.includes("summar")){
    const c = DB.customers[0];
    return `Summary for ${c.name} (${c.company}): status ${c.status}, owned by ${c.owner}, sourced via ${c.source}. Recent notes mention interest in the Premium Plan and a request for custom pricing — worth a follow-up call this week.`;
  }
  if(t.includes("email") || t.includes("draft")){
    return `Draft:\n\nSubject: Following up on your CRM Pro renewal\n\nHi there — wanted to check in ahead of your renewal date. Happy to walk through the new Campaigns module if useful, and can put together custom pricing for your team size. Let me know a good time this week.\n\nBest,\nMeera`;
  }
  if(t.includes("forecast")){
    const pipeline = DB.opportunities.filter(o=>!["Won","Lost"].includes(o.stage));
    const weighted = pipeline.reduce((s,o)=>s+Number(o.amount||0)*(Number(o.probability||0)/100),0);
    return `Pipeline forecast: ${pipeline.length} open opportunities, weighted value ${fmtMoney(weighted)} based on current probabilities. Highest-confidence deal: ${pipeline.sort((a,b)=>b.probability-a.probability)[0]?.name || "—"}.`;
  }
  if(t.includes("sentiment")){
    return `Sentiment check on recent support messages: mostly neutral-to-frustrated on open tickets (login and billing issues), positive on resolved tickets. Recommend prioritizing TCK-1040 (high priority, pending) today.`;
  }
  if(t.includes("next") || t.includes("recommend")){
    return `Next-best actions: 1) Call Priya Raman about the license renewal (task due today). 2) Send the Sundar Motors proposal — it's been in "Proposal Sent" the longest. 3) Follow up on the overdue Zenith Retail invoice.`;
  }
  return `Here's what I can help with: customer summaries, drafting follow-up emails, sales forecasting, sentiment analysis on conversations, and next-best-action recommendations. Try asking "summarize Zenith Retail" or "forecast this month".`;
}
function renderAI(){
  return `
  <div class="page">
    <h1 class="page-title">${icon("sparkles",18,"var(--violet)")} AI Assistant</h1>
    <p class="page-sub">Customer summaries, email drafts, forecasting, sentiment, next-best actions.</p>
    <div class="ai-chat">
      <div class="ai-body" id="ai-body">
        ${state.aiMessages.map(m=>`<div class="ai-bubble ${m.from==='user'?'user':'bot'}">${esc(m.text).replace(/\n/g,"<br/>")}</div>`).join("")}
      </div>
      <div class="ai-suggest">
        <button class="demo-btn" data-action="ai-suggest" data-text="Summarize Zenith Retail">Summarize a customer</button>
        <button class="demo-btn" data-action="ai-suggest" data-text="Draft a follow-up email">Draft an email</button>
        <button class="demo-btn" data-action="ai-suggest" data-text="Forecast this month's sales">Forecast sales</button>
        <button class="demo-btn" data-action="ai-suggest" data-text="What should I do next?">Next-best action</button>
      </div>
      <div class="chat-foot" style="border-top:1px solid var(--line);padding:12px 0 0;">
        <input id="ai-draft" placeholder="Ask the AI assistant…" />
        <button class="send-btn" data-action="ai-send">${icon("send",14,"#fff")}</button>
      </div>
    </div>
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* SETTINGS                                                                 */
/* ---------------------------------------------------------------------- */
function renderSettings(){
  const sections = [
    ["User Management", ["Agent Meera — Admin","Agent Karthik — Sales","Agent Lakshmi — Support"]],
    ["Roles & Permissions", ["Admin — full access","Sales — leads, opportunities, sales","Support — tickets, chat"]],
    ["Departments", ["Sales","Support","Finance","Marketing"]],
    ["Email Templates", ["Renewal reminder","Welcome email","Invoice overdue"]],
    ["SMS Templates", ["OTP","Payment reminder"]],
    ["Integrations", ["Email (connected)","WhatsApp Business (connected)","SMS Gateway (not connected)"]],
    ["API Keys", ["Production key — •••• 8f21","Sandbox key — •••• c003"]],
    ["Audit Logs", ["Meera updated TCK-1040 status → pending","Karthik created lead: GreenLeaf Organics"]],
  ];
  return `
  <div class="page">
    <h1 class="page-title">Settings</h1>
    <p class="page-sub">Users, roles, templates, integrations and API keys.</p>
    ${sections.map(([title,items])=>`
      <div class="section-head"><h2>${title}</h2></div>
      <div class="card">
        ${items.map(i=>`<div class="row" style="cursor:default;"><span style="font-size:12.5px;">${esc(i)}</span></div>`).join("")}
      </div>`).join("")}
  </div>`;
}

/* ---------------------------------------------------------------------- */
/* CHAT WIDGET (floats on every page)                                      */
/* ---------------------------------------------------------------------- */
function renderChat(){
  const b = state.bot;
  return `
  <div class="chat-wrap">
    ${state.chatOpen ? `
    <div class="chat-panel">
      <div class="chat-head">
        <div style="min-width:0;">
          <div class="chat-head-eyebrow">Self-care assistant</div>
          <div class="chat-head-title">${b.ticketId ? `Ticket ${esc(b.ticketId)} raised` : "How can we help?"}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="toast-x" data-action="bot-reset" style="font-size:11px;">New chat</button>
          <button class="toast-x" data-action="toggle-chat">${icon("x",16,"#9AA3AF")}</button>
        </div>
      </div>
      ${b.ticketId ? `<button class="chat-open-ticket" data-action="open-ticket" data-id="${esc(b.ticketId)}">Open full ticket ${icon("arrowUp",12)}</button>` : ""}
      <div class="chat-body" id="chat-body">
        ${b.messages.map(m=>`<div class="bubble ${m.from==='user'?'agent':'customer'}" style="white-space:pre-wrap;">${esc(m.text)}</div>`).join("")}
        ${b.busy ? `<div class="bubble customer">…</div>` : ""}
      </div>
      ${(b.quick.length && !b.busy) ? `<div class="bot-quick">${b.quick.map(q=>`<button data-action="bot-quick" data-text="${esc(q)}">${esc(q)}</button>`).join("")}</div>` : ""}
      <div class="chat-foot">
        <input id="chat-draft" placeholder="Describe your issue…" autocomplete="off" />
        <button class="send-btn" data-action="send-message" ${b.busy?"disabled":""}>${icon("send",14,"#fff")}</button>
      </div>
    </div>` : ""}
    <button class="fab" data-action="toggle-chat">${state.chatOpen ? icon("x",20) : icon("message",20)}</button>
  </div>`;
}

/* ---- bot conversation (talks to POST /api/chat) ---- */
function botGreeting(){ return { from:"bot", text:"Hi! I'm your self-care assistant. Tell me what's wrong with your connection, billing or account and I'll help you fix it." }; }
function botSid(){
  try{
    let s = localStorage.getItem("bot_sid");
    if(!s){ s = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "s-" + Date.now() + Math.random().toString(36).slice(2); localStorage.setItem("bot_sid", s); }
    return s;
  }catch{ return "s-" + Date.now(); }
}
function freshBot(sid){ return { sid, messages:[botGreeting()], quick:[], busy:false, ticketId:null }; }
function loadBot(){
  const sid = botSid(); const b = freshBot(sid);
  try{
    const raw = JSON.parse(localStorage.getItem("bot_state") || "null");
    if(raw && Array.isArray(raw.messages) && raw.messages.length){
      b.messages = raw.messages; b.quick = Array.isArray(raw.quick) ? raw.quick : []; b.ticketId = raw.ticketId || null;
    }
  }catch{}
  return b;
}
function saveBot(){
  try{ localStorage.setItem("bot_state", JSON.stringify({ messages:state.bot.messages.slice(-60), quick:state.bot.quick, ticketId:state.bot.ticketId })); }catch{}
}
async function sendToBot(text){
  const b = state.bot;
  text = (text||"").trim();
  if(!text || b.busy) return;
  b.messages.push({ from:"user", text }); b.quick = []; b.busy = true; saveBot(); render();
  try{
    const d = await http("POST", "/api/chat", { session_id:b.sid, message:text });
    b.messages.push({ from:"bot", text:d.reply || "" });
    b.quick = d.quick_replies || [];
    if(d.ticket_id && d.ticket_id !== b.ticketId){ b.ticketId = d.ticket_id; loadTickets(); }
  }catch(err){
    console.error("chat failed", err);
    b.messages.push({ from:"bot", text:"Sorry, I couldn't reach the server. Please try again in a moment." });
    b.quick = [];
  }finally{
    b.busy = false; saveBot(); render();
  }
}
async function resetBot(){
  try{ await http("POST", "/api/chat/reset", { session_id:state.bot.sid }); }catch(e){ console.warn("reset failed", e); }
  state.bot = freshBot(state.bot.sid); saveBot(); render();
}

function renderToast(t){
  return `
  <div class="toast">
    <div class="toast-icon">${icon("zap",13,"#12141A",2.5)}</div>
    <div style="flex:1;min-width:0;">
      <div class="toast-title">${esc(t.title)}</div>
      <div class="toast-body">${esc(t.body||"")}</div>
    </div>
    <button class="toast-x" data-action="dismiss-toast" data-id="${t.id}">${icon("x",13,"#9AA3AF")}</button>
  </div>`;
}

/* ============================================================================
   EVENT HANDLER — single place owning "what happens on a backend event"
   ============================================================================ */
function onEvent(event){
  state.eventLog.unshift({ ...event, at: Date.now() });
  state.eventLog = state.eventLog.slice(0, 30);

  const id = Math.random().toString(36).slice(2);
  state.toasts.push({ id, title: event.title, body: event.body });
  setTimeout(()=>{ state.toasts = state.toasts.filter(x=>x.id!==id); render(); }, 4500);

  if(event.ticketId){
    state.activeTicketId = event.ticketId;
    state.page = "ticketDetail";
    state.highlightTicketId = event.ticketId;
    setTimeout(()=>{ state.highlightTicketId = null; render(); }, 2200);
    if(event.type === "new_message") state.chatOpen = true;
  } else if(event.type === "new_ticket"){
    state.page = "support";
  } else if(event.type === "lead_assigned"){
    state.page = "leads";
  } else if(event.type === "invoice_overdue"){
    state.page = "invoices";
  }
  render();
}

/* ============================================================================
   ACTIONS
   ============================================================================ */
async function fireDemoEvent(type){
  const t = support.tickets[Math.floor(Math.random()*support.tickets.length)] || { id:null, customer:"A customer" };
  const events = {
    new_ticket: { type:"new_ticket", ticketId:null, title:"New ticket created", body:"A new ticket came in — routed to Support." },
    new_message: { type:"new_message", ticketId:t.id, title:"Customer replied", body:`${t.customer} replied on ${t.id} — chat opened.` },
    sla_breach: { type:"sla_breach", ticketId:t.id, title:"SLA breach", body:`${t.id} is over its response SLA.` },
    lead_assigned: { type:"lead_assigned", ticketId:null, title:"New lead assigned to you", body:"Routed to Leads." },
    invoice_overdue: { type:"invoice_overdue", ticketId:null, title:"Invoice overdue", body:"Routed to Invoices." },
  };
  await api.pushEvent(events[type]);
}

function scrollChatToBottom(){ const b=document.getElementById("chat-body"); if(b) b.scrollTop=b.scrollHeight; }
function scrollAIToBottom(){ const b=document.getElementById("ai-body"); if(b) b.scrollTop=b.scrollHeight; }

function wireEvents(){
  document.getElementById("app").addEventListener("click", async (e)=>{
    const el = e.target.closest("[data-action]");
    if(!el){ if(state.notifOpen && !e.target.closest(".notif-panel,.bell-btn")){ state.notifOpen=false; render(); } return; }
    const action = el.dataset.action;

    if(action==="nav"){ state.page = el.dataset.page; state.notifOpen=false; render(); }
    else if(action==="toggle-notif"){ state.notifOpen = !state.notifOpen; render(); }
    else if(action==="open-ticket"){ state.activeTicketId = el.dataset.id; state.page = "ticketDetail"; render(); }
    else if(action==="toggle-chat"){ state.chatOpen = !state.chatOpen; render(); setTimeout(scrollChatToBottom,0); }
    else if(action==="dismiss-toast"){ state.toasts = state.toasts.filter(t=>t.id!==el.dataset.id); render(); }
    else if(action==="demo-event"){ fireDemoEvent(el.dataset.type); }
    else if(action==="toggle-form"){ const ty=el.dataset.type; state.formOpen[ty]=!state.formOpen[ty]; render(); }
    else if(action==="set-status"){
      try{ await api.updateTicketStatus(el.dataset.id, el.dataset.status); await loadTickets(); }   // backend broadcasts the event itself
      catch(err){ console.error(err); pushToast("Could not update status", "The backend did not respond."); }
    }
    else if(action==="create-ticket"){
      const subject = document.getElementById("fld-support-subject").value.trim();
      const customer = document.getElementById("fld-support-customer").value.trim();
      const category = document.getElementById("fld-support-category").value;
      const priority = document.getElementById("fld-support-priority").value;
      if(!subject || !customer) return;
      try{ await api.createTicket({ subject, customer, priority, category }); state.formOpen["support"] = false; await loadTickets(); }   // backend broadcasts the event itself
      catch(err){ console.error(err); pushToast("Could not create ticket", "The backend did not respond."); }
    }
    else if(action==="send-message"){
      const input = document.getElementById("chat-draft");
      const text = input ? input.value.trim() : "";
      if(!text) return;
      input.value = "";
      sendToBot(text);
    }
    else if(action==="bot-quick"){ sendToBot(el.dataset.text); }
    else if(action==="bot-reset"){ resetBot(); }
    else if(action==="save-record"){
      const type = el.dataset.type; const def = ENTITY_DEFS[type];
      const data = {};
      for(const f of def.fields){
        const node = document.getElementById(`fld-${type}-${f.key}`);
        if(!node) continue;
        data[f.key] = f.type==="number" ? Number(node.value||0) : node.value;
      }
      if(def.required || def.fields.some(f=>f.required)){
        const missing = def.fields.filter(f=>f.required && !data[f.key]);
        if(missing.length) return;
      }
      if(def.kanban && !data[def.stageField]) data[def.stageField] = def.stages[0];
      const r = await api.createRecord(type, data);
      state.formOpen[type] = false;
      await api.pushEvent({ type:`${type}_created`, ticketId:null, title:`New ${def.label.replace(/s$/,"")} created`, body: data.name || data.title || data.customer || "" });
    }
    else if(action==="delete-record"){
      await api.deleteRecord(el.dataset.type, el.dataset.id);
      render();
    }
    else if(action==="move-stage"){
      await api.updateRecord(el.dataset.type, el.dataset.id, { [ENTITY_DEFS[el.dataset.type].stageField]: el.dataset.stage });
      render();
    }
    else if(action==="ai-suggest"){
      sendAIMessage(el.dataset.text);
    }
    else if(action==="ai-send"){
      const input = document.getElementById("ai-draft");
      const text = input.value.trim();
      if(!text) return;
      input.value = "";
      sendAIMessage(text);
    }
  });

  document.getElementById("app").addEventListener("keydown", (e)=>{
    if(e.target.id === "chat-draft" && e.key === "Enter") document.querySelector('[data-action="send-message"]').click();
    if(e.target.id === "ai-draft" && e.key === "Enter") document.querySelector('[data-action="ai-send"]').click();
  });

}

function sendAIMessage(text){
  state.aiMessages.push({ from:"user", text });
  render(); setTimeout(scrollAIToBottom,0);
  setTimeout(()=>{
    state.aiMessages.push({ from:"bot", text: generateAIReply(text) });
    render(); setTimeout(scrollAIToBottom,0);
  }, 500);
}

/* ============================================================================
   BOOT
   ============================================================================ */
document.head.insertAdjacentHTML("beforeend", `<style>
  .bot-quick{display:flex;gap:6px;flex-wrap:wrap;padding:0 14px 8px;}
  .bot-quick button{border:1px solid var(--line);background:var(--surface);border-radius:999px;padding:5px 11px;font-size:12px;cursor:pointer;}
  .bot-quick button:hover{background:var(--paper);}
  .send-btn:disabled{opacity:.5;cursor:default;}
</style>`);
wireEvents();     // attach listeners ONCE (they used to be re-attached on every render)
render();
loadTickets();    // real tickets from the backend
connectEvents();  // live events (SSE)
