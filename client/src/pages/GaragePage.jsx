import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'motion/react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  addGarageItem,
  deleteGarageItem,
  getMyGarage,
  updateGarageItem,
} from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import VehiclePicker from '../components/VehiclePicker.jsx';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

const STATUS_META = {
  owned: { label: 'Owned', badgeClass: 'border-bp-mint/50 bg-bp-mint/10 text-bp-mint' },
  previous: { label: 'Previously Owned', badgeClass: 'border-bp-line-control bg-bp-ground text-bp-ink' },
  dream: { label: 'Dream Car', badgeClass: 'border-bp-gold/50 bg-bp-gold/10 text-bp-gold' },
  saved: { label: 'Saved', badgeClass: 'border-bp-line-control bg-bp-panel-elevated text-bp-muted' },
};

const STATUS_OPTIONS = [
  { value: 'owned', label: 'Owned' },
  { value: 'previous', label: 'Previously Owned' },
  { value: 'dream', label: 'Dream Car' },
  { value: 'saved', label: 'Saved' },
];

function formatYearRange(years) {
  if (!years?.start) return 'Years not verified';
  if (years.end && years.end === years.start) return String(years.start);
  return `${years.start}–${years.end || 'Present'}`;
}

function AuthGate() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ identifier, password });
      } else {
        await register({ username, email, displayName, password });
      }
    } catch (err) {
      const detailMsg = err.details?.[0]?.message;
      setError(detailMsg || err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header className="border-b border-bp-line pb-5 space-y-2">
        <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold">
          Personal Collection · Private by Default
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold uppercase text-bp-ink">My Garage</h1>
        <p className="text-sm text-bp-muted">
          Track owned, previously owned, dream, and saved vehicles with personal build notes. Your
          garage is stored on the server and kept private unless you explicitly enable a public
          share link.
        </p>
      </header>

      <section className="bg-bp-panel border border-bp-line rounded-sm p-5 sm:p-7 space-y-6">
        <div role="tablist" aria-label="Account mode" className="grid grid-cols-2 gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[44px] px-4 rounded-sm font-mono-telemetry text-xs uppercase tracking-wider border transition-colors cursor-pointer ${FOCUS_RING} ${
              mode === 'login'
                ? 'bg-bp-panel-elevated border-bp-gold text-bp-ink'
                : 'bg-bp-ground border-bp-line text-bp-muted hover:text-bp-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[44px] px-4 rounded-sm font-mono-telemetry text-xs uppercase tracking-wider border transition-colors cursor-pointer ${FOCUS_RING} ${
              mode === 'register'
                ? 'bg-bp-panel-elevated border-bp-gold text-bp-ink'
                : 'bg-bp-ground border-bp-line text-bp-muted hover:text-bp-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'login' ? (
            <div>
              <label
                htmlFor="garage-login-id"
                className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
              >
                Email or Username
              </label>
              <input
                id="garage-login-id"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="enthusiast@example.com or driver_one"
                className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="garage-reg-username"
                    className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="garage-reg-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="driver_one"
                    className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink font-mono-telemetry placeholder:text-bp-muted/70 ${FOCUS_RING}`}
                  />
                  <p className="text-[11px] text-bp-muted mt-1">
                    3–24 characters: letters, numbers, `_`, or `-`.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="garage-reg-display"
                    className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
                  >
                    Display Name (optional)
                  </label>
                  <input
                    id="garage-reg-display"
                    type="text"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex M."
                    className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="garage-reg-email"
                  className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
                >
                  Email
                </label>
                <input
                  id="garage-reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="enthusiast@example.com"
                  className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="garage-password"
              className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
            >
              Password
            </label>
            <input
              id="garage-password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
              className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="bg-bp-ground border border-[#FF8A80] rounded-sm px-3.5 py-2.5 text-xs text-[#FF8A80]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-gold text-sm font-mono-telemetry uppercase tracking-wider text-bp-ink hover:bg-bp-ground disabled:opacity-60 transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In to My Garage'
                : 'Create Private Garage Account'}
          </button>
        </form>

        <div className="border-t border-bp-line/70 pt-4 flex items-start gap-2.5 text-xs text-bp-muted">
          <Lock className="w-4 h-4 text-bp-gold shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            New accounts default to <span className="text-bp-ink font-medium">Private</span>. Your
            email is never shown on public garage links.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function GaragePage() {
  const { token, user, loading: authLoading, logout, setGaragePublic } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Add vehicle form state
  const [pickedCar, setPickedCar] = useState(null);
  const [addStatus, setAddStatus] = useState('saved');
  const [addNickname, setAddNickname] = useState('');
  const [addYears, setAddYears] = useState('');
  const [addNotes, setAddNotes] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState('');
  const [editDraft, setEditDraft] = useState({
    status: 'saved',
    nickname: '',
    ownershipYears: '',
    notes: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Privacy toggle & share link state
  const [togglingPrivacy, setTogglingPrivacy] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    document.title = 'My Garage — ChassisCode';
    return () => {
      document.title = 'ChassisCode';
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const loadGarage = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await getMyGarage(token);
      setItems(data.items || []);
    } catch (err) {
      setError(err.message || 'Could not load your garage');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token && user) {
      loadGarage();
    } else {
      setItems([]);
    }
  }, [token, user, loadGarage]);

  const counts = useMemo(() => {
    const map = { all: items.length, owned: 0, previous: 0, dream: 0, saved: 0 };
    for (const item of items) {
      if (map[item.status] !== undefined) map[item.status] += 1;
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return items;
    return items.filter((item) => item.status === statusFilter);
  }, [items, statusFilter]);

  async function handleAddVehicle(e) {
    e.preventDefault();
    if (!pickedCar?.slug) {
      setAddError('Select a vehicle from the catalog first.');
      return;
    }
    setAdding(true);
    setAddError('');
    try {
      const data = await addGarageItem(token, {
        carSlug: pickedCar.slug,
        status: addStatus,
        nickname: addNickname.trim(),
        ownershipYears: addYears.trim(),
        notes: addNotes.trim(),
      });
      setItems((prev) => [data.item, ...prev]);
      setPickedCar(null);
      setAddStatus('saved');
      setAddNickname('');
      setAddYears('');
      setAddNotes('');
    } catch (err) {
      setAddError(err.message || 'Could not add vehicle');
    } finally {
      setAdding(false);
    }
  }

  function startEditing(item) {
    setEditingId(item.id);
    setEditError('');
    setEditDraft({
      status: item.status,
      nickname: item.nickname || '',
      ownershipYears: item.ownershipYears || '',
      notes: item.notes || '',
    });
  }

  async function handleSaveEdit(itemId) {
    setSavingEdit(true);
    setEditError('');
    try {
      const data = await updateGarageItem(token, itemId, {
        status: editDraft.status,
        nickname: editDraft.nickname.trim(),
        ownershipYears: editDraft.ownershipYears.trim(),
        notes: editDraft.notes.trim(),
      });
      setItems((prev) => prev.map((it) => (it.id === itemId ? data.item : it)));
      setEditingId('');
    } catch (err) {
      setEditError(err.message || 'Could not update entry');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleRemove(itemId) {
    try {
      await deleteGarageItem(token, itemId);
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      if (editingId === itemId) setEditingId('');
    } catch (err) {
      setError(err.message || 'Could not remove vehicle');
    }
  }

  async function handleTogglePrivacy() {
    if (!user) return;
    setTogglingPrivacy(true);
    setError('');
    try {
      await setGaragePublic(!user.garagePublic);
    } catch (err) {
      setError(err.message || 'Could not update privacy setting');
    } finally {
      setTogglingPrivacy(false);
    }
  }

  function handleCopyPublicLink() {
    if (!user || !navigator.clipboard?.writeText) return;
    const url = `${window.location.origin}/garage/u/${encodeURIComponent(user.username)}`;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopiedShare(true);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedShare(false), 2000);
      })
      .catch(() => {});
  }

  if (authLoading) {
    return (
      <div className="space-y-6 animate-pulse motion-reduce:animate-none" role="status">
        <div className="h-10 w-56 bg-bp-panel rounded-sm" />
        <div className="h-44 w-full bg-bp-panel border border-bp-line rounded-sm" />
        <span className="sr-only">Checking account session...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const publicPath = `/garage/u/${encodeURIComponent(user.username)}`;

  return (
    <div className="space-y-8">
      {/* Header + account controls */}
      <header className="border-b border-bp-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold flex items-center gap-2">
            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              @{user.username} · {items.length} {items.length === 1 ? 'Vehicle' : 'Vehicles'}
            </span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold uppercase text-bp-ink">
            {user.displayName}&apos;s Garage
          </h1>
          <p className="text-sm text-bp-muted">
            Personal vehicle passport synced to your account.
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry uppercase tracking-wider text-bp-ink transition-colors cursor-pointer self-start sm:self-auto ${FOCUS_RING}`}
        >
          <LogOut className="w-4 h-4 text-bp-gold" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Privacy & Public Share Card */}
      <section
        aria-label="Garage privacy settings"
        className="bg-bp-panel border border-bp-line rounded-sm p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          {user.garagePublic ? (
            <Globe className="w-5 h-5 text-bp-mint shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5 text-bp-gold shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium text-bp-ink">
              Visibility:{' '}
              <span className={user.garagePublic ? 'text-bp-mint' : 'text-bp-gold'}>
                {user.garagePublic ? 'Public Share Enabled' : 'Private (Only You)'}
              </span>
            </p>
            <p className="text-xs text-bp-muted">
              {user.garagePublic
                ? 'Anyone with your share link can view your vehicle list and notes (your email stays hidden).'
                : 'Your garage is private by default. Enable public sharing only when you want a read-only link.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={togglingPrivacy}
            onClick={handleTogglePrivacy}
            aria-pressed={user.garagePublic}
            className={`min-h-[44px] px-4 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-60 ${FOCUS_RING} ${
              user.garagePublic
                ? 'bg-bp-ground border-bp-mint text-bp-mint hover:bg-bp-panel-elevated'
                : 'bg-bp-panel-elevated border-bp-gold text-bp-ink hover:bg-bp-ground'
            }`}
          >
            {togglingPrivacy
              ? 'Updating...'
              : user.garagePublic
                ? 'Set to Private'
                : 'Enable Public Link'}
          </button>

          {user.garagePublic && (
            <>
              <button
                type="button"
                onClick={handleCopyPublicLink}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer ${FOCUS_RING}`}
              >
                {copiedShare ? (
                  <Check className="w-4 h-4 text-bp-mint" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                )}
                <span>{copiedShare ? 'Link Copied' : 'Copy Share URL'}</span>
              </button>

              <Link
                to={publicPath}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink ${FOCUS_RING}`}
              >
                <ExternalLink className="w-4 h-4 text-bp-muted" aria-hidden="true" />
                <span>View Public Page</span>
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Add Vehicle Panel */}
      <section className="bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-bp-gold" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-bp-ink">
            Add Vehicle to Garage
          </h2>
        </div>

        <form onSubmit={handleAddVehicle} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <VehiclePicker
                label="Search Catalog Vehicle"
                selectedCar={pickedCar}
                onSelect={(_slug, car) => {
                  setPickedCar(car);
                  setAddError('');
                }}
                onClear={() => setPickedCar(null)}
                accent="gold"
                placeholder="Search make, model, or chassis code (e.g. BNR34)..."
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="add-status"
                className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
              >
                Status
              </label>
              <select
                id="add-status"
                value={addStatus}
                onChange={(e) => setAddStatus(e.target.value)}
                className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="add-years"
                className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
              >
                Ownership Years (opt.)
              </label>
              <input
                id="add-years"
                type="text"
                maxLength={30}
                value={addYears}
                onChange={(e) => setAddYears(e.target.value)}
                placeholder="e.g. 2021–Present"
                className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink font-mono-telemetry placeholder:text-bp-muted/70 ${FOCUS_RING}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label
                htmlFor="add-nickname"
                className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
              >
                Nickname / Trim Note (opt.)
              </label>
              <input
                id="add-nickname"
                type="text"
                maxLength={80}
                value={addNickname}
                onChange={(e) => setAddNickname(e.target.value)}
                placeholder="e.g. Weekend Track Spec"
                className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
              />
            </div>

            <div className="md:col-span-8">
              <label
                htmlFor="add-notes"
                className="block text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted mb-1.5"
              >
                Personal Notes / Maintenance Log (opt.)
              </label>
              <input
                id="add-notes"
                type="text"
                maxLength={1000}
                value={addNotes}
                onChange={(e) => setAddNotes(e.target.value)}
                placeholder="Coilover setup, service milestones, or target spec notes..."
                className={`w-full min-h-[44px] px-3 bg-bp-ground border border-bp-line-control rounded-sm text-sm text-bp-ink placeholder:text-bp-muted/70 ${FOCUS_RING}`}
              />
            </div>
          </div>

          {addError && (
            <p role="alert" className="text-xs text-[#FF8A80]">
              {addError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={adding || !pickedCar}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-sm bg-bp-panel-elevated border border-bp-gold text-xs font-mono-telemetry uppercase tracking-wider text-bp-ink hover:bg-bp-ground disabled:opacity-50 transition-colors cursor-pointer ${FOCUS_RING}`}
            >
              <Bookmark className="w-4 h-4 text-bp-gold" aria-hidden="true" />
              <span>{adding ? 'Saving...' : 'Add to Garage'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter garage by status">
        {[
          { key: 'all', label: 'All' },
          ...STATUS_OPTIONS.map((opt) => ({ key: opt.value, label: opt.label })),
        ].map((tab) => {
          const active = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              aria-pressed={active}
              className={`min-h-[44px] px-3.5 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider transition-colors cursor-pointer ${FOCUS_RING} ${
                active
                  ? 'bg-bp-panel-elevated border-bp-gold text-bp-ink'
                  : 'bg-bp-panel border-bp-line text-bp-muted hover:text-bp-ink'
              }`}
            >
              {tab.label} <span className="text-bp-gold">({counts[tab.key] ?? 0})</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="bg-bp-panel border border-[#FF8A80] rounded-sm px-4 py-3 text-sm text-[#FF8A80]"
        >
          {error}
        </div>
      )}

      {/* Garage Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse motion-reduce:animate-none">
          {[0, 1].map((idx) => (
            <div key={idx} className="h-72 bg-bp-panel border border-bp-line rounded-sm" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-bp-panel border border-bp-line rounded-sm p-8 text-center space-y-3">
          <p className="font-display text-2xl uppercase text-bp-ink">
            {items.length === 0 ? 'Your garage is empty' : 'No vehicles in this category'}
          </p>
          <p className="text-sm text-bp-muted max-w-md mx-auto">
            {items.length === 0
              ? 'Use the catalog picker above or click "Save to Garage" on any vehicle dossier to start building your collection.'
              : 'Switch the filter above or add another vehicle to this status.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredItems.map((item) => {
            const car = item.car;
            const statusInfo = STATUS_META[item.status] || STATUS_META.saved;
            const isEditing = editingId === item.id;
            const dossierUrl = car
              ? `/cars/${encodeURIComponent(car.makeSlug)}/${encodeURIComponent(car.modelSlug)}/${encodeURIComponent(car.generationSlug)}`
              : '/';

            return (
              <article
                key={item.id}
                className="bg-bp-panel border border-bp-line rounded-sm overflow-hidden flex flex-col"
              >
                {car && (
                  <Link to={dossierUrl} className={`block ${FOCUS_RING}`}>
                    <LicensedPhoto
                      photo={car.photo}
                      alt={`${car.make} ${car.model} ${car.generation}`}
                      recordPlate={{
                        title: `${car.make} ${car.model}`,
                        subtitle: car.variant || car.generation,
                        code: car.primaryChassisCode || car.generation,
                        yearLabel: formatYearRange(car.years),
                        bodyType: car.bodyType,
                        catalogId: car.slug,
                      }}
                      compact
                    />
                  </Link>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-muted">
                          {car ? `${formatYearRange(car.years)} · ${car.bodyType}` : item.carSlug}
                          {car?.primaryChassisCode ? ` · ${car.primaryChassisCode}` : ''}
                        </p>
                        <h3 className="font-display text-2xl font-bold uppercase text-bp-ink leading-tight">
                          {car ? (
                            <Link to={dossierUrl} className={`hover:text-bp-gold transition-colors rounded-sm ${FOCUS_RING}`}>
                              {car.make} {car.model} {car.generation}
                            </Link>
                          ) : (
                            item.carSlug
                          )}
                        </h3>
                        {item.nickname && (
                          <p className="text-xs font-mono-telemetry text-bp-gold mt-0.5">
                            &ldquo;{item.nickname}&rdquo;
                          </p>
                        )}
                      </div>

                      <span
                        className={`shrink-0 text-[11px] font-mono-telemetry uppercase px-2.5 py-1 rounded-sm border ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      {!isEditing ? (
                        <Motion.div
                          key="read"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.14 }}
                          className="space-y-2 text-xs text-bp-muted"
                        >
                          {item.ownershipYears && (
                            <p className="font-mono-telemetry text-bp-ink">
                              Ownership: {item.ownershipYears}
                            </p>
                          )}
                          {item.notes ? (
                            <p className="text-sm text-bp-ink/90 whitespace-pre-wrap border-l-2 border-bp-line-control pl-3">
                              {item.notes}
                            </p>
                          ) : (
                            <p className="italic">No personal notes added yet.</p>
                          )}
                        </Motion.div>
                      ) : (
                        <Motion.div
                          key="edit"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          className="space-y-3 bg-bp-ground border border-bp-line-control rounded-sm p-3.5"
                        >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`edit-status-${item.id}`}
                              className="block text-[11px] font-mono-telemetry uppercase text-bp-muted mb-1"
                            >
                              Status
                            </label>
                            <select
                              id={`edit-status-${item.id}`}
                              value={editDraft.status}
                              onChange={(e) =>
                                setEditDraft((prev) => ({ ...prev, status: e.target.value }))
                              }
                              className={`w-full min-h-[44px] px-2.5 bg-bp-panel border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor={`edit-years-${item.id}`}
                              className="block text-[11px] font-mono-telemetry uppercase text-bp-muted mb-1"
                            >
                              Ownership Years
                            </label>
                            <input
                              id={`edit-years-${item.id}`}
                              type="text"
                              maxLength={30}
                              value={editDraft.ownershipYears}
                              onChange={(e) =>
                                setEditDraft((prev) => ({ ...prev, ownershipYears: e.target.value }))
                              }
                              className={`w-full min-h-[44px] px-2.5 bg-bp-panel border border-bp-line-control rounded-sm text-sm text-bp-ink font-mono-telemetry ${FOCUS_RING}`}
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-nick-${item.id}`}
                            className="block text-[11px] font-mono-telemetry uppercase text-bp-muted mb-1"
                          >
                            Nickname
                          </label>
                          <input
                            id={`edit-nick-${item.id}`}
                            type="text"
                            maxLength={80}
                            value={editDraft.nickname}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, nickname: e.target.value }))
                            }
                            className={`w-full min-h-[44px] px-2.5 bg-bp-panel border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-notes-${item.id}`}
                            className="block text-[11px] font-mono-telemetry uppercase text-bp-muted mb-1"
                          >
                            Notes
                          </label>
                          <textarea
                            id={`edit-notes-${item.id}`}
                            rows={3}
                            maxLength={1000}
                            value={editDraft.notes}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, notes: e.target.value }))
                            }
                            className={`w-full p-2.5 bg-bp-panel border border-bp-line-control rounded-sm text-sm text-bp-ink ${FOCUS_RING}`}
                          />
                        </div>

                        {editError && (
                          <p role="alert" className="text-xs text-[#FF8A80]">
                            {editError}
                          </p>
                        )}

                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId('')}
                            className={`inline-flex items-center gap-1 min-h-[44px] px-3 rounded-sm bg-bp-panel border border-bp-line text-xs font-mono-telemetry text-bp-muted hover:text-bp-ink cursor-pointer ${FOCUS_RING}`}
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cancel</span>
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(item.id)}
                            className={`inline-flex items-center gap-1 min-h-[44px] px-3.5 rounded-sm bg-bp-panel-elevated border border-bp-gold text-xs font-mono-telemetry text-bp-ink hover:bg-bp-panel disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
                          >
                            <Check className="w-3.5 h-3.5 text-bp-mint" aria-hidden="true" />
                            <span>{savingEdit ? 'Saving...' : 'Save'}</span>
                          </button>
                        </div>
                        </Motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Card actions */}
                  <div className="border-t border-bp-line/70 pt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {car && (
                        <Link
                          to={`/compare?cars=${encodeURIComponent(car.slug)}`}
                          className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink ${FOCUS_RING}`}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
                          <span>Compare</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer ${FOCUS_RING}`}
                        >
                          <Pencil className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        aria-label={`Remove ${car ? `${car.make} ${car.model}` : item.carSlug} from garage`}
                        className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-[#FF8A80] text-bp-muted hover:text-[#FF8A80] cursor-pointer ${FOCUS_RING}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
