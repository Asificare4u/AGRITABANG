import { supabase } from "./supabaseClient";

// Proof pictures for assistance applications (see supabase/migrations/assistance_proof.sql)
export const PROOF_BUCKET = "assistance-proofs";
export const PROOF_MAX = 3;           // pictures per application
export const PROOF_REQUIRED = true;   // set to false to make the picture optional
const MAX_SIDE = 1600;                // pictures are shrunk so they upload fast on a phone connection

const HINT = " — run supabase/migrations/assistance_proof.sql in the Supabase SQL editor first.";
export const proofErrorText = (msg = "") => (/bucket|proof_paths|row-level security/i.test(msg) ? msg + HINT : msg);

function loadViaImg(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read this picture. Please try another one.")); };
    img.src = url;
  });
}

// Shrinks a picked picture to at most 1600px (JPEG) before it is uploaded.
export async function shrinkImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture (JPG or PNG).");
  if (file.size > 20 * 1024 * 1024) throw new Error("That picture is too big. Please choose one under 20 MB.");
  let src;
  try { src = await createImageBitmap(file); } catch (_) { src = await loadViaImg(file); }
  const w = src.naturalWidth || src.width;
  const h = src.naturalHeight || src.height;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(src, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) {
    if (file.size <= 5 * 1024 * 1024) return file;
    throw new Error("Could not prepare this picture. Please try another one.");
  }
  const base = (file.name || "proof").replace(/\.[^.]+$/, "");
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}

// Uploads the pictures to the farmer's own folder and returns their storage paths.
// If one fails, the ones already uploaded are removed again.
export async function uploadProofs(farmerId, files) {
  const done = [];
  try {
    for (const f of files) {
      const path = `${farmerId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await supabase.storage.from(PROOF_BUCKET).upload(path, f, { contentType: f.type || "image/jpeg", upsert: false });
      if (error) throw error;
      done.push(path);
    }
    return done;
  } catch (err) {
    if (done.length) await removeProofs(done);
    throw err;
  }
}

export async function removeProofs(paths) {
  if (!paths?.length) return;
  try { await supabase.storage.from(PROOF_BUCKET).remove(paths); } catch (_) { /* best effort */ }
}

// Private bucket: pictures are shown through short-lived signed links.
export async function signedUrls(paths) {
  if (!paths?.length) return [];
  const { data, error } = await supabase.storage.from(PROOF_BUCKET).createSignedUrls(paths, 3600);
  if (error || !data) return [];
  return data.filter((d) => d.signedUrl).map((d) => ({ path: d.path, url: d.signedUrl }));
}
