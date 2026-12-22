// File: app/(auth)/login/page.tsx
import { Suspense } from 'react'
import LoginForm from './LoginForm'

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="lgn-page">
          <div className="lgn-shell">
            <div className="lgn-loading">
              <span className="lgn-spinner lgn-spinner-dark" />
            </div>
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}