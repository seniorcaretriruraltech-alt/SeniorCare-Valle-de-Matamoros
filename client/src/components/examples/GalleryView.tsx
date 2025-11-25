import GalleryView from '../GalleryView'

export default function GalleryViewExample() {
  return (
    <GalleryView onBack={() => console.log('Volver al menú')} />
  )
}