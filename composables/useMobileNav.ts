export function useMobileNav() {
  const isMobileNavOpen = useState('mobile-nav-open', () => false)
  return { isMobileNavOpen }
}
