import type { Metadata } from 'next'
import { Montserrat } from 'next/font/google'
import './globals.css'

const montserrat = Montserrat({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-montserrat',
})

export const metadata: Metadata = {
  title: 'Sofie Parťačka | Funnel.in(ovace)',
  description: 'AI asistentka programu Funnel.in(ovace) od Vladi Vavrouškové',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="cs">
      <body className={montserrat.className}>{children}</body>
    </html>
  )
}
