import RemindersView from '../RemindersView'

export default function RemindersViewExample() {
  return (
    <RemindersView 
      onBack={() => console.log('Volver al menú')} 
      userId="example-user-id"
    />
  )
}