'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, Loader2, Lock, Mail, User } from 'lucide-react';
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from '@/lib/auth/client';
import { useI18n } from '@/hooks/use-i18n';

type Mode = 'login' | 'register';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultMode?: Mode;
};

export function AuthDialog({ open, onOpenChange, defaultMode = 'login' }: Props) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registered, setRegistered] = useState(false);

  const mapError = (msg: string): string => {
    if (msg.includes('Invalid login credentials')) return t('auth.error.invalidCredentials');
    if (msg.includes('Email not confirmed')) return t('auth.error.emailNotConfirmed');
    if (msg.includes('User already registered')) return t('auth.error.userExists');
    if (msg.includes('Password should be')) return t('auth.error.weakPassword');
    return msg || t('auth.error.generic');
  };

  const reset = (nextMode: Mode = defaultMode) => {
    setMode(nextMode);
    setName('');
    setEmail('');
    setPassword('');
    setLoading(false);
    setGoogleLoading(false);
    setError(null);
    setRegistered(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset(defaultMode);
    onOpenChange(next);
  };

  const close = () => handleOpenChange(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        const { error: err } = await signInWithEmail(email, password);
        if (err) {
          setError(mapError(err.message));
          return;
        }
        close();
      } else {
        const { error: err, data } = await signUpWithEmail(email, password, name.trim() || undefined);
        if (err) {
          setError(mapError(err.message));
          return;
        }
        if (data?.session) {
          close();
          return;
        }
        setRegistered(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      await signInWithGoogle('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('auth.error.googleFailed'));
      setGoogleLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        {registered ? (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <CheckCircle2 className="size-10 text-primary" />
            <DialogHeader className="items-center">
              <DialogTitle>{t('auth.checkEmail')}</DialogTitle>
              <DialogDescription>
                {t('auth.confirmationSent')}{' '}
                <span className="font-medium text-foreground">{email}</span>.
              </DialogDescription>
            </DialogHeader>
            <Button className="w-full" onClick={close}>
              {t('auth.gotIt')}
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>
                {mode === 'login' ? t('auth.signIn') : t('auth.createAccount')}
              </DialogTitle>
              <DialogDescription>
                {mode === 'login'
                  ? t('auth.signInDescription')
                  : t('auth.registerDescription')}
              </DialogDescription>
            </DialogHeader>

            <div className="flex rounded-lg border p-1">
              <Button
                type="button"
                variant={mode === 'login' ? 'default' : 'ghost'}
                className="flex-1"
                onClick={() => setMode('login')}
              >
                {t('auth.signIn')}
              </Button>
              <Button
                type="button"
                variant={mode === 'register' ? 'default' : 'ghost'}
                className="flex-1"
                onClick={() => setMode('register')}
              >
                {t('auth.register')}
              </Button>
            </div>

            <div className="space-y-3">
              {mode === 'register' && (
                <div className="relative">
                  <User className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    className="pl-9"
                    placeholder={t('auth.fullName')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}
              <div className="relative">
                <Mail className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  className="pl-9"
                  placeholder={t('auth.email')}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleSubmit()}
                />
              </div>
              <div className="relative">
                <Lock className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <Input
                  className="pl-9"
                  placeholder={t('auth.password')}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleSubmit()}
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                className="w-full"
                disabled={!email.trim() || !password.trim() || loading}
                onClick={() => void handleSubmit()}
              >
                {loading && <Loader2 className="animate-spin" />}
                {mode === 'login' ? t('auth.signIn') : t('auth.createAccount')}
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-muted-foreground text-xs">{t('auth.or')}</span>
              <Separator className="flex-1" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={googleLoading}
              onClick={() => void handleGoogle()}
            >
              {googleLoading ? (
                <Loader2 className="animate-spin" />
              ) : (
                <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              {t('auth.continueGoogle')}
            </Button>

            <p className="text-muted-foreground text-center text-sm">
              {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
              <button
                type="button"
                className="text-primary font-medium hover:underline"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              >
                {mode === 'login' ? t('auth.register') : t('auth.signIn')}
              </button>
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
