import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Óptica Visual - Tu visión es nuestra prioridad',
  description: 'Óptica especializada en monturas, cristales y chequeos visuales',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-white">
        {children}
      </body>
    </html>
  )
}