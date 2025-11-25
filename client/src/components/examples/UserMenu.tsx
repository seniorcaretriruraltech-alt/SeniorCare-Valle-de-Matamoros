import UserMenu from '../UserMenu'

export default function UserMenuExample() {
  return (
    <UserMenu 
      userName="María García"
      userPhoto=""
      onNavigate={(module) => console.log('Navegar a:', module)}
      onSettings={() => console.log('Abrir ajustes')}
      onLogout={() => console.log('Cerrar sesión')}
    />
  )
}