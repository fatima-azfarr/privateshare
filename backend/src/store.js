const store = new Map();

function createLink({ id, label, expiresAt, maxUses }) {
  const record = {
    id,
    label: label || 'Untitled Request',
    createdAt: Date.now(),
    expiresAt,
    maxUses: maxUses || 1,
    useCount: 0,
    files: []
  };
  store.set(id, record);
  return record;
}

function getLink(id) { return store.get(id) || null; }

function isLinkValid(record) {
  if (!record) return false;
  if (Date.now() > record.expiresAt) return false;
  if (record.useCount >= record.maxUses) return false;
  return true;
}

function incrementUse(id) {
  const record = store.get(id);
  if (record) record.useCount += 1;
}

function addFileToLink(id, fileRecord) {
  const record = store.get(id);
  if (record) record.files.push(fileRecord);
}

function getAllLinks() {
  return Array.from(store.values()).sort((a, b) => b.createdAt - a.createdAt);
}

function deleteLink(id) { return store.delete(id); }

setInterval(() => {
  const now = Date.now();
  for (const [id, record] of store.entries()) {
    if (now > record.expiresAt + 60 * 60 * 1000) store.delete(id);
  }
}, 10 * 60 * 1000);

module.exports = { createLink, getLink, isLinkValid, incrementUse, addFileToLink, getAllLinks, deleteLink };
