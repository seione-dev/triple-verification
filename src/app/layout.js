// src/app/layout.js
import "./globals.css"
import Providers from "./providers"

export const metadata = {
  title: "Triple Verification System",
  description: "Property management with fraud prevention",
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}