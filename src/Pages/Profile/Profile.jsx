import { useEffect, useState } from "react";
import baseUrl from "../../Components/services/baseUrl";

const BTN = "inline-flex items-center justify-center rounded-lg px-4 h-10 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ";
const INPUT = "h-10 w-full px-3 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-slate-800 focus:ring-2 focus:ring-slate-800/15 disabled:bg-slate-100 disabled:text-slate-500";

const request = async (path, method, body) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || json.message || `Request failed (${res.status})`);
  return json;
};

const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

function Alert({ kind, children }) {
  if (!children) return null;
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`alert text-sm py-2 ${kind === "error" ? "alert-error" : "alert-success"}`}>
      {children}
    </div>
  );
}

export default function Profile() {
  useEffect(() => { document.title = "Estarch | Profile"; }, []);
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState({ fullName: "", email: "", address: "", gender: "Other" });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState({ kind: "", text: "" });

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState({ kind: "", text: "" });

  const hydrate = (p) => {
    setProfile(p);
    setForm({ fullName: p.fullName || "", email: p.email || "", address: p.address || "", gender: p.gender || "Other" });
  };

  useEffect(() => {
    request("/api/auth/me", "GET").then(hydrate).catch((e) => setLoadError(e.message));
  }, []);

  const dirty = profile && (form.fullName !== (profile.fullName || "") || form.email !== (profile.email || "") ||
    form.address !== (profile.address || "") || form.gender !== (profile.gender || "Other"));

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg({ kind: "", text: "" });
    try {
      hydrate(await request("/api/auth/me", "PUT", form));
      setSaveMsg({ kind: "success", text: "Profile updated" });
    } catch (err) {
      setSaveMsg({ kind: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ kind: "", text: "" });
    if (pw.newPassword !== pw.confirm) { setPwMsg({ kind: "error", text: "New password and confirmation do not match" }); return; }
    setPwSaving(true);
    try {
      await request("/api/auth/change-password", "POST", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      setPwMsg({ kind: "success", text: "Password changed. Use the new password next time you sign in." });
    } catch (err) {
      setPwMsg({ kind: "error", text: err.message });
    } finally {
      setPwSaving(false);
    }
  };

  if (loadError) return <div role="alert" className="alert alert-error text-sm">{loadError}</div>;
  if (!profile) return <p className="text-slate-500">Loading profile…</p>;

  const roleLabel = profile.role === "showroom_manager" ? "Showroom manager" : profile.role;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 rounded-full bg-neutral text-neutral-content grid place-items-center text-xl font-semibold" aria-hidden="true">
          {initials(profile.fullName)}
        </div>
        <div>
          <h1 className="text-xl font-semibold m-0">{profile.fullName || "Unnamed"}</h1>
          <p className="text-sm text-slate-500 m-0 capitalize">{roleLabel}{profile.showroom ? ` · ${profile.showroom.name}` : ""}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="card bg-base-100 border border-base-300 p-5 lg:col-span-1 self-start">
          <h2 className="text-base font-semibold m-0 mb-3">Account</h2>
          <dl className="space-y-3 text-sm m-0">
            <div><dt className="text-xs uppercase tracking-wide text-slate-500">Mobile (login)</dt><dd className="m-0 font-medium">{profile.mobile}</dd></div>
            <div><dt className="text-xs uppercase tracking-wide text-slate-500">Role</dt><dd className="m-0 font-medium capitalize">{roleLabel}</dd></div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-slate-500">Showroom</dt>
              <dd className="m-0 font-medium">
                {profile.showroom ? (<>{profile.showroom.name}<span className="block text-xs text-slate-500 font-normal">{profile.showroom.address} {profile.showroom.phone && `· ${profile.showroom.phone}`}</span></>) : <span className="text-slate-400 font-normal">Not assigned</span>}
              </dd>
            </div>
            <div><dt className="text-xs uppercase tracking-wide text-slate-500">Member since</dt><dd className="m-0 font-medium">{new Date(profile.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</dd></div>
          </dl>
          <p className="text-xs text-slate-400 mt-4 mb-0">Mobile number, role and showroom are changed by an admin.</p>
        </section>

        <div className="lg:col-span-2 space-y-4">
          <form onSubmit={saveProfile} className="card bg-base-100 border border-base-300 p-5 space-y-4">
            <h2 className="text-base font-semibold m-0">Personal details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700">Full name
                <input className={`${INPUT} mt-1`} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required minLength={2} />
              </label>
              <label className="text-sm font-medium text-slate-700">Email
                <input type="email" className={`${INPUT} mt-1`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
              </label>
              <label className="text-sm font-medium text-slate-700">Gender
                <select className={`${INPUT} mt-1`} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Address
                <input className={`${INPUT} mt-1`} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </label>
            </div>
            <Alert kind={saveMsg.kind}>{saveMsg.text}</Alert>
            <div className="flex gap-2">
              <button type="submit" disabled={!dirty || saving} className={`${BTN}bg-slate-900 text-white hover:bg-slate-700`}>{saving ? "Saving…" : "Save changes"}</button>
              {dirty && <button type="button" onClick={() => hydrate(profile)} className={`${BTN}border border-slate-300 text-slate-700 hover:bg-slate-100`}>Reset</button>}
            </div>
          </form>

          <form onSubmit={savePassword} className="card bg-base-100 border border-base-300 p-5 space-y-4">
            <h2 className="text-base font-semibold m-0">Change password</h2>
            <input type="text" name="username" autoComplete="username" value={profile.mobile} readOnly hidden />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="text-sm font-medium text-slate-700">Current password
                <input type={showPw ? "text" : "password"} autoComplete="current-password" className={`${INPUT} mt-1`} value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
              </label>
              <label className="text-sm font-medium text-slate-700">New password
                <input type={showPw ? "text" : "password"} autoComplete="new-password" minLength={6} className={`${INPUT} mt-1`} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
              </label>
              <label className="text-sm font-medium text-slate-700">Confirm new password
                <input type={showPw ? "text" : "password"} autoComplete="new-password" minLength={6} className={`${INPUT} mt-1`} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} /> Show passwords
            </label>
            <p className="text-xs text-slate-500 m-0">At least 6 characters, different from your current password.</p>
            <Alert kind={pwMsg.kind}>{pwMsg.text}</Alert>
            <div><button type="submit" disabled={pwSaving} className={`${BTN}bg-slate-900 text-white hover:bg-slate-700`}>{pwSaving ? "Updating…" : "Update password"}</button></div>
          </form>
        </div>
      </div>
    </div>
  );
}
