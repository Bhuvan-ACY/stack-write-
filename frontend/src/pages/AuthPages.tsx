import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, LogIn, UserPlus, Zap } from 'lucide-react';
import {
  BrutalAlert,
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalInput,
} from '@/components/ui/BrutalPrimitives';
import { useAuth } from '@/context/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn, enterLocalDemo, isCloudMode } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    } else {
      navigate('/dashboard');
    }
  };

  const handleDemo = async () => {
    await enterLocalDemo();
    navigate('/dashboard');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <BrutalCard className="p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <BrutalBadge tone={isCloudMode ? 'blue' : 'yellow'}>
            {isCloudMode ? 'Supabase Cloud Auth' : 'Local IndexedDB Workspace'}
          </BrutalBadge>
          <h1 className="font-display text-3xl font-bold uppercase">Sign In</h1>
          <p className="text-sm text-ink-muted">
            Access your SmartWrite documents, C/WASM Stack editor, and recovery snapshots.
          </p>
        </div>

        {error && <BrutalAlert tone="error" title="Authentication Failed" description={error} />}

        <form onSubmit={handleSubmit} className="space-y-5">
          <BrutalInput
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
          />
          <BrutalInput
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="font-display text-xs font-bold uppercase text-action-blue hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <BrutalButton type="submit" variant="blue" className="w-full" disabled={submitting}>
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing In...' : 'Sign In'}
          </BrutalButton>
        </form>

        <div className="border-t-3 border-primary-black pt-4 space-y-3">
          <BrutalButton type="button" variant="yellow" className="w-full" onClick={handleDemo}>
            <Zap className="h-4 w-4" />
            Launch Instant Demo Workspace
          </BrutalButton>
          <p className="text-center text-xs text-ink-muted">
            New to SmartWrite?{' '}
            <Link to="/register" className="font-display font-bold uppercase text-primary-black underline">
              Create Account
            </Link>
          </p>
        </div>
      </BrutalCard>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { signUp, enterLocalDemo, isCloudMode } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await signUp(name, email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
    } else if (res.needsEmailConfirmation) {
      setInfoMessage(res.message ?? 'Check your email to confirm your account.');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <BrutalCard className="p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <BrutalBadge tone={isCloudMode ? 'blue' : 'green'}>
            {isCloudMode ? 'Supabase Cloud Auth' : 'Local Account Creation'}
          </BrutalBadge>
          <h1 className="font-display text-3xl font-bold uppercase">Create Account</h1>
          <p className="text-sm text-ink-muted">Start editing with C-backed Undo &amp; Redo Stacks.</p>
        </div>

        {error && <BrutalAlert tone="error" title="Registration Error" description={error} />}
        {infoMessage && (
          <BrutalAlert tone="success" title="Confirm Your Email" description={infoMessage} />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <BrutalInput
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Grace Hopper"
          />
          <BrutalInput
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="grace@example.com"
          />
          <BrutalInput
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Min 6 characters"
          />
          <BrutalInput
            label="Confirm Password"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat password"
          />
          <BrutalButton type="submit" variant="green" className="w-full" disabled={submitting}>
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </BrutalButton>
        </form>

        <div className="border-t-3 border-primary-black pt-4 space-y-3">
          <BrutalButton
            type="button"
            variant="yellow"
            className="w-full"
            onClick={async () => {
              await enterLocalDemo();
              navigate('/dashboard');
            }}
          >
            <Zap className="h-4 w-4" />
            Continue with Demo Workspace
          </BrutalButton>
          <p className="text-center text-xs text-ink-muted">
            Already registered?{' '}
            <Link to="/login" className="font-display font-bold uppercase text-primary-black underline">
              Sign In
            </Link>
          </p>
        </div>
      </BrutalCard>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await requestPasswordReset(email);
    if (res.error) setStatus({ type: 'error', text: res.error });
    else setStatus({ type: 'success', text: res.message ?? 'Reset request submitted.' });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <BrutalCard className="p-6 sm:p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold uppercase">Forgot Password</h1>
        {status && (
          <BrutalAlert
            tone={status.type}
            title={status.type === 'success' ? 'Request Sent' : 'Error'}
            description={status.text}
          />
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <BrutalInput
            label="Account Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
          />
          <BrutalButton type="submit" variant="blue" className="w-full">
            <KeyRound className="h-4 w-4" />
            Request Reset Link
          </BrutalButton>
        </form>
        <div className="flex justify-between text-xs font-display font-bold uppercase">
          <Link to="/login" className="hover:underline">
            Back to Login
          </Link>
          <Link to="/reset-password" className="text-action-blue hover:underline">
            Reset Password
          </Link>
        </div>
      </BrutalCard>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    const res = await updatePassword(password);
    if (res.error) setError(res.error);
    else navigate('/login');
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <BrutalCard className="p-6 sm:p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold uppercase">Reset Password</h1>
        {error && <BrutalAlert tone="error" title="Error" description={error} />}
        <form onSubmit={handleSubmit} className="space-y-4">
          <BrutalInput
            label="New Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <BrutalInput
            label="Confirm New Password"
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          <BrutalButton type="submit" variant="green" className="w-full">
            Save New Password
          </BrutalButton>
        </form>
      </BrutalCard>
    </div>
  );
};
