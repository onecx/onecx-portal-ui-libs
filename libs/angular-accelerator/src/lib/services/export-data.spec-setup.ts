export class ElementMock {
  attributes: Record<string, string> = {}
  setAttribute(name: string, value: string) {
    this.attributes[name] = value
  }
  click() {
    // do click
  }
}

export type DownloadCapture = {
  /** The blob passed to the mocked `URL.createObjectURL` during the export. */
  blob: () => Blob
  /** The mocked download link the export service created and configured. */
  downloadLink: ElementMock
}

/**
 * Mocks `document.createElement` and `URL.createObjectURL` so the download performed by an
 * export service can be inspected: the created blob is returned by `blob()`, the link the
 * service configured by `downloadLink.attributes`.
 */
export function captureDownloadBlob(): DownloadCapture {
  let capturedBlob: Blob | undefined
  const downloadLink = new ElementMock()
  jest.spyOn(document, 'createElement').mockReturnValue(downloadLink as unknown as HTMLAnchorElement)
  jest.spyOn(URL, 'createObjectURL').mockImplementation((obj: MediaSource | Blob) => {
    capturedBlob = obj as Blob
    return 'blob:mock-url'
  })
  return {
    blob: () => {
      if (!capturedBlob) {
        throw new Error('No blob captured')
      }
      return capturedBlob
    },
    downloadLink,
  }
}
