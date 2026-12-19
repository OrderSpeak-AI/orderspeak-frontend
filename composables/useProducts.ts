import { API_ROUTES } from '~/constants/apiRoutes'
import type { PaginatedResponse } from '~/types/api'
import type { Product, ProductListParams } from '~/types/product'

/** Server-side filtered, paginated catalogue; refetches whenever the params change. */
export function useProducts(params: Ref<ProductListParams>, cacheKey = 'products:list') {
  const api = useApi()
  const query = useAsyncData(
    cacheKey,
    () => api.get<PaginatedResponse<Product>>(API_ROUTES.products, { ...params.value }),
    {
      // Compare by value: route objects are replaced during navigation even when the filters are unchanged.
      watch: [() => JSON.stringify(params.value)],
      dedupe: 'defer',
    },
  )

  /** Swaps in the backend's updated record without refetching the page. */
  function replaceProduct(updated: Product) {
    const page = query.data.value
    if (!page) return
    query.data.value = {
      ...page,
      items: page.items.map(product => (product.id === updated.id ? updated : product)),
    }
  }

  return { ...query, replaceProduct }
}
