import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Mail, ArrowLeft, Send } from 'lucide-react'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { alertSuccess, alertError } from '../../utils/alert'

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const { resetPassword } = useAuth()
  const { register, handleSubmit } = useForm()

  const onSubmit = async (data) => {
    try {
      setLoading(true)
      await resetPassword(data.email)
      setSubmitted(true)
      alertSuccess({
        title: 'Recovery Packet Dispatched',
        text: `Reset instructions have been routed to ${data.email || 'your email'}.`,
      })
    } catch (err) {
      alertError({ text: err.message || 'Could not dispatch recovery instructions.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8 rounded-3xl bg-white/80 dark:bg-dark-card/85 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 shadow-floating dark:shadow-floating-dark">
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-brand-500 mb-6 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
      </Link>

      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-dark-text-primary">
          Recover Master Credentials
        </h2>
        <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-1 leading-relaxed">
          Provide your registered email address. We will transmit an ephemeral recovery token.
        </p>
      </div>

      {submitted ? (
        <div className="p-4 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-center space-y-2">
          <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">
            Check your transmission inbox
          </p>
          <p className="text-xs text-slate-500 dark:text-dark-text-muted">
            Follow the link in your email or proceed to the reset verification terminal.
          </p>
          <Link to="/reset-password">
            <Button size="sm" variant="outline" className="mt-3">
              Enter Reset Token
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            placeholder="mohit@lifeos.internal"
            required
            {...register('email', { required: true })}
          />

          <Button type="submit" size="lg" icon={Send} iconPosition="right" isLoading={loading} className="w-full">
            Dispatch Recovery Token
          </Button>
        </form>
      )}
    </div>
  )
}
