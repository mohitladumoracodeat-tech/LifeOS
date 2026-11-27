import Modal from '../../../components/ui/Modal'
import TaskForm from './TaskForm'

export default function TaskFormModal({
  isOpen,
  onClose,
  initialData = null,
  onSubmit,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData?.id)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Task Protocol' : 'Create New Task Protocol'}
      subtitle={
        isEditing
          ? `Modify telemetry and parameters for "${initialData?.title}"`
          : 'Define a new actionable node in your LifeOS productivity graph'
      }
      maxWidth="max-w-3xl"
    >
      <TaskForm
        initialData={initialData}
        onSubmit={onSubmit}
        onCancel={onClose}
        isSubmitting={isSubmitting}
        submitLabel={isEditing ? 'Save Changes' : 'Create Task'}
      />
    </Modal>
  )
}
