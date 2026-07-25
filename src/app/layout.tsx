import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Reconciliação de encomendas',
  description: 'Reconcilia listas de encomenda de fornecedores com o que chegou.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-PT">
      <body className={inter.className} suppressHydrationWarning>
        {children}
      </body>
    </html>
  )
}
