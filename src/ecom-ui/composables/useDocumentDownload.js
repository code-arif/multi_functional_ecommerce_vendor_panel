import { useToast } from 'vue-toastification'

/**
 * Save an authenticated binary document (PDF) to disk.
 *
 * The API needs a bearer token, so `window.open(url)` would come back 401.
 * The request is fetched as a blob and handed to a temporary object URL, and
 * the filename comes from the server's Content-Disposition header.
 */
export function useDocumentDownload() {
  const toast = useToast()

  const fileNameFrom = (res, fallback) => {
    const header = res?.headers?.['content-disposition'] || ''
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header)
    if (!match) return fallback

    try {
      return decodeURIComponent(match[1])
    } catch {
      return match[1]
    }
  }

  async function downloadDocument(request, fallbackName = 'document.pdf') {
    try {
      const res = await request()
      const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = fileNameFrom(res, fallbackName)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
    } catch (err) {
      // A failed blob request carries a Blob body, not the JSON message.
      const message = err?.response?.data?.message
      toast.error(typeof message === 'string' ? message : 'Could not download the document.')
    }
  }

  return { downloadDocument }
}
