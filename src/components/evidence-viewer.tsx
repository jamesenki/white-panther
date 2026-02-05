'use client'

import { useState } from 'react'
import type { Evidence } from '@/types/database'
import { formatDuration, formatFileSize } from '@/lib/case-utils'

interface EvidenceViewerProps {
  evidence: Evidence[]
}

export function EvidenceViewer({ evidence }: EvidenceViewerProps) {
  const [selectedEvidence, setSelectedEvidence] = useState<Evidence | null>(null)

  if (evidence.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
        <svg
          className="mx-auto h-10 w-10 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        </svg>
        <p className="mt-2 text-sm text-gray-500">No evidence files attached</p>
      </div>
    )
  }

  const getStatusBadge = (status: Evidence['upload_status']) => {
    const statusStyles = {
      ready: 'bg-green-100 text-green-800',
      processing: 'bg-yellow-100 text-yellow-800',
      uploading: 'bg-blue-100 text-blue-800',
      failed: 'bg-red-100 text-red-800',
    }

    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusStyles[status]}`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  const getTypeIcon = (type: Evidence['type']) => {
    switch (type) {
      case 'video':
        return (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
            />
          </svg>
        )
      case 'photo':
        return (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        )
      case 'audio':
        return (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
            />
          </svg>
        )
      case 'document':
        return (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        )
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-gray-900">
        Evidence ({evidence.length} file{evidence.length !== 1 ? 's' : ''})
      </h3>

      {/* Evidence grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {evidence.map((item) => (
          <button
            key={item.id}
            onClick={() => setSelectedEvidence(item)}
            className="relative group rounded-lg overflow-hidden border border-gray-200 hover:border-gray-400 transition-colors bg-gray-100 aspect-video"
          >
            {/* Thumbnail or placeholder */}
            {item.thumbnail_url ? (
              <img
                src={item.thumbnail_url}
                alt={`Evidence ${item.type}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500">
                {getTypeIcon(item.type)}
              </div>
            )}

            {/* Overlay with info */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                <span className="text-white text-xs">
                  {item.type === 'video' || item.type === 'audio'
                    ? formatDuration(item.duration_seconds)
                    : formatFileSize(item.file_size_bytes)}
                </span>
                {getStatusBadge(item.upload_status)}
              </div>
            </div>

            {/* Type badge */}
            <div className="absolute top-2 left-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-black/50 text-white text-xs">
                {item.type}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Evidence detail modal */}
      {selectedEvidence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="flex items-center gap-2">
                <span className="text-gray-500">{getTypeIcon(selectedEvidence.type)}</span>
                <span className="font-medium capitalize">{selectedEvidence.type}</span>
                {getStatusBadge(selectedEvidence.upload_status)}
              </div>
              <button
                onClick={() => setSelectedEvidence(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Modal content */}
            <div className="p-4">
              {selectedEvidence.type === 'video' && (
                <div className="aspect-video bg-black rounded-lg flex items-center justify-center">
                  {selectedEvidence.upload_status === 'ready' && selectedEvidence.storage_url ? (
                    <video
                      src={selectedEvidence.storage_url}
                      controls
                      className="w-full h-full rounded-lg"
                    >
                      Your browser does not support video playback.
                    </video>
                  ) : (
                    <div className="text-center text-gray-400">
                      <svg
                        className="mx-auto h-12 w-12"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                        />
                      </svg>
                      <p className="mt-2 text-sm">
                        {selectedEvidence.upload_status === 'processing'
                          ? 'Video is being processed...'
                          : selectedEvidence.upload_status === 'uploading'
                            ? 'Video is uploading...'
                            : 'Video unavailable'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {selectedEvidence.type === 'photo' && (
                <div className="flex items-center justify-center bg-gray-100 rounded-lg p-4">
                  {selectedEvidence.storage_url ? (
                    <img
                      src={selectedEvidence.storage_url}
                      alt="Evidence photo"
                      className="max-w-full max-h-[60vh] rounded"
                    />
                  ) : (
                    <p className="text-gray-500">Photo unavailable</p>
                  )}
                </div>
              )}

              {selectedEvidence.type === 'audio' && (
                <div className="p-8 bg-gray-100 rounded-lg">
                  {selectedEvidence.upload_status === 'ready' && selectedEvidence.storage_url ? (
                    <audio src={selectedEvidence.storage_url} controls className="w-full">
                      Your browser does not support audio playback.
                    </audio>
                  ) : (
                    <p className="text-center text-gray-500">Audio unavailable</p>
                  )}
                </div>
              )}

              {selectedEvidence.type === 'document' && (
                <div className="p-8 bg-gray-100 rounded-lg text-center">
                  <svg
                    className="mx-auto h-12 w-12 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <p className="mt-2 text-gray-500">Document preview not available</p>
                  {selectedEvidence.storage_url && (
                    <a
                      href={selectedEvidence.storage_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-blue-600 hover:underline"
                    >
                      Download document
                    </a>
                  )}
                </div>
              )}

              {/* Evidence metadata */}
              <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Duration:</span>{' '}
                  <span className="font-medium">
                    {formatDuration(selectedEvidence.duration_seconds)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Size:</span>{' '}
                  <span className="font-medium">
                    {formatFileSize(selectedEvidence.file_size_bytes)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Format:</span>{' '}
                  <span className="font-medium">{selectedEvidence.mime_type || 'Unknown'}</span>
                </div>
                <div>
                  <span className="text-gray-500">Uploaded:</span>{' '}
                  <span className="font-medium">
                    {new Date(selectedEvidence.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
