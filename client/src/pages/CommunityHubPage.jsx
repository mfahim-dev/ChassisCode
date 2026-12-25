import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FilePlus2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { getCars, getCorrections, submitCorrection } from '../api/client.js';
import LicensedPhoto from '../components/LicensedPhoto.jsx';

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

function buildRound(pool, mode) {
  const eligible =
    mode === 'code'
      ? pool.filter((c) => Boolean(c.primaryChassisCode) && c.photos?.length > 0)
      : pool.filter((c) => c.photos?.length > 0);

  if (eligible.length < 4) return null;

  const shuffled = [...eligible].sort(() => Math.random() - 0.5);
  const target = shuffled[0];
  const distractors = shuffled.slice(1, 4);
  const options = [target, ...distractors].sort(() => Math.random() - 0.5);

  return { target, options };
}

export default function CommunityHubPage() {
  const [activeTab, setActiveTab] = useState('spot-it');

  // Spot It state
  const [verifiedPool, setVerifiedPool] = useState([]);
  const [poolLoading, setPoolLoading] = useState(true);
  const [quizMode, setQuizMode] = useState('vehicle'); // 'vehicle' | 'code'
  const [round, setRound] = useState(null);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [played, setPlayed] = useState(0);

  // Corrections submission + moderation queue state
  const [queue, setQueue] = useState([]);
  const [queueCounts, setQueueCounts] = useState({ pending: 0, accepted: 0 });
  const [carSlug, setCarSlug] = useState('');
  const [field, setField] = useState('primaryChassisCode');
  const [proposedValue, setProposedValue] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  useEffect(() => {
    let active = true;
    setPoolLoading(true);
    getCars({ level: 'verified', limit: 100 })
      .then((res) => {
        if (!active) return;
        const items = (res.items || []).filter((c) => c.photos?.length > 0);
        setVerifiedPool(items);
        setRound(buildRound(items, 'vehicle'));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setPoolLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshQueue = useCallback(() => {
    getCorrections(20)
      .then((res) => {
        setQueue(res.items || []);
        setQueueCounts(res.counts || { pending: 0, accepted: 0 });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshQueue();
  }, [refreshQueue]);

  function startNextRound(nextMode = quizMode) {
    setSelectedSlug('');
    setRound(buildRound(verifiedPool, nextMode));
  }

  function handleModeSwitch(nextMode) {
    setQuizMode(nextMode);
    startNextRound(nextMode);
  }

  function handleAnswer(optionSlug) {
    if (selectedSlug || !round) return;
    setSelectedSlug(optionSlug);
    setPlayed((p) => p + 1);
    if (optionSlug === round.target.slug) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  }

  async function handleCorrectionSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitting(true);
    try {
      const res = await submitCorrection({
        carSlug: carSlug.trim(),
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
      setProposedValue('');
      setSourceUrl('');
      setSourceTitle('');
      setNotes('');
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

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="border-b border-[#3D6A99] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-[#FFD23F]">
            Enthusiast Hub &amp; Moderation Queue
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-[#F4F8FC] mt-1">
            Community Hub
          </h1>
          <p className="mt-2 text-sm text-[#B7CCE3] max-w-2xl">
            Test your chassis-code recognition with verified archive photography, or submit sourced specifications
            and licensed photos to upgrade Basic entries to Verified.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Community hub modules"
          className="inline-flex rounded-sm border border-[#3D6A99] bg-[#0F3A66] p-0.5 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'spot-it'}
            onClick={() => setActiveTab('spot-it')}
            className={`min-h-[44px] px-4 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${
              activeTab === 'spot-it'
                ? 'bg-[#14477A] text-[#FFD23F] border border-[#FFD23F]/60'
                : 'text-[#B7CCE3] hover:text-[#F4F8FC] border border-transparent'
            }`}
          >
            Spot It Challenge
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'submissions'}
            onClick={() => setActiveTab('submissions')}
            className={`min-h-[44px] px-4 rounded-sm text-xs font-mono-telemetry uppercase tracking-wider cursor-pointer transition-colors ${
              activeTab === 'submissions'
                ? 'bg-[#14477A] text-[#FFD23F] border border-[#FFD23F]/60'
                : 'text-[#B7CCE3] hover:text-[#F4F8FC] border border-transparent'
            }`}
          >
            Submit Sourced Spec ({queueCounts.pending})
          </button>
        </div>
      </section>

      {/* Module 1: Spot It Challenge */}
      {activeTab === 'spot-it' && (
        <section aria-label="Spot It chassis challenge" className="space-y-6">
          <div className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Challenge mode">
              <button
                type="button"
                aria-pressed={quizMode === 'vehicle'}
                onClick={() => handleModeSwitch('vehicle')}
                className={`min-h-[40px] px-3 rounded-sm text-xs font-mono-telemetry uppercase border cursor-pointer ${
                  quizMode === 'vehicle'
                    ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                    : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
                }`}
              >
                Identify Vehicle
              </button>
              <button
                type="button"
                aria-pressed={quizMode === 'code'}
                onClick={() => handleModeSwitch('code')}
                className={`min-h-[40px] px-3 rounded-sm text-xs font-mono-telemetry uppercase border cursor-pointer ${
                  quizMode === 'code'
                    ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                    : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
                }`}
              >
                Identify Chassis Code
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono-telemetry">
              <span className="inline-flex items-center gap-1.5 text-[#FFD23F]">
                <Award className="w-4 h-4" aria-hidden="true" />
                Streak: {streak}
              </span>
              <span className="text-[#F4F8FC]">
                Score: {score}/{played} {played > 0 ? `(${accuracyPct}%)` : ''}
              </span>
            </div>
          </div>

          {poolLoading && (
            <p className="text-sm font-mono-telemetry text-[#B7CCE3]" role="status">
              Loading verified challenge pool...
            </p>
          )}

          {!poolLoading && round && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3">
                <LicensedPhoto
                  photo={{
                    ...round.target.photos[0],
                    alt: selectedSlug
                      ? `${round.target.make} ${round.target.model} (${round.target.generation})`
                      : 'Mystery vehicle photograph for Spot It challenge',
                  }}
                  priority
                />
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-telemetry text-[#B7CCE3]">
                  <span className="px-2 py-0.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99]">
                    Body: {round.target.bodyType}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99]">
                    Era: {round.target.years?.start}–{round.target.years?.end || 'Present'}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99]">
                    Powertrain: {round.target.powertrainType}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4">
                <div>
                  <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
                    {quizMode === 'code' ? 'Select the factory chassis code' : 'Identify this verified vehicle'}
                  </p>
                  <h2 className="text-2xl font-bold uppercase text-[#F4F8FC] mt-0.5">
                    {quizMode === 'code'
                      ? `${round.target.make} ${round.target.model}`
                      : 'Which vehicle is pictured?'}
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {round.options.map((opt) => {
                    const isCorrect = opt.slug === round.target.slug;
                    const isChosen = selectedSlug === opt.slug;

                    let btnStyle =
                      'bg-[#0B2F55] border-[#3D6A99] text-[#F4F8FC] hover:border-[#FFD23F]';
                    if (selectedSlug) {
                      if (isCorrect) {
                        btnStyle = 'bg-[#7EE2B8]/15 border-[#7EE2B8] text-[#7EE2B8]';
                      } else if (isChosen) {
                        btnStyle = 'bg-[#FF8A80]/15 border-[#FF8A80] text-[#FF8A80]';
                      } else {
                        btnStyle = 'bg-[#0B2F55]/60 border-[#3D6A99]/50 text-[#B7CCE3]';
                      }
                    }

                    return (
                      <button
                        key={opt.slug}
                        type="button"
                        disabled={Boolean(selectedSlug)}
                        onClick={() => handleAnswer(opt.slug)}
                        className={`w-full min-h-[48px] px-4 py-2.5 rounded-sm border text-left flex items-center justify-between gap-3 transition-colors ${btnStyle} ${
                          selectedSlug ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono-telemetry text-sm font-medium">
                          {quizMode === 'code'
                            ? opt.primaryChassisCode
                            : `${opt.make} ${opt.model} (${opt.generation})`}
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

                {selectedSlug && (
                  <div className="pt-3 border-t border-[#3D6A99] space-y-3">
                    <p className="text-xs text-[#B7CCE3]">
                      <strong className="text-[#F4F8FC]">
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
                        className="flex-1 min-h-[44px] px-4 rounded-sm bg-[#FFD23F] text-[#0B2F55] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FFE066] cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" aria-hidden="true" />
                        Next vehicle
                      </button>
                      <Link
                        to={`/cars/${round.target.makeSlug}/${round.target.modelSlug}/${round.target.generationSlug}`}
                        className="min-h-[44px] px-4 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#F4F8FC] text-sm text-[#F4F8FC] inline-flex items-center justify-center gap-1.5"
                      >
                        <span>Dossier</span>
                        <ArrowUpRight className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Module 2: Sourced Corrections & Basic-to-Verified Upgrade Queue */}
      {activeTab === 'submissions' && (
        <section
          aria-label="Submit sourced specification or photo"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <form
            onSubmit={handleCorrectionSubmit}
            className="lg:col-span-6 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4"
          >
            <div className="space-y-1 border-b border-[#3D6A99] pb-3">
              <p className="text-[11px] font-mono-telemetry uppercase tracking-wider text-[#FFD23F] inline-flex items-center gap-1.5">
                <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Source-Backed Contribution</span>
              </p>
              <h2 className="text-2xl font-bold uppercase text-[#F4F8FC]">
                Submit Correction or Spec
              </h2>
              <p className="text-xs text-[#B7CCE3]">
                Every submission requires a traceable source URL (official pressroom, manual, or licensed Commons
                page) and enters the moderation queue as <strong className="text-[#F4F8FC]">pending</strong>.
              </p>
            </div>

            {submitError && (
              <div className="p-3 rounded-sm border border-[#FF8A80] bg-[#0B2F55] text-xs text-[#FF8A80]" role="alert">
                {submitError}
              </div>
            )}
            {submitSuccess && (
              <div className="p-3 rounded-sm border border-[#7EE2B8] bg-[#0B2F55] text-xs text-[#7EE2B8]" role="status">
                {submitSuccess}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="corr-slug" className="block text-xs font-mono-telemetry uppercase text-[#B7CCE3]">
                Vehicle Slug (optional for new vehicle proposals)
              </label>
              <input
                id="corr-slug"
                type="text"
                value={carSlug}
                onChange={(e) => setCarSlug(e.target.value)}
                placeholder="e.g. toyota-camry-catalog or nissan-skyline-r34"
                className="w-full min-h-[44px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm font-mono-telemetry text-[#F4F8FC] placeholder:text-[#B7CCE3]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-field" className="block text-xs font-mono-telemetry uppercase text-[#B7CCE3]">
                Field to Update / Verify
              </label>
              <select
                id="corr-field"
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm text-[#F4F8FC]"
              >
                {SUBMISSION_FIELDS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-value" className="block text-xs font-mono-telemetry uppercase text-[#B7CCE3]">
                Proposed Value *
              </label>
              <input
                id="corr-value"
                type="text"
                required
                value={proposedValue}
                onChange={(e) => setProposedValue(e.target.value)}
                placeholder="e.g. XV80 or 225 hp (US Hybrid)"
                className="w-full min-h-[44px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-url" className="block text-xs font-mono-telemetry uppercase text-[#B7CCE3]">
                Authoritative Source URL (https://) *
              </label>
              <input
                id="corr-url"
                type="url"
                required
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://pressroom.toyota.com/..."
                className="w-full min-h-[44px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm font-mono-telemetry text-[#F4F8FC] placeholder:text-[#B7CCE3]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-title" className="block text-xs font-mono-telemetry uppercase text-[#B7CCE3]">
                Source Document Title
              </label>
              <input
                id="corr-title"
                type="text"
                value={sourceTitle}
                onChange={(e) => setSourceTitle(e.target.value)}
                placeholder="e.g. 2025 Toyota Camry Official Press Specifications"
                className="w-full min-h-[44px] px-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3]/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="corr-notes" className="block text-xs font-mono-telemetry uppercase text-[#B7CCE3]">
                Market / Trim Notes
              </label>
              <textarea
                id="corr-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Clarify market (US/EU/JDM), model year, or trim applicability."
                className="w-full p-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-sm text-[#F4F8FC] placeholder:text-[#B7CCE3]/60"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] px-4 rounded-sm bg-[#FFD23F] text-[#0B2F55] font-semibold text-sm hover:bg-[#FFE066] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting to review queue...' : 'Submit for Moderator Review'}
            </button>
          </form>

          {/* Transparent Moderation Queue */}
          <div className="lg:col-span-6 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#3D6A99] pb-3">
              <div>
                <h2 className="text-xl font-bold uppercase text-[#F4F8FC]">Moderation Queue</h2>
                <p className="text-xs text-[#B7CCE3]">
                  Pending submissions are never published as Verified until checked against their source.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-sm bg-[#0B2F55] border border-[#FFD23F]/60 text-xs font-mono-telemetry text-[#FFD23F]">
                {queueCounts.pending} Pending
              </span>
            </div>

            {queue.length === 0 ? (
              <div className="p-6 rounded-sm bg-[#0B2F55] border border-[#3D6A99] text-center space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-[#7EE2B8] mx-auto" aria-hidden="true" />
                <p className="text-sm font-mono-telemetry text-[#F4F8FC]">Queue is currently clear</p>
                <p className="text-xs text-[#B7CCE3]">
                  Submit a sourced specification or factory chassis code on the left to test the review workflow.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {queue.map((item) => (
                  <div
                    key={item._id}
                    className="p-3.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry">
                      <span className="text-[#F4F8FC] font-semibold">
                        {item.carSlug || 'New Vehicle Proposal'} · {item.field}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-[#FFD23F]/50 bg-[#FFD23F]/10 text-[#FFD23F] uppercase text-[10px]">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {item.status}
                      </span>
                    </div>
                    <p className="text-sm text-[#F4F8FC]">{item.proposedValue}</p>
                    {item.notes && <p className="text-xs text-[#B7CCE3]">{item.notes}</p>}
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono-telemetry text-[#7EE2B8] hover:underline break-all"
                    >
                      <span>{item.sourceTitle || item.sourceUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
