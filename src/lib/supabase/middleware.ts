import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Do not use `supabase.auth.getSession()` which is insecure
  // Use `supabase.auth.getUser()` which validates the JWT
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Protected routes - redirect to login if not authenticated
  if (
    !user &&
    request.nextUrl.pathname.startsWith('/dashboard')
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Admin route protection
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!user) {
      // Not logged in - redirect to login with redirect param
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('redirect', request.nextUrl.pathname)
      return NextResponse.redirect(url)
    }

    // Get user role from JWT
    // Note: We use getSession() here because we already validated the user with getUser() above
    // The session is safe to decode for role claims after validation
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.access_token) {
      // Decode JWT payload (base64url encoding)
      const payload = session.access_token.split('.')[1]
      // Handle base64url encoding (replace - with +, _ with /)
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
      // Add padding if needed
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
      const decoded = JSON.parse(atob(padded))
      const userRole = decoded.user_role

      // Check if user has admin role
      const isAdminRole = userRole === 'system_admin' ||
                          userRole === 'billing_admin' ||
                          userRole === 'case_reviewer'

      if (!isAdminRole) {
        // Not an admin - redirect to dashboard
        const url = request.nextUrl.clone()
        url.pathname = '/dashboard'
        return NextResponse.redirect(url)
      }
    } else {
      // No session - redirect to login
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }
  }

  // Redirect authenticated users away from auth pages
  if (
    user &&
    (request.nextUrl.pathname === '/login' || request.nextUrl.pathname === '/register')
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
