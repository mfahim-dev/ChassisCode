import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'motion/react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FilePlus2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { getCars, getCorrections, submitCorrection } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';
import SelectMenu from '../components/SelectMenu.jsx';
import VehiclePicker from '../components/VehiclePicker.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

const SUBMISSION_FIELDS = [
  { value: 'primaryChassisCode', label: 'Factory Chassis Code' },
  { value: 'specs.power', label: 'Power Output (with unit)' },
  { value: 'specs.torque', label: 'Torque (with unit)' },
  { value: 'specs.weightKg', label: 'Curb Weight (kg)' },
  { value: 'specs.lengthMm', label: 'Dimensions (Length / Width / Height / Wheelbase mm)' },
  { value: 'engineCode', label: 'Engine Code' },
  { value: 'photo', label: 'Licensed Photograph (Wikimedia / CC URL)' },
  { value: 'new_vehicle', label: 'Propose Missing Vehicle Generation' },
];

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'rejected', label: 'Rejected' },
];

function fisherYatesShuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildRound(pool, mode, lastTargetSlug = '') {
  const eligible =
    mode === 'code'
      ? pool.filter((c) => Boolean(c.primaryChassisCode?.trim()) && c.photos?.length > 0)
      : pool.filter((c) => c.photos?.length > 0);

  if (eligible.length < 4) return null;

  // Avoid back-to-back target repeats when multiple candidates exist
  const targetCandidates =
    eligible.length > 1 && lastTargetSlug
      ? eligible.filter((c) => c.slug !== lastTargetSlug)
      : eligible;
  const shuffledTargets = fisherYatesShuffle(targetCandidates);
  const target = shuffledTargets[0];

  const rest = fisherYatesShuffle(eligible.filter((c) => c.slug !== target.slug));
  const distractors = [];

  if (mode === 'code') {
    const seenCodes = new Set([target.primaryChassisCode.trim().toLowerCase()]);
    for (const candidate of rest) {
      const codeKey = candidate.primaryChassisCode.trim().toLowerCase();
      if (!seenCodes.has(codeKey)) {
        seenCodes.add(codeKey);
        distractors.push(candidate);
        if (distractors.length === 3) break;
      }
    }
    if (distractors.length < 3) return null;
  } else {
    distractors.push(...rest.slice(0, 3));
  }

  const options = fisherYatesShuffle([target, ...distractors]);
  return { target, options };
}

function formatTimestamp(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function getStatusBadge(status) {
  const normalized = String(status || 'pending').toLowerCase();
  if (normalized === 'accepted') {
    return {
      className: 'border-bp-mint/50 bg-bp-mint/10 text-bp-mint',
      Icon: CheckCircle2,
    };
  }
  if (normalized === 'rejected') {
    return {
      className: 'border-[#FF8A80]/50 bg-[#FF8A80]/10 text-[#FF8A80]',
      Icon: XCircle,
    };
  }
  return {
    className: 'border-bp-gold/50 bg-bp-gold/10 text-bp-gold',
    Icon: Clock,
  };
}

function SpotItSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse" aria-busy="true" aria-label="Loading challenge">
      <div className="lg:col-span-7 bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3">
        <div className="h-72 w-full bg-bp-ground border border-bp-line rounded-sm" />
        <div className="flex gap-2">
          <div className="h-6 w-24 bg-bp-panel-elevated rounded-sm" />
          <div className="h-6 w-28 bg-bp-panel-elevated rounded-sm" />
          <div className="h-6 w-24 bg-bp-panel-elevated rounded-sm" />
        </div>
      </div>
      <div className="lg:col-span-5 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
        <div className="space-y-2">
          <div className="h-4 w-40 bg-bp-panel-elevated rounded-sm" />
          <div className="h-7 w-56 bg-bp-panel-elevated rounded-sm" />
        </div>
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-12 w-full bg-bp-ground border border-bp-line rounded-sm" />
          ))}
        </div>
      </div>
    </div>
  );
}

function QueueSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Loading moderation queue">
      {[0, 1, 2].map((idx) => (
        <div key={idx} className="p-3.5 rounded-sm bg-bp-ground border border-bp-line space-y-2">
          <div className="flex justify-between">
            <div className="h-4 w-44 bg-bp-panel-elevated rounded-sm" />
            <div className="h-4 w-16 bg-bp-panel-elevated rounded-sm" />
          </div>
          <div className="h-4 w-64 bg-bp-panel-elevated rounded-sm" />
          <div className="h-3 w-48 bg-bp-panel-elevated rounded-sm" />
        </div>
      ))}
    </div>
  );
}

export default function CommunityHubPage() {
  usePageMeta({
    title: 'Community Hub & Spot It — ChassisCode',
    description:
      'Test your chassis-code recognition with Spot It and submit sourced vehicle corrections to the transparent moderation queue.',
    canonicalPath: '/hub',
  });
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = rawTab === 'submissions' ? 'submissions' : 'spot-it';
  const carParam = (searchParams.get('car') || '').trim().toLowerCase();

  const tabSpotItRef = useRef(null);
  const tabSubmissionsRef = useRef(null);

  // Spot It state
  const [verifiedPool, setVerifiedPool] = useState([]);
  const [poolLoading, setPoolLoading] = useState(true);
  const [poolError, setPoolError] = useState('');
  const [poolRetry, setPoolRetry] = useState(0);
  const [quizMode, setQuizMode] = useState('vehicle'); // 'vehicle' | 'code'
  const [round, setRound] = useState(null);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [played, setPlayed] = useState(0);

  // Corrections submission + moderation queue state
  const [queue, setQueue] = useState([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState('');
  const [queueCounts, setQueueCounts] = useState({ pending: 0, accepted: 0 });
  const [statusFilter, setStatusFilter] = useState('all');

  const [carSlug, setCarSlug] = useState(carParam);
  const [selectedCarObj, setSelectedCarObj] = useState(null);
  const [field, setField] = useState('primaryChassisCode');
  const [proposedValue, setProposedValue] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  useEffect(() => {
    document.title =
      activeTab === 'submissions'
        ? 'Submit Sourced Spec · Community Hub — ChassisCode'
        : 'Community Hub — ChassisCode';
  }, [activeTab]);

  // Pre-fill car from ?car=<slug> deep link
  useEffect(() => {
    if (!carParam) return undefined;
    setCarSlug(carParam);
    let active = true;
    getCars({ q: carParam.replace(/-/g, ' '), limit: 20 })
      .then((res) => {
        if (!active) return;
        const match = (res.items || []).find((c) => c.slug === carParam) || null;
        if (match) setSelectedCarObj(match);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [carParam]);

  useEffect(() => {
    let active = true;
    setPoolLoading(true);
    setPoolError('');
    getCars({ level: 'verified', limit: 100 })
      .then((res) => {
        if (!active) return;
        const items = (res.items || []).filter((c) => c.photos?.length > 0);
        setVerifiedPool(items);
        setRound(buildRound(items, 'vehicle'));
      })
      .catch((err) => {
        if (active) setPoolError(err.message || 'Unable to load verified vehicle pool.');
      })
      .finally(() => {
        if (active) setPoolLoading(false);
      });
    return () => {
      active = false;
    };
  }, [poolRetry]);

  const refreshQueue = useCallback(() => {
    setQueueLoading(true);
    setQueueError('');
    getCorrections(30)
      .then((res) => {
        setQueue(res.items || []);
        setQueueCounts(res.counts || { pending: 0, accepted: 0 });
      })
      .catch((err) => {
        setQueueError(err.message || 'Unable to load moderation queue.');
      })
      .finally(() => {
        setQueueLoading(false);
      });
  }, []);

  useEffect(() => {
    refreshQueue();
  }, [refreshQueue]);

  function handleTabChange(nextTab) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
  }

  function handleTabKeyDown(e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      let nextTab = activeTab;
      if (e.key === 'Home') nextTab = 'spot-it';
      else if (e.key === 'End') nextTab = 'submissions';
      else nextTab = activeTab === 'spot-it' ? 'submissions' : 'spot-it';

      handleTabChange(nextTab);
      if (nextTab === 'spot-it') tabSpotItRef.current?.focus();
      else tabSubmissionsRef.current?.focus();
    }
  }

  const startNextRound = useCallback(
    (nextMode = quizMode) => {
      setSelectedSlug('');
      setRound((prev) => buildRound(verifiedPool, nextMode, prev?.target?.slug || ''));
    },
    [quizMode, verifiedPool]
  );

  function handleModeSwitch(nextMode) {
    setQuizMode(nextMode);
    startNextRound(nextMode);
  }

  const handleAnswer = useCallback(
    (optionSlug) => {
      if (selectedSlug || !round) return;
      setSelectedSlug(optionSlug);
      setPlayed((p) => p + 1);
      if (optionSlug === round.target.slug) {
        setScore((s) => s + 1);
        setStreak((st) => st + 1);
      } else {
        setStreak(0);
      }
    },
    [selectedSlug, round]
  );

  // Spot It keyboard shortcuts (1-4 to answer, Enter for next vehicle)
  useEffect(() => {
    if (activeTab !== 'spot-it' || !round) return undefined;
    function onKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (!selectedSlug && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (round.options[idx]) {
          e.preventDefault();
          handleAnswer(round.options[idx].slug);
        }
      } else if (selectedSlug && e.key === 'Enter') {
        // Avoid double-triggering if user focused a link or button directly
        if (tag === 'a' || tag === 'button') return;
        e.preventDefault();
        startNextRound();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, round, selectedSlug, handleAnswer, startNextRound]);

  function validateForm() {
    const errors = {};
    if (!proposedValue.trim()) {
      errors.proposedValue = 'Enter the proposed specification or value.';
    }
    const trimmedUrl = sourceUrl.trim();
    if (!trimmedUrl) {
      errors.sourceUrl = 'An authoritative https:// source URL is required.';
    } else if (!/^https:\/\/.+/i.test(trimmedUrl)) {
      errors.sourceUrl = 'Source URL must start with https://';
    } else {
      try {
        new URL(trimmedUrl);
      } catch {
        errors.sourceUrl = 'Enter a valid https:// URL.';
      }
    }
    return errors;
  }

  async function handleCorrectionSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await submitCorrection({
        carSlug: field === 'new_vehicle' ? '' : carSlug.trim(),
        field,
        proposedValue: proposedValue.trim(),
        sourceUrl: sourceUrl.trim(),
        sourceTitle: sourceTitle.trim(),
        notes: notes.trim(),
      });
      setSubmitSuccess(
        `Submission #${String(res.correction.id).slice(-6)} queued with status "${res.correction.status}". Moderators verify the source before publishing.`
      );
      setCarSlug('');
      setSelectedCarObj(null);
      setProposedValue('');
      setSourceUrl('');
      setSourceTitle('');
      setNotes('');
      setFieldErrors({});
      refreshQueue();
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit correction');
    } finally {
      setSubmitting(false);
    }
  }

  const accuracyPct = useMemo(
    () => (played > 0 ? Math.round((score / played) * 100) : 0),
    [score, played]
  );

  const filteredQueue = useMemo(() => {
    if (statusFilter === 'all') return queue;
    return queue.filter((item) => String(item.status || 'pending').toLowerCase() === statusFilter);
  }, [queue, statusFilter]);

  const isAnswerCorrect = Boolean(selectedSlug && round && selectedSlug === round.target.slug);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="border-b border-bp-line pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-bp-gold">
            Enthusiast Hub &amp; Moderation Queue
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-bp-ink mt-1">
            Community Hub
          </h1>
          <p className="mt-2 text-sm text-bp-muted max-w-2xl">
            Test your chassis-code recognition with verified archive photography, or submit sourced specifications
            and licensed photos to upgrade Basic entries to Verified.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Community hub modules"
          onKeyDown={handleTabKeyDown}
          className="inline-flex rounded-sm border border-bp-line-control bg-bp-panel p-0.5 self-start sm:self-auto"
        >
          <button
            ref={tabSpotItRef}
            id="tab-spot-it"
            type="button"
            role="tab"
            aria-selected={activeTab === 'spot-it'}
            aria-controls="panel-spot-it"
            tabIndex={activeTab === 'spot-it' ? 0 : -1}
            onClick={() => handleTabChange('spot-it')}
            className={`min-h-[44px] px-4 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${FOCUS_RING} ${
              activeTab === 'spot-it'
                ? 'bg-bp-panel-elevated text-bp-gold border border-bp-gold/60'
                : 'text-bp-muted hover:text-bp-ink border border-transparent'
            }`}
          >
            Spot It Challenge
          </button>
          <button
            ref={tabSubmissionsRef}
            id="tab-submissions"
            type="button"
            role="tab"
            aria-selected={activeTab === 'submissions'}
            aria-controls="panel-submissions"
            tabIndex={activeTab === 'submissions' ? 0 : -1}
            onClick={() => handleTabChange('submissions')}
            className={`min-h-[44px] px-4 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${FOCUS_RING} ${
              activeTab === 'submissions'
                ? 'bg-bp-panel-elevated text-bp-gold border border-bp-gold/60'
                : 'text-bp-muted hover:text-bp-ink border border-transparent'
            }`}
          >
            Submit Sourced Spec ({queueCounts.pending})
          </button>
        </div>
      </section>

      {/* Module 1: Spot It Challenge */}
      {activeTab === 'spot-it' && (
        <section
          id="panel-spot-it"
          role="tabpanel"
          aria-labelledby="tab-spot-it"
          className="space-y-6"
        >
          <div className="bg-bp-panel border border-bp-line rounded-sm p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Challenge mode">
              <button
                type="button"
                aria-pressed={quizMode === 'vehicle'}
                onClick={() => handleModeSwitch('vehicle')}
                className={`min-h-[44px] px-3.5 rounded-sm text-xs font-mono-telemetry uppercase border cursor-pointer transition-colors ${FOCUS_RING} ${
                  quizMode === 'vehicle'
                    ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                    : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink'
                }`}
              >
                Identify Vehicle
              </button>
              <button
                type="button"
                aria-pressed={quizMode === 'code'}
                onClick={() => handleModeSwitch('code')}
                className={`min-h-[44px] px-3.5 rounded-sm text-xs font-mono-telemetry uppercase border cursor-pointer transition-colors ${FOCUS_RING} ${
                  quizMode === 'code'
                    ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                    : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink'
                }`}
              >
                Identify Chassis Code
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono-telemetry">
              <span className="inline-flex items-center gap-1.5 text-bp-gold">
                <Award className="w-4 h-4" aria-hidden="true" />
                Streak: {streak}
              </span>
              <span className="text-bp-ink">
                Score: {score}/{played} {played > 0 ? `(${accuracyPct}%)` : ''}
              </span>
            </div>
          </div>

          {poolLoading && <SpotItSkeleton />}

          {!poolLoading && poolError && (
            <div
              className="p-4 rounded-sm border border-[#FF8A80] bg-bp-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              role="alert"
            >
              <p className="text-sm text-bp-ink">{poolError}</p>
              <button
                type="button"
                onClick={() => setPoolRetry((c) => c + 1)}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer shrink-0 ${FOCUS_RING}`}
              >
                <RotateCcw className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {!poolLoading && !poolError && !round && (
            <div className="bg-bp-panel border border-bp-line rounded-sm p-8 text-center space-y-3">
              <p className="text-xl font-display font-bold uppercase text-bp-ink">
                Not enough verified vehicles for this mode
              </p>
              <p className="text-sm text-bp-muted max-w-lg mx-auto">
                Spot It requires at least 4 verified vehicles with licensed photography
                {quizMode === 'code' ? ' and distinct factory chassis codes' : ''}.
              </p>
              {quizMode === 'code' && (
                <button
                  type="button"
                  onClick={() => handleModeSwitch('vehicle')}
                  className={`min-h-[44px] px-4 rounded-sm bg-bp-panel-elevated border border-bp-gold text-xs font-mono-telemetry uppercase text-bp-gold cursor-pointer ${FOCUS_RING}`}
                >
                  Switch to Identify Vehicle
                </button>
              )}
            </div>
          )}

          {!poolLoading && !poolError && round && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3">
                <LicensedPhoto
                  photo={{
                    ...round.target.photos[0],
                    alt: selectedSlug
                      ? `${round.target.make} ${round.target.model} (${round.target.generation})`
                      : 'Mystery vehicle photograph for Spot It challenge',
                  }}
                  priority
                />
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-telemetry text-bp-muted">
                  <span className="px-2 py-0.5 rounded-sm bg-bp-ground border border-bp-line">
                    Body: {round.target.bodyType}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-bp-ground border border-bp-line">
                    Era: {round.target.years?.start}–{round.target.years?.end || 'Present'}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-bp-ground border border-bp-line">
                    Powertrain: {round.target.powertrainType}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
                <div>
                  <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-gold">
                    {quizMode === 'code' ? 'Select the factory chassis code' : 'Identify this verified vehicle'}
                  </p>
                  <h2 className="text-2xl font-bold uppercase text-bp-ink mt-0.5">
                    {quizMode === 'code'
                      ? `${round.target.make} ${round.target.model}`
                      : 'Which vehicle is pictured?'}
                  </h2>
                  <p className="text-[11px] font-mono-telemetry text-bp-muted mt-1">
                    Keyboard: press 1–4 to answer · Enter for next vehicle
                  </p>
                </div>

                <div className="space-y-2.5">
                  {round.options.map((opt, idx) => {
                    const isCorrect = opt.slug === round.target.slug;
                    const isChosen = selectedSlug === opt.slug;

                    let btnStyle =
                      'bg-bp-ground border-bp-line-control text-bp-ink hover:border-bp-gold';
                    if (selectedSlug) {
                      if (isCorrect) {
                        btnStyle = 'bg-bp-mint/15 border-bp-mint text-bp-mint';
                      } else if (isChosen) {
                        btnStyle = 'bg-[#FF8A80]/15 border-[#FF8A80] text-[#FF8A80]';
                      } else {
                        btnStyle = 'bg-bp-ground/60 border-bp-line/50 text-bp-muted';
                      }
                    }

                    return (
                      <button
                        key={opt.slug}
                        type="button"
                        disabled={Boolean(selectedSlug)}
                        onClick={() => handleAnswer(opt.slug)}
                        className={`w-full min-h-[48px] px-4 py-2.5 rounded-sm border text-left flex items-center justify-between gap-3 transition-colors ${FOCUS_RING} ${btnStyle} ${
                          selectedSlug ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <kbd className="shrink-0 w-6 h-6 inline-flex items-center justify-center rounded-sm border border-current/40 text-[11px] font-mono-telemetry">
                            {idx + 1}
                          </kbd>
                          <span className="font-mono-telemetry text-sm font-medium truncate">
                            {quizMode === 'code'
                              ? opt.primaryChassisCode
                              : `${opt.make} ${opt.model} (${opt.generation})`}
                          </span>
                        </span>
                        {selectedSlug && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        {selectedSlug && isChosen && !isCorrect && (
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div aria-live="polite" className="min-h-[1rem]">
                  <AnimatePresence initial={false}>
                    {selectedSlug && (
                      <Motion.div
                        key={`reveal-${round.target.slug}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="pt-3 border-t border-bp-line space-y-3"
                      >
                      <p
                        className={`text-sm font-mono-telemetry font-semibold ${
                          isAnswerCorrect ? 'text-bp-mint' : 'text-[#FF8A80]'
                        }`}
                      >
                        {isAnswerCorrect
                          ? 'Correct!'
                          : `Incorrect — the answer is ${
                              quizMode === 'code'
                                ? round.target.primaryChassisCode
                                : `${round.target.make} ${round.target.model} (${round.target.generation})`
                            }.`}
                      </p>

                      <p className="text-xs text-bp-muted">
                        <strong className="text-bp-ink">
                          {round.target.make} {round.target.model} ({round.target.generation})
                        </strong>
                        {round.target.primaryChassisCode
                          ? ` · Factory code: ${round.target.primaryChassisCode}`
                          : ' · No factory series chassis code'}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startNextRound()}
                          className={`flex-1 min-h-[44px] px-4 rounded-sm bg-bp-gold text-bp-ground font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FFE066] cursor-pointer ${FOCUS_RING}`}
                        >
                          <RefreshCw className="w-4 h-4" aria-hidden="true" />
                          Next vehicle
                        </button>
                        <Link
                          to={`/cars/${round.target.makeSlug}/${round.target.modelSlug}/${round.target.generationSlug}`}
                          className={`min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-ink text-sm text-bp-ink inline-flex items-center justify-center gap-1.5 ${FOCUS_RING}`}
                        >
                          <span>Dossier</span>
                          <ArrowUpRight className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                        </Link>
                      </div>
                      </Motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Module 2: Sourced Corrections & Basic-to-Verified Upgrade Queue */}
      {activeTab === 'submissions' && (
        <section
          id="panel-submissions"
          role="tabpanel"
          aria-labelledby="tab-submissions"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <form
            noValidate
            onSubmit={handleCorrectionSubmit}
            className="lg:col-span-6 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4"
          >
            <div className="space-y-1 border-b border-bp-line pb-3">
              <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-bp-gold inline-flex items-center gap-1.5">
                <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Source-Backed Contribution</span>
              </p>
              <h2 className="text-2xl font-bold uppercase text-bp-ink">
                Submit Correction or Spec
              </h2>
              <p className="text-xs text-bp-muted">
                Every submission requires a traceable <code className="font-mono-telemetry text-bp-ink">https://</code>{' '}
                source URL (official pressroom, manual, or licensed Commons page) and enters the moderation queue as{' '}
                <strong className="text-bp-ink">pending</strong>.
              </p>
            </div>

            {submitError && (
              <div className="p-3 rounded-sm border border-[#FF8A80] bg-bp-ground text-xs text-[#FF8A80]" role="alert">
                {submitError}
              </div>
            )}
            {submitSuccess && (
              <div className="p-3 rounded-sm border border-bp-mint bg-bp-ground text-xs text-bp-mint" role="status">
                {submitSuccess}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="corr-field" className="block text-xs font-mono-telemetry uppercase text-bp-muted">
                Field to Update / Verify
              </label>
              <SelectMenu
                id="corr-field"
                value={field}
                onChange={(val) => setField(val)}
                options={SUBMISSION_FIELDS}
              />
            </div>

            {field !== 'new_vehicle' ? (
              <div className="space-y-1">
                <VehiclePicker
                  id="corr-vehicle"
                  label="Target Vehicle (optional)"
                  selectedCar={selectedCarObj}
                  selectedSlugFallback={carSlug}
                  onSelect={(slug, car) => {
                    setCarSlug(slug);
                    setSelectedCarObj(car || null);
                  }}
                  onClear={() => {
                    setCarSlug('');
                    setSelectedCarObj(null);
                  }}
                  placeholder="Search make, model, or chassis code..."
                />
                {carSlug && (
                  <p className="text-[11px] font-mono-telemetry text-bp-muted">
                    Selected slug: <span className="text-bp-ink">{carSlug}</span>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-bp-muted bg-bp-ground border border-bp-line rounded-sm p-3">
                Proposing a new vehicle generation — describe the make, model, generation, and years in Proposed Value below.
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="corr-value" className="block text-xs font-mono-telemetry uppercase text-bp-muted">
                Proposed Value *
              </label>
              <input
                id="corr-value"
                type="text"
                required
                aria-invalid={Boolean(fieldErrors.proposedValue) || undefined}
                aria-describedby={fieldErrors.proposedValue ? 'corr-value-error' : undefined}
                value={proposedValue}
                onChange={(e) => {
                  setProposedValue(e.target.value);
                  if (fieldErrors.proposedValue) {
                    setFieldErrors((prev) => ({ ...prev, proposedValue: '' }));
                  }
                }}
                placeholder="e.g. XV80 or 225 hp (US Hybrid)"
                className={`w-full min-h-[44px] px-3 rounded-sm bg-bp-ground border text-sm text-bp-ink placeholder:text-bp-muted/60 ${FOCUS_RING} ${
                  fieldErrors.proposedValue ? 'border-[#FF8A80]' : 'border-bp-line-control'
                }`}
              />
              {fieldErrors.proposedValue && (
                <p id="corr-value-error" className="text-xs text-[#FF8A80]" role="alert">
                  {fieldErrors.proposedValue}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-url" className="block text-xs font-mono-telemetry uppercase text-bp-muted">
                Authoritative Source URL (https://) *
              </label>
              <input
                id="corr-url"
                type="url"
                required
                aria-invalid={Boolean(fieldErrors.sourceUrl) || undefined}
                aria-describedby={fieldErrors.sourceUrl ? 'corr-url-error' : undefined}
                value={sourceUrl}
                onChange={(e) => {
                  setSourceUrl(e.target.value);
                  if (fieldErrors.sourceUrl) {
                    setFieldErrors((prev) => ({ ...prev, sourceUrl: '' }));
                  }
                }}
                placeholder="https://pressroom.toyota.com/..."
                className={`w-full min-h-[44px] px-3 rounded-sm bg-bp-ground border text-sm font-mono-telemetry text-bp-ink placeholder:text-bp-muted/60 ${FOCUS_RING} ${
                  fieldErrors.sourceUrl ? 'border-[#FF8A80]' : 'border-bp-line-control'
                }`}
              />
              {fieldErrors.sourceUrl && (
                <p id="corr-url-error" className="text-xs text-[#FF8A80]" role="alert">
                  {fieldErrors.sourceUrl}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-title" className="block text-xs font-mono-telemetry uppercase text-bp-muted">
                Source Document Title
              </label>
              <input
                id="corr-title"
                type="text"
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder="e.g. 2025 Toyota Camry Official Press Specifications"
                className={`w-full min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control text-sm text-bp-ink placeholder:text-bp-muted/60 ${FOCUS_RING}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-notes" className="block text-xs font-mono-telemetry uppercase text-bp-muted">
                Market / Trim Notes
              </label>
              <textarea
                id="corr-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Clarify market (US/EU/JDM), model year, or trim applicability."
                className={`w-full p-3 rounded-sm bg-bp-ground border border-bp-line-control text-sm text-bp-ink placeholder:text-bp-muted/60 ${FOCUS_RING}`}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full min-h-[44px] px-4 rounded-sm bg-bp-gold text-bp-ground font-semibold text-sm hover:bg-[#FFE066] disabled:opacity-60 cursor-pointer ${FOCUS_RING}`}
            >
              {submitting ? 'Submitting to review queue...' : 'Submit for Moderator Review'}
            </button>
          </form>

          {/* Transparent Moderation Queue */}
          <div className="lg:col-span-6 bg-bp-panel border border-bp-line rounded-sm p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-bp-line pb-3">
              <div>
                <h2 className="text-xl font-bold uppercase text-bp-ink">Moderation Queue</h2>
                <p className="text-xs text-bp-muted">
                  Pending submissions are never published as Verified until checked against their source.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-telemetry">
                <span className="px-2.5 py-1 rounded-sm bg-bp-ground border border-bp-gold/60 text-bp-gold">
                  {queueCounts.pending} Pending
                </span>
                <span className="px-2.5 py-1 rounded-sm bg-bp-ground border border-bp-mint/60 text-bp-mint">
                  {queueCounts.accepted} Accepted
                </span>
              </div>
            </div>

            {/* Status filter */}
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter moderation queue by status">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={statusFilter === f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={`min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${FOCUS_RING} ${
                    statusFilter === f.id
                      ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                      : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {queueLoading && <QueueSkeleton />}

            {!queueLoading && queueError && (
              <div
                className="p-4 rounded-sm border border-[#FF8A80] bg-bp-ground flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                role="alert"
              >
                <p className="text-xs text-bp-ink">{queueError}</p>
                <button
                  type="button"
                  onClick={refreshQueue}
                  className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 rounded-sm bg-bp-panel border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer shrink-0 ${FOCUS_RING}`}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {!queueLoading && !queueError && filteredQueue.length === 0 && (
              <div className="p-6 rounded-sm bg-bp-ground border border-bp-line text-center space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-bp-mint mx-auto" aria-hidden="true" />
                <p className="text-sm font-mono-telemetry text-bp-ink">
                  {statusFilter === 'all' ? 'Queue is currently clear' : `No ${statusFilter} submissions`}
                </p>
                <p className="text-xs text-bp-muted">
                  {statusFilter === 'all'
                    ? 'Submit a sourced specification or factory chassis code on the left to test the review workflow.'
                    : 'Switch the status filter above to inspect other submissions.'}
                </p>
              </div>
            )}

            {!queueLoading && !queueError && filteredQueue.length > 0 && (
              <div className="space-y-3">
                {filteredQueue.map((item) => {
                  const badge = getStatusBadge(item.status);
                  const StatusIcon = badge.Icon;
                  const timestamp = formatTimestamp(item.createdAt);

                  return (
                    <div
                      key={item._id}
                      className="p-3.5 rounded-sm bg-bp-ground border border-bp-line space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry">
                        <span className="text-bp-ink font-semibold">
                          {item.carSlug || 'New Vehicle Proposal'} · {item.field}
                        </span>
                        <div className="flex items-center gap-2">
                          {timestamp && <span className="text-[11px] text-bp-muted">{timestamp}</span>}
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border uppercase text-[10px] ${badge.className}`}
                          >
                            <StatusIcon className="w-3 h-3" aria-hidden="true" />
                            {item.status}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-bp-ink">{item.proposedValue}</p>
                      {item.notes && <p className="text-xs text-bp-muted">{item.notes}</p>}
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1 text-xs font-mono-telemetry text-bp-mint hover:underline break-all rounded-sm ${FOCUS_RING}`}
                      >
                        <span>{item.sourceTitle || item.sourceUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
