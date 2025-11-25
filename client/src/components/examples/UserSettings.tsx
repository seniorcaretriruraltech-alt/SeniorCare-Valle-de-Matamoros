import UserSettings from '../UserSettings'

export default function UserSettingsExample() {
  return (
    <UserSettings 
      onBack={() => console.log('Volver al menú')}
      userName="María García"
    />
  )
}