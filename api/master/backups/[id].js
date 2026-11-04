// server/api.ts
import { handleUpload } from "@vercel/blob/client";
import { randomUUID } from "node:crypto";
import path2 from "node:path";

// server/auth.ts
import { createHmac, timingSafeEqual } from "node:crypto";
var ADMIN_COOKIE = "weapply_admin";
var MASTER_COOKIE = "weapply_master";
var SESSION_SECONDS = 60 * 60 * 12;
var UPLOAD_SECONDS = 30 * 60;
function adminPassword() {
  return (process.env.ADMIN_PASSWORD || "").trim();
}
function masterPassword() {
  return (process.env.MASTER_PASSWORD || "").trim();
}
function sessionKey(password) {
  return createHmac("sha256", "weapply-admin-session").update(password).digest("hex");
}
function passwordsMatch(input, expected) {
  const left = createHmac("sha256", "weapply-admin-login").update(input).digest();
  const right = createHmac("sha256", "weapply-admin-login").update(expected).digest();
  return timingSafeEqual(left, right);
}
function safeEqual(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
function signSession(password, expiresAt) {
  const payload = String(expiresAt);
  const signature = createHmac("sha256", sessionKey(password)).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}
function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}
function hasValidSession(request, password, cookieName = ADMIN_COOKIE) {
  if (!password) return false;
  const token = readCookie(request.headers.get("cookie"), cookieName);
  if (!token) return false;
  const [expiresRaw, signature] = token.split(".");
  const expiresAt = Number(expiresRaw);
  if (!expiresRaw || !signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = createHmac("sha256", sessionKey(password)).update(expiresRaw).digest("base64url");
  return safeEqual(signature, expected);
}
function signUploadToken(password, id) {
  const expiresAt = Date.now() + UPLOAD_SECONDS * 1e3;
  const payload = `${id}.${expiresAt}`;
  const signature = createHmac("sha256", sessionKey(password)).update(`upload.${payload}`).digest("base64url");
  return `${payload}.${signature}`;
}
function verifyUploadToken(password, id, token) {
  if (!password || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tokenId, expiresRaw, signature] = parts;
  const expiresAt = Number(expiresRaw);
  if (tokenId !== id || !expiresRaw || !signature || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return false;
  }
  const expected = createHmac("sha256", sessionKey(password)).update(`upload.${tokenId}.${expiresRaw}`).digest("base64url");
  return safeEqual(signature, expected);
}
function sessionCookie(name, token, maxAge, secure) {
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAge}`
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}
function requestIsSecure(request) {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded) return forwarded === "https";
  return new URL(request.url).protocol === "https:";
}
var sessionMaxAge = SESSION_SECONDS;

// server/store.ts
import { del, get, list, put } from "@vercel/blob";
import fs from "node:fs/promises";
import path from "node:path";
var DATA_DIR = path.resolve("data/applications");
var ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function usesBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}
function storageUnavailable() {
  return Boolean(process.env.VERCEL) && !process.env.BLOB_READ_WRITE_TOKEN;
}
function isApplicationId(id) {
  return ID_RE.test(id);
}
function resumeExtension(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".pdf" || ext === ".doc" || ext === ".docx") return ext;
  return null;
}
function resumeContentType(ext) {
  const types = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  };
  return types[ext];
}
function summaryFrom(record) {
  const personal = record.personal ?? {};
  return {
    id: record.id,
    submittedAt: record.submittedAt ?? "",
    name: [personal.firstName, personal.lastName].filter(Boolean).join(" "),
    email: personal.email ?? "",
    phone: personal.phone ?? "",
    targetTitles: record.preferences?.targetTitles ?? "",
    location: [personal.city, personal.state].filter(Boolean).join(", "),
    resumeFileName: record.resumeFileName ?? "",
    hiddenAt: record.hiddenAt
  };
}
function applicationDir(id) {
  if (!isApplicationId(id)) return null;
  const dir = path.resolve(DATA_DIR, id);
  if (!dir.startsWith(DATA_DIR + path.sep)) return null;
  return dir;
}
function jsonPath(id) {
  return `applications/${id}/application.json`;
}
function resumePath(id, ext) {
  return `applications/${id}/resume${ext}`;
}
async function readBlobText(pathname) {
  try {
    const result = await get(pathname, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) return null;
    return await new Response(result.stream).text();
  } catch (error) {
    console.error(error);
    return null;
  }
}
var store = {
  async saveApplication(record) {
    const body = JSON.stringify(record, null, 2);
    if (usesBlob()) {
      await put(jsonPath(record.id), body, {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
        cacheControlMaxAge: 60
      });
      return;
    }
    const dir = applicationDir(record.id);
    if (!dir) throw new Error("Invalid application id");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "application.json"), body);
  },
  async saveResume(id, ext, bytes) {
    if (usesBlob()) {
      await put(resumePath(id, ext), Buffer.from(bytes), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: resumeContentType(ext),
        cacheControlMaxAge: 60
      });
      return;
    }
    const dir = applicationDir(id);
    if (!dir) throw new Error("Invalid application id");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `resume${ext}`), bytes);
  },
  async list(scope = "active") {
    const include = (record) => scope === "hidden" === Boolean(record.hiddenAt);
    if (usesBlob()) {
      const records2 = [];
      let cursor;
      do {
        const page = await list({ prefix: "applications/", cursor, limit: 1e3 });
        const jsonBlobs = page.blobs.filter((blob) => blob.pathname.endsWith("/application.json"));
        const parsed = await Promise.all(jsonBlobs.map(async (blob) => {
          const text = await readBlobText(blob.pathname);
          if (!text) return null;
          try {
            const record = JSON.parse(text);
            if (!include(record)) return null;
            return summaryFrom(record);
          } catch (error) {
            console.error(error);
            return null;
          }
        }));
        for (const entry of parsed) {
          if (entry) records2.push(entry);
        }
        cursor = page.hasMore ? page.cursor : void 0;
      } while (cursor);
      return records2.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }
    let entries = [];
    try {
      entries = await fs.readdir(DATA_DIR);
    } catch {
      return [];
    }
    const records = await Promise.all(entries.filter(isApplicationId).map(async (id) => {
      const record = await store.readApplication(id);
      if (!record || !include(record)) return null;
      return summaryFrom(record);
    }));
    return records.filter((entry) => entry !== null).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  },
  async readApplication(id) {
    if (!isApplicationId(id)) return null;
    if (usesBlob()) {
      const text = await readBlobText(jsonPath(id));
      if (!text) return null;
      try {
        return JSON.parse(text);
      } catch (error) {
        console.error(error);
        return null;
      }
    }
    const dir = applicationDir(id);
    if (!dir) return null;
    try {
      const text = await fs.readFile(path.join(dir, "application.json"), "utf8");
      return JSON.parse(text);
    } catch {
      return null;
    }
  },
  async readResume(id, fileName) {
    const ext = resumeExtension(fileName);
    if (!ext || !isApplicationId(id)) return null;
    const downloadName = path.basename(fileName).replace(/[\r\n"]/g, "") || `resume${ext}`;
    if (usesBlob()) {
      try {
        const result = await get(resumePath(id, ext), { access: "private", useCache: false });
        if (!result || result.statusCode !== 200) return null;
        return { body: result.stream, contentType: result.blob.contentType || resumeContentType(ext), downloadName };
      } catch (error) {
        console.error(error);
        return null;
      }
    }
    const dir = applicationDir(id);
    if (!dir) return null;
    try {
      const body = await fs.readFile(path.join(dir, `resume${ext}`));
      return { body, contentType: resumeContentType(ext), downloadName };
    } catch {
      return null;
    }
  },
  async deleteApplication(id, fileName = "") {
    if (!isApplicationId(id)) return;
    if (usesBlob()) {
      const ext = resumeExtension(fileName);
      const targets = [jsonPath(id)];
      if (ext) targets.push(resumePath(id, ext));
      try {
        const page = await list({ prefix: `applications/${id}/`, limit: 1e3 });
        const extra = page.blobs.map((blob) => blob.pathname);
        await del([.../* @__PURE__ */ new Set([...targets, ...extra])]);
      } catch (error) {
        console.error(error);
      }
      return;
    }
    const dir = applicationDir(id);
    if (!dir) return;
    await fs.rm(dir, { recursive: true, force: true });
  }
};
function applicationStore() {
  return store;
}

// server/api.ts
var MAX_RESUME = 5 * 1024 * 1024;
function json(body, status = 200, extra) {
  const response = Response.json(body, { status, headers: extra });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
function filled(value) {
  return typeof value === "string" && value.trim().length > 0;
}
function validateSubmission(body) {
  const personal = body.personal;
  const authorization = body.authorization;
  const preferences = body.preferences;
  if (!personal || !filled(personal.firstName) || !filled(personal.lastName)) return "Name is required";
  if (!filled(personal.email) || !filled(personal.phone)) return "Contact details are required";
  if (!filled(personal.city) || !filled(personal.state)) return "Location is required";
  if (!filled(personal.dateOfBirth)) return "Date of birth is required";
  if (!body.portal || !filled(body.portal.email) || !filled(body.portal.password)) return "Application portal login is required";
  if (body.portal.password.trim().length < 8) return "Application password is too short";
  if (!authorization || !filled(authorization.workAuthorized) || !filled(authorization.status)) {
    return "Work authorization is required";
  }
  if (!preferences || !filled(preferences.targetTitles)) return "Target roles are required";
  if (body.consent !== true) return "Consent is required";
  if (!body.resume || !filled(body.resume.fileName)) return "Resume is required";
  if (!resumeExtension(body.resume.fileName)) return "Resume must be a PDF or Word file";
  return null;
}
function uploadToken(request) {
  return request.headers.get("x-upload-token") ?? "";
}
function canManageUpload(request, id) {
  const password = adminPassword();
  if (!password) return false;
  if (hasValidSession(request, password)) return true;
  return verifyUploadToken(password, id, uploadToken(request));
}
async function readJson(request) {
  const text = await request.text();
  if (!text) return {};
  return JSON.parse(text);
}
async function handleApi(request) {
  try {
    return await route(request);
  } catch (error) {
    console.error(error);
    return json({ error: "Server error" }, 500);
  }
}
async function route(request) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method;
  const password = adminPassword();
  if (method === "GET" && pathname === "/api/admin/session") {
    return json({ ok: hasValidSession(request, password), configured: password.length > 0 });
  }
  if (method === "POST" && pathname === "/api/admin/login") {
    if (!password) return json({ error: "Admin sign-in is not configured." }, 503);
    let submitted = "";
    try {
      const body = await readJson(request);
      submitted = typeof body.password === "string" ? body.password : "";
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    if (!passwordsMatch(submitted, password)) return json({ error: "Incorrect password" }, 401);
    const expiresAt = Date.now() + sessionMaxAge * 1e3;
    return json({ ok: true }, 200, {
      "Set-Cookie": sessionCookie(ADMIN_COOKIE, signSession(password, expiresAt), sessionMaxAge, requestIsSecure(request))
    });
  }
  if (method === "POST" && pathname === "/api/admin/logout") {
    return json({ ok: true }, 200, {
      "Set-Cookie": sessionCookie(ADMIN_COOKIE, "", 0, requestIsSecure(request))
    });
  }
  const masterResponse = await routeMaster(request, pathname, method);
  if (masterResponse) return masterResponse;
  if (method === "POST" && pathname === "/api/blob-upload") {
    if (!usesBlob()) return json({ error: "Resume upload is not available." }, 404);
    let body;
    try {
      body = await readJson(request);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    try {
      const result = await handleUpload({
        request,
        body,
        onBeforeGenerateToken: async (blobPath, clientPayload) => {
          let payload = {};
          try {
            payload = JSON.parse(clientPayload || "{}");
          } catch {
            throw new Error("Upload is not authorized");
          }
          const id = payload.id ?? "";
          if (!isApplicationId(id) || !verifyUploadToken(password, id, payload.uploadToken ?? "")) {
            throw new Error("Upload is not authorized");
          }
          const record = await applicationStore().readApplication(id);
          const ext = resumeExtension(record?.resumeFileName ?? "");
          if (!record || !ext || blobPath !== `applications/${id}/resume${ext}`) {
            throw new Error("Unexpected resume path");
          }
          return {
            allowedContentTypes: [
              "application/pdf",
              "application/msword",
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              "application/octet-stream"
            ],
            maximumSizeInBytes: MAX_RESUME,
            addRandomSuffix: false,
            allowOverwrite: true,
            tokenPayload: id
          };
        }
      });
      return json(result);
    } catch (error) {
      console.error(error);
      const message = error instanceof Error ? error.message : "Could not start the resume upload";
      const rejected = /not authorized|Unexpected resume path/i.test(message);
      return json({ error: rejected ? message : "Could not start the resume upload" }, rejected ? 400 : 500);
    }
  }
  if (method === "GET" && pathname.startsWith("/api/applications")) {
    if (!password || !hasValidSession(request, password)) return json({ error: "Sign in required" }, 401);
  }
  if (method === "GET" && pathname === "/api/applications") {
    const applications = await applicationStore().list();
    return json({ applications });
  }
  const hideMatch = pathname.match(/^\/api\/applications\/([^/]+)\/hide$/);
  if (hideMatch && method === "POST") {
    if (!password || !hasValidSession(request, password)) return json({ error: "Sign in required" }, 401);
    const id = decodeURIComponent(hideMatch[1] ?? "");
    if (!isApplicationId(id)) return json({ error: "Application not found" }, 404);
    const record = await applicationStore().readApplication(id);
    if (!record) return json({ error: "Application not found" }, 404);
    if (!record.hiddenAt) {
      await applicationStore().saveApplication({ ...record, hiddenAt: (/* @__PURE__ */ new Date()).toISOString() });
    }
    return json({ ok: true });
  }
  const resumeMatch = pathname.match(/^\/api\/applications\/([^/]+)\/resume$/);
  if (resumeMatch) {
    const id = decodeURIComponent(resumeMatch[1] ?? "");
    if (!isApplicationId(id)) return json({ error: "Application not found" }, 404);
    if (method === "GET") {
      const record = await applicationStore().readApplication(id);
      if (!record || record.hiddenAt) return json({ error: "Application not found" }, 404);
      const resume = await applicationStore().readResume(id, record.resumeFileName);
      if (!resume) return json({ error: "Resume not found" }, 404);
      const headers = new Headers({
        "Content-Type": resume.contentType,
        "Content-Disposition": `attachment; filename="${resume.downloadName}"`,
        "Cache-Control": "no-store"
      });
      return new Response(resume.body, { status: 200, headers });
    }
    if (method === "PUT") {
      if (storageUnavailable()) return json({ error: "Application storage is not configured yet." }, 503);
      if (!canManageUpload(request, id)) return json({ error: "Upload is not authorized" }, 401);
      const record = await applicationStore().readApplication(id);
      const ext = resumeExtension(record?.resumeFileName ?? "");
      if (!record || !ext) return json({ error: "Application not found" }, 404);
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_RESUME) {
        return json({ error: "Resume must be a PDF or Word file under 5MB" }, 400);
      }
      await applicationStore().saveResume(id, ext, bytes);
      return json({ ok: true });
    }
  }
  const detailMatch = pathname.match(/^\/api\/applications\/([^/]+)$/);
  if (detailMatch) {
    const id = decodeURIComponent(detailMatch[1] ?? "");
    if (!isApplicationId(id)) return json({ error: "Application not found" }, 404);
    if (method === "GET") {
      const record = await applicationStore().readApplication(id);
      if (!record || record.hiddenAt) return json({ error: "Application not found" }, 404);
      return json(record);
    }
    if (method === "DELETE") {
      if (!canManageUpload(request, id)) return json({ error: "Upload is not authorized" }, 401);
      const record = await applicationStore().readApplication(id);
      await applicationStore().deleteApplication(id, record?.resumeFileName ?? "");
      return json({ ok: true });
    }
  }
  if (method === "POST" && pathname === "/api/applications") {
    if (!password) return json({ error: "Admin sign-in is not configured." }, 503);
    if (storageUnavailable()) return json({ error: "Application storage is not configured yet." }, 503);
    let body;
    try {
      body = await readJson(request);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    const error = validateSubmission(body);
    const fileName = body.resume?.fileName;
    if (error || !fileName) return json({ error: error ?? "Resume is required" }, 400);
    const ext = resumeExtension(fileName);
    if (!ext) return json({ error: "Resume must be a PDF or Word file" }, 400);
    const id = randomUUID();
    const { resume: _resume, ...rest } = body;
    const record = {
      ...rest,
      id,
      submittedAt: (/* @__PURE__ */ new Date()).toISOString(),
      resumeFileName: path2.basename(fileName).replace(/[\r\n"]/g, "")
    };
    await applicationStore().saveApplication(record);
    return json({
      id,
      submittedAt: record.submittedAt,
      uploadToken: signUploadToken(password, id),
      resumeUpload: usesBlob() ? "blob" : "direct"
    }, 201);
  }
  return json({ error: "Not found" }, 404);
}
function masterAllowed(request) {
  const password = masterPassword();
  return Boolean(password) && hasValidSession(request, password, MASTER_COOKIE);
}
async function resumeDownload(id, fileName) {
  const resume = await applicationStore().readResume(id, fileName);
  if (!resume) return json({ error: "Resume not found" }, 404);
  return new Response(resume.body, {
    status: 200,
    headers: {
      "Content-Type": resume.contentType,
      "Content-Disposition": `attachment; filename="${resume.downloadName}"`,
      "Cache-Control": "no-store"
    }
  });
}
async function routeMaster(request, pathname, method) {
  if (!pathname.startsWith("/api/master")) return null;
  const password = masterPassword();
  if (method === "GET" && pathname === "/api/master/session") {
    return json({ ok: masterAllowed(request), configured: password.length > 0 });
  }
  if (method === "POST" && pathname === "/api/master/login") {
    if (!password) return json({ error: "Master sign-in is not configured." }, 503);
    let submitted = "";
    try {
      const body = await readJson(request);
      submitted = typeof body.password === "string" ? body.password : "";
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    if (!passwordsMatch(submitted, password)) return json({ error: "Incorrect password" }, 401);
    const expiresAt = Date.now() + sessionMaxAge * 1e3;
    return json({ ok: true }, 200, {
      "Set-Cookie": sessionCookie(MASTER_COOKIE, signSession(password, expiresAt), sessionMaxAge, requestIsSecure(request))
    });
  }
  if (method === "POST" && pathname === "/api/master/logout") {
    return json({ ok: true }, 200, {
      "Set-Cookie": sessionCookie(MASTER_COOKIE, "", 0, requestIsSecure(request))
    });
  }
  if (!masterAllowed(request)) return json({ error: "Sign in required" }, 401);
  if (method === "GET" && pathname === "/api/master/backups") {
    const backups = await applicationStore().list("hidden");
    return json({ backups });
  }
  const resumeMatch = pathname.match(/^\/api\/master\/backups\/([^/]+)\/resume$/);
  if (resumeMatch && method === "GET") {
    const id = decodeURIComponent(resumeMatch[1] ?? "");
    const record = isApplicationId(id) ? await applicationStore().readApplication(id) : null;
    if (!record?.hiddenAt) return json({ error: "Backup not found" }, 404);
    return resumeDownload(id, record.resumeFileName);
  }
  const detailMatch = pathname.match(/^\/api\/master\/backups\/([^/]+)$/);
  if (detailMatch) {
    const id = decodeURIComponent(detailMatch[1] ?? "");
    if (!isApplicationId(id)) return json({ error: "Backup not found" }, 404);
    const record = await applicationStore().readApplication(id);
    if (!record?.hiddenAt) return json({ error: "Backup not found" }, 404);
    if (method === "GET") return json(record);
    if (method === "DELETE") {
      await applicationStore().deleteApplication(id, record.resumeFileName);
      return json({ ok: true });
    }
  }
  return json({ error: "Not found" }, 404);
}

// server/http.ts
function adapt(request) {
  return handleApi(request);
}

// api-src/master/backups/[id].ts
function GET(request) {
  return adapt(request);
}
function DELETE(request) {
  return adapt(request);
}
export {
  DELETE,
  GET
};
