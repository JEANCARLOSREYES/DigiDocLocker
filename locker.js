(function () {
  "use strict";

  const organizations = {
    "Mobility Records Office": ["Driving licence", "Vehicle registration"],
    "North River College": ["Academic mark sheet"],
    "Civic Records Office": ["Residency certificate"]
  };
  const fileTypes = {
    pdf: ["application/pdf"],
    jpg: ["image/jpeg"],
    jpeg: ["image/jpeg"],
    png: ["image/png"]
  };
  const maxFileSize = 5 * 1024 * 1024;
  const demoId = "DEMO-1001";
  const demoCode = "246810";
  const dateAfter = days => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const normalize = value => String(value ?? "").trim().toUpperCase();
  const personName = value => String(value ?? "").trim().replace(/\s+/g, " ");
  const matchText = value => personName(value).toLowerCase();
  const isExpired = doc => Boolean(doc.expires && doc.expires < dateAfter(0));
  const displayStatus = doc => doc.archived ? "Archived" : isExpired(doc) ? "Expired" : doc.status;
  const fail = text => ({ ok: false, text });
  const pass = (text, id) => ({ ok: true, text, id });

  function seed() {
    return {
      citizens: {
        [demoId]: { id: demoId, name: "Alex Morgan", identityVerified: true }
      },
      documents: [
        { id: "DD-1001", owner: demoId, title: "Driving licence", issuer: "Mobility Records Office", holder: "Alex Morgan", reference: "MRO-4207", format: "Issuer record", added: dateAfter(-30), expires: dateAfter(330), status: "Verified", sensitive: false },
        { id: "DD-1002", owner: demoId, title: "Academic mark sheet", issuer: "North River College", holder: "Alex Morgan", reference: "NRC-0832", format: "PDF", added: dateAfter(-7), expires: "", status: "In review", sensitive: true, filename: "sample-mark-sheet.pdf" },
        { id: "DD-1003", owner: demoId, title: "Residency certificate", issuer: "Civic Records Office", holder: "Alex Morgan", reference: "CRO-6711", format: "Issuer record", added: dateAfter(-22), expires: dateAfter(120), status: "Verified", sensitive: true },
        { id: "DD-1004", owner: demoId, title: "Vehicle registration", issuer: "Mobility Records Office", holder: "Alex Morgan", reference: "MRO-3910", format: "Issuer record", added: dateAfter(-400), expires: dateAfter(-2), status: "Verified", sensitive: false }
      ],
      applications: [
        { id: "APP-1001", owner: demoId, title: "Vehicle registration", issuer: "Mobility Records Office", reference: "DEMO-REQ-01", submitted: dateAfter(-1), status: "Submitted" }
      ],
      requests: [
        { id: "REQ-1001", documentId: "DD-1003", owner: demoId, requester: "Civic Services Desk", purpose: "Review a fictional residency application", status: "Pending", stepUp: false }
      ],
      sources: [
        { issuer: "North River College", title: "Academic mark sheet", reference: "NRC-0832", holder: "Alex Morgan" },
        { issuer: "Mobility Records Office", title: "Driving licence", reference: "MRO-4207", holder: "Alex Morgan" },
        { issuer: "Civic Records Office", title: "Residency certificate", reference: "CRO-6711", holder: "Alex Morgan" }
      ],
      activity: [
        { owner: demoId, text: "Civic Services Desk requested a residency certificate.", date: dateAfter(-1) },
        { owner: demoId, text: "Academic mark sheet was added for source review.", date: dateAfter(-7) },
        { owner: demoId, text: "Driving licence was issued to your locker.", date: dateAfter(-30) }
      ],
      next: 1010
    };
  }

  function note(state, owner, text) {
    state.activity.unshift({ owner, text, date: dateAfter(0) });
    state.activity = state.activity.slice(0, 60);
  }

  function register(state, values) {
    const id = normalize(values.id);
    const name = personName(values.name);
    if (!/^DEMO-\d{4}$/.test(id)) return fail("Use a fictional ID in the format DEMO-####.");
    if (state.citizens[id]) return fail("That demo ID already has an account. Sign in or pick a different ID.");
    if (name.length < 2 || name.length > 60) return fail("Enter a fictional name between 2 and 60 characters.");
    state.citizens[id] = { id, name, identityVerified: false };
    note(state, id, "Demo account created.");
    return pass("Account created. Sign in with your demo ID and the displayed demo code.", id);
  }

  function signIn(state, values) {
    const id = normalize(values.id);
    if (!state.citizens[id] || String(values.code).trim() !== demoCode) return fail("That demo ID and code did not match. Check both and try again.");
    return pass("Signed in to the demo workspace.", id);
  }

  function verifyIdentity(state, id, code) {
    if (!state.citizens[id] || String(code).trim() !== demoCode) return fail("That verification code did not match. Use the demo code shown above.");
    state.citizens[id].identityVerified = true;
    note(state, id, "Completed the simulated identity check.");
    return pass("Demo identity verified.");
  }

  function validateFile(file) {
    if (!file || !file.size) return fail("Choose a sample file or use the built-in sample.");
    const extension = file.name.split(".").pop().toLowerCase();
    if (!Object.hasOwn(fileTypes, extension) || (file.type && !fileTypes[extension].includes(file.type))) return fail("Choose a PDF, JPG, or PNG file.");
    if (file.size > maxFileSize) return fail("This demo accepts files up to 5 MB.");
    return pass("File accepted.", extension.toUpperCase());
  }

  function validRecord(values) {
    return Object.hasOwn(organizations, values.issuer) && organizations[values.issuer].includes(values.title);
  }

  function upload(state, owner, values, file) {
    const checked = validateFile(file);
    if (!checked.ok) return checked;
    const holder = personName(values.holder);
    const reference = normalize(values.reference);
    if (!validRecord(values) || holder.length < 2 || holder.length > 60 || !/^[A-Z0-9-]{3,24}$/.test(reference)) {
      return fail("Enter a matching issuer and document type, a fictional holder name, and a source reference.");
    }
    const id = "DD-" + state.next++;
    state.documents.unshift({
      id, owner, title: values.title, issuer: values.issuer, holder, reference,
      format: checked.id, added: dateAfter(0), expires: "", status: "In review",
      sensitive: values.title === "Academic mark sheet" || values.title === "Residency certificate" || Boolean(values.sensitive),
      filename: file.name
    });
    note(state, owner, values.title + " uploaded for review.");
    return pass("Upload accepted. The record is in review until an issuer checks it against the source.", id);
  }

  function apply(state, owner, values) {
    const reference = normalize(values.reference);
    if (!validRecord(values) || !/^DEMO-REQ-\d{2}$/.test(reference)) {
      return fail("Choose a certificate and its issuing organization, then enter a reference in the format DEMO-REQ-##.");
    }
    if (state.applications.some(item => item.owner === owner && item.title === values.title && item.status === "Submitted")) {
      return fail("An application for that certificate is already waiting for the issuer.");
    }
    const id = "APP-" + state.next++;
    state.applications.unshift({ id, owner, title: values.title, issuer: values.issuer, reference, submitted: dateAfter(0), status: "Submitted" });
    note(state, owner, "Applied for a " + values.title.toLowerCase() + ".");
    return pass("Application submitted to " + values.issuer + ".", id);
  }

  function decideApplication(state, id, decision, checked, reason) {
    const item = state.applications.find(record => record.id === id && record.status === "Submitted");
    if (!item) return fail("That application is no longer awaiting review.");
    if (decision === "issue") {
      if (!checked) return fail("Confirm that the application prerequisites were checked before issuing.");
      const citizen = state.citizens[item.owner];
      const documentId = "DD-" + state.next++;
      const reference = "ISS-" + documentId.slice(3);
      const doc = {
        id: documentId, owner: item.owner, title: item.title, issuer: item.issuer, holder: citizen.name, reference,
        format: "Issuer record", added: dateAfter(0), expires: dateAfter(365), status: "Verified",
        sensitive: item.title === "Academic mark sheet" || item.title === "Residency certificate"
      };
      state.documents.unshift(doc);
      state.sources.push({ issuer: doc.issuer, title: doc.title, reference, holder: doc.holder });
      item.status = "Issued";
      item.documentId = documentId;
      note(state, item.owner, item.title + " was issued to your locker.");
      return pass("Certificate issued. It is now in the citizen’s locker.", documentId);
    }
    if (personName(reason).length < 3) return fail("Enter a short reason so the citizen knows what to correct.");
    item.status = "Declined";
    item.reason = personName(reason).slice(0, 180);
    note(state, item.owner, "The issuer declined an application for " + item.title.toLowerCase() + ".");
    return pass("Application declined. The citizen can see the reason.");
  }

  function findSource(state, doc) {
    return state.sources.find(source => source.issuer === doc.issuer && source.reference === doc.reference);
  }

  function reviewDocument(state, id, decision, checked, reason) {
    const doc = state.documents.find(record => record.id === id && record.status === "In review" && !record.archived);
    if (!doc) return fail("That record is no longer awaiting review.");
    if (decision === "approve") {
      const source = findSource(state, doc);
      if (!source || source.title !== doc.title || matchText(source.holder) !== matchText(doc.holder)) {
        return fail("The record does not match the issuer’s source. Leave it in review or reject it with a reason.");
      }
      if (!checked) return fail("Confirm you compared the record and issuer source before approving.");
      doc.status = "Verified";
      note(state, doc.owner, doc.title + " was verified by " + doc.issuer + ".");
      return pass("Source matched. The document is now verified.");
    }
    if (personName(reason).length < 3) return fail("Enter a short reason so the citizen knows what to correct.");
    doc.status = "Rejected";
    doc.reason = personName(reason).slice(0, 180);
    note(state, doc.owner, doc.title + " did not pass source review.");
    return pass("Verification rejected. The citizen can see the reason.");
  }

  function requestAccess(state, requester, values) {
    const id = normalize(values.id);
    const doc = state.documents.find(record => record.id === id);
    if (!doc || displayStatus(doc) !== "Verified") return fail("No current verified certificate found for that document ID.");
    const purpose = personName(values.purpose);
    if (purpose.length < 5 || purpose.length > 180) return fail("Enter a brief fictional reason for the request.");
    const previous = state.requests.find(item => item.documentId === doc.id && item.requester === requester && item.status !== "Denied");
    if (previous) return fail("There is already a pending or approved request for this certificate.");
    const request = { id: "REQ-" + state.next++, documentId: doc.id, owner: doc.owner, requester, purpose, status: "Pending", stepUp: false };
    state.requests.unshift(request);
    note(state, doc.owner, requester + " requested access to " + doc.title.toLowerCase() + ".");
    return pass("Request sent. The certificate stays private while approval is pending.", request.id);
  }

  function decideAccess(state, owner, id, decision, code) {
    const request = state.requests.find(item => item.id === id && item.owner === owner && item.status === "Pending");
    if (!request) return fail("That request is no longer pending.");
    if (decision === "deny") {
      request.status = "Denied";
      note(state, owner, "Denied request " + request.id + ".");
      return pass("Request denied. Access remains blocked.");
    }
    const doc = state.documents.find(item => item.id === request.documentId);
    if (!doc || displayStatus(doc) !== "Verified") return fail("Only a current verified certificate can be shared.");
    if (doc.sensitive && (!state.citizens[owner]?.identityVerified || String(code).trim() !== demoCode)) {
      return fail("Sensitive records require a verified demo identity and the correct step-up code.");
    }
    request.status = "Approved";
    request.stepUp = doc.sensitive;
    note(state, owner, "Approved request " + request.id + " for " + request.requester + ".");
    return pass("Request approved. The requester can now verify the certificate.");
  }

  function verifyRequest(state, requester, id) {
    const request = state.requests.find(item => item.id === id && item.requester === requester);
    if (!request || request.status !== "Approved") return fail("Access is blocked until the citizen approves this request.");
    const doc = state.documents.find(item => item.id === request.documentId);
    if (!doc || displayStatus(doc) !== "Verified") return fail("This certificate is no longer current or available.");
    if (doc.sensitive && !request.stepUp) return fail("Access is blocked until the sensitive-document verification is complete.");
    return { ok: true, text: "Verified against the demo issuer record.", doc };
  }

  function archive(state, owner, id) {
    const doc = state.documents.find(record => record.id === id && record.owner === owner);
    if (!doc || doc.archived || !isExpired(doc)) return fail("Only expired records can be archived in this demo.");
    doc.archived = true;
    note(state, owner, doc.title + " was moved to the archive.");
    return pass("Expired record archived. It is no longer available to requesters.");
  }

  const locker = {
    organizations, demoId, demoCode, dateAfter, displayStatus, seed, register, signIn, verifyIdentity,
    validateFile, upload, apply, decideApplication, findSource, reviewDocument, requestAccess,
    decideAccess, verifyRequest, archive
  };
  if (typeof module !== "undefined" && module.exports) module.exports = locker;
  else window.Locker = locker;
}());
