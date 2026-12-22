import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { SiteProvider } from '@/context/SiteContext'
import { CartProvider } from '@/context/CartContext'
import { WishlistProvider } from '@/context/WishlistContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Home from '@/pages/Home'
import Product from '@/pages/Product'
import Checkout from '@/pages/Checkout'
import OrderSuccess from '@/pages/OrderSuccess'
import { lazy, Suspense, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import StaticPage from '@/pages/StaticPage'
import BlogPost from '@/pages/BlogPost'
import Blog from '@/pages/Blog'
import Shop from '@/pages/Shop'
import AdminLogin from '@/pages/admin/Login'
import TrackOrder from '@/pages/TrackOrder'
import Wishlist from '@/pages/Wishlist'
import SalesPopup from '@/components/SalesPopup'
import WhatsAppButton from '@/components/WhatsAppButton'
import { trackEvent } from '@/lib/metaPixel'
import { usePageMeta } from '@/lib/seo'
const Dashboard = lazy(() => import('@/pages/admin/Dashboard'))
const ProductEditor = lazy(() => import('@/pages/admin/ProductEditor'))
const LandingPage = lazy(() => import('@/pages/LandingPage'))
const LandingPreview = lazy(() => import('@/pages/LandingPreview'))
const LandingThankYou = lazy(() => import('@/pages/LandingThankYou'))
const LandingEditor = lazy(() => import('@/pages/admin/LandingEditor'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

// Loads the Meta Pixel once app-wide and fires a PageView on every route
// change — admin routes are excluded (not customer-facing, shouldn't
// pollute ad data).
function MetaPixelTracker() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (pathname.startsWith('/admin') || pathname === '/lp-preview') return
    trackEvent('PageView')
  }, [pathname])
  return null
}

// Tab title + share tags for pages with fixed names. Pages that load their own
// data (product, blog post, static page, landing) call usePageMeta themselves.
// Keep these titles in sync with SEO_STATIC in backend/helpers/seo.php.
const STATIC_TITLES = {
  '/': ['', false],
  '/shop': ['সকল পণ্য', false],
  '/blog': ['ব্লগ', false],
  '/track-order': ['অর্ডার ট্র্যাক করুন', false],
  '/wishlist': ['উইশলিস্ট', true],
  '/checkout': ['চেকআউট', true],
  '/order-success': ['অর্ডার সম্পন্ন', true],
  '/lp-preview': ['প্রিভিউ', true],
}

function RouteMeta() {
  const { pathname } = useLocation()
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const hit = clean.startsWith('/admin') ? ['অ্যাডমিন', true] : STATIC_TITLES[clean]
  usePageMeta({ title: hit ? hit[0] : undefined, noindex: hit ? hit[1] : false })
  return null
}

function PublicLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SiteProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <ScrollToTop />
            <RouteMeta />
            <MetaPixelTracker />
            <SalesPopup />
            <WhatsAppButton />
            <Routes>
              {/* Public routes with header/footer */}
              <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
              <Route path="/product/:id" element={<PublicLayout><Product /></PublicLayout>} />
              <Route path="/checkout" element={<PublicLayout><Checkout /></PublicLayout>} />
              <Route path="/order-success" element={<PublicLayout><OrderSuccess /></PublicLayout>} />
              <Route path="/track-order" element={<PublicLayout><TrackOrder /></PublicLayout>} />
              <Route path="/wishlist" element={<PublicLayout><Wishlist /></PublicLayout>} />
              <Route path="/page/:slug" element={<PublicLayout><StaticPage /></PublicLayout>} />
              <Route path="/shop" element={<PublicLayout><Shop /></PublicLayout>} />
              <Route path="/blog" element={<PublicLayout><Blog /></PublicLayout>} />
              <Route path="/blog/:slug" element={<PublicLayout><BlogPost /></PublicLayout>} />

              {/* Landing pages — no store header/footer */}
              <Route path="/lp/:slug" element={<Suspense fallback={null}><LandingPage /></Suspense>} />
              <Route path="/lp/:slug/thank-you" element={<Suspense fallback={null}><LandingThankYou /></Suspense>} />
              <Route path="/lp-preview" element={<Suspense fallback={null}><LandingPreview /></Suspense>} />

              {/* Admin routes — no public layout */}
              <Route path="/admin/landing/:id" element={<ProtectedRoute><Suspense fallback={null}><LandingEditor /></Suspense></ProtectedRoute>} />
              <Route path="/admin" element={<AdminLogin />} />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
                      <Dashboard />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/products/new"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
                      <ProductEditor />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/products/:id/edit"
                element={
                  <ProtectedRoute>
                    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
                      <ProductEditor />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
      </SiteProvider>
    </BrowserRouter>
  )
}
