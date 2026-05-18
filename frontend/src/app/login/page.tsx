'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, signUp } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await signIn.email({ email, password });
        if (res.error) throw new Error(res.error.message ?? 'Login failed');
      } else {
        const res = await signUp.email({ email, password, name });
        if (res.error) throw new Error(res.error.message ?? 'Register failed');
      }
      router.push('/chat');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='flex min-h-screen items-center justify-center bg-[#313338]'>
      <div className='w-full max-w-sm rounded-lg bg-[#2b2d31] p-8 shadow-xl'>
        <h1 className='mb-1 text-center text-2xl font-bold text-white'>
          {mode === 'login' ? 'Welcome back!' : 'Create an account'}
        </h1>
        <p className='mb-6 text-center text-sm text-[#b5bac1]'>
          {mode === 'login'
            ? "We're so excited to see you again!"
            : 'Join SendMe today.'}
        </p>

        <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
          {mode === 'register' && (
            <div className='flex flex-col gap-1'>
              <label className='text-xs font-semibold uppercase text-[#b5bac1]'>
                Username
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className='bg-[#1e1f22] border-0 text-white placeholder:text-[#6d6f78]'
              />
            </div>
          )}

          <div className='flex flex-col gap-1'>
            <label className='text-xs font-semibold uppercase text-[#b5bac1]'>
              Email
            </label>
            <Input
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className='bg-[#1e1f22] border-0 text-white placeholder:text-[#6d6f78]'
            />
          </div>

          <div className='flex flex-col gap-1'>
            <label className='text-xs font-semibold uppercase text-[#b5bac1]'>
              Password
            </label>
            <Input
              type='password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className='bg-[#1e1f22] border-0 text-white placeholder:text-[#6d6f78]'
            />
          </div>

          {error && (
            <p className='text-sm text-red-400'>{error}</p>
          )}

          <Button
            type='submit'
            disabled={loading}
            className='bg-indigo-500 hover:bg-indigo-600 text-white font-semibold'
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Log In' : 'Continue'}
          </Button>
        </form>

        <p className='mt-4 text-xs text-[#80848e]'>
          {mode === 'login' ? (
            <>
              Need an account?{' '}
              <button
                onClick={() => setMode('register')}
                className='text-indigo-400 hover:underline'
              >
                Register
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                onClick={() => setMode('login')}
                className='text-indigo-400 hover:underline'
              >
                Log in
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
