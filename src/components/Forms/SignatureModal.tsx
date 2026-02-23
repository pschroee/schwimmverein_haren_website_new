import React, { useRef, useEffect } from "react"
import SignaturePad from "react-signature-pad-wrapper"

type Props = {
  isOpen: boolean
  onClose: () => void
  onConfirm: (dataUrl: string) => void
  title: string
}

function SignatureModal({ isOpen, onClose, onConfirm, title }: Props) {
  const padRef = useRef<SignaturePad>(null)

  useEffect(() => {
    if (!isOpen) return

    // Prevent body scroll while modal is open
    document.body.style.overflow = "hidden"

    // Prevent iOS magnifying loupe on the canvas
    const container = document.querySelector(".signature-modal-canvas")
    const preventDefault = (e: Event) => { e.preventDefault() }
    if (container) {
      container.addEventListener("touchstart", preventDefault, { passive: false })
    }

    return () => {
      document.body.style.overflow = ""
      if (container) {
        container.removeEventListener("touchstart", preventDefault)
      }
    }
  }, [isOpen])

  function handleClear() {
    padRef.current?.clear()
  }

  function handleConfirm() {
    const dataUrl = padRef.current?.toDataURL()
    if (dataUrl && !padRef.current?.isEmpty()) {
      onConfirm(dataUrl)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-bold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4">
          <p className="text-sm text-gray-500 mb-3">{title}</p>
          <div
            className="signature-modal-canvas border border-black rounded touch-none select-none"
            style={{ WebkitTouchCallout: "none", aspectRatio: "3 / 1" }}
          >
            <SignaturePad
              ref={padRef}
              redrawOnResize={false}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-between p-4 border-t gap-3">
          <button
            type="button"
            onClick={handleClear}
            className="text-gray-700 bg-gray-200 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5"
          >
            Zurücksetzen
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none text-gray-700 bg-gray-200 hover:bg-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-300 font-medium rounded-lg text-sm px-5 py-2.5"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 sm:flex-none text-white bg-blue-700 hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5"
            >
              Übernehmen
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SignatureModal
