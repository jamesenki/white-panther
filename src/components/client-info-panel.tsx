import type { User, EmergencyContact, CaseStatus } from '@/types/database'
import { getTierColor } from '@/lib/case-utils'

interface ClientInfoPanelProps {
  user: User | null
  emergencyContacts: EmergencyContact[] | null
  caseStatus: CaseStatus
  clientTier: 'standard' | 'premium'
  locationAddress: string | null
}

export function ClientInfoPanel({
  user,
  emergencyContacts,
  caseStatus,
  clientTier,
  locationAddress,
}: ClientInfoPanelProps) {
  const isAccepted = ['accepted', 'live', 'resolved'].includes(caseStatus)

  if (!isAccepted) {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <div className="text-center">
          {/* Lock icon */}
          <div className="mx-auto w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center mb-4">
            <svg
              className="h-6 w-6 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">Client Details Locked</h3>
          <p className="text-sm text-gray-500 mb-4">
            Client details will be visible after you accept this case.
          </p>

          {/* Only show tier badge */}
          <div className="flex justify-center">
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getTierColor(clientTier)}`}
            >
              {clientTier === 'premium' ? 'Premium Client' : 'Standard Client'}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-200">
      {/* Client info header */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-medium text-gray-900">Client Information</h3>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTierColor(clientTier)}`}
          >
            {clientTier === 'premium' ? 'Premium' : 'Standard'}
          </span>
        </div>

        {user ? (
          <div className="space-y-3">
            {/* Full name */}
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-gray-400 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <div>
                <p className="text-sm text-gray-500">Name</p>
                <p className="font-medium text-gray-900">{user.full_name || 'Not provided'}</p>
              </div>
            </div>

            {/* Phone - click to call */}
            {user.phone && (
              <div className="flex items-start gap-3">
                <svg
                  className="h-5 w-5 text-gray-400 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <a
                    href={`tel:${user.phone}`}
                    className="font-medium text-blue-600 hover:text-blue-700"
                  >
                    {user.phone}
                  </a>
                </div>
              </div>
            )}

            {/* Email - click to email */}
            {user.email && (
              <div className="flex items-start gap-3">
                <svg
                  className="h-5 w-5 text-gray-400 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <a
                    href={`mailto:${user.email}`}
                    className="font-medium text-blue-600 hover:text-blue-700"
                  >
                    {user.email}
                  </a>
                </div>
              </div>
            )}

            {/* Language preference */}
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 text-gray-400 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                />
              </svg>
              <div>
                <p className="text-sm text-gray-500">Language</p>
                <p className="font-medium text-gray-900">
                  {user.language_preference === 'en'
                    ? 'English'
                    : user.language_preference === 'es'
                      ? 'Spanish'
                      : user.language_preference || 'Not specified'}
                </p>
              </div>
            </div>

            {/* Location - full address */}
            {locationAddress && (
              <div className="flex items-start gap-3">
                <svg
                  className="h-5 w-5 text-gray-400 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <div>
                  <p className="text-sm text-gray-500">Incident Location</p>
                  <p className="font-medium text-gray-900">{locationAddress}</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-500">Client information unavailable</p>
        )}
      </div>

      {/* Emergency contacts section */}
      <div className="p-4">
        <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
          <svg
            className="h-4 w-4 text-red-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          Emergency Contacts
        </h4>

        {emergencyContacts && emergencyContacts.length > 0 ? (
          <div className="space-y-3">
            {emergencyContacts
              .sort((a, b) => a.priority - b.priority)
              .map((contact) => (
                <div
                  key={contact.id}
                  className="flex items-center justify-between bg-gray-50 rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium text-gray-900">{contact.name}</p>
                    <p className="text-sm text-gray-500">{contact.relationship || 'Contact'}</p>
                  </div>
                  <a
                    href={`tel:${contact.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    Call
                  </a>
                </div>
              ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No emergency contacts on file</p>
        )}
      </div>
    </div>
  )
}
