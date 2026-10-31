import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormInput, PrimaryButton } from '../../components/auth/UIComponents';

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
    }, 700);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your registered work email to start the password reset flow."
    >
      {isSubmitted ? (
        <div className="space-y-4 rounded-2xl border border-blue-500/20 bg-[#121827] p-6 text-center lg:border-blue-200 lg:bg-blue-50/70">
          <CheckCircle2 className="mx-auto h-10 w-10 text-blue-400 lg:text-blue-600" aria-hidden="true" />
          <div>
            <h3 className="mb-1 text-base font-semibold text-white lg:text-slate-900">Check your inbox</h3>
            <p className="text-xs leading-relaxed text-slate-400 lg:text-slate-600">
              The demo reset request is ready for <span className="font-semibold text-white lg:text-slate-800">{email}</span>.
              Email delivery will work once a backend is connected.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/reset-password')}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-blue-500"
          >
            Continue to demo reset
          </button>
          <button
            type="button"
            onClick={() => setIsSubmitted(false)}
            className="text-xs text-slate-400 hover:underline lg:text-slate-500"
          >
            Try another email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormInput
            label="Work email"
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="example@gmail.com"
            autoComplete="email"
          />
          <PrimaryButton loading={isLoading}>Send reset link</PrimaryButton>
        </form>
      )}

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
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
