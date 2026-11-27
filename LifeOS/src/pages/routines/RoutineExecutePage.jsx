import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RoutineExecutionPlayer from '../../modules/routines/components/RoutineExecutionPlayer'
import { routineService } from '../../services/routineService'
import { LoadingState } from '../../components/ui/LoadingState'
import { alertError } from '../../utils/alert'

export default function RoutineExecutePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [routine, setRoutine] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const fetchRoutine = async () => {
      try {
        setLoading(true)
        const data = await routineService.getRoutineById(id)
        if (mounted) setRoutine(data)
      } catch (err) {
        alertError({ text: err.message })
        navigate('/routines')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    fetchRoutine()
    return () => {
      mounted = false
    }
  }, [id, navigate])

  if (loading || !routine) {
    return <LoadingState message="Initializing Execution Environment..." subtext="Calibrating timers and sequence vectors" />
  }

  return (
    <div className="py-2">
      <RoutineExecutionPlayer
        routine={routine}
        onFinished={() => navigate(`/routines/${routine.id}`)}
      />
    </div>
  )
}
