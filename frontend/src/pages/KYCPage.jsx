import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import kycService from '../services/kycService';

const KYCPage = () => {
  const { user, updateUser } = useAuth();
  const [idFront, setIdFront] = useState(null);
  const [idBack, setIdBack] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Unable to read file'));
    });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!idFront || !idBack || !selfie) {
      setError('Please upload all required documents.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        idFront: await fileToBase64(idFront),
        idBack: await fileToBase64(idBack),
        selfie: await fileToBase64(selfie),
        note,
      };

      const { user: updatedUser } = await kycService.submitKyc(payload);
      updateUser(updatedUser);
      setSuccess('KYC documents submitted successfully. Your verification is now pending.');
    } catch (err) {
      console.error('KYC submit error:', err);
      setError(
        err?.response?.data?.message || err?.message || 'Unable to submit KYC documents'
      );
    } finally {
      setLoading(false);
    }
  };

  const statusLabel = {
    not_submitted: 'Not submitted',
    pending: 'Pending review',
    verified: 'Verified',
    rejected: 'Rejected',
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-col gap-4 rounded-3xl bg-slate-900/80 p-8 shadow-xl shadow-slate-950/30 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300/80">KYC verification</p>
            <h1 className="mt-2 text-4xl font-semibold">Verify your identity</h1>
            <p className="mt-2 text-slate-400">Upload your documents to unlock withdrawals and increase trust on the platform.</p>
          </div>
          <Link to="/" className="rounded-2xl bg-slate-800 px-5 py-3 text-slate-200 transition hover:bg-slate-700">
            Back to dashboard
          </Link>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
            <h2 className="text-xl font-semibold text-white">Upload documents</h2>
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {error && <div className="rounded-2xl bg-rose-500/10 px-4 py-3 text-rose-300">{error}</div>}
              {success && <div className="rounded-2xl bg-emerald-500/10 px-4 py-3 text-emerald-300">{success}</div>}

              <label className="block text-sm text-slate-300">
                ID front image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdFront(e.target.files?.[0] || null)}
                  className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                />
              </label>

              <label className="block text-sm text-slate-300">
                ID back image
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdBack(e.target.files?.[0] || null)}
                  className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                />
              </label>

              <label className="block text-sm text-slate-300">
                Selfie with ID
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSelfie(e.target.files?.[0] || null)}
                  className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                />
              </label>

              <label className="block text-sm text-slate-300">
                Additional note (optional)
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none"
                  rows={4}
                  placeholder="Add any information for the verification team"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                {loading ? 'Submitting...' : 'Submit KYC documents'}
              </button>
            </form>
          </div>

          <div className="rounded-3xl bg-slate-900/80 p-8 shadow-lg shadow-slate-950/20">
            <h2 className="text-xl font-semibold text-white">KYC status</h2>
            <div className="mt-6 space-y-4 text-slate-300">
              <p>
                <span className="font-semibold text-slate-100">Current status:</span>{' '}
                {statusLabel[user?.kycStatus] || 'Unknown'}
              </p>
              <p className="text-slate-400">Once you submit, the admin team will review your documents and update your verification status.</p>
              {user?.kycStatus === 'rejected' && (
                <p className="rounded-2xl bg-rose-500/10 p-4 text-rose-300">
                  Your previous submission was rejected. Please upload clear photos and verify your information.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default KYCPage;
