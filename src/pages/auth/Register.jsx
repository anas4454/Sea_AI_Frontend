import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../layouts/AuthLayout';
import { FormInput, PrimaryButton } from '../../components/auth/UIComponents';
import { registerApi, getAuthErrorMessage } from '../../api/authApi';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: '', email: '', password: '', passwordConfirmation: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!agreeTerms) {
      setError('Please accept the Terms of Service to create an account.');
      return;
    }
    if (formData.password !== formData.passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await registerApi({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        password_confirmation: formData.passwordConfirmation,
      });

      if (response?.success === false) {
        throw new Error(response.message || 'Registration failed.');
      }

      navigate('/login', {
        replace: true,
        state: { message: response?.message || 'Account created. Sign in to continue.' },
      });
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError, 'Registration failed. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="Start analyzing and optimizing your code with SEA.AI today."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormInput
          label="Full name"
          id="name"
          type="text"
          name="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="Name"
          autoComplete="name"
        />

        <FormInput
          label="Work email"
          id="email"
          type="email"
          name="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="example@gmail.com"
          autoComplete="email"
        />

        <FormInput
          label="Password"
          id="password"
          type="password"
          name="password"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          showTogglePassword
          isPasswordVisible={showPassword}
          onTogglePassword={() => setShowPassword(!showPassword)}
        />

        <FormInput
          label="Confirm password"
          id="passwordConfirmation"
          type="password"
          name="password_confirmation"
          value={formData.passwordConfirmation}
          onChange={(e) => setFormData({ ...formData, passwordConfirmation: e.target.value })}
          placeholder="Re-enter password"
          autoComplete="new-password"
          minLength={8}
          showTogglePassword
          isPasswordVisible={showPassword}
          onTogglePassword={() => setShowPassword(!showPassword)}
        />

        <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-normal text-slate-400 lg:text-slate-600">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-[#121827] text-blue-600 focus:ring-blue-500 lg:border-slate-300 lg:bg-white"
          />
          <span>
            I agree to the Terms of Service and Privacy Policy.
          </span>
        </label>

        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}

        <PrimaryButton loading={isLoading}>Create account</PrimaryButton>
      </form>

      <div className="pt-2 text-center text-xs text-slate-400 lg:text-slate-600">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="font-semibold text-blue-400 hover:underline lg:text-blue-600"
        >
          Sign in
        </button>
      </div>
    </AuthLayout>
  );
};

export default RegisterPage;