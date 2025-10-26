import { redirect } from 'next/navigation'

// Redirigir a la página principal pública
export default function Home() {
  redirect('/home')
}