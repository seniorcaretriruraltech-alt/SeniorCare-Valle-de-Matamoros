import MetricsView from '../MetricsView'

export default function MetricsViewExample() {
  return (
    <MetricsView 
      onBack={() => console.log('Volver al menú')} 
      userId="example-user-id"
    />
  )
}