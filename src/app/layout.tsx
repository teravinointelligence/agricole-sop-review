import type { Metadata } from 'next'
import './globals.css'
import { UserProvider } from '@/components/UserProvider'
import ChatbotWrapper from '@/components/ChatbotWrapper'

export const metadata: Metadata = {
  title: 'Agricole — Manuales de Operación',
  description: 'Revisión y gestión de Manuales de Operación — Agricole Tienda de Campo',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="min-h-screen bg-agri-paper font-agri-sans text-agri-ink-1">
        <UserProvider>
          {children}
          <ChatbotWrapper />
        </UserProvider>
      </body>
    </html>
  )
}
