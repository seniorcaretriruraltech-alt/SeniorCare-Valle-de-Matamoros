import UserSelect from '../UserSelect'

export default function UserSelectExample() {
  return (
    <UserSelect 
      onSelectUser={(userId) => console.log('Usuario seleccionado:', userId)}
      onBackToAdmin={() => console.log('Volver a administración')}
    />
  )
}