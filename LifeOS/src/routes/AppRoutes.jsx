import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout'
import AuthLayout from '../layouts/AuthLayout'
import ProtectedRoute from './ProtectedRoute'
import { LoadingState } from '../components/ui/LoadingState'

// Lazy-loaded route modules for dynamic code splitting
const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const TasksPage = lazy(() => import('../pages/tasks/TasksPage'))
const TaskCreatePage = lazy(() => import('../pages/tasks/TaskCreatePage'))
const TaskDetailsPage = lazy(() => import('../pages/tasks/TaskDetailsPage'))
const RoutinesPage = lazy(() => import('../pages/routines/RoutinesPage'))
const RoutineCreatePage = lazy(() => import('../pages/routines/RoutineCreatePage'))
const RoutineDetailsPage = lazy(() => import('../pages/routines/RoutineDetailsPage'))
const RoutineExecutePage = lazy(() => import('../pages/routines/RoutineExecutePage'))
const HabitsPage = lazy(() => import('../pages/habits/HabitsPage'))
const HabitCreatePage = lazy(() => import('../pages/habits/HabitCreatePage'))
const HabitDetailsPage = lazy(() => import('../pages/habits/HabitDetailsPage'))
const HabitEditPage = lazy(() => import('../pages/habits/HabitEditPage'))
const CalendarPage = lazy(() => import('../pages/calendar/CalendarPage'))
const GoalsPage = lazy(() => import('../pages/goals/GoalsPage'))
const GoalDetailsPage = lazy(() => import('../pages/goals/GoalDetailsPage'))
const NotesPage = lazy(() => import('../pages/notes/NotesPage'))
const JournalPage = lazy(() => import('../pages/journal/JournalPage'))
const FocusPage = lazy(() => import('../pages/focus/FocusPage'))
const ShoppingPage = lazy(() => import('../pages/shopping/ShoppingPage'))
const FinancePage = lazy(() => import('../pages/finance/FinancePage'))
const IncomePage = lazy(() => import('../pages/finance/IncomePage'))
const ExpensesPage = lazy(() => import('../pages/finance/ExpensesPage'))
const BudgetPage = lazy(() => import('../pages/finance/BudgetPage'))
const SavingsPage = lazy(() => import('../pages/finance/SavingsPage'))
const HealthPage = lazy(() => import('../pages/health/HealthPage'))
const WaterPage = lazy(() => import('../pages/health/WaterPage'))
const SleepPage = lazy(() => import('../pages/health/SleepPage'))
const ExercisePage = lazy(() => import('../pages/health/ExercisePage'))
const RemindersPage = lazy(() => import('../pages/reminders/RemindersPage'))
const NotificationsPage = lazy(() => import('../pages/notifications/NotificationsPage'))
const AssistantPage = lazy(() => import('../pages/assistant/AssistantPage'))
const AnalyticsPage = lazy(() => import('../pages/analytics/AnalyticsPage'))
const RewardsPage = lazy(() => import('../pages/rewards/RewardsPage'))
const ProfilePage = lazy(() => import('../pages/profile/ProfilePage'))
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage'))
const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))

const PageLoader = () => (
  <LoadingState message="Accessing LifeOS Vector..." subtext="Synchronizing module telemetry" />
)

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Root redirect to Dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Authenticated Protected Core Application Routes */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Productivity Routes */}
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/tasks/create" element={<TaskCreatePage />} />
          <Route path="/tasks/board" element={<TasksPage initialView="kanban" />} />
          <Route path="/tasks/:id" element={<TaskDetailsPage />} />

          {/* Routines Routes */}
          <Route path="/routines" element={<RoutinesPage />} />
          <Route path="/routines/create" element={<RoutineCreatePage />} />
          <Route path="/routines/:id" element={<RoutineDetailsPage />} />
          <Route path="/routines/:id/execute" element={<RoutineExecutePage />} />

          {/* Habits Routes */}
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/habits/create" element={<HabitCreatePage />} />
          <Route path="/habits/:id" element={<HabitDetailsPage />} />
          <Route path="/habits/:id/edit" element={<HabitEditPage />} />

          {/* Chronological Calendar */}
          <Route path="/calendar" element={<CalendarPage />} />

          {/* Reminders & Notifications */}
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* Goals & OKRs */}
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/goals/:id" element={<GoalDetailsPage />} />

          {/* Personal Routes */}
          <Route path="/notes" element={<NotesPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/focus" element={<FocusPage />} />
          <Route path="/shopping" element={<ShoppingPage />} />

          {/* Lifestyle Routes */}
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/finance/income" element={<IncomePage />} />
          <Route path="/finance/expenses" element={<ExpensesPage />} />
          <Route path="/finance/budget" element={<BudgetPage />} />
          <Route path="/finance/savings" element={<SavingsPage />} />

          {/* Health & Wellness */}
          <Route path="/health" element={<HealthPage />} />
          <Route path="/health/water" element={<WaterPage />} />
          <Route path="/health/sleep" element={<SleepPage />} />
          <Route path="/health/exercise" element={<ExercisePage />} />

          {/* Intelligence & Analytics */}
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/rewards" element={<RewardsPage />} />

          {/* Profile & Settings */}
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* 404 Catch-All inside AppLayout */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
