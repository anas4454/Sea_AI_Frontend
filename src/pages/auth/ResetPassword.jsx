import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormInput, PrimaryButton } from '../../components/auth/UIComponents';

const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (formData.newPassword !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsSuccess(true);
    }, 700);
  };

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a new password for your account."
    >
      {isSuccess ? (
        <div className="space-y-4 rounded-2xl border border-emerald-500/20 bg-[#121827] p-6 text-center lg:border-emerald-200 lg:bg-green-50/70">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400 lg:text-emerald-600" aria-hidden="true" />
          <div>
            <h3 className="mb-1 text-base font-semibold text-white lg:text-slate-900">Demo reset complete</h3>
            <p className="text-xs leading-relaxed text-slate-400 lg:text-slate-600">
              No password was saved because this project is not connected to a backend yet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 text-xs font-medium text-white shadow-md transition-colors hover:bg-blue-500"
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormInput
            label="New password"
            id="newPassword"
            type="password"
            value={formData.newPassword}
            onChange={(event) => setFormData({ ...formData, newPassword: event.target.value })}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
            showTogglePassword
            isPasswordVisible={showPassword}
            onTogglePassword={() => setShowPassword(!showPassword)}
          />
          <FormInput
            label="Confirm new password"
            id="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={(event) => setFormData({ ...formData, confirmPassword: event.target.value })}
            placeholder="Re-enter password"
            autoComplete="new-password"
            minLength={8}
            showTogglePassword
            isPasswordVisible={showPassword}
            onTogglePassword={() => setShowPassword(!showPassword)}
          />
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <PrimaryButton loading={isLoading}>
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Update password
          </PrimaryButton>
        </form>
      )}

      {!isSuccess && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition-colors hover:text-blue-500 lg:text-slate-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
          </button>
        </div>
      )}
    </AuthLayout>
  );
};

export default ResetPasswordPage;
