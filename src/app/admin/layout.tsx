import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { checkAdminStatus } from '@/lib/supabase/role-utils'
import { Button } from '@/components/ui/button'

async function signOut() {
  'use server'
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check admin status
  const { isAdmin, role } = await checkAdminStatus()

  if (!isAdmin) {
    redirect('/dashboard')
  }

  const navItems = [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/settings', label: 'Settings' },
    { href: '/admin/audit-logs', label: 'Audit Logs' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-red-900 border-b border-red-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/admin" className="text-xl font-bold text-white">
                White Panther Admin
              </Link>
              <span className="ml-3 px-2 py-1 bg-red-800 text-red-200 text-xs font-medium rounded">
                {role?.replace('_', ' ').toUpperCase()}
              </span>
            </div>

            <div className="flex items-center space-x-4">
              <span className="text-sm text-red-200">
                {user.email}
              </span>
              <form action={signOut}>
                <Button variant="outline" size="sm" type="submit" className="text-white border-red-700 hover:bg-red-800">
                  Sign Out
                </Button>
              </form>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-4rem)]">
          <nav className="p-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block px-4 py-2 text-sm text-gray-700 rounded-md hover:bg-red-50 hover:text-red-900"
              >
                {item.label}
              </Link>
            ))}
            <div className="border-t border-gray-200 my-4" />
            <Link
              href="/dashboard"
              className="block px-4 py-2 text-sm text-gray-500 rounded-md hover:bg-gray-100"
            >
              Back to Attorney Portal
            </Link>
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  )
}
