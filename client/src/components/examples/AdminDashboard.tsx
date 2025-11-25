import AdminDashboard from '../AdminDashboard'

export default function AdminDashboardExample() {
  return (
    <AdminDashboard 
      onSelectUser={(userId) => console.log('Usuario seleccionado:', userId)}
      onCreateUser={() => console.log('Crear nuevo usuario')}
    />
  )
}