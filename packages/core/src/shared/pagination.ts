export interface PaginationParams {
  page: number
  limit: number
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
  hasNext: boolean
  /** Cursor buram untuk halaman berikutnya. Kirim balik apa adanya. */
  nextCursor?: string
}
