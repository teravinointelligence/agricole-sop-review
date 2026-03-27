import type { Metadata } from 'next'
import './globals.css'
import { UserProvider } from '@/components/UserProvider'
import ChatbotWrapper from '@/components/ChatbotWrapper'

export const metadata: Metadata = {
  title: 'Agricole — Manuales SOP',
  description: 'Sistema de Revisión y Aprobación de SOPs — Agricole Tienda de Campo',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </head>
      <body className="min-h-screen bg-agricole-cream">
        <UserProvider>
          {children}
          <ChatbotWrapper />
        </UserProvider>
      </body>
    </html>
  )
}
