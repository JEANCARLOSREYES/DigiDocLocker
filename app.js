(function () {
  "use strict";

  const L = window.Locker;
  const storageKey = "digidoclocker-demo-v1";
  const main = document.querySelector("main");
  const navElement = document.querySelector("#navigation");
  const dialog = document.querySelector("#detail");
  const roleSelect = document.querySelector("#role");
  const banner = document.querySelector("#banner");
  const menu = document.querySelector("#menu-toggle");
  const sidebar = document.querySelector(".sidebar");
  const originals = new Map();
  const requesterNames = ["Civic Services Desk", "Harbor Employment Office"];
  const orgNames = Object.keys(L.organizations);
  const layouts = {
    citizen: { dashboard: "Dashboard", documents: "My Documents", upload: "Upload Documents", applications: "Certificate Applications", requests: "Document Requests", organizations: "Organizations", profile: "Profile" },
    issuer: { dashboard: "Dashboard", verification: "Verification Center", issuance: "Certificate Applications", organizations: "Organizations" },
    requester: { dashboard: "Dashboard", verify: "Verify a Certificate", organizations: "Organizations" }
  };
  let storageAvailable = true;
  let state;
  try {
    const saved = localStorage.getItem(storageKey);
    state = saved ? JSON.parse(saved) : L.seed();
  } catch {
    storageAvailable = false;
    state = L.seed();
  }
  let role = "citizen";
  let page = "dashboard";
  let citizenId = L.demoId;
  let requester = requesterNames[0];
  let issuer = "";
  let registering = false;
  let useSample = false;

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const date = value => value ? dateFormatter.format(new Date(value + "T00:00:00Z")) : "None";
  const docs = () => state.documents.filter(doc => doc.owner === citizenId);
  const requests = () => state.requests.filter(item => item.owner === citizenId);
  const status = doc => L.displayStatus(doc);
  const badge = value => '<span class="badge ' + esc(value.toLowerCase().replaceAll(" ", "-")) + '">' + esc(value) + '</span>';
  const empty = value => '<p class="empty">' + esc(value) + '</p>';
  const messageBox = '<p class="form-error" role="alert" tabindex="-1" hidden></p>';

  function button(label, attributes, style = "") {
    return '<button class="button ' + style + '" ' + attributes + '>' + esc(label) + '</button>';
  }
  const link = (pageName, label, style = "") => button(label, 'type="button" data-page="' + pageName + '"', style);
  const action = (name, label, id = "") => button(label, 'type="button" data-action="' + name + '" data-id="' + esc(id) + '"', "secondary");
  const submit = (label, value = "") => button(label, 'type="submit" name="decision" value="' + value + '"');
  const decline = (label, value) => button(label, 'type="submit" name="decision" value="' + value + '"', "danger");
  const group = (...parts) => '<div class="actions">' + parts.join("") + '</div>';
  const grid = (...parts) => '<div class="grid">' + parts.join("") + '</div>';
  const card = (title, contents) => '<section class="card stack"><h2>' + esc(title) + '</h2>' + contents + '</section>';
  const heading = (title, subtitle, control = "") =>
    '<header class="heading"><div><h1>' + esc(title) + '</h1><p>' + esc(subtitle) + '</p></div>' + control + '</header>';
  const option = (value, selected) => '<option' + (selected ? " selected" : "") + '>' + esc(value) + '</option>';

  function field(label, name, attributes = "") {
    return '<label class="field">' + esc(label) + '<input name="' + name + '" ' + attributes + '></label>';
  }
  function select(label, name, values, selected = "") {
    return '<label class="field">' + esc(label) + '<select name="' + name + '">' +
      values.map(value => option(value, value === selected)).join("") + '</select></label>';
  }
  function form(name, contents, id = "") {
    return '<form data-form="' + name + '" data-id="' + esc(id) + '" novalidate>' + messageBox + contents + '</form>';
  }
  function check(label, name) {
    return '<label class="check"><input type="checkbox" name="' + name + '">' + esc(label) + '</label>';
  }
  function records(entries) {
    return '<dl class="record">' + entries.map(([label, value]) =>
      '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>').join("") + '</dl>';
  }
  function recordFields() {
    return '<div class="form-grid">' + select("Issuing organization", "issuer", orgNames) +
      select("Document type", "title", L.organizations[orgNames[0]]) + '</div>';
  }
  function download(doc) {
    const url = originals.get(doc.id) || (doc.filename === "sample-mark-sheet.pdf" ? "sample-mark-sheet.pdf" : "");
    return url ? '<p><a href="' + esc(url) + '" download="' + esc(doc.filename) + '">Download fictional source file</a></p>' : "";
  }
  function showBanner(message) {
    banner.hidden = !message;
    banner.textContent = message;
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      storageAvailable = false;
    }
  }
  function render(focus = false) {
    const signedOut = role === "citizen" && !citizenId;
    const items = { ...(signedOut ? {} : layouts[role]), guide: "Demo Guide" };
    navElement.innerHTML = Object.entries(items).map(([target, label]) =>
      '<button class="nav-button' + (target === "guide" ? " mobile-guide" : "") + '" type="button" data-page="' + target + '"' +
      (target === page ? ' aria-current="page"' : "") + '>' + label + '</button>').join("");
    document.querySelector("#current-view").textContent = signedOut && page !== "guide" ? "Demo sign-in" : items[page];
    main.innerHTML = signedOut && page !== "guide" ? auth() : views[page]();
    if (focus) main.focus();
  }
  function go(next) {
    if (dialog.open) dialog.close();
    page = next === "guide" || Object.hasOwn(layouts[role], next) ? next : "dashboard";
    useSample = false;
    menu.setAttribute("aria-expanded", "false");
    sidebar.classList.remove("menu-open");
    showBanner("");
    render(true);
  }

  function hero(title, explanation, control) {
    return '<section class="hero"><div><h1>' + esc(title) + '</h1><p>' + esc(explanation) + '</p>' + control +
      '</div><div class="hero-art" aria-hidden="true"></div></section>';
  }
  function dashboard() {
    if (role === "issuer") {
      const count = state.documents.filter(doc => status(doc) === "In review").length;
      const open = state.applications.filter(item => item.status === "Submitted").length;
      return hero("Issuer workspace", "Review source records and issue certificates to citizens.", link("verification", "Open Verification Center")) +
        grid(card("Source reviews", '<p>' + count + ' waiting for comparison.</p>' + link("verification", "Review documents", "secondary")),
          card("Certificate applications", '<p>' + open + ' awaiting a decision.</p>' + link("issuance", "Review applications", "secondary")));
    }
    if (role === "requester") {
      return hero("Requester workspace", "Send an access request and verify a certificate after the citizen approves it.", link("verify", "Verify a certificate")) +
        card("Try an example", '<p>Use DD-1001 for a new request or look for the seeded sensitive request for DD-1003.</p>');
    }
    const list = docs();
    const pending = requests().filter(item => item.status === "Pending").length;
    const counts = [
      ["Documents", list.filter(doc => !doc.archived).length],
      ["Verified", list.filter(doc => status(doc) === "Verified").length],
      ["In review", list.filter(doc => status(doc) === "In review").length],
      ["Open requests", pending]
    ];
    const activity = state.activity.filter(item => item.owner === citizenId).slice(0, 4);
    const recap = activity.length ? '<ul class="list">' + activity.map(item =>
      '<li><strong>' + esc(item.text) + '</strong><time datetime="' + item.date + '">' + date(item.date) + '</time></li>').join("") + '</ul>' :
      empty("Your activity will appear here.");
    return hero("Welcome, " + state.citizens[citizenId].name.split(" ")[0],
      "Find your documents, check their status, and manage access.", link("upload", "Upload document")) +
      '<div class="stats">' + counts.map(([label, count]) =>
        '<div class="stat"><span>' + label + '</span><strong>' + count + '</strong></div>').join("") + '</div>' +
      '<div class="grid dashboard-grid">' +
      card("My Documents", documentTable(list.filter(doc => !doc.archived).slice(0, 4)) + link("documents", "Browse library", "secondary")) +
      card("Recent activity", recap + (pending ? link("requests", "Review access requests", "secondary") : "")) + '</div>';
  }

  function documentTable(list) {
    if (!list.length) return empty("No documents match this view.");
    return '<div class="table-wrap"><table aria-label="Documents"><thead><tr><th scope="col">Document</th><th scope="col">Status</th><th scope="col">Added</th><th scope="col">Action</th></tr></thead><tbody>' +
      list.map(doc => '<tr><td><strong>' + esc(doc.title) + '</strong> <span class="small">' + esc(doc.id) +
        '</span></td><td data-label="Status">' + badge(status(doc)) + '</td><td data-label="Added">' + date(doc.added) +
        '</td><td><button class="text-button" type="button" data-action="document" data-id="' + esc(doc.id) +
        '" aria-label="' + esc("View " + doc.title + " " + doc.id) + '">View details</button></td></tr>').join("") +
      '</tbody></table></div>';
  }
  function filtered({ query = "", status: selected = "All statuses", sort = "Newest first" } = {}) {
    const term = query.trim().toLowerCase();
    return docs().filter(doc => (selected === "All statuses" || status(doc) === selected) &&
      (doc.title + " " + doc.issuer + " " + doc.id).toLowerCase().includes(term)
    ).sort((a, b) => sort === "Name A–Z" ? a.title.localeCompare(b.title) :
      sort === "Oldest first" ? a.added.localeCompare(b.added) : b.added.localeCompare(a.added));
  }
  function documents() {
    return heading("My Documents", "Find a certificate or archive an expired record.", link("upload", "Upload document")) +
      '<section class="card"><form id="filters" class="filters">' + field("Search", "query", 'type="search" placeholder="Name, issuer, or ID"') +
      select("Status", "status", ["All statuses", "Verified", "In review", "Rejected", "Expired", "Archived"]) +
      select("Sort", "sort", ["Newest first", "Oldest first", "Name A–Z"]) +
      '</form><div id="document-results" aria-live="polite">' + documentTable(filtered()) + '</div></section>';
  }
  function upload() {
    const controls = form("upload", action("sample", "Use sample mark sheet") +
      field("Choose a sample file", "file", 'type="file" accept=".pdf,.jpg,.jpeg,.png"') +
      '<p class="small" id="file-choice">PDF, JPG, or PNG, up to 5 MB.</p>' + recordFields() +
      '<div class="form-grid">' + field("Name on the document", "holder", 'maxlength="60"') +
      field("Issuer reference", "reference", 'maxlength="24" placeholder="NRC-0832"') + '</div>' +
      check("This document contains sensitive fictional information.", "sensitive") + submit("Upload for review"));
    return heading("Upload Documents", "Add a fictional scan and transcribe the fields an issuer will compare.") +
      grid(card("Add a document", controls), card("After upload",
        '<p>New records appear in My Documents as In review. An issuer compares the submitted details with a matching source before approving the document.</p>' +
        '<p class="callout">Record details stay in this browser. A file you choose can be downloaded again during this page session.</p><a href="sample-mark-sheet.pdf" download>Download the fictional sample PDF</a>'));
  }
  function applications() {
    const entries = state.applications.filter(item => item.owner === citizenId);
    return heading("Certificate Applications", "Apply to a fictional issuer and track its decision.") + grid(
      card("Apply for a certificate", form("apply", recordFields() +
        field("Prerequisite reference", "reference", 'maxlength="11" placeholder="DEMO-REQ-01"') +
        '<p class="small">Use a fictional reference like DEMO-REQ-01.</p>' + submit("Submit application"))),
      card("Your applications", entries.length ? '<ul class="list">' + entries.map(item =>
        '<li><div class="card-top"><strong>' + esc(item.title) + '</strong>' + badge(item.status) + '</div><p>' +
        esc(item.id + " · " + item.issuer) + '</p>' + (item.reason ? '<p>Issuer note: ' + esc(item.reason) + '</p>' : "") +
        (item.documentId ? action("document", "View issued certificate", item.documentId) : "") + '</li>').join("") + '</ul>' :
        empty("You have not applied for a certificate yet.")));
  }
  function citizenRequests() {
    const entries = requests();
    return heading("Document Requests", "Review who is asking to see a certificate before granting access.") +
      (entries.length ? grid(...entries.map(item => {
        const doc = state.documents.find(record => record.id === item.documentId);
        const extra = !doc?.sensitive ? "" : '<p class="callout">Sensitive certificate. Approval requires a verified demo identity and an additional code.</p>' +
          (state.citizens[citizenId].identityVerified ? field("Step-up verification code", "code", 'inputmode="numeric" maxlength="6" placeholder="Demo code: 246810"') :
            link("profile", "Verify your demo identity", "secondary"));
        return card(doc?.title || "Certificate", badge(item.status) + '<p><strong>' + esc(item.requester) +
          '</strong> · ' + esc(item.id) + '</p><p>' + esc(item.purpose) + '</p>' +
          (item.status === "Pending" ? form("access", extra + group(submit("Approve access", "approve"), decline("Deny", "deny")), item.id) : ""));
      })) : empty("No organizations have requested access to your records."));
  }

  function issuerFilter() {
    return '<div class="card filters">' + select("Filter by issuer", "organization-filter", ["All issuers", ...orgNames], issuer || "All issuers") + '</div>';
  }
  function verification() {
    const pending = state.documents.filter(doc => status(doc) === "In review" && (!issuer || issuer === doc.issuer));
    return heading("Verification Center", "Compare the submitted digital record with the issuer’s fictional source.") + issuerFilter() +
      (pending.length ? '<div class="stack">' + pending.map(doc => {
        const source = L.findSource(state, doc);
        const comparison = '<div><h3>Submitted record</h3>' +
          records([["Type", doc.title], ["Holder", doc.holder], ["Reference", doc.reference], ["File", doc.filename]]) + download(doc) + '</div>' +
          '<div><h3>Issuer source record</h3>' + (source ?
            records([["Type", source.title], ["Holder", source.holder], ["Reference", source.reference]]) :
            empty("No issuer source matches this reference.")) + '</div>';
        return card(doc.title, '<p>' + esc(doc.id + " · " + doc.issuer) + '</p>' + '<div class="grid">' + comparison + '</div>' +
          form("review", check("I compared the submitted fields against the issuer source.", "checked") +
            field("Reason if rejected", "reason", 'maxlength="180"') +
            group(submit("Approve verification", "approve"), decline("Reject", "reject")), doc.id));
      }).join("") + '</div>' : empty("No documents are awaiting review for this issuer."));
  }
  function issuance() {
    const entries = state.applications.filter(item => !issuer || issuer === item.issuer);
    return heading("Certificate Applications", "Review prerequisites and issue certificates to citizens.") + issuerFilter() +
      (entries.length ? grid(...entries.map(item => card(item.title, badge(item.status) +
        records([["Application", item.id], ["Applicant", state.citizens[item.owner].name], ["Issuer", item.issuer],
          ["Prerequisite reference", item.reference], ["Submitted", date(item.submitted)]]) +
        (item.status === "Submitted" ? form("issuance", check("I checked that the application meets the fictional prerequisites.", "checked") +
          field("Reason if declined", "reason", 'maxlength="180"') +
          group(submit("Issue certificate", "issue"), decline("Decline", "decline")), item.id) :
          '<p>' + esc(item.documentId ? "Issued certificate " + item.documentId : item.reason) + '</p>')))) :
        empty("There are no applications for this issuer."));
  }

  function requesterView() {
    const items = state.requests.filter(item => item.requester === requester);
    return heading("Verify a Certificate", "Request access by ID. Certificate details appear after the citizen grants access.") +
      grid(card("Send an access request", form("request",
        select("Requester organization", "requester", requesterNames, requester) +
        field("Certificate ID", "id", 'maxlength="12" placeholder="DD-1001"') +
        field("Purpose", "purpose", 'maxlength="180" placeholder="Brief fictional reason"') + submit("Request access"))),
      card("Requests from " + requester, (items.length ? '<ul class="list">' + items.map(item =>
        '<li><div class="card-top"><strong>' + esc(item.documentId + " · " + item.id) + '</strong>' + badge(item.status) + '</div><p>' +
        esc(item.purpose) + '</p>' + (item.status === "Approved" ? action("verify", "Verify certificate", item.id) :
          item.status === "Pending" ? '<p class="small">Certificate details are locked until the citizen responds.</p>' :
          '<p class="small">Access was denied.</p>') + '</li>').join("") + '</ul>' :
        empty("This organization has not requested any certificates.")) + '<div id="verify-result" aria-live="polite"></div>'));
  }
  function organizations() {
    const entries = orgNames.map(name => card(name, badge("Issuer") + '<p>' + esc(L.organizations[name].join(", ")) + '</p>'));
    entries.push(...requesterNames.map(name => card(name, badge("Requester") + '<p>Can request access to a verified demo certificate.</p>')));
    return heading("Organizations", "These fictional organizations take part in the issuer and requester workflows.") + grid(...entries);
  }
  function profile() {
    const account = state.citizens[citizenId];
    return heading("Profile", "View your account or finish the simulated identity verification.") +
      grid(card("Account information", records([["Fictional name", account.name], ["Demo ID", account.id],
        ["Identity", account.identityVerified ? "Verified" : "Verification required"]]) +
        (docs().length ? '<p>' + docs().length + ' document record(s) in this profile.</p>' : empty("This profile has no document records yet.")) +
        action("signout", "Sign out")),
      card("Identity verification", account.identityVerified ?
        '<p class="callout">Your demo identity is verified. An additional code is still needed to share a sensitive record.</p>' :
        '<p>Use the fictional code 246810 to simulate an identity check.</p>' + form("identity",
          field("Demo identity code", "code", 'inputmode="numeric" maxlength="6"') + submit("Verify demo identity"))));
  }
  function auth() {
    const title = registering ? "Create a demo account" : "Sign in to the demo";
    return heading(title, "Use fictional information and the demo code shown below.") + '<div class="auth">' +
      card("Demo access", group(action("sign-in-screen", "Sign in"), action("registration-screen", "Register")) +
        '<p class="callout">' + (registering ? "Choose a new ID such as DEMO-2001. Your sign-in code will be 246810." :
          "Try DEMO-1001 with code 246810, or use an ID you registered.") + '</p>' +
        form(registering ? "register" : "sign-in",
          (registering ? field("Fictional name", "name", 'maxlength="60" autocomplete="off"') : "") +
          field("Demo ID", "id", 'maxlength="9" placeholder="DEMO-1001" autocomplete="off"') +
          (registering ? "" : field("Demo code", "code", 'inputmode="numeric" maxlength="6" autocomplete="off"')) +
          submit(registering ? "Create account" : "Enter workspace"))) + '</div>';
  }
  function guide() {
    return heading("Demo Guide", "Use the role selector to follow a record through DigiDocLocker.") + grid(
      card("Citizen", '<p>Open Upload Documents and choose the built-in mark sheet. For the seeded sensitive request under Document Requests, try the wrong code before using 246810.</p>'),
      card("Issuer / reviewer", '<p>Compare the mark sheet in the Verification Center. Open Certificate Applications and review APP-1001, then confirm the prerequisites and issue it.</p>'),
      card("Requester", '<p>Request DD-1001 or use the existing Civic Services Desk request for DD-1003. Switch to Citizen to approve it, then return to verify.</p>'),
      card("Demo data", '<p>Changes stay in this browser when storage is available. Sign-in, organizations, and access checks are simulations.</p>' +
        action("reset", "Reset fictional demo data")));
  }

  function openDocument(id) {
    if (role !== "citizen") return;
    const doc = docs().find(item => item.id === id);
    if (!doc) return;
    dialog.innerHTML = '<div class="card-top"><h2 id="detail-title">' + esc(doc.title) + '</h2>' + badge(status(doc)) + '</div>' +
      records([["Document ID", doc.id], ["Holder", doc.holder], ["Issuer", doc.issuer], ["Reference", doc.reference],
        ["Format", doc.format], ["Expiry", date(doc.expires)], ["Access", doc.sensitive ? "Sensitive" : "Standard"]]) +
      (doc.reason ? '<p>' + esc(doc.reason) + '</p>' : "") + download(doc) +
      '<form method="dialog">' + group(status(doc) === "Expired" ? action("archive", "Archive expired record", doc.id) : "",
        button("Close", 'type="submit"', "secondary")) + '</form>';
    dialog.showModal();
  }

  function updateTypes(formElement) {
    formElement.elements.title.innerHTML = L.organizations[formElement.elements.issuer.value].map(title => option(title)).join("");
  }
  function chooseSample() {
    const formElement = main.querySelector('[data-form="upload"]');
    useSample = true;
    formElement.elements.file.value = "";
    formElement.elements.issuer.value = "North River College";
    updateTypes(formElement);
    formElement.elements.title.value = "Academic mark sheet";
    formElement.elements.holder.value = "Alex Morgan";
    formElement.elements.reference.value = "NRC-0832";
    formElement.elements.sensitive.checked = true;
    main.querySelector("#file-choice").textContent = "Selected: fictional sample-mark-sheet.pdf";
  }
  function commit(result) {
    save();
    render(true);
    showBanner(result.text + (storageAvailable ? "" : " Browser storage is unavailable. Changes last for this open page."));
  }
  function displayVerification(id) {
    const result = L.verifyRequest(state, requester, id);
    const doc = result.doc;
    main.querySelector("#verify-result").innerHTML = !result.ok ? '<p class="form-error">' + esc(result.text) + '</p>' :
      '<section class="callout stack"><h3>' + esc(result.text) + '</h3>' +
      records([["Certificate", doc.title], ["Holder", doc.holder], ["Issuer", doc.issuer], ["Reference", doc.reference],
        ["Certificate ID", doc.id], ["Expiry", date(doc.expires)]]) + '</section>';
  }

  const views = { dashboard, documents, upload, applications, requests: citizenRequests, verification, issuance,
    verify: requesterView, organizations, profile, guide };

  main.addEventListener("submit", event => {
    event.preventDefault();
    const element = event.target;
    const values = Object.fromEntries(new FormData(element));
    const decision = event.submitter?.value;
    const id = element.dataset.id;
    let result;
    switch (element.dataset.form) {
      case "register":
        result = L.register(state, values);
        if (result.ok) registering = false;
        break;
      case "sign-in":
        result = L.signIn(state, values);
        if (result.ok) citizenId = result.id;
        break;
      case "identity":
        result = L.verifyIdentity(state, citizenId, values.code);
        break;
      case "upload": {
        const sample = { name: "sample-mark-sheet.pdf", type: "application/pdf", size: 1 };
        const file = useSample ? sample : element.elements.file.files[0];
        result = L.upload(state, citizenId, values, file);
        if (result.ok) {
          originals.set(result.id, useSample ? "sample-mark-sheet.pdf" : URL.createObjectURL(file));
          useSample = false;
          page = "documents";
        }
        break;
      }
      case "apply": result = L.apply(state, citizenId, values); break;
      case "access": result = L.decideAccess(state, citizenId, id, decision, values.code); break;
      case "review": result = L.reviewDocument(state, id, decision, Boolean(values.checked), values.reason); break;
      case "issuance": result = L.decideApplication(state, id, decision, Boolean(values.checked), values.reason); break;
      case "request": result = L.requestAccess(state, requester, values); break;
      default: return;
    }
    if (result.ok) commit(result);
    else {
      showBanner("");
      const error = element.querySelector(".form-error");
      error.textContent = result.text;
      error.hidden = false;
      error.focus();
    }
  });

  document.addEventListener("click", event => {
    const target = event.target.closest("button[data-page], button[data-action]");
    if (!target) return;
    if (target.dataset.page) {
      go(target.dataset.page);
      return;
    }
    const id = target.dataset.id;
    switch (target.dataset.action) {
      case "document": openDocument(id); break;
      case "verify": displayVerification(id); break;
      case "sample": chooseSample(); break;
      case "archive": {
        const result = L.archive(state, citizenId, id);
        if (!result.ok) return;
        dialog.close();
        commit(result);
        break;
      }
      case "signout":
        citizenId = null;
        registering = false;
        go("dashboard");
        break;
      case "sign-in-screen":
      case "registration-screen":
        registering = target.dataset.action === "registration-screen";
        go("dashboard");
        break;
      case "reset":
        if (!window.confirm("Restore the original fictional demo data in this browser?")) return;
        originals.forEach(url => { if (url.startsWith("blob:")) URL.revokeObjectURL(url); });
        originals.clear();
        state = L.seed();
        save();
        role = "citizen";
        roleSelect.value = role;
        citizenId = L.demoId;
        requester = requesterNames[0];
        issuer = "";
        go("dashboard");
        showBanner("Original demo data restored.");
        break;
      default: break;
    }
  });

  function refreshResults(element) {
    main.querySelector("#document-results").innerHTML = documentTable(filtered(Object.fromEntries(new FormData(element))));
  }
  main.addEventListener("input", event => {
    if (event.target.form?.id === "filters") refreshResults(event.target.form);
  });
  main.addEventListener("change", event => {
    const control = event.target;
    if (control.form?.id === "filters") refreshResults(control.form);
    if (control.name === "issuer") updateTypes(control.form);
    if (control.name === "organization-filter") {
      issuer = control.value === "All issuers" ? "" : control.value;
      render();
      main.querySelector('[name="organization-filter"]').focus();
    }
    if (control.name === "requester") {
      requester = control.value;
      const values = Object.fromEntries(new FormData(control.form));
      render();
      const formElement = main.querySelector('[data-form="request"]');
      formElement.elements.id.value = values.id;
      formElement.elements.purpose.value = values.purpose;
      formElement.elements.requester.focus();
    }
    if (control.name === "file") {
      useSample = false;
      main.querySelector("#file-choice").textContent = control.files[0] ? "Selected: " + control.files[0].name : "PDF, JPG, or PNG, up to 5 MB.";
    }
  });
  roleSelect.addEventListener("change", () => { role = roleSelect.value; go("dashboard"); });
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", sidebar.classList.toggle("menu-open")));
  render();
}());
