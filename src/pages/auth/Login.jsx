import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormInput, PrimaryButton } from '../../components/auth/UIComponents';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getAuthErrorMessage } from '../../api/authApi';

export const LoginPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      if (user.role === 'admin') navigate('/admin/overview', { replace: true });
      else if (user.role === 'team_lead') navigate('/tl/overview', { replace: true });
      else navigate('/dashboard', { replace: true });
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError, 'Login failed. Please check your credentials.'));
    } finally {
      setLoading(false);
    }

  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your development workspace."
    >
      {location.state?.message && (
        <p role="status" className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300 lg:text-blue-700">
          {location.state.message}
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormInput
          label="Work email"
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError('');
          }}
          placeholder="example@gmail.com"
        />

        <FormInput
          label="Password"
          id="password"
          value={password}
          autoComplete="current-password"
          onChange={(e) => {
            setPassword(e.target.value);
            setError('');
          }}
          placeholder="••••••••••••"
          showTogglePassword
          isPasswordVisible={showPassword}
          onTogglePassword={() => setShowPassword(!showPassword)}
        />

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center gap-2 cursor-pointer text-slate-400 lg:text-slate-600">
            <input type="checkbox" className="rounded border-slate-700 lg:border-slate-300 text-blue-600 focus:ring-blue-500" />
            <span>Remember me</span>
          </label>
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            className="text-blue-400 lg:text-blue-600 hover:underline font-medium"
          >
            Forgot password?
          </button>
        </div>

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <PrimaryButton loading={loading}>Sign in</PrimaryButton>
      </form>

      <div className="text-center text-xs text-slate-400 lg:text-slate-600 pt-2">
        New to SEA.AI?{' '}
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="text-blue-400 lg:text-blue-600 font-semibold hover:underline"
        >
          Create an account
        </button>
      </div>

      <div className="p-4 rounded-xl bg-slate-900/60 lg:bg-slate-50 border border-slate-800 lg:border-slate-200/80 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-400 lg:text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-slate-300 lg:text-slate-700">
          <span className="font-semibold block mb-0.5">One secure sign-in. The right workspace.</span>
          Developers and Team Leads are automatically directed to their workspace.
        </div>
      </div>
    </AuthLayout>
  );
};