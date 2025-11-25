import MemoryGame from '../MemoryGame'

export default function MemoryGameExample() {
  return (
    <MemoryGame onBack={() => console.log('Volver al menú')} />
  )
}