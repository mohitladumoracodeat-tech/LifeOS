import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Lock, KeyRound, CheckCircle2 } from 'lucide-react'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { alertSuccess } from '../../utils/alert'

export default function ResetPasswordPage() {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { register, handleSubmit } = useForm()

  const onSubmit = () => {
    setLoading(true)
    setTimeout(() => {
      alertSuccess({
        title: 'Credentials Updated',
        text: 'Your master password has been successfully re-encrypted.',
      })
      navigate('/login')
    }, 700)
  }

  return (
    <div className="p-8 rounded-3xl bg-card/90 text-foreground backdrop-blur-xl border border-border shadow-floating">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Establish New Master Password
        </h2>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          Enter your recovery token along with your new passphrase.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Verification Code / Token"
          icon={KeyRound}
          placeholder="LIF-9428-SEC"
          required
          {...register('token', { required: true })}
        />

        <Input
          label="New Master Password"
          type="password"
          icon={Lock}
          placeholder="••••••••••••"
          required
          {...register('password', { required: true })}
        />

        <Input
          label="Confirm Password"
          type="password"
          icon={Lock}
          placeholder="••••••••••••"
          required
          {...register('confirmPassword', { required: true })}
        />

        <Button
          type="submit"
          size="lg"
          isLoading={loading}
          icon={CheckCircle2}
          iconPosition="right"
          className="w-full mt-2"
        >
          Confirm & Re-encrypt
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-dark-border text-center text-xs text-slate-500 dark:text-dark-text-muted">
        Remember your password?{' '}
        <Link to="/login" className="font-semibold text-brand-500 hover:text-brand-600">
          Sign In
        </Link>
      </div>
    </div>
  )
}
