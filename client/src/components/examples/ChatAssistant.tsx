import ChatAssistant from '../ChatAssistant'

export default function ChatAssistantExample() {
  return (
    <ChatAssistant onBack={() => console.log('Volver al menú')} />
  )
}