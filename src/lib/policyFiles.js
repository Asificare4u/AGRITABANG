import { supabase } from "./supabaseClient";

// Supporting documents / pictures for association policies (see supabase/migrations/policy_files.sql)
export const POLICY_BUCKET = "policy-files";
export const POLICY_FILE_MAX = 5;   // files per policy
export const POLICY_MAX_MB = 10;    // size of one file
const MAX_SIDE = 1800;              // pictures are shrunk before upload

const MIME_BY_EXT = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
};
export const POLICY_ACCEPT = "image/*,.pdf,.doc,.docx,.xls,.xlsx";

const extOf = (name = "") => (name.split(".").pop() || "").toLowerCase();
export const mimeFor = (file) => (file.type && file.type !== "application/octet-stream" ? file.type : MIME_BY_EXT[extOf(file.name)] || "");

export const fmtSize = (bytes = 0) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export function fileIcon(type = "", name = "") {
  const e = extOf(name);
  if (type.startsWith("image/")) return "fa-file-image";
  if (type === "application/pdf" || e === "pdf") return "fa-file-pdf";
  if (/word/.test(type) || e === "doc" || e === "docx") return "fa-file-word";
  if (/excel|spreadsheet/.test(type) || e === "xls" || e === "xlsx") return "fa-file-excel";
  return "fa-file";
}

const HINT = " — run supabase/migrations/policy_files.sql in the Supabase SQL editor first.";
export const policyFileErrorText = (msg = "") => (/bucket|attachments|row-level security|mime|column|schema cache/i.test(msg) ? msg + HINT : msg);

function loadViaImg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read this picture. Please try another one.")); };
    img.src = url;
  });
}

async function shrinkImage(file) {
  let src;
  try { src = await createImageBitmap(file); } catch (_) { src = await loadViaImg(file); }
  const w = src.naturalWidth || src.width;
  const h = src.naturalHeight || src.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(src, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) return file;
  return new File([blob], `${(file.name || "picture").replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
}

// Checks one picked file (type + size) and shrinks it when it is a picture.
export async function preparePolicyFile(file) {
  const type = mimeFor(file);
  if (!Object.values(MIME_BY_EXT).includes(type)) throw new Error(`"${file.name}" is not allowed. Please use a picture, PDF, Word or Excel file.`);
  if (type.startsWith("image/")) {
    const small = await shrinkImage(file);
    if (small.size > POLICY_MAX_MB * 1048576) throw new Error(`"${file.name}" is too big (max ${POLICY_MAX_MB} MB).`);
    return small;
  }
  if (file.size > POLICY_MAX_MB * 1048576) throw new Error(`"${file.name}" is too big (max ${POLICY_MAX_MB} MB).`);
  return new File([file], file.name, { type });
}

// Uploads the files and returns the attachment list to save on the policy row.
// If one fails, the ones already uploaded are removed again.
export async function uploadPolicyFiles(userId, files) {
  const done = [];
  try {
    for (const f of files) {
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extOf(f.name) || "bin"}`;
      const type = mimeFor(f);
      const { error } = await supabase.storage.from(POLICY_BUCKET).upload(path, f, { contentType: type, upsert: false });
      if (error) throw error;
      done.push({ path, name: f.name, type, size: f.size });
    }
    return done;
  } catch (err) {
    await removePolicyFiles(done.map((d) => d.path));
    throw err;
  }
}

export async function removePolicyFiles(paths) {
  if (!paths?.length) return;
  try { await supabase.storage.from(POLICY_BUCKET).remove(paths); } catch (_) { /* best effort */ }
}

// Private bucket: files open through short-lived signed links.
export async function policySignedUrls(attachments) {
  const paths = (attachments || []).map((a) => a.path);
  if (!paths.length) return {};
  const { data, error } = await supabase.storage.from(POLICY_BUCKET).createSignedUrls(paths, 3600);
  if (error || !data) return {};
  return Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}
