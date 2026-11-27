import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { alertSuccess, alertError } from '../../utils/alert'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login, demoLogin } = useAuth()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: 'mohit@lifeos.internal',
      password: 'password123',
    },
  })

  const onSubmit = async (data) => {
    try {
      loginSchema.parse(data)
      setLoading(true)
      await login({ email: data.email, password: data.password })
      alertSuccess({
        title: 'Access Granted',
        text: `Welcome back to your LifeOS Command Center.`,
      })
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof z.ZodError) {
        alertError({ text: err.errors[0]?.message })
      } else {
        alertError({ text: err.message || 'Unable to authenticate credentials.' })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDemoAccess = () => {
    demoLogin()
    alertSuccess({
      title: 'Demo Session Initialized',
      text: 'Welcome, Mohit. Operator workspace decrypted successfully.',
    })
    navigate('/dashboard')
  }

  return (
    <div className="p-8 rounded-3xl bg-white/80 dark:bg-dark-card/85 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-floating dark:shadow-floating-dark">
      <div className="mb-6 text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-dark-text-primary">
          Access LifeOS
        </h2>
        <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-1">
          Authenticate to decrypt and sync your personal operating telemetry.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="user@lifeos.internal"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />

        <div className="space-y-1.5">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            suffixIcon={showPassword ? EyeOff : Eye}
            onSuffixClick={() => setShowPassword(!showPassword)}
            placeholder="••••••••••••"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required' })}
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-brand-500 hover:text-brand-600 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          isLoading={loading}
          icon={ArrowRight}
          iconPosition="right"
          className="w-full mt-2"
        >
          Initialize Session
        </Button>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-slate-200 dark:border-dark-border" />
          <span className="flex-shrink mx-3 text-[11px] uppercase tracking-wider text-slate-400 font-semibold font-mono">
            Or Quick Access
          </span>
          <div className="flex-grow border-t border-slate-200 dark:border-dark-border" />
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handleDemoAccess}
          className="w-full border-brand-500/30 text-brand-600 dark:text-brand-300 hover:bg-brand-500/10"
        >
          One-Click Operator Access (Mohit)
        </Button>
      </form>

      <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-dark-surface/60 border border-slate-200/60 dark:border-dark-border text-center text-[11px] text-slate-500 dark:text-dark-text-muted space-y-0.5 font-mono">
        <div>Demo Email: <span className="text-slate-800 dark:text-dark-text-primary font-bold">mohit@lifeos.internal</span></div>
        <div>Demo Password: <span className="text-slate-800 dark:text-dark-text-primary font-bold">password123</span></div>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-dark-border text-center text-xs text-slate-500 dark:text-dark-text-muted">
        New to the matrix?{' '}
        <Link to="/register" className="font-semibold text-brand-500 hover:text-brand-600">
          Create LifeOS Identity
        </Link>
      </div>
    </div>
  )
}
