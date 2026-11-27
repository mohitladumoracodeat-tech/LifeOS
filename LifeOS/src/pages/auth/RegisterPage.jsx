import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Mail, Lock, User, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { alertSuccess, alertError } from '../../utils/alert'

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register: registerAuth } = useAuth()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: 'Mohit',
      email: 'mohit@lifeos.internal',
      password: '',
    },
  })

  const onSubmit = async (data) => {
    try {
      registerSchema.parse(data)
      setLoading(true)
      await registerAuth({ email: data.email, password: data.password, name: data.name })
      alertSuccess({
        title: 'Identity Provisioned',
        text: `Welcome to LifeOS, ${data.name}. Your workspace is initialized.`,
      })
      navigate('/dashboard')
    } catch (err) {
      if (err instanceof z.ZodError) {
        alertError({ text: err.errors[0]?.message })
      } else {
        alertError({ text: err.message || 'Unable to provision identity.' })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8 rounded-3xl bg-white/80 dark:bg-dark-card/85 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-floating dark:shadow-floating-dark">
      <div className="mb-6 text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-dark-text-primary">
          Provision LifeOS Identity
        </h2>
        <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-1">
          Begin your journey with your personal productivity system.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full Legal Name / Operator Handle"
          type="text"
          icon={User}
          placeholder="Mohit"
          error={errors.name?.message}
          {...register('name', { required: 'Name is required' })}
        />

        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="mohit@lifeos.internal"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />

        <Input
          label="Password (Minimum 8 chars)"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          suffixIcon={showPassword ? EyeOff : Eye}
          onSuffixClick={() => setShowPassword(!showPassword)}
          placeholder="••••••••••••"
          error={errors.password?.message}
          {...register('password', { required: 'Password is required' })}
        />

        <Button
          type="submit"
          size="lg"
          isLoading={loading}
          icon={ShieldCheck}
          iconPosition="right"
          className="w-full mt-2"
        >
          Create LifeOS Identity
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-dark-border text-center text-xs text-slate-500 dark:text-dark-text-muted">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-brand-500 hover:text-brand-600">
          Sign In
        </Link>
      </div>
    </div>
  )
}
