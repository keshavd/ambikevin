// Google Forms item IDs (not the prefill entry IDs).
const FORM_ID = '1urJKR9hlfXNje7kV_i8SZR1jZzfe0dRkEBZf-swS4Cg';
const fields = {
  guestTitle: 548158893, guestFirst: 7884946, guestLast: 1960218878,
  email: 469511670, phone: 812832094, line1: 2066898817, line2: 978178650,
  city: 1718592744, region: 1097469447, zip: 762943557, country: 1850318472,
  partnerTitle: 910236973, partnerFirst: 1040390363, partnerLast: 840919405
};

function reply_(ok, id) {
  return ContentService.createTextOutput(JSON.stringify({ok, id}))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    if (e.postData.length > 16000) return reply_(false);
    const {id, values} = JSON.parse(e.postData.contents);
    if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return reply_(false);
    const answers = {};
    for (const key of Object.keys(fields)) {
      const value = values[key] === undefined ? '' : values[key];
      if (typeof value !== 'string' || value.length > 250) return reply_(false);
      answers[key] = value.trim();
      if (!answers[key] && key !== 'line2' && !key.startsWith('partner')) return reply_(false);
    }
    if (!/^[^\s@]+@[^\s@]+$/.test(answers.email) ||
        !/^[0-9+(). -]+$/.test(answers.phone) ||
        !/^\d{7,15}$/.test(answers.phone.replace(/\D/g, ''))) return reply_(false);

    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return reply_(false);
    try {
      const form = FormApp.openById(FORM_ID);
      // Reconcile a lost acknowledgement against actual submitted responses.
      const recent = form.getResponses(new Date(Date.now() - 30 * 60 * 1000));
      for (const previous of recent) {
        const saved = {};
        for (const answer of previous.getItemResponses()) {
          saved[answer.getItem().getId()] = answer.getResponse();
        }
        if (previous.getId() && Object.keys(fields).every(k =>
          (saved[fields[k]] || '') === answers[k])) return reply_(true, id);
      }
      if (!form.isAcceptingResponses()) return reply_(false);
      const response = form.createResponse();
      for (const key of Object.keys(fields)) {
        if (!answers[key]) continue;
        const item = form.getItemById(fields[key]);
        const question = key === 'guestTitle' || key === 'partnerTitle' ? item.asListItem() : item.asTextItem();
        response.withItemResponse(question.createResponse(answers[key]));
      }
      return reply_(Boolean(response.submit().getId()), id);
    } finally {
      lock.releaseLock();
    }
  } catch (_) {
    return reply_(false);
  }
}
